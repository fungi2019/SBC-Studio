// SPDX-License-Identifier: GPL-3.0-only
// Offline integration harness. No Chrome APIs or live cards.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {test}=require('node:test')
const R=require('./repeat.js')
const [bronze,silver]=R.daily,craft='Winter Wildcards Crafting Upgrade'
const data=JSON.parse(fs.readFileSync(__dirname+'/manifest.json'))
const code=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const ui=code('ui.js').replace(/\}\)\(\)\s*$/, 'return {host,pointPicker41,checkPoints41,position40,needsRarity,observeBio40,manualPool40,recognize,tick25,batch30,daily30,loadDaily30,observeAction,checkTransfers12,busy:()=>busy,stop:()=>stop}})()')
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
 for(const [id,v] of Object.entries({n30:'3',times30:'count',cap:code('ui.js').match(/id="cap"[^>]*value="(\d+)"/)[1],bp:'200',sp:'400',gp:'800'}))field(id).value=v
 for(const id of ['active','follow','market'])field(id).checked=true
 const cap=field('cap')
 Object.assign(cap,{id:'cap',defaultValue:cap.value,type:'number'})
 const trade=Object.assign(field('trade'),{id:'trade',type:'checkbox',defaultChecked:false})
 const settings=[cap,trade]
 if(o.settings){
  for(const id of ['market','totw','active','icons40','heroes40','verify27']){
   settings.push(Object.assign(field(id),{id,type:'checkbox',defaultChecked:!['totw','verify27'].includes(id)}))
  }
  for(const id of ['bp','sp','gp','extra','protect']){
   settings.push(Object.assign(field(id),{id,type:['extra','protect'].includes(id)?'textarea':'number',defaultValue:field(id).value}))
  }
 }
 const root={getElementById:field,querySelectorAll:s=>(o.layout||o.settings)&&s.startsWith('input:not(')?settings:[]}
 let reads=0
 const layoutReads=()=>reads
 const createElement=()=>{const e=new El();e.attachShadow=()=>root;return e}
 const document={createElement,body:new El(),getElementById:field,querySelector:s=>s.includes('icon-home')&&o.away?null:new El(),addEventListener:(t,f)=>events[t]=f,removeEventListener:()=>{}}
 document.querySelectorAll=()=>[]
 const gen=(n,r)=>Array.from({length:n},(_,i)=>({a:'Card'+r+'-'+i,r,n:'1',c:'1',l:'1',pos:['ST'],u:true,special:false}))
 const cards=[...gen(o.b??10,60),...gen(o.s??10,70),...gen(o.g??26,76),...gen(2,88),...gen(2,75).map(q=>({...q,active:true}))]
 const store=o.sharedStore??{studio:{club,pool:cards,inventoryVersion:4,auditedAt:Date.now(),hasActiveScan:true,moves12:o.pending?[{kind:'sbc',club,name:craft,keys:['?'],cards:[]}]:[]},['studio.daily30.'+club]:o.login??true}
 if(o.setup)o.setup(store.studio)
 if(o.fields)store['studio.fields41']=o.fields
 const ctx=vm.createContext({document,Option:El,location:{protocol:'https:'},confirm:()=>true,setInterval:()=>{},setTimeout,console,structuredClone,
  navigator:{locks:{request:async(k,p,fn)=>fn(!o.locked)}},
  chrome:{runtime:{id:'test',onMessage:{addListener(){}},sendMessage:async()=>({error:'no DB in test'})},storage:{local:{get:async k=>Object.fromEntries((Array.isArray(k)?k:[k]).map(id=>[id,structuredClone(store[id])])),set:async v=>Object.assign(store,structuredClone(v))}}}})
 if(o.layout){
  ctx.window={innerWidth:1201,innerHeight:766,addEventListener(){}}
  const previous=document.querySelector
  document.querySelector=s=>{
   if(!s.includes('layout-right')&&!s.includes('squad-pitch')&&!s.includes('layout-left'))return previous(s)
   return {getBoundingClientRect(){reads++;return s.includes('layout-right')?{left:851,width:350}:{left:96,width:755,top:176,height:590}}}
  }
 }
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
 return {ctx,events,layoutReads,store,calls,exchanges,field,api,Web,Solver,login,manual,solve,packs,info:()=>field('info30').textContent}
}
test('active squad subtotal uses existing 0.4.3 club flags on load and never substitutes an unscanned total',async()=>{
 for(const hasActiveScan of [true,false]){
  const {field,store}=await studio({manual:true,fields:{active:false},setup:s=>{
   s.hasActiveScan=hasActiveScan
   s.pool=[{...s.pool[0],r:86,special:true,bioLabel:'Winter Wildcards',bioScore:4100,active:hasActiveScan},
    {...s.pool[1],r:85,special:true,bioLabel:'Hero',bioScore:1500,active:false}]
  }})
  await pause(0)
  const panel=field('scores43')
  panel.open=true;panel.ontoggle()
  const rows=field('scoreClub43').options
  assert.equal(rows[0].options[2].textContent,'5,600')
  assert.equal(rows[1].options[2].textContent,hasActiveScan?'1,500':'—')
  assert.equal(rows[1].options[1].textContent,hasActiveScan?'1 card':'')
  assert.equal(store.studio.pool.length,2)
 }
})
test('the live panel exposes a separate price link, stoppable score actions and sibling Help',async()=>{
 const a=await studio({manual:true})
 const {ScoreTransfer43,ScoreScan43}=vm.runInContext('({ScoreTransfer43,ScoreScan43})',a.ctx)
 const raw=code('ui.js').split('root.innerHTML=')[1].split('</main>')[0]
 const stack=[],parent={}
 for(const m of raw.matchAll(/<(\/?)details\b([^>]*)>/g)){
  if(m[1]){assert.ok(stack.length);stack.pop();continue}
  const id=/id="([^"]+)"/.exec(m[2])?.[1]||'-'
  parent[id]=stack.at(-1)??'main';stack.push(id)
 }
 assert.equal(stack.length,0)
 for(const id of ['scores43','settings40','tools40','help43'])assert.equal(parent[id],'main',id)
 for(const id of ['history12','shelf25','marketBox27'])assert.equal(parent[id],'tools40',id)
 a.Web.title=()=> 'Transfer List'
 ScoreTransfer43.selectedPlayer=()=>({a:'Shaw',r:90})
 a.api.tick25()
 assert.equal(a.field('price43').options[1].href,'https://www.futbin.com/27/players?player_rating=90-90')
 const box=a.field('scores43')
 box.open=true;box.ontoggle()
 let called=false
 const before=structuredClone(a.store.studio)
 ScoreScan43.read=async({guard})=>{
  called=true
  assert.equal(a.api.busy(),true)
  assert.equal(a.field('halt13').hidden,false)
  assert.equal(guard(),true)
  a.field('halt13').click()
  assert.equal(guard(),false)
  return {rows:[],name:'Unfinished'}
 }
 await a.field('readClub43').click()
 assert.equal(called,true)
 assert.equal(a.field('halt13').hidden,true)
 assert.match(a.field('scoreMsg43').textContent,/Stopped/)
 assert.equal(a.store['studio.score43.club.TEST'],undefined)
 ScoreTransfer43.read=async()=>({rows:[{a:'Shaw',r:90,special:false,points:14000,status:'available'}]})
 await a.field('readTransfer43').click()
 assert.equal(a.store['studio.score43.list.TEST'].stats.total.points,14000)
 assert.deepEqual(a.store.studio,before)
 assert.equal(a.exchanges.length,0)
})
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
 const {Web,Solver,field,solve,exchanges,api}=await studio({setup:s=>{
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
 api.recognize();api.recognize()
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
 assert.equal(data.version,'0.4.4')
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
test('first-seen FUT Champions learned from Player Bio is protected, manual opt-in cannot reach repeats',async()=>{
 const {store,api,Web,field,solve,manual,exchanges}=await studio({g:6,b:0,s:0,manual:true,setup:s=>{
  s.pool=[...s.pool.filter(q=>!q.active&&q.r===76),{a:'Fujino',r:85,n:'163',l:'2216',c:'116017',pos:['CAM'],special:true,u:true}]
 }})
 field('cap').value='85'
 Web.bio=pool=>({q:pool.find(q=>q.a==='Fujino'),fp:'fixture',label:'FUT Champions',points:2625,edition:{kind:'promo',key:'promo:fut-champions',label:'FUT Champions'}})
 await api.observeBio40('My Club Players')
 assert.equal(store.studio.protection40,undefined)
 await api.observeBio40('My Club Players')
 const player=store.studio.pool.find(q=>q.a==='Fujino')
 assert.equal(player.bioScore,2625)
 assert.equal(player.totw,false)
 assert.deepEqual(store.studio.protection40.fresh,['promo:fut-champions'])
 const field40=()=>field('promos40').options.find(l=>l.options[0].dataset.policy==='promo:fut-champions').options[0]
 const group=field40()
 assert.equal(group.checked,true)
 assert.equal(api.manualPool40({dynamic:true,chem:0}).at(-1).manualSpecial,undefined)
 group.checked=false;group.onchange()
 assert.equal(api.manualPool40({dynamic:true,chem:0}).at(-1).manualSpecial,true)
 assert.equal(api.manualPool40({dynamic:true,chem:1}).at(-1).manualSpecial,undefined)
 assert.equal(api.manualPool40({dynamic:true,chem:0,score:2000}).at(-1).manualSpecial,undefined)
 assert.equal(store.studio.pool.at(-1).manualSpecial,undefined)
 await manual()
 assert.equal(exchanges.length,0)
})
test('automation ignores a stale bio after the selected card changes or a different club becomes active',async()=>{
 const {Web,api,store}=await studio({setup:s=>{s.pool[0].special=true}})
 const before=structuredClone(store.studio)
 let label='FUT Champions'
 Web.bio=pool=>({q:pool[0],label,points:2625,edition:{kind:'promo',key:'promo:fc',label}})
 await api.observeBio40('My Club Players')
 label='Winter Wildcards'
 await api.observeBio40('My Club Players')
 Web.clubName=()=>'Other'
 await api.observeBio40('My Club Players')
 assert.deepEqual(store.studio,before)
})
test('new promo protection and selection persist per club, manual change invalidates plan',async()=>{
 const {store,Web,api,field,solve,manual,exchanges}=await studio({g:0,s:0,b:0,manual:true})
 const promo=(a,label='FUT Champions')=>({a,r:85,n:'163',l:'2216',c:'116017',pos:['CAM'],special:true,u:true,bioLabel:label})
 let cards=Array.from({length:7},(_,i)=>promo('Player '+i))
 Web.scan=async(log,protect,resume,history,report)=>{
  report({club:'TEST',count:cards.length,total:cards.length,pages:[]})
  return structuredClone(cards)
 }
 field('cap').value='85'
 await field('scan').onclick()
 const choice=key=>field('promos40').options.find(l=>l.options[0].dataset.policy===key).options[0]
 const allow=enabled=>{const box=choice('promo:fut-champions');box.checked=!enabled;box.onchange()}
 assert.equal(await solve(),0)
 allow(true)
 assert.equal(await solve(),7,field('note').textContent)
 assert.equal(field('place').disabled,false)
 allow(false)
 assert.equal(field('plan').options.length,0)
 assert.equal(field('place').disabled,true)
 allow(true)
 cards.push(promo('First','New Campaign'))
 await field('scan').onclick()
 assert.equal(choice('promo:fut-champions').checked,false)
 assert.equal(choice('promo:new-campaign').checked,true)
 assert.deepEqual(store.studio.protection40.fresh,['promo:new-campaign'])
 await manual()
 assert.equal(exchanges.length,0)
})
test('preferences survive restart without running a job, including TOTW, platform, protection, repeat mode and prices',async()=>{
 const a=await studio({settings:true,fields:{totw:true},setup:s=>s.platform27='console'})
 const reopen=()=>studio({settings:true,sharedStore:a.store})
 assert.equal(a.field('totw').checked,true)
 assert.equal(a.field('platform27').value,'console')
 const snapshot=structuredClone(a.store.studio)
 const flags={trade:true,market:false,totw:false,active:false,icons40:false,heroes40:false,verify27:true}
 const edits={cap:'72',bp:'250',sp:'450',gp:'1100',protect:'Ronaldo, Kim',extra:'Test,88,12,31,41,ST,1000'}
 for(const [id,v] of Object.entries({...flags,...edits})){
  const el=a.field(id)
  if(typeof v==='boolean')el.checked=v
  else el.value=v
  await el.oninput({target:el})
 }
 for(const [id,v] of [['n30','7'],['times30','until'],['platform27','pc']]){
  const el=a.field(id);el.value=v;await (el.onchange||el.oninput)({target:el})
 }
 for(const id of ['bp','gp','n30']){
  const el=a.field(id)
  for(const bad of ['','-1','0','3.5','oops']){el.value=bad;await el.oninput({target:el})}
 }
 const b=await reopen()
 for(const [id,v] of Object.entries(flags))assert.equal(b.field(id).checked,v,id)
 for(const [id,v] of Object.entries({...edits,n30:'7',times30:'until',platform27:'pc'}))assert.equal(b.field(id).value,v,id)
 assert.equal(b.field('n30').disabled,true)
 assert.deepEqual(b.store.studio,snapshot)
 assert.equal(b.exchanges.length,0)
 b.field('times30').value='count';await b.field('times30').onchange()
 b.field('totw').checked=true;await b.field('totw').oninput({target:b.field('totw')})
 const c=await reopen()
 assert.equal(c.field('totw').checked,true)
 assert.equal(c.field('times30').value,'count')
 assert.equal(c.field('n30').disabled,false)
 assert.equal(c.field('n30').value,'7')
})
test('stale tabs do not overwrite unrelated explicit choices',async()=>{
 const a=await studio({settings:true})
 const b=await studio({settings:true,sharedStore:a.store})
 const x=a.field('heroes40'),y=b.field('market')
 x.checked=false;await x.oninput({target:x})
 y.checked=false;await y.oninput({target:y})
 const c=await studio({settings:true,sharedStore:a.store})
 assert.equal(c.field('heroes40').checked,false)
 assert.equal(c.field('market').checked,false)
})
test('promo opt-in survives restart, absence, stale roster writes and a club round trip without affecting new promos',async()=>{
 const q={a:'Fujino',r:85,n:'163',l:'2216',c:'104',pos:['CAM'],special:true,u:true,bioLabel:'FUT Champions'}
 const a=await studio({manual:true,setup:s=>{s.pool=[q]}})
 const reopen=()=>studio({manual:true,sharedStore:a.store})
 const field=(x,key='promo:fut-champions')=>x.field('promos40').options.find(l=>l.options[0].dataset.policy===key).options[0]
 const set=async(x,on)=>{const box=field(x);box.checked=on;await box.onchange()}
 const old=structuredClone(a.store.studio)
 await set(a,false)
 a.store.studio=old
 const b=await reopen()
 assert.equal(field(b).checked,false)
 assert.equal(b.api.manualPool40({dynamic:true,chem:0})[0].manualSpecial,true)
 async function scan(club,cards){
  b.Web.clubName=()=>club
  b.Web.scan=async(log,protect,resume,history,report)=>{report({club,pages:[],count:cards.length});return structuredClone(cards)}
  await b.field('scan').onclick()
  assert.equal(b.store.studio.club,club)
 }
 const fresh={...q,a:'Player',bioLabel:'New Campaign'}
 await scan('TEST',[fresh])
 assert.equal(field(b,'promo:new-campaign').checked,true)
 await scan('TEST',[fresh,q])
 assert.equal(field(b).checked,false)
 await scan('Other',[q])
 assert.equal(field(b).checked,true)
 await scan('TEST',[q,fresh])
 assert.equal(field(b).checked,false)
 assert.equal(field(b,'promo:new-campaign').checked,true)
 await set(b,true)
 assert.equal(field(await reopen()).checked,true)
})
test('OVR default, migration and preference saves keep the live input and panel stationary',async()=>{
 const defaultCap=code('ui.js').match(/id="cap"[^>]*value="(\d+)"/)[1]
 assert.equal(defaultCap,'78')
 for(const [old,current,expected] of [[undefined,null,'78'],['83',null,'83'],['76',null,'76'],['83','83','83'],['83','100','83'],['44','bad','78']]){
  const a=await studio({manual:true,layout:true,fields:current?{cap:current}:null,setup:s=>{if(old)s.fields={cap:old}}})
  const cap=a.field('cap'),panel=a.field('main')
  assert.equal(cap.value,expected)
  a.api.recognize();a.api.recognize()
  a.field('market').checked=false
  if(!old)assert.equal(await a.solve(),7)
  const styles=JSON.stringify(a.api.host.style),before=a.store.studio
  const oldBody=a.field('promos40').options
  panel.scrollTop=70
  Object.defineProperty(panel,'offsetHeight',{get(){throw Error('forced read while changing OVR')}})
  const shots=a.layoutReads()
  for(const value of ['77','78','79','78']){
   cap.value=value;cap.oninput({target:cap})
   assert.equal(a.field('plan').options.length,0)
   assert.equal(a.field('place').disabled,true)
   assert.equal(cap.value,value)
   assert.equal(a.layoutReads(),shots)
   assert.equal(JSON.stringify(a.api.host.style),styles)
   assert.equal(panel.scrollTop,70)
   assert.equal(a.field('promos40').options,oldBody)
   assert.equal(a.store.studio,before)
   assert.equal(a.store['studio.cap43'],value)
  }
  cap.value='';cap.oninput({target:cap})
  assert.equal(a.store['studio.cap43'],'78')
  a.api.position40()
  assert.equal(JSON.stringify(a.api.host.style),styles)
 }
})
test('restart restores the last valid OVR after partial edits, with legacy fallback only when needed',async()=>{
 const a=await studio({layout:true,fields:{cap:'83'},setup:s=>s.fields={cap:'75'}})
 const reopen=async()=>studio({layout:true,sharedStore:a.store})
 const cap=a.field('cap'),trade=a.field('trade')
 trade.checked=true;trade.oninput({target:trade})
 assert.equal((await reopen()).field('cap').value,'83')
 const prefs=a.store['studio.fields41']
 for(const value of ['45','99','83','81']){
  cap.value=value;cap.oninput({target:cap})
  for(const bad of ['','8','44','83.5','100']){
   cap.value=bad;cap.oninput({target:cap})
   assert.equal(a.store['studio.cap43'],value)
  }
  const b=await reopen()
  assert.equal(b.field('cap').value,value)
  assert.equal(b.field('trade').checked,true)
  assert.equal(a.store['studio.fields41'],prefs)
 }
 a.store['studio.cap43']=[92]
 assert.equal((await reopen()).field('cap').value,'83')
 a.store['studio.fields41'].cap='777'
 assert.equal((await reopen()).field('cap').value,'75')
})
test('a stale tab updating a checkbox preserves the new OVR and stops repeat before navigating',async()=>{
 const a=await studio({layout:true,manual:true,fields:{cap:'83'}})
 const b=await studio({layout:true,manual:true,sharedStore:a.store})
 const cap=a.field('cap'),trade=b.field('trade')
 cap.value='67';cap.oninput({target:cap})
 trade.checked=true;trade.oninput({target:trade})
 assert.equal(a.store['studio.cap43'],'67')
 assert.equal(b.field('cap').value,'83')
 await b.manual()
 assert.equal(b.calls.length,0)
 assert.equal(b.exchanges.length,0)
 assert.equal(b.field('cap').value,'67')
 assert.match(b.field('note').textContent,/다른 탭/)
})
test('club screen keeps one scan summary and does not move the OVR input by inserting a solve hint',async()=>{
 const a=await studio({layout:true})
 const {field,store,Web}=a
 const old=store.studio.pool
 Web.scan=async(log,protect,resume,history,report)=>{
  report({club:'TEST',pages:[],count:old.length,total:null,missing:0,incomplete:0})
  log('수집 결과 · 웹앱 수량 미표시 · 수집 '+old.length+'장')
  return old
 }
 await field('scan').onclick()
 const summary=store.studio.change
 assert.match(summary,/웹앱 수량 미표시/)
 assert.equal(field('progress').textContent,summary)
 assert.equal(field('syncStatus').textContent,'')
 assert.equal(field('note').textContent,'')
 let align
 field('settings40').scrollIntoView=o=>align=o.block
 field('criteria40').click()
 assert.equal(align,'start')
 assert.equal(field('settings40').open,true)
 const cap=field('cap')
 for(const msg of ['', '다음 페이지 확인 중\n최근 수집 결과 유지']){
  field('note').textContent=msg
  for(const v of ['79','78']){
   cap.value=v;cap.oninput({target:cap})
   assert.equal(field('note').textContent,msg)
   assert.equal(field('progress').textContent,summary)
   assert.equal(store['studio.cap43'],v)
  }
 }
 const reopened=await studio({layout:true,setup:s=>s.change=summary})
 assert.ok(reopened.field('syncStatus').textContent.includes('웹앱 수량 미표시'))
})
test('manual repeat shows status outside the daily card and cannot use 79+ cards at the default cap',async()=>{
 const a=await studio({manual:true,g:12,setup:s=>{for(const q of s.pool)if(q.r===88)q.r=79}})
 a.field('info30').textContent='Daily result'
 await a.manual()
 assert.equal(a.exchanges.length,1,a.field('note').textContent)
 assert.equal(a.field('info30').textContent,'Daily result')
 assert.match(a.field('note').textContent,/Winter Wildcards/)
 assert.equal(a.store.studio.pool.filter(q=>q.r===79).length,2)
 assert.equal(a.store.studio.pool.filter(q=>q.r===76).length,5)
})
test('shared poll reads a single SBC snapshot and refreshes the view on owner change',async()=>{
 const a=await studio({manual:true,login:false}),detect=a.Web.detect
 let reads=0
 a.Web.detect=()=>{reads++;return detect()}
 a.api.tick25();a.api.tick25()
 assert.equal(reads,2)
 assert.equal(a.field('actions40').hidden,false)
})
test('manual repeat rejects settings changed in another tab before any navigation',async()=>{
 const a=await studio({manual:true,layout:true})
 a.store['studio.fields41']={cap:'65'}
 await a.manual()
 assert.equal(a.field('cap').value,'65')
 assert.equal(a.calls.length,0)
 assert.equal(a.exchanges.length,0)
 assert.match(a.field('note').textContent,/다른 탭/)
})
test('recover a confirmed promo in Recent arriving cards with no player addition',async()=>{
 const q={a:'Fujino',r:85,n:'163',l:'2216',c:'116017',pos:['CAM'],special:true,u:true}
 const a=await studio({manual:true,setup:s=>s.pool.push({...q,active:true})})
 const before=a.store.studio.pool.length
 const fresh={...q,edition:{kind:'promo',key:'promo:fut-champions',label:'FUT Champions'},bioLabel:'FUT Champions',bioScore:2625}
 a.Web.recentCards=async()=>[fresh,fresh]
 await a.field('arrivals35').onclick()
 assert.equal(a.store.studio.pool.at(-1).bioLabel,undefined)
 a.Web.recentCards=async()=>[fresh]
 await a.field('arrivals35').onclick()
 const updated=a.store.studio.pool.find(v=>v.a===q.a)
 assert.equal(updated.active,true)
 assert.equal(updated.bioLabel,'FUT Champions')
 assert.equal(updated.bioScore,2625)
 assert.equal(a.store.studio.pool.length,before)
 assert.deepEqual(a.store.studio.protection40.fresh,['promo:fut-champions'])
})
test('rare lookup compares the rule tier and allowed number, not unrelated protected cards',async()=>{
 const a=await studio({manual:true,setup:s=>{
  for(const q of s.pool)q.rare=q.active||q.r===88||q.r<65?true:null
  s.pool.find(q=>q.r===76).rare=true
 }})
 const d={min:45,max:99,rules:[{kind:'rare',op:'min',v:2,values:[75,99]}]}
 const o={max:78,protect:'',trade:false}
 assert.equal(a.api.needsRarity('rare',d,o),true)
 d.rules[0].v=1
 assert.equal(a.api.needsRarity('rare',d,o),false)
 d.rules[0].v=2
 assert.equal(a.api.needsRarity('rare',d,{...o,max:74}),false)
})
test('protected cards cannot be used to solve or inflate reserve counts',async()=>{
 const a=await studio()
 const q={a:'Held',u:true,r:76,pos:['ST'],protected:true}
 assert.equal(R.safePlan(craft,{s:[q]}),false)
 assert.equal(a.Solver.eligible({min:45,max:99},{max:78,protect:''})(q),false)
 const cards=Array.from({length:5},(_,i)=>({...q,a:'Player '+i,protected:false}))
 assert.equal(a.Solver.reserves([...cards,q],{max:78,reserve:5,protect:''})([cards[0]]),1)
})
async function manualScene41(counts={clubCount:0,storageCount:2}){
 const a=await studio({manual:true}),name='Jude Bellingham'
 let now=80000,score=1400,picker,ok=false
 a.ctx.Date=class extends Date{static now(){return now}}
 const obj={name,club:'TEST',target:10000,current:score,clean:true,total:0,clubCount:0,storageCount:0}
 picker={...obj}
 const points=vm.runInContext('PackPoints',a.ctx)
 points.manualPicker=()=>picker
 points.manualReview=()=>({count:2,points:650})
 points.manualResult=t=>ok&&t.wanted===score
 a.Web.title=()=>name
 a.Web.isSquad12=()=>false
 a.Web.manualScore=pool=>pool.slice(0,2).map(a.Web.cardKey)
 a.Web.transferRows=()=>null
 function click(text){
  const el={innerText:text,closest:sel=>sel.startsWith('button')?el:null}
  for(const type of ['pointerdown','click'])a.events[type]({isTrusted:true,target:el,button:0,type})
 }
 a.api.pointPicker41()
 picker={...obj,clean:false,total:counts.clubCount+counts.storageCount,current:2050,...counts}
 click('Review Selection')
 picker=null
 a.ctx.document.body.innerText='Review Selection (2 Selected)\nConfirm Submission'
 click('Confirm Submission')
 return {...a,final:n=>{
  a.ctx.document.body.innerText='You will permanently submit '+n+' Players for 650 Score.'
  click('Confirm')
 },cancel:()=>click('Cancel'),tick:(value,clean=true)=>{
  score=value;ok=clean;now+=550;a.api.checkPoints41()
 }}
}
test('manual Jude Bellingham storage submission tracks partial points without a club hold, with or without final dialog',async()=>{
 for(const modal of [true,false]){
  const a=await manualScene41(),before=structuredClone(a.store.studio)
  if(modal)a.final(2)
  assert.equal(a.store.studio.moves12?.length||0,0)
  a.tick(2050,false);a.tick(2050,false)
  assert.doesNotMatch(a.field('pointStatus41').textContent,/제출 확인/)
  a.tick(2050)
  assert.doesNotMatch(a.field('pointStatus41').textContent,/제출 확인/)
  a.tick(2050)
  assert.match(a.field('pointStatus41').textContent,/SBC Storage · 2장 제출 확인/)
  assert.deepEqual(a.store.studio,before)
  assert.equal(a.exchanges.length,0)
 }
})
test('cancel or wrong score never confirms a manual storage exchange',async()=>{
 const a=await manualScene41()
 a.cancel();a.tick(2050);a.tick(2050)
 assert.equal(a.field('pointStatus41').textContent,'')
 const b=await manualScene41()
 b.final(2);b.tick(1999);b.tick(1999)
 assert.doesNotMatch(b.field('pointStatus41').textContent,/제출 확인/)
 assert.equal(b.store.studio.moves12.length,0)
})
test('manual score exchange only debits known club cards after the correct stable delta',async()=>{
 const a=await manualScene41({clubCount:2,storageCount:0})
 const n=a.store.studio.pool.length
 a.final(2)
 assert.equal(a.store.studio.moves12.length,1)
 a.tick(2050,false);a.tick(2050,false);a.tick(2050)
 assert.equal(a.store.studio.pool.length,n)
 a.tick(2050);a.tick(2050)
 assert.equal(a.store.studio.pool.length,n-2)
 assert.equal(a.store.studio.moves12.length,0)
})
test('mixed sources and changed counts never infer which club cards left',async()=>{
 for(const [counts,n] of [[{clubCount:1,storageCount:1},2],[{clubCount:0,storageCount:2},3]]){
  const a=await manualScene41(counts)
  const before=a.store.studio.pool.length
  a.final(n);a.tick(2050);a.tick(2050)
  assert.equal(a.store.studio.pool.length,before)
  assert.equal(a.store.studio.moves12.length,1)
  assert.equal(a.store.studio.moves12[0].keys.length,0)
 }
})

// The real picker forecasts 15,030, then disappears. The menu has two
// different challenges ending in 15,000 and the reward is dismissed quickly.
async function season43(){
 const a=await studio({manual:true,b:10,s:20,g:769})
 const {ctx,events,store,field,api,Web}=a
 const name='Ligue 1 POTM November',target=15000,club='TEST'
 let now=1000,owner=club,picker,review,keys,screen=name
 ctx.Date=class extends Date{static now(){return now}}
 ctx.getComputedStyle=()=>({visibility:'visible'})
 const dom={},sheet=ctx.document.body
 function el(text,kids={}){
  return {innerText:text,getClientRects:()=>[1],closest:()=>null,querySelectorAll:s=>kids[s]||[]}
 }
 ctx.document.querySelectorAll=s=>dom[s]||[]
 const pp=vm.runInContext('PackPoints',ctx)
 pp.manualPicker=()=>picker
 pp.manualReview=()=>review
 Web.title=()=>screen
 Web.clubName=()=>owner
 Web.manualScore=()=>keys
 Web.transferRows=()=>null
 function click(text,afterDown){
  const button={innerText:text,closest:s=>s.startsWith('button')?button:null}
  const action=type=>events[type]({type,isTrusted:true,target:button,button:0})
  action('pointerdown');afterDown?.();action('click')
 }
 function tick(delta=520){now+=delta;api.checkPoints41()}
 function clean(current){
  picker={name,club,current,target,clean:true,total:0,clubCount:0,storageCount:0}
  review=null;screen=name;sheet.innerText=name
  Web.detect=()=>({name,score:current+'/'+target,current,target,lines:['OVR Min: 45']})
  const tab=(title,on)=>({...el(title),classList:{contains:k=>on&&k==='selected'},getAttribute:()=>null})
  dom['.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view']=[tab('Club',true),tab('SBC Storage',false)]
  dom.button=[{...el('Review Selection'),disabled:true}]
 }
 function begin(before,count,points,{storage=false,secondary=true,unknown=false,mixed=false}={}){
  clean(before);api.pointPicker41()
  const storageCount=storage?count:mixed?1:0
  picker={...picker,clean:false,current:before+points,total:count,clubCount:count-storageCount,storageCount}
  click('Review Selection');picker=null
  delete dom['.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view']
  dom.button=[el('Confirm Submission')]
  review={count,points}
  keys=unknown?[]:store.studio.pool.slice(0,count).map(Web.cardKey)
  sheet.innerText=name+'\nReview Selection ('+count+' Selected)\nConfirm Submission'
  click('Confirm Submission')
  if(secondary){
   sheet.innerText+='\nThis will permanently submit '+count+' Players for '+points.toLocaleString('en-US')+' Score toward completing this challenge. This action cannot be undone.'
   if(before+points>target)sheet.innerText+="\nYou're about to submit 30 more Score than necessary."
   click('Confirm')
  }
 }
 function reward(title=name,score='15,000/15,000'){
  screen='SBC';review=picker=null
  dom.button=[]
  const tile=(n,s)=>el(n+'\n'+s,{'.tileTitle':[el(n)],'.ut-sbc-set-tile-view--score-value':[el(s)]})
  dom['.ut-sbc-set-tile-view']=[tile('Bundesliga POTM November','15,000/15,000'),tile(name,score)]
  dom['.game-rewards-view']=[el(title+'\nGouiri\nClaim Rewards',{button:[el('Claim Rewards')]})]
  sheet.innerText=title+'\nClaim Rewards'
 }
 function claim(){
  click('Claim Rewards',()=>{dom['.game-rewards-view']=[];sheet.innerText='Item sent to Unassigned'})
 }
 return {...a,name,clean,begin,tick,reward,claim,click,dom,owner:v=>owner=v}
}
test('803 → 799 → 781 → 782: two actual deltas and an immediate final reward, exactly once',async()=>{
 const a=await season43(),{store,field}=a
 const count=()=>store.studio.pool.length
 assert.equal(count(),803)
 a.begin(0,4,14400)
 assert.equal(count(),803)
 assert.equal(store.studio.moves12.length,1)
 a.clean(14400);a.tick();a.tick()
 assert.equal(count(),799)
 a.begin(14400,18,630)
 assert.equal(store.studio.moves12.length,1)
 assert.equal(store.studio.moves12[0].keys.length,18)
 a.reward();a.owner('');a.tick(40)
 assert.equal(count(),799)
 a.owner('TEST');a.claim();a.tick(10);a.tick()
 assert.equal(count(),781)
 assert.equal(store.studio.moves12.length,0)
 assert.match(field('pointStatus41').textContent,/18장 제출 확인/)
 assert.deepEqual(store.studio.log12.map(r=>r.names.length),[18,4])
 const reward={a:'Gouiri',r:86,n:'1',l:'4',c:'100',u:true,special:true,pos:['ST']}
 await a.packs.arrive(reward)
 assert.equal(count(),782)
 assert.deepEqual(store.studio.log12.map(r=>r.names.length),[1,18,4])
 assert.ok(!store.studio.dirty)
 assert.doesNotMatch(field('syncStatus').textContent,/전체 갱신|미확정/)
})
test('last score can complete without the second dialog and storage never debits the club',async()=>{
 for(const storage of [true,false]){
  const a=await season43()
  a.begin(14400,18,630,{storage,secondary:false})
  a.reward();a.tick(10);a.claim();a.tick()
  assert.equal(a.store.studio.pool.length,storage?803:785)
  assert.equal(a.store.studio.moves12.length,0)
  assert.match(a.field('pointStatus41').textContent,storage?/SBC Storage · 18장 제출 확인/:/Club · 18장 제출 확인/)
 }
})
test('without a second dialog, mixed or ambiguous club submissions require reconciliation only after a receipt',async()=>{
 for(const mixed of [false,true]){
  for(const outcome of ['cancel','partial','final']){
   const a=await season43(),final=outcome!=='partial'
   a.begin(final?14400:0,18,630,{secondary:false,mixed,unknown:!mixed})
   assert.equal(a.store.studio.moves12.length,0)
   if(outcome==='cancel')a.click('Cancel')
   if(final){a.reward();a.claim()}
   else a.clean(630)
   a.tick();a.tick()
   assert.equal(a.store.studio.pool.length,803)
   assert.equal(a.store.studio.moves12.length,outcome==='cancel'?0:1)
   if(outcome!=='cancel'){
    const [hold]=a.store.studio.moves12
    assert.equal(hold.keys.length,0)
    assert.equal(hold.unidentified,true)
    assert.match(a.field('syncStatus').textContent,/전체 갱신/)
   }
   assert.doesNotMatch(a.field('pointStatus41').textContent,/제출 확인/)
  }
 }
})
test('a generic Confirm Submission caption cannot clear the pending receipt for a normal squad',async()=>{
 const a=await season43()
 a.Web.isSquad12=()=>true
 a.Web.submittedKeys=()=>[a.Web.cardKey(a.store.studio.pool[0])]
 a.ctx.document.body.innerText=a.name
 a.click('Submit')
 assert.equal(a.store.studio.moves12.length,1)
 a.click('Confirm Submission')
 a.reward();a.claim()
 assert.equal(a.store.studio.pool.length,802)
 assert.equal(a.store.studio.moves12.length,0)
})
test('another reward, stale panel, different club, wrong tile or cancelled review cannot confirm a point exchange',async()=>{
 for(const reason of ['other','stale','owner','score','cancel','missing keys']){
  const a=await season43()
  if(reason==='stale')a.reward()
  a.begin(14400,18,630,{secondary:reason!=='cancel',unknown:reason==='missing keys'})
  if(reason==='cancel')a.click('Cancel')
  if(reason==='owner')a.owner('OTHER')
  a.reward(reason==='other'?'Bundesliga POTM November':a.name,reason==='score'?'14,400/15,000':'15,000/15,000')
  a.tick();a.tick();a.claim()
  assert.equal(a.store.studio.pool.length,803,reason)
  assert.equal(a.store.studio.moves12.length,reason==='cancel'?0:1,reason)
  assert.doesNotMatch(a.field('pointStatus41').textContent,/제출 확인/,reason)
 }
})
test('only a reconciled legacy warning is released, not an unresolved or unrelated move',async()=>{
 const last={at:'01',text:'SBC 제출 · 제외 2장 · 현재 50장',names:['A 78','B 71']}
 for(const reason of ['resolved','pending','wrong count','other','no receipt']){
  const a=await studio({manual:true,setup:s=>{
   s.dirty=reason==='other'?'카드 식별 충돌':'이동한 카드 식별 불가'
   s.date=last.at;s.change=last.text;s.log12=reason==='no receipt'?[]:[last]
   if(reason==='pending')s.moves12=[{club:s.club,kind:'sbc',keys:[],cards:[],name:'Unknown'}]
   if(reason==='wrong count')s.pool.pop()
  }})
  a.Web.scan=()=>{throw Error('unexpected scan')}
  assert.equal(await a.solve(),reason==='resolved'?7:0,reason)
 }
})


