// SPDX-License-Identifier: GPL-3.0-only
// Offline integration harness. No Chrome APIs or live cards.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {test}=require('node:test')
const R=require('./repeat.js')
const [bronze,silver]=R.daily,craft='Winter Wildcards Crafting Upgrade'
const data=JSON.parse(fs.readFileSync(__dirname+'/manifest.json'))
const code=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const ui=code('ui.js').replace(/\}\)\(\)\s*$/, 'return {tick25,batch30,daily30,loadDaily30,busy:()=>busy,stop:()=>stop}})()')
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
 const host=new El();host.attachShadow=()=>root
 const document={createElement:()=>host,body:new El(),getElementById:field,querySelector:s=>s.includes('icon-home')&&o.away?null:new El(),addEventListener:(t,f)=>events[t]=f,removeEventListener:()=>{}}
 const gen=(n,r)=>Array.from({length:n},(_,i)=>({a:'Card'+r+'-'+i,r,n:'1',c:'1',l:'1',pos:['ST'],u:true,special:false}))
 const cards=[...gen(o.b??10,60),...gen(o.s??10,70),...gen(o.g??26,76),...gen(2,88),...gen(2,75).map(q=>({...q,active:true}))]
 const store={studio:{club,pool:cards,inventoryVersion:4,auditedAt:Date.now(),hasActiveScan:true,moves12:o.pending?[{kind:'sbc',club,name:craft,keys:['?'],cards:[]}]:[]},['studio.daily30.'+club]:o.login??true}
 const ctx=vm.createContext({document,Option:El,location:{protocol:'https:'},confirm:()=>true,setInterval:()=>{},setTimeout,console,structuredClone,
  navigator:{locks:{request:async(k,p,fn)=>fn(!o.locked)}},
  chrome:{runtime:{id:'test',onMessage:{addListener(){}},sendMessage:async()=>({error:'no DB in test'})},storage:{local:{get:async k=>({[k]:structuredClone(store[k])}),set:async v=>Object.assign(store,structuredClone(v))}}}})
 for(const file of data.content_scripts[0].js.filter(f=>f!=='ui.js'))vm.runInContext(code(file),ctx)
 const {Solver,Web}=vm.runInContext('({Solver,Web})',ctx)
 let current,owner=club
 function detect(name){
  const q=name===bronze?'Bronze':name===silver?'Silver':'Min. Gold',count=name===craft?7:1
  const d=Solver.parseChallenge(name,Array(count).fill('ST'),['Player Quality: '+q,'Number of Players in the Squad: '+count])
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
 const api=await vm.runInContext(ui,ctx)
 async function wait(){
  for(let i=0;i<1500&&api.busy();i++)await pause(5)
  assert(!api.busy())
 }
 const login=async()=>{for(let i=0;i<6;i++){api.tick25();await pause(1)}await wait()}
 const manual=async(until=false)=>{field('times30').value=until?'until':'count';field('run30').onclick();await wait()}
 return {store,calls,exchanges,field,api,Web,login,manual,info:()=>field('info30').textContent}
}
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
test('scan failure retains the previous inventory and shows the cause in the scan panel',async()=>{
 const {store,Web,field}=await studio()
 const before=structuredClone(store.studio.pool)
 Web.scan=async log=>{log('다음 버튼 확인 중');throw Error('같은 화면 반복')}
 await field('scan').onclick()
 assert.deepEqual(store.studio.pool,before)
 assert.ok(store.studio.dirty)
 assert.equal(field('progress').textContent,'같은 화면 반복')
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
 assert.equal(data.version,'0.3.3')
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
 for(const file of ['data.js','solver.js','repeat.js','web.js'])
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
 return {els,Web,events,nodes,q,p,d,i,rating}
}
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

