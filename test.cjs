// SPDX-License-Identifier: GPL-3.0-only
// Offline integration harness. No Chrome APIs or live cards.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {test}=require('node:test')
const R=require('./repeat.js')
const [bronze,silver]=R.daily,craft='Winter Wildcards Crafting Upgrade'
const data=JSON.parse(fs.readFileSync(__dirname+'/manifest.json'))
const code=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const ui=code('ui.js').replace(/\}\)\(\)\s*$/, 'return {tick25,batch30,daily30,loadDaily30,observeAction,checkTransfers12,busy:()=>busy,stop:()=>stop}})()')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
class El{
 constructor(text='',value=''){this.value=value;this.textContent=text;this.parentElement={};this.dataset={};this.options=[];this.style={}}
 append(...children){this.options.push(...children)}
 add(e){this.append(e)}
 prepend(e){this.options.unshift(e)}
 replaceChildren(...a){this.options=a}
 scrollIntoView(){}
 getClientRects(){return [1]}
 click(){if(!this.disabled)return this.onclick?.()}
}
async function studio(o={}){
 const inputs={},calls=[],exchanges=[],events={},club='TEST'
 const field=id=>inputs[id]??=new El()
 for(const [id,v] of Object.entries({n30:'3',times30:'count',cap:'83',bp:'200',sp:'400',gp:'800'}))field(id).value=v
 for(const id of ['active','follow','market'])field(id).checked=true
 const root={getElementById:field,querySelectorAll:()=>[]}
 const createElement=()=>{const e=new El();e.attachShadow=()=>root;return e}
 const document={createElement,body:new El(),getElementById:field,querySelector:s=>s.includes('icon-home')&&o.away?null:new El(),addEventListener:(t,f)=>events[t]=f,removeEventListener:()=>{}}
 const gen=(n,r)=>Array.from({length:n},(_,i)=>({a:'Card'+r+'-'+i,r,n:'1',c:'1',l:'1',pos:['ST'],u:true,special:false}))
 const cards=[...gen(o.b??10,60),...gen(o.s??10,70),...gen(o.g??26,76),...gen(2,88),...gen(2,75).map(q=>({...q,active:true}))]
 const store={studio:{club,pool:cards,inventoryVersion:4,auditedAt:Date.now(),hasActiveScan:true,moves12:o.pending?[{kind:'sbc',club,name:craft,keys:['?'],cards:[]}]:[]},['studio.daily30.'+club]:o.login??true}
 if(o.setup)o.setup(store.studio)
 const ctx=vm.createContext({document,Option:El,location:{protocol:'https:'},confirm:()=>true,setInterval:()=>{},setTimeout,console,structuredClone,
  navigator:{locks:{request:async(k,p,fn)=>fn(!o.locked)}},
  chrome:{runtime:{id:'test',onMessage:{addListener(){}},sendMessage:async()=>({error:'no DB in test'})},storage:{local:{get:async k=>({[k]:structuredClone(store[k])}),set:async v=>Object.assign(store,structuredClone(v))}}}})
 for(const file of data.content_scripts[0].js.filter(f=>f!=='ui.js'))vm.runInContext(code(file),ctx)
 const {Solver,Web}=vm.runInContext('({Solver,Web})',ctx)
 let current,owner=club
 function detect(name){
  const q=name===bronze?'Bronze':name===silver?'Silver':'Min. Gold',count=name===craft?7:1
  const d=Solver.parseChallenge(name,Array(count).fill('ST'),['Player Quality: '+q,'Number of Players in the Squad: '+count,...(o.rules||[])])
  d.fingerprint=name+(o.changed&&exchanges.length?'changed':'')
  return d
 }
 if(o.manual)current=detect(craft)
 const left={[bronze]:o.bl??3,[silver]:o.sl??3,[craft]:Infinity}
 Object.assign(Web,{clubName:()=>owner,pathContext:()=>null,detect:()=>current,title:()=>current?.name||'Home',
 ready:d=>d?.name===current?.name,capture:()=>o.filled?[{}]:[null],list30:async name=>{calls.push(name);current=null;return left[name]},
 enter30:async name=>current=detect(name),place:async(i,p)=>{if(o.switch)owner='other';if(o.stop)field('stop').onclick()},
 submitButton30:()=>true,exchange30:async(i,p,pool,owner,guard)=>{
  guard()
  assert.equal(store.studio.moves12.length,1)
  exchanges.push([current.name,...p.s.map(q=>q.a)])
  if(o.fail)throw Error('unknown')
  if(!o.stale)left[current.name]--
 },finish30:async()=>{current=null}})
 let packs
 const panel=vm.runInContext('PackPanel',ctx),mount=panel.mount
 panel.mount=env=>{packs=env;mount(env)}
 const api=await vm.runInContext(ui,ctx)
 async function wait(){
  for(let i=0;i<1500&&api.busy();i++)await pause(5)
  assert(!api.busy())
 }
 const login=async()=>{for(let i=0;i<6;i++){api.tick25();await pause(1)}await wait()}
 const manual=async(until=false)=>{field('times30').value=until?'until':'count';field('run30').onclick();await wait()}
 const solve=async()=>{
  field('pick').selectedOptions=[{disabled:false}]
  field('market').checked=false
  await field('solve').onclick()
  return field('plan').options.length
 }
 return {store,calls,exchanges,field,api,Web,Solver,login,manual,solve,packs,info:()=>field('info30').textContent}
}
test('pack arrivals are idempotent, and a point SBC debits only the confirmed existing club copy',async()=>{
 const {store,packs}=await studio()
 const count=store.studio.pool.length
 const player={a:'Test',r:81,n:'4',l:'7',c:'9',pos:['CB'],special:false,u:true}
 await packs.arrive(player)
 await packs.arrive({...player})
 assert.equal(store.studio.pool.length,count+1)
 const newCopy={...player,u:false}
 const old=packs.existing(newCopy,true)
 assert.equal(old.u,true)
 const m=await packs.hold(old,'Exact point SBC')
 assert.equal(store.studio.moves12[0].name,'Exact point SBC')
 assert.equal(store.studio.pool.length,count+1)
 assert.equal(packs.existing(newCopy,true),null)
 await packs.consume(m)
 assert.equal(store.studio.pool.length,count)
 assert.equal(store.studio.moves12.length,0)
 await packs.arrive(newCopy)
 assert.equal(store.studio.pool.length,count+1)
 assert.equal(packs.existing(newCopy,false).u,false)
})
test('pack inventory does not create a partial club, merge across tabs, or debit a different card',async()=>{
 const q={a:'New',r:82,n:'4',l:'7',c:'9',pos:['CB'],special:false,u:false}
 const empty=await studio({setup:s=>{delete s.pool}})
 await empty.packs.arrive(q)
 assert.equal(empty.store.studio.pool,undefined)
 assert.equal(empty.packs.existing(q,true),null)
 const {store,packs}=await studio()
 const before=structuredClone(store.studio.pool)
 assert.equal(packs.existing({...before[0],pos:['GK']},true),null)
 store.studio.date='Changed elsewhere'
 await assert.rejects(packs.arrive(q))
 assert.deepEqual(store.studio.pool,before)
})
test('team picker blocks an unresolved rule, shows separate counts, and clears a plan on switch',async()=>{
 const {Web,Solver,field,solve,exchanges}=await studio({setup:s=>{
  const build=(a,c,l,u=true)=>({a,c,l,n:'14',r:78,u,pos:['ST']})
  s.pool.push(build('M','10','13'),build('T','10','13',false),build('W','116017','2216'),build('N','13','13'))
 }})
 const choices=new Map()
 Web.detect=()=>{
  const d=Solver.parseChallenge('City',['ST','ST'],['Manchester City OR Newcastle Utd: Min. 2 Players','Number of Players in the Squad: 2'],new Map(),choices)
  d.fingerprint=JSON.stringify([...choices])
  return d
 }
 Web.ready=()=>true
 Web.chooseClub=(d,key,id)=>{choices.set(key,id);return true}
 const picker=()=>field('teamFields36').options[0].options[0]
 const change=id=>{const el=picker();el.value=id;el.onchange()}
 field('detect').onclick()
 assert.equal(field('teams36').hidden,false)
 assert.equal(field('solve').disabled,true)
 assert.deepEqual(picker().options.map(q=>q.value),['','10','116017'])
 assert.match(picker().options[1].textContent,/남자팀 · Premier League/)
 assert.match(picker().options[2].textContent,/여자팀 · Barclays WSL/)
 change('10')
 assert.equal(field('solve').disabled,false)
 assert.match(field('teamFields36').options.at(-1).textContent,/Manchester City 1\/2 · Newcastle Utd 1\/1/)
 assert.equal(await solve(),2,field('note').textContent)
 assert.deepEqual(field('plan').options.map(r=>r.options[1].textContent).sort(),['M','N'])
 assert.equal(picker().value,'10')
 change('116017')
 assert.equal(field('place').disabled,true)
 assert.equal(field('plan').options.length,0)
 assert.equal(await solve(),2,field('note').textContent)
 assert.deepEqual(field('plan').options.map(r=>r.options[1].textContent).sort(),['N','W'])
 change('')
 assert.equal(field('solve').disabled,true)
 assert.equal(field('place').disabled,true)
 assert.equal(exchanges.length,0)
})
test('completed count mismatch replaces the old inventory and enables Find squad and repeat without rescanning',async()=>{
 const {store,Web,field,manual,exchanges}=await studio({manual:true})
 const cards=store.studio.pool.filter(q=>q.r===76).slice(0,19).map(q=>({...q,a:'New '+q.a}))
 let scans=0
 Web.scan=async(log,protect,resume,history,report)=>{
  scans++
  report({club:'TEST',pages:[],count:19,total:30,missing:1,incomplete:0})
  log('수집 결과 · 웹앱 표시 30장 · 수집 19장 · 미확인 카드 제외')
  return cards
 }
 await field('scan').onclick()
 assert.deepEqual(store.studio.pool,cards)
 assert.equal(store.studio.dirty,'')
 assert.match(field('progress').textContent,/30장 · 수집 19장/)
 field('pick').selectedOptions=[{disabled:false}]
 field('market').checked=false
 await field('solve').onclick()
 assert.equal(field('plan').options.length,7,field('note').textContent)
 assert.equal(field('place').disabled,false)
 await manual()
 assert.equal(scans,1)
 assert.equal(exchanges.length,2)
 assert.equal(store.studio.pool.length,5)
 assert.ok(exchanges.flatMap(x=>x.slice(1)).every(a=>a.startsWith('New ')))
})
test('failed manual refresh leaves the previous inventory available without an automatic retry',async()=>{
 const {store,Web,field,solve}=await studio({manual:true})
 const before=structuredClone(store.studio.pool)
 let scans=0
 Web.scan=async log=>{scans++;log('다음 버튼 확인 중');throw Error('같은 화면 반복')}
 await field('scan').onclick()
 assert.deepEqual(store.studio.pool,before)
 assert.equal(field('progress').textContent,'같은 화면 반복')
 assert.equal(await solve(),7,field('note').textContent)
 assert.equal(scans,1)
})
test('full scan only for absent or empty inventory, including a zero-length saved array',async()=>{
 for(const empty of [undefined,[]]){
  let cards
  const a=await studio({manual:true,setup:s=>{cards=s.pool;s.pool=empty}})
  let scans=0
  a.Web.scan=async(log,protect,resume,history,report)=>{
   scans++
   report({club:'TEST',pages:[],count:cards.length,total:cards.length})
   log('수집 결과')
   return cards
  }
  assert.equal(await a.solve(),7,a.field('note').textContent)
  assert.equal(await a.solve(),7)
  assert.equal(scans,1)
 }
})
test('no automatic rebuild for old inventory, 20+ changes, old preference, failed scan or unverified arrival',async()=>{
 for(const dirty of ['', '카드 이동 식별 불가','갱신 미완료 · 수동 수집']){
  const a=await studio({manual:true,setup:s=>Object.assign(s,{dirty,changes:27,auditedAt:1,fields:{always:true}})})
  let scans=0
  a.Web.scan=async()=>{scans++;throw Error('unexpected full scan')}
  a.field('always').checked=true
  assert.equal(await a.solve(),7,a.field('note').textContent)
  assert.equal(scans,0)
 }
})
test('one saved protected player is not an empty inventory',async()=>{
 const a=await studio({manual:true,setup:s=>{s.pool=s.pool.slice(-1);s.changes=20}})
 let scans=0
 a.Web.scan=async()=>{scans++;throw Error('unexpected full scan')}
 assert.equal(await a.solve(),0)
 assert.equal(scans,0)
})
test('repeat and daily jobs keep using saved inventory across the old rescan threshold',async()=>{
 for(const manual of [true,false]){
  const a=await studio({manual,setup:s=>Object.assign(s,{changes:19,auditedAt:1,fields:{always:true}})})
  let scans=0
  a.Web.scan=async()=>{scans++;throw Error('unexpected full scan')}
  a.api.observeAction('Store all',{event:{kind:'add',unknown:true}})
  if(manual)await a.manual()
  else await a.login()
  assert.equal(a.exchanges.length,manual?3:6,a.info())
  assert.equal(scans,0)
  assert.equal(a.store.studio.pool.length,50-(manual?21:6))
 }
})
test('no automatic replacement or submission on club mismatch, missing protection, or unresolved removal',async()=>{
 for(const changed of [{club:'OTHER'},{hasActiveScan:false},{dirty:'클럽에서 나간 카드 확인 필요'},{dirty:'카드 식별 충돌'}]){
  const a=await studio({manual:true,setup:s=>Object.assign(s,changed)})
  let scans=0
  a.Web.scan=async()=>{scans++;throw Error('unexpected full scan')}
  assert.equal(await a.solve(),0)
  await a.manual()
  assert.equal(a.exchanges.length,0)
  assert.equal(scans,0)
 }
})
test('TOTW permission alone does not scan. A required, unknown special uses one filtered search, then cached results',async()=>{
 const rules=['Team of the Week Players: Min. 1']
 const special={a:'Special',r:77,n:'1',c:'1',l:'1',pos:['ST'],u:true,special:true}
 for(const required of [false,true]){
  const a=await studio({manual:true,rules:required?rules:[],setup:s=>s.pool.push(special)})
  const checks=[]
  a.Web.scan=async()=>{checks.push('full');throw Error('unexpected full scan')}
  a.Web.filteredRarity=async(kind,rows)=>{
   checks.push(kind)
   return rows.map(q=>({...q,totw:!!q.special}))
  }
  if(required){
   assert.equal(await a.solve(),0)
   assert.deepEqual(checks,[])
  }
  a.field('totw').checked=true
  assert.equal(await a.solve(),7,a.field('note').textContent)
  assert.equal(await a.solve(),7,a.field('note').textContent)
  assert.deepEqual(checks,required?['totw']:[])
  assert.equal(a.store.studio.pool.length,51)
  if(required)assert.equal(a.store.studio.pool.at(-1).totw,true)
 }
})
test('a confirmed negative TOTW result is reused but a failed lookup is retryable',async()=>{
 const a=await studio({manual:true,rules:['TOTW: Min. 1'],setup:s=>{s.pool[20].special=true}})
 let calls=0
 a.field('totw').checked=true
 a.Web.filteredRarity=async(kind,rows)=>{
  if(++calls===1)throw Error('interrupted')
  return rows.map(q=>({...q,totw:false}))
 }
 for(let i=0;i<3;i++)assert.equal(await a.solve(),0)
 assert.equal(calls,2)
 assert.equal(a.store.studio.pool.length,50)
})
test('recent arrivals are manual, additive, idempotent and preserve trade settings and trusted data',async()=>{
 const a=await studio({manual:true,setup:s=>Object.assign(s.pool[20],{rare:true,bioLabel:'Rare',totw:false,active:true})})
 const before=structuredClone(a.store.studio.pool)
 const card=(name,props)=>({...before[21],a:name,u:false,active:false,...props})
 const bought=card('Bought'),protectedCard=card('Protected',{active:true})
 const calls=[]
 a.Web.scan=async()=>{calls.push('full');throw Error('unexpected full scan')}
 a.Web.recentCards=async(club,log,protect)=>{
  calls.push([club,protect])
  return [bought,protectedCard,card(before[20].a),card('Loan',{loan:true}),card('Evo',{evo:'progress'}),
   card('Partial',{incomplete:true}),card('Duplicate'),card('Duplicate',{u:true}),card('Variant'),card('Variant',{loan:true})]
 }
 a.api.observeAction('Send to club',{event:{kind:'add',unknown:true}})
 assert.equal(await a.solve(),7)
 assert.equal(calls.length,0)
 await a.field('arrivals35').onclick()
 assert.deepEqual(calls,[['TEST',true]])
 assert.deepEqual(a.store.studio.pool,[...before,bought,protectedCard].sort((a,b)=>a.r-b.r),a.field('note').textContent)
 assert.match(a.field('note').textContent,/거래 가능/)
 assert(!a.field('trade').checked)
 assert.equal(a.field('place').disabled,true)
 const synced=structuredClone(a.store.studio)
 await a.field('arrivals35').onclick()
 assert.deepEqual(a.store.studio,synced)
 assert.equal(a.exchanges.length,0)
})
test('recent arrivals only settle confirmed add rows and preserve all conflicting holds',async()=>{
 const card=a=>({a,r:79,n:'1',l:'1',c:'1',pos:['ST'],u:false,active:false,special:false})
 const move=(kind,...cards)=>({kind,club:'TEST',name:kind,cards,keys:cards.map(q=>q.a+'|79|1|1|1|0:')})
 const [yes,missing,held,dup,changed]=['Yes','Absent','Held','Two adds','Trade changed'].map(card)
 const rest=[move('sbc',held),move('add',dup),move('add',dup,changed)]
 const a=await studio({setup:s=>s.moves12=[move('add',yes,missing,held),...rest]})
 a.Web.recentCards=async()=>[yes,held,dup,{...changed,u:true}]
 await a.field('arrivals35').onclick()
 assert.deepEqual(a.store.studio.pool.filter(q=>q.r===79),[yes],a.field('note').textContent)
 assert.deepEqual(a.store.studio.moves12,[move('add',missing,held),...rest])
 a.Web.recentCards=async()=>[missing,held,dup]
 await a.field('arrivals35').onclick()
 assert.deepEqual(a.store.studio.moves12,[move('add',held),...rest])
})
test('recent arrivals refuse stale, interrupted, dirty or checkpointed inventories and concurrent clicks',async()=>{
 for(const reason of ['dirty','checkpoint','stale','changed account','cancel','error','unknown hold','busy']){
  const a=await studio({setup:s=>{
   if(reason==='dirty')s.dirty='카드 식별 충돌'
   if(reason==='unknown hold')s.moves12=[{club:'TEST',name:craft,kind:'sbc',keys:[],cards:[]}]
  }})
  const before=structuredClone(a.store.studio)
  const click=()=>a.field('arrivals35').onclick()
  let calls=0
  if(reason==='checkpoint')a.Web.pending=()=>3
  a.Web.recentCards=async()=>{
   calls++
   if(reason==='changed account')a.Web.clubName=()=> 'another'
   if(reason==='cancel')a.field('stop').onclick()
   if(reason==='error')throw Error('failed')
   if(reason==='stale')a.store.studio.pool.pop()
   if(reason==='busy')await click()
   return [{...before.pool[0],a:'New player',active:false}]
  }
  await click()
  assert.equal(calls,['dirty','checkpoint'].includes(reason)?0:1,reason)
  if(reason==='stale')before.pool.pop()
  if(reason==='busy')assert.equal(a.store.studio.pool.length,51)
  else assert.deepEqual(a.store.studio,before,reason)
 }
})
test('a confirmed special from a pack can be checked without rebuilding the inventory',async()=>{
 const a=await studio({manual:true,rules:['TOTW: Min. 1'],setup:s=>s.pool.forEach(q=>q.totw=false)})
 const checks=[]
 a.Web.scan=async()=>{checks.push('full');throw Error('unexpected full scan')}
 a.Web.filteredRarity=async(kind,rows)=>{
  checks.push(kind)
  return rows.map(q=>({...q,totw:q.a==='New special'}))
 }
 a.field('totw').checked=true
 assert.equal(await a.solve(),0)
 const q={...a.store.studio.pool[20],a:'New special',special:true,totw:undefined}
 a.Web.moved12=()=>true
 a.api.observeAction('Store all',{event:{kind:'add',screen:'New Items',cards:[q]}})
 assert.equal(a.store.studio.pool.length,50)
 a.api.checkTransfers12()
 await pause(270)
 a.api.checkTransfers12()
 assert.equal(a.store.studio.pool.length,51)
 assert.equal(await a.solve(),7,a.field('note').textContent)
 assert.deepEqual(checks,['totw'])
})
test('a completed scan does not retry a submission with an unknown outcome',async()=>{
 const {store,Web,field,manual,exchanges}=await studio({manual:true,fail:true})
 await manual()
 assert.equal(exchanges.length,1)
 Web.scan=async(log,protect,resume,history,report)=>{
  const cards=store.studio.pool.filter(q=>q.a!==exchanges[0][1])
  report({club:'TEST',pages:[],count:cards.length,total:cards.length+1})
  log('수집 결과')
  return cards
 }
 await field('scan').onclick()
 assert.equal(store.studio.moves12.length,1)
 await manual()
 assert.equal(exchanges.length,1)
})
test('manifest scripts load, exact Repeatable label and fail-closed limits',()=>{
 assert.equal(data.version,'0.3.7')
 assert.deepEqual(R.daily,['Daily Bronze Upgrade','Daily Silver Upgrade'])
 assert.equal(R.remaining('Repeatable: 0',true),0)
 assert.equal(R.remaining('Repeatable: 2'),2)
 assert.equal(R.remaining('Repeatable'),Infinity)
 for(const label of ['Non-Repeatable','Repeatable: -1','1/1 SBCs','Repeatable: ?'])assert.equal(R.remaining(label),null)
 for(const n of [0,-1,1.2,NaN])assert.throws(()=>R.quota(craft,3,n))
 assert.throws(()=>R.quota(bronze,Infinity,3))
 assert.throws(()=>R.quota(bronze,4,3))
})
test('login 3 + 3, no duplicates, single session',async()=>{
 const a=await studio();await a.login();await a.login()
 assert.deepEqual(a.exchanges.map(x=>x[0]),[bronze,bronze,bronze,silver,silver,silver],a.info())
 assert.equal(new Set(a.exchanges.map(x=>x[1])).size,6)
 assert.equal(a.store.studio.moves12.length,0)
})
test('partially completed and completed upgrades',async()=>{
 for(const [bl,sl] of [[0,0],[1,2],[0,3],[2,0]]){
  const a=await studio({bl,sl});await a.login()
  assert.equal(a.exchanges.length,bl+sl,a.info())
 }
})
test('login off, non-home, pending, other tab, existing cards',async()=>{
 for(const opts of [{login:false},{away:true},{pending:true},{locked:true},{filled:true}]){
  const a=await studio(opts);await a.login();assert.equal(a.exchanges.length,0,a.info())
 }
})
test('reserve five of each, still try silver after bronze shortage',async()=>{
 const a=await studio({b:5,s:6});await a.login()
 assert.equal(a.exchanges.length,1,a.info());assert.equal(a.exchanges[0][0],silver)
})
test('general x3, seven players each, no duplicates, cap and active protection',async()=>{
 const a=await studio({manual:true});await a.manual()
 assert.equal(a.exchanges.length,3,a.info())
 const used=a.exchanges.flatMap(x=>x.slice(1))
 assert.equal(new Set(used).size,21);assert(used.every(x=>x.startsWith('Card76')))
})
test('general until reserve, 20 usable gold with 5 held back',async()=>{
 const a=await studio({manual:true,g:20});await a.manual(true)
 assert.equal(a.exchanges.length,2,a.info())
})
test('unknown exchange persisted once with no deduction or retry',async()=>{
 const a=await studio({fail:true}),n=a.store.studio.pool.length;await a.login()
 assert.equal(a.exchanges.length,1,a.info());assert.equal(a.store.studio.moves12.length,1);assert.equal(a.store.studio.pool.length,n)
})
test('changed conditions and stale allowance stop second submission',async()=>{
 for(const opts of [{changed:true},{stale:true}]){
  const a=await studio(opts);await a.login();assert.equal(a.exchanges.length,1,a.info())
 }
})
test('user stop and account switch before submission',async()=>{
 for(const opts of [{switch:true},{stop:true}]){
  const a=await studio(opts);await a.login();assert.equal(a.exchanges.length,0)
 }
})

function fixture(){
 const els=(innerText='',children={})=>({innerText,children,className:'',getClientRects:()=>[1],closest:()=>null,
  classList:{contains:()=>false},querySelectorAll:sel=>children[sel]||[],querySelector:sel=>children[sel]?.[0]||null,
  getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),dispatchEvent:e=>{if(e.type==='click')events.push(innerText)}})
 const events=[],nodes={},body=els('Est. Nov 2020\nTEST\n'+bronze),document=els('',nodes);document.body=body
 const ctx=vm.createContext({document,location:{pathname:'/ultimate-team/web-app/'},window:{},MouseEvent:class{constructor(type){this.type=type}},
  getComputedStyle:()=>({visibility:'visible'}),setTimeout:fn=>setImmediate(fn)})
 for(const file of ['data.js','reference.js','directory.js','solver.js','repeat.js','web.js'])
  vm.runInContext(code(file).replace('return {list30,','return {tile30,confirm30,reward30,init:p=>placement=p,list30,'),ctx)
 const {Web,SBCData}=vm.runInContext('({Web,SBCData})',ctx)
 const q={a:'Example',r:59,n:'3',l:'2',c:'1',u:true,pos:['ST']},p={s:[q]},rating=els('59')
 const images=['flags/3','leagues/2','clubs/1'].map(x=>({src:'a/'+x+'.png'}))
 const slot=els('',{'.rating':[rating],'.label':[els('ST')],'.name':[els('Example')],img:images})
 nodes['.ut-squad-slot-view']=[slot,...Array.from({length:10},()=>({...slot,classList:{contains:s=>s==='locked'}}))]
 nodes['h1.title']=[els(bronze)]
 nodes['.sbc-requirements-checklist li']=[els('Player Quality: Exactly Bronze'),els('Number of Players in the Squad: 1')]
 nodes['button']=[els('Work Area')]
 nodes['button.actionTab']=[els('Submit')]
 const d=Web.detect(),i=SBCData.sets.push(d)-1
 Web.init({title:bronze,club:'TEST',cards:p.s,nodes:[rating]})
 return {els,Web,events,nodes,q,p,d,i,rating,body}
}
test('visible team badges distinguish two clubs of the same name and change the challenge fingerprint',()=>{
 const {els,Web,nodes}=fixture()
 const rule=els('Arsenal: Min. 1 Player',{img:[]})
 nodes['.sbc-requirements-checklist li']=[rule,els('Number of Players in the Squad: 1')]
 assert.match(Web.detect().errors[0],/동명 구단/)
 const badge=els('');rule.children.img.push(badge)
 badge.src='/clubs/dark/116009.png'
 const first=Web.detect()
 assert.equal(first.rules[0].values[0],'116009')
 badge.src='/clubs/dark/1.png'
 const second=Web.detect()
 assert.equal(second.rules[0].values[0],'1')
 assert.notEqual(first.fingerprint,second.fingerprint)
})
test('real Web.detect binds choices to the account, SBC, layout, rules and evidence',()=>{
 const {els,Web,nodes,body}=fixture()
 const first=els('Manchester City OR Newcastle Utd: Min. 2 Players',{img:[]})
 const lines=[first,els('England: Min. 3 Players'),els('Players from the same Club: Max 4'),
  els('Leagues in Squad: Min. 2'),els('Team Rating: Min. 76'),els('Total Chemistry: Min. 26'),
  els('Number of Players in the Squad: 11')]
 const title=els('Manchester City - Newcastle United')
 const labels='GK RB CB CB LB RM CM CM LM ST ST'.split(' ').map(p=>els(p))
 nodes['.ut-squad-slot-view']=labels.map(p=>els('',{'.label':[p]}))
 nodes['h1.title']=[title]
 nodes['.sbc-requirements-checklist li']=[...lines,...lines]
 const before=Web.detect(),key='manchester city'
 assert.equal(before.errors.length,1)
 assert.equal(Web.chooseClub(before,key,'13'),false)
 assert.equal(Web.chooseClub(before,key,'10'),true)
 const men=Web.detect()
 assert.equal(men.errors.length,0)
 assert.equal(men.rules[0].values.join(','),'10,13')
 assert.notEqual(before.fingerprint,men.fingerprint)
 assert.equal(Web.chooseClub(before,key,'116017'),false)
 assert.equal(Web.detect().fingerprint,men.fingerprint)
 for(const [el,value] of [[body,'Est. Nov 2020\nOTHER'],[title,'Another SBC'],[labels[8],'LW'],[lines[1],'England: Min. 4 Players']]){
  const old=el.innerText
  el.innerText=value
  assert.equal(Web.detect().clubChoices[0].selected,'')
  assert.equal(Web.chooseClub(men,key,'116017'),false)
  el.innerText=old
 }
 const badge=els()
 badge.src='/clubs/dark/116017.png'
 first.children.img.push(badge)
 assert.equal(Web.detect().rules[0].values.join(','),'116017,13')
 assert.equal(Web.detect().clubChoices.length,0)
 first.children.img.pop()
 assert.equal(Web.chooseClub(men,key,'116017'),true)
 const women=Web.detect()
 assert.notEqual(women.fingerprint,men.fingerprint)
 assert.equal(women.rules[0].values.join(','),'116017,13')
 assert.equal(Web.chooseClub(women,key,''),true)
 assert.equal(Web.detect().fingerprint,before.fingerprint)
})
test('visible EA tiles distinguish repeats, cooldown, non-repeatable and ambiguous names',()=>{
 const {els,Web,nodes}=fixture()
 const label=els('Repeatable: 2'),tile=els(bronze+'\n0/1 SBCs\nRepeatable: 2',{'.tileHeader h1,h1.tileTitle':[els(bronze)],'.sbc-status-container .repeat':[label]})
 nodes['.ut-sbc-set-tile-view']=[tile]
 assert.equal(Web.tile30(bronze).left,2)
 assert.equal(Web.tile30(silver),null)
 label.innerText='Non-Repeatable';assert.equal(Web.tile30(bronze).left,null)
 tile.closest=()=>tile;assert.equal(Web.tile30(bronze).left,0)
 nodes['.ut-sbc-set-tile-view'].push(tile);assert.throws(()=>Web.tile30(bronze))
})
test('distinguish unreadable pack arrivals from unknown outgoing cards',()=>{
 const {Web,nodes,els}=fixture()
 nodes['h1.title']=[els('Pack Results')]
 nodes['li.listFUTItem']=[els('',{'.player.item':[els('')]})]
 const pack=Web.transferRows('Send All to Club')
 assert.ok(pack.unknown)
 assert.equal(pack.kind,'add')
 nodes['h1.title']=[els('My Club Players')]
 const out=Web.transferRows('Quick Sell')
 assert.ok(out.unknown)
 assert.equal(out.kind,'remove')
})
function transfersFixture(screen){
 const {Web,nodes,els,body}=fixture()
 const title=els(screen)
 nodes['h1.title']=[title]
 const listing=(name,selected=false)=>{
  const player=els(name)
  player.className='player item common'
  const row=els(name,{'.player.item':[player],'.name':[els(name)],'.rating':[els('78')],
   '.position,.otherPositions':[els('CM')],img:['flags/3','leagues/2','clubs/1'].map(x=>({src:'a/'+x+'.png'}))})
  row.classList.contains=s=>s==='selected'&&selected
  return row
 }
 const selected=listing('Bought',true),duplicate=listing('Bought'),other=listing('Other')
 nodes['li.listFUTItem']=[selected,duplicate,other]
 const track=event=>({screen:event.screen,latest:true,oldReceipt:event.oldReceipt,
  m:{kind:event.kind,time:Date.now(),keys:event.cards.map(Web.cardKey)}})
 return {Web,nodes,els,body,title,listing,selected,duplicate,other,track}
}
test('market purchases, bids and transfer sales are not sends to the club',()=>{
 for(const screen of ['Search Results','Transfer Targets','Item Purchased','Purchase Successful']){
  const {Web}=transfersFixture(screen)
  for(const label of ['Buy Now','Confirm','Bid','Make Bid','Watch','Won','Purchase Successful'])
   assert.equal(Web.transferRows(label),null,label)
  for(const label of ['Quick Sell','List on Transfer Market','Send to Transfer List','Send to SBC Storage'])
   assert(Web.transferRows(label).ignore,label)
  for(const label of ['Send All','Send All to Club','Store All','Send Items','Move Remaining Items to Club'])
   assert(Web.transferRows(label).unknown,label)
 }
})
test('market sends use the selected or directly clicked row and reject ambiguous or unreadable listings',()=>{
 for(const screen of ['Search Results','Transfer Targets','Items Won']){
  const {Web,nodes,els,listing,other}=transfersFixture(screen)
  const send=button=>Web.transferRows('Send to My Club',button)
  const event=send()
  assert.equal(event.kind,'add')
  assert.equal(event.screen,screen)
  assert.equal(event.cards.length,1)
  assert.equal(event.cards[0].a,'Bought')
  assert.equal(event.cards[0].u,false)
  assert.equal(Web.cardKey(event.cards[0]),'Bought|78|3|2|1|0:')
  nodes['li.listFUTItem'].push(listing('Another',true))
  assert(send().unknown)
  const button=els('Send to My Club')
  button.closest=s=>s==='li.listFUTItem'?other:null
  assert.equal(send(button).cards[0].a,'Other')
  nodes['li.listFUTItem']=[other]
  assert(send().unknown)
  const bad=listing('Partial',true)
  nodes['li.listFUTItem']=[bad]
  bad.children.img=[]
  assert(send().unknown)
  const loan=listing('Loan',true)
  loan.children['.player.item'][0].className+=' loan'
  nodes['li.listFUTItem']=[loan]
  assert(send().unknown)
 }
})
test('market purchase dialog takes priority over background auctions and needs exactly one player',()=>{
 const {Web,nodes,els,listing}=transfersFixture('Search Results')
 const button=els('Send to Club'),dialog=listing('Dialog player')
 dialog.contains=b=>b===button
 nodes['[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog']=[dialog]
 const send=()=>Web.transferRows('Send to Club',button)
 assert.equal(send().cards[0].a,'Dialog player')
 dialog.children['.player.item'].push(els('Second'))
 assert(send().unknown)
 dialog.children['.player.item']=[]
 assert(send().unknown)
})
test('market confirmation needs a fresh club receipt, even with identical auctions or disappearing rows',()=>{
 for(const screen of ['Search Results','Transfer Targets']){
  const {Web,body,nodes,track,duplicate,title}=transfersFixture(screen)
  const success='Item has been sent to your Club.'
  body.innerText=screen+'\n'+success
  const event=Web.transferRows('Send to Club'),t=track(event)
  assert.equal(event.oldReceipt,success)
  assert.equal(Web.moved12(t),false)
  nodes['li.listFUTItem']=[duplicate]
  assert.equal(Web.moved12(t),false)
  body.innerText='Item Purchased\nPurchase Successful\nYou have no unassigned items'
  nodes['li.listFUTItem']=[]
  assert.equal(Web.moved12(t),false)
  body.innerText='Item sold\nItem sent to Transfer List'
  assert.equal(Web.moved12(t),false)
  nodes['li.listFUTItem']=[duplicate]
  body.innerText=success
  assert.equal(Web.moved12(t),true)
  title.innerText='Transfer List'
  body.innerText='Player successfully moved to My Club!'
  assert.equal(Web.moved12(t),true)
  t.latest=false
  assert.equal(Web.moved12(t),false)
  t.latest=true;t.m.time-=11000
  assert.equal(Web.moved12(t),false)
  body.innerText='Failed to send item to club.'
  assert.equal(Web.moved12(t),'failed')
 }
})
test('ambiguous sale in My Club Players cannot be treated as a confirmed outgoing card',()=>{
 const {Web,nodes,body,track,listing,duplicate,other}=transfersFixture('My Club Players')
 const t=track(Web.transferRows('List on Transfer Market'))
 assert.equal(t.m.kind,'remove')
 nodes['li.listFUTItem'].push(listing('Another',true))
 assert(Web.transferRows('Quick Sell').unknown)
 body.innerText='Item listed'
 nodes['li.listFUTItem']=[duplicate]
 assert.equal(Web.moved12(t),false)
 nodes['li.listFUTItem']=[other]
 body.innerText='Item Purchased'
 assert.equal(Web.moved12(t),false)
 body.innerText='Item listed'
 assert.equal(Web.moved12(t),true)
})
test('final submit rejects changed player, wrong club and duplicate submit buttons',()=>{
 const {Web,nodes,q,p,i,rating}=fixture()
 const button=()=>Web.submitButton30(i,p,[q],'TEST')
 assert.equal(button().innerText,'Submit')
 assert.throws(()=>Web.submitButton30(i,p,[q],'OTHER'))
 rating.innerText='60';assert.throws(button);rating.innerText='59'
 nodes['button.actionTab'].push(button());assert.throws(button)
})
test('only scoped squad confirmation, never an active-squad warning or unrelated prompt',()=>{
 const {Web,els,nodes,q,p,d,events}=fixture()
 const b=els('Confirm'),cancel=els('Cancel'),box=els('Confirm',{button:[b,cancel]})
 b.parentElement={parentElement:box}
 nodes.button.push(b)
 const confirm=()=>Web.confirm30(d,p,[q],'TEST')
 assert(!confirm())
 box.innerText='Submit this squad? You have a player in your active squad.';assert(!confirm())
 box.innerText='Submit 7 players?';assert(!confirm())
 box.innerText='Are you sure you want to submit this squad?';assert(confirm())
 assert.deepEqual(events,['Confirm'])
})
test('submission and named receipt claim exactly once without opening a pack',async()=>{
 const {Web,els,nodes,q,p,i,events}=fixture()
 const reward=els('Claim Rewards'),box=els(silver+'\nClaim Rewards')
 reward.parentElement=box
 nodes.button.push(reward,els('Open Pack'))
 assert.equal(Web.reward30(bronze),null)
 const evidence=()=>{if(events.includes('Submit'))box.innerText=bronze+'\nClaim Rewards';return {}}
 reward.dispatchEvent=e=>{if(e.type==='click'){events.push(reward.innerText);nodes.button=nodes.button.filter(x=>x!==reward)}}
 await Web.exchange30(i,p,[q],'TEST',()=>{},evidence)
 await Web.finish30(bronze,()=>{})
 assert.deepEqual(events,['Submit','Claim Rewards'])
})

