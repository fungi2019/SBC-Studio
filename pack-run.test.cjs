// SPDX-License-Identifier: GPL-3.0-only
// Exercise policy and sequencing without clicking EA controls or using a real account.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {run,validate,decide,choices,start}=require('./pack-run')
const base={cut:84,high:'transfer',low:'club',count:1,pack:'',protect:''}
const sell={low:'quick',quickConsent:true}
const fail=code=>Object.assign(Error(code),{code})
const player=(key,card={},row={})=>({
 key,kind:'player',duplicate:false,actions:['club','transfer','quick'],coins:340,
 q:{a:key,r:80,n:'1',l:'2',c:'3',pos:['CB'],u:false,special:false,...card},...row
})
const dup=(key,trade=false,full=false)=>player(key,{u:!trade},{
 duplicate:true,actions:trade?['transfer','quick']:['storage'],
 transferFull:trade&&full,storageFull:!trade&&full,coins:trade?200:null
})
const pack=(key,...contents)=>({key,contents})
const other={kind:'other',key:'manager',duplicate:false,actions:['club']}

function fixture({items=[],packs=[],pick,points,afterPoints,inspect,move,open,onMark,afterReceipt,booleanGuard=false}={}){
 const events=[],prompts=[],reports=[]
 let screen=items.length?'items':'packs',stopped=false,pending=null
 items=items.slice();packs=packs.slice()
 const stop=()=>{stopped=true}
 const web={
  state:()=>({screen,items:screen==='items'?items:[],packs:screen==='packs'?packs:[]}),
  async open(p){
   assert.equal(screen,'packs')
   assert.equal(items.length,0)
   events.push('open '+p.key)
   packs.splice(packs.indexOf(p),1)
   items=p.contents.slice()
   screen=open?.(p)||'items'
  },
  async inspect(i){
   assert.equal(screen,'items')
   const live=items.find(t=>t.key===i.key)
   assert.ok(live)
   return inspect?.(live)||live
  },
  async move(i,action,{allowQuick}){
   assert.equal(screen,'items')
   assert.equal(allowQuick,action==='quick')
   assert.ok(i.actions.includes(action))
   events.push(action+' '+i.key)
   const result=move?.(i,action)
   if(result!==undefined)return result
   items=items.filter(x=>x.key!==i.key)
   screen=items.length?'items':'empty'
   return true
  },
  async resume({items:back=false}={}){
   events.push('resume '+(back?'items':'packs'))
   if(back&&afterPoints)items=afterPoints(items)
   screen=back?'items':'packs'
  }
 }
 const io={
  web,error:fail,guard(){if(booleanGuard)return !stopped;if(stopped)throw fail('stopped')},
  report:(key,stats)=>reports.push({key,stats}),
  async mark(a,i){
   assert.equal(pending,null)
   pending=[a,i.key];onMark?.(a,stop)
  },
  async received(a,i){
   assert.deepEqual(pending,[a,i.key])
   pending=null
   afterReceipt?.(a,stop)
  },
  async rejected(){assert.ok(pending);events.push('rejected');pending=null},
  async choose(reason,i,options,stats){
   prompts.push({reason,key:i.key,options,stats})
   return pick?.(reason,i,options,stop)
  },
  async points(i,source,unassigned){
   events.push('points '+source+' '+i.key)
   assert.equal(unassigned,i.duplicate===true)
   screen='other'
   if(!points)assert.fail('No point SBC was selected')
   return points(i,source,stop)
  }
 }
 return {events,prompts,reports,run:o=>run({...base,...o},io),pending:()=>pending}
}

test('pack settings reject invalid bounds, counts, missing consent and unsupported actions',()=>{
 for(const bad of [{cut:44},{cut:100},{cut:83.5},{cut:'84'},{count:-1},{count:1000},{count:1.1},
  {pack:null},{low:'sell'},{high:'discard'},{low:'quick'},{high:'quick',quickConsent:'yes'}]){
  assert.throws(()=>validate({...base,...bad}))
 }
 for(const cut of [45,99])for(const count of [0,999])assert.doesNotThrow(()=>validate({...base,cut,count}))
})
test('the threshold is inclusive, customizable and independent of duplicate status',()=>{
 for(const cut of [60,84,91]){
  const o=validate({...base,cut,...sell})
  for(const duplicate of [false,true]){
   assert.equal(decide(player('A',{r:cut},{duplicate}),o),'transfer')
   assert.equal(decide(player('B',{r:cut-1},{duplicate}),o),'quick')
  }
  const flip=validate({...base,cut,low:'transfer',high:'club'})
  assert.equal(decide(player('C',{r:cut}),flip),'club')
  assert.equal(decide(player('D',{r:cut-1}),flip),'transfer')
  assert.equal(decide(player('E',{r:cut},{duplicate:true}),flip),'transfer')
 }
})
test('the low quick sell rule never discards protected, ambiguous or zero-value cards',()=>{
 const o=validate({...base,...sell,protect:'Other, PAUELS;Third\nFourth'})
 for(const card of [{special:true},{special:undefined},{incomplete:true},{active:true},{protected:true},{loan:true},
  {evo:true},{totw:true},{a:'Pauels'},{a:'Fourth'},{n:null},{c:null},{l:null},{pos:[]},{u:null},{u:true},{r:44}]){
  const item=player('A',card)
  for(const a of ['quick','points'])assert.ok(!choices(item,o).includes(a),JSON.stringify(card))
  assert.notEqual(decide(item,o),'quick')
 }
 for(const coins of [0,-1,12.5,'200',NaN,null,Infinity]){
  const item=player('B',{},{coins})
  assert.notEqual(decide(item,o),'quick')
  assert.ok(!choices(item,o).includes('quick'))
 }
 assert.notEqual(decide(player('C',{},{actions:['club']}),o),'quick')
})
test('one mixed pack sorts items individually and totals only confirmed quick sells',async()=>{
 const f=fixture({packs:[pack('Silver',player('Keep',{u:true}),dup('Store'),other,
  player('Low',{r:83}),player('High',{r:84}),player('Lowest',{r:45},{coins:35}))]})
 const stats=await f.run(sell)
 assert.deepEqual(f.events,['open Silver','club Keep','storage Store','club manager','quick Low','transfer High','quick Lowest'])
 assert.deepEqual(stats,{...start(),opened:1,club:2,storage:1,transfer:1,quick:2,coins:375})
 assert.equal(f.prompts.length,0)
 assert.equal(f.pending(),null)
 assert.equal(f.reports[0].stats.coins,0)
 assert.equal(f.reports.at(-1).key,'done')
})
test('count limits pack openings, never interrupts the last pack or opens another type',async()=>{
 const packs=[pack('Other',other),pack('Target',player('P1')),pack('Target',player('P2'),other),pack('Target',player('P3'))]
 const f=fixture({items:[player('Existing')],packs})
 const stats=await f.run({pack:'Target',count:2})
 assert.deepEqual(f.events,['club Existing','resume packs','open Target','club P1','resume packs','open Target','club P2','club manager'])
 assert.deepEqual(stats,{...start(),opened:2,club:4})
 const g=fixture({packs})
 assert.deepEqual(await g.run({pack:'Gone'}),start())
 assert.equal(g.reports.at(-1).key,'exhausted')
 assert.deepEqual(g.events,[])
 const h=fixture({items:[player('Existing')],packs})
 assert.deepEqual(await h.run({count:0}),{...start(),club:1})
 assert.deepEqual(h.events,['club Existing'])
})
test('third untradeable consumes only the storage copy, receives it back and continues',async()=>{
 const f=fixture({packs:[pack('A',dup('Full',false,true),other),pack('B',player('Next'))],
  pick:()=> 'points',points:()=>({confirmed:true}),
  afterPoints:()=>[dup('Full'),other]})
 const stats=await f.run({count:2})
 assert.deepEqual(f.prompts.map(p=>[p.reason,p.options]),[['storageFull',['points']]])
 assert.deepEqual(f.events,['open A','points storage Full','resume items','storage Full','club manager','resume packs','open B','club Next'])
 assert.deepEqual(stats,{...start(),opened:2,points:1,storage:1,club:2})
})
test('a full transfer list offers eligible alternatives and respects a manual quick sale',async()=>{
 const f=fixture({items:[dup('Full',true,true)],pick:()=> 'quick'})
 const stats=await f.run({count:0})
 assert.deepEqual(f.prompts.map(p=>[p.reason,p.options]),[['transferFull',['quick','points']]])
 assert.deepEqual(f.events,['quick Full'])
 assert.deepEqual(stats,{...start(),quick:1,coins:200})
})
test('transfer overflow can consume the existing club copy and store the newly unassigned one',async()=>{
 const f=fixture({items:[dup('D',true,true)],pick:()=> 'points',points:()=>({confirmed:true}),
  afterPoints:()=>[player('D')]})
 const stats=await f.run({count:0})
 assert.deepEqual(f.events,['points club D','resume items','club D'])
 assert.deepEqual(stats,{...start(),points:1,club:1})
})
test('nonduplicate transfer overflow stores the item before point submission and resumes remaining items',async()=>{
 const f=fixture({items:[player('High',{r:85},{transferFull:true}),other],pick:()=> 'points',points:()=>({confirmed:true})})
 assert.deepEqual(await f.run({count:0}),{...start(),points:1,club:2})
 assert.deepEqual(f.prompts[0].options,['club','quick','points'])
 assert.deepEqual(f.events,['club High','points club High','resume items','club manager'])
})
test('EA capacity rejection clears the pending mark once, rechecks and never retries the failed transfer',async()=>{
 const f=fixture({items:[dup('D',true)],pick:()=> 'quick',move:(_,a)=>{if(a==='transfer')throw fail('transferFull')}})
 assert.deepEqual(await f.run({count:0}),{...start(),quick:1,coins:200})
 assert.deepEqual(f.events,['transfer D','rejected','quick D'])
 assert.deepEqual(f.prompts[0].options,['quick','points'])
 assert.equal(f.pending(),null)
})
test('storage capacity rejection reroutes only the same card and checks the receipt before resuming',async()=>{
 let attempts=0
 const f=fixture({items:[dup('D')],pick:()=> 'points',points:()=>({confirmed:true}),
  move:()=>{if(++attempts===1)throw fail('storageFull')}})
 assert.deepEqual(await f.run({count:0}),{...start(),points:1,storage:1})
 assert.deepEqual(f.events,['storage D','rejected','points storage D','resume items','storage D'])
 assert.deepEqual(f.prompts[0].options,['points'])
 let n=0
 const g=fixture({items:[dup('D')],inspect:item=>++n===1?item:dup('E'),move:()=>{throw fail('storageFull')}})
 await assert.rejects(g.run(),/changed/)
 assert.deepEqual(g.events,['storage D','rejected'])
})
test('no resolution is offered for unsafe duplicates and no next pack opens',async()=>{
 for(const item of [dup('Keep',false,true),dup('Keep',true,true),{kind:'unknown',key:'pick',actions:[]}]){
  const f=fixture({packs:[pack('A',item),pack('B',other)]})
  await assert.rejects(f.run({count:2,protect:'keep'}),/storageFull|transferFull|manual/)
  assert.deepEqual(f.events,['open A'])
  assert.equal(f.prompts.length,0)
 }
})
test('uncertain movement or pack opening never clears the pending mark or retries',async()=>{
 const packA=pack('A',dup('D',true))
 for(const move of [()=>false,()=>({ok:false}),()=>1,()=>'true',()=>{throw Object.assign(fail('transferFull'),{uncertain:true})}]){
  const f=fixture({packs:[packA,packA],move,pick:()=> 'quick'})
  await assert.rejects(f.run({count:2}),/unclear|transferFull/)
  assert.deepEqual(f.events,['open A','transfer D'])
  assert.deepEqual(f.pending(),['transfer','D'])
  assert.equal(f.prompts.length,0)
 }
 const f=fixture({packs:[packA,packA],open:()=> 'packs'})
 await assert.rejects(f.run({count:2}),/unclear/)
 assert.deepEqual(f.pending(),['open','A'])
 assert.deepEqual(f.events,['open A'])
 const g=fixture({items:[player('Sell')],move:()=>false})
 await assert.rejects(g.run(sell),/unclear/)
 assert.deepEqual(g.pending(),['quick','Sell'])
 assert.ok(!g.reports.some(r=>r.stats.coins||r.stats.quick))
})
test('missing or conflicting point confirmation never advances to the next item or pack',async()=>{
 for(const result of [undefined,{confirmed:false},{confirmed:'false'},{confirmed:1}]){
  const f=fixture({packs:[pack('A',dup('D',false,true),other),pack('B',other)],pick:()=> 'points',points:()=>result})
  await assert.rejects(f.run({count:2}),/unclear/)
  assert.deepEqual(f.events,['open A','points storage D'])
 }
 for(const afterPoints of [()=>[],()=>[dup('Other')],()=>[dup('D',true)],()=>[dup('D'),dup('D')],()=>[player('D',{u:true})]]){
  const f=fixture({items:[dup('D',false,true)],pick:()=> 'points',points:()=>({confirmed:true}),afterPoints})
  await assert.rejects(f.run(),/back/)
  assert.deepEqual(f.events,['points storage D','resume items'])
 }
})
test('user stop before opening, in a prompt or after a receipt halts the next operation',async()=>{
 const packs=[pack('A',dup('D',true,true)),pack('B',other)]
 const f=fixture({packs,onMark:(_,stop)=>stop()})
 await assert.rejects(f.run({count:2}),/stopped/)
 assert.deepEqual(f.events,[])
 for(const pick of [()=>null,()=> 'transfer',(_,i,opts,stop)=>{stop();return 'quick'}]){
  const g=fixture({packs,pick})
  await assert.rejects(g.run({count:2}),/stopped/)
  assert.deepEqual(g.events,['open A'])
 }
 const h=fixture({items:[player('One'),other],packs,afterReceipt:(_,stop)=>stop()})
 await assert.rejects(h.run(),/stopped/)
 assert.deepEqual(h.events,['club One'])
})
test('unverified item identity or a stale screen prevents the next action',async()=>{
 const f=fixture({items:[player('A')],inspect:()=>player('B')})
 await assert.rejects(f.run(sell),/changed/)
 assert.deepEqual(f.events,[])
 const g=fixture({items:[player('A')],move:()=>true})
 await assert.rejects(g.run(sell),/unclear/)
 assert.deepEqual(g.events,['quick A'])
})
test('a boolean false from the guard stops before any irreversible click',async()=>{
 for(const batch of [{packs:[pack('A',other)]},{items:[player('Sell')]}]){
  const f=fixture({...batch,booleanGuard:true,onMark:(_,stop)=>stop()})
  await assert.rejects(f.run(sell),/stopped/)
  assert.deepEqual(f.events,[])
 }
})
test('stopping after club receipt blocks the point SBC; stopping after point receipt blocks resume',async()=>{
 const items=[player('Full',{r:84},{transferFull:true}),other]
 const f=fixture({items,pick:()=> 'points',afterReceipt:(_,stop)=>stop()})
 await assert.rejects(f.run(),/stopped/)
 assert.deepEqual(f.events,['club Full'])
 assert.deepEqual(f.reports.at(-1).stats,{...start(),club:1})
 for(const batch of [items,[dup('Full',false,true),other]]){
  const g=fixture({items:batch,pick:()=> 'points',points:(_,source,stop)=>{stop();return {confirmed:true}}})
  await assert.rejects(g.run(),/stopped/)
  assert.deepEqual(g.events,batch===items?['club Full','points club Full']:['points storage Full'])
  assert.equal(g.reports.at(-1).stats.points,1)
 }
})
