// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const script=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const source=['score-summary.js','score-panel.js'].map(script).join('\n')+'\nScorePanel43'
const sample=[
 {a:'Evo',r:82,n:'5',l:'1',c:'6',u:true,pos:['GK'],evo:'completed',special:true},
 {a:'Base',r:82,n:'5',l:'1',c:'6',u:true,pos:['GK'],special:false},
 {a:'Hidden',r:73,n:'5',l:'2',c:'6',u:false,pos:['LB'],special:false},
 {a:'New promo',r:86,n:'1',l:'3',c:'9',u:false,pos:['ST'],special:true,bioScore:4100,bioLabel:'Champions TOTW'},
 {a:'Loan',r:81,n:'5',l:'1',c:'6',u:true,pos:['CB'],loan:true,special:false}
]
const market={a:'Copy',r:88,special:false,status:'available',points:8300}
class Element{
 children=[]
 textContent=''
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 get text(){return [this.textContent,...this.children.map(c=>c.text)].join(' ').trim()}
}
async function start(saved={},lang='ko-KR'){
 const fields={},$=k=>fields[k]??=new Element()
 const state={owner:'test',revision:0,stop:false,issue:false,cards:structuredClone(sample)}
 const Web=vm.runInNewContext(script('web.js')+'\nWeb',{Solver:require('./solver.js')})
 Web.clubName=()=>state.owner
 const local={
  async get(k){return {[k]:structuredClone(saved[k])}},
  async set(data){Object.assign(saved,structuredClone(data))},
  async remove(k){delete saved[k]}
 }
 const ScoreScan43={read:async p=>{
  assert.equal(p.guard(),true)
  p.onPage(1,2)
  return {name:'Example',rows:[{...sample[0],a:'',points:20},{...sample[1],a:'',points:340}]}
 }}
 const ScoreTransfer43={read:async p=>{
  assert.equal(p.guard(),true)
  p.onPage(2,2)
  return {rows:[market,{...market},{...market,status:'sold'}]}
 }}
 const panel=vm.runInNewContext(source,{document:{createElement:()=>new Element()},Web,Protection:require('./protection.js'),
   chrome:{storage:{local}},ScoreScan43,ScoreTransfer43})
 const ui=panel.mount({$,language31:{locale:()=>lang,translate:s=>s},stopped:()=>state.stop,
  cards:club=>club==='test'?state.cards:[],issue:()=>state.issue,squadScanned:()=>state.scanned===true,
  scanPending:()=>!!state.pending,revision:()=>state.revision,run:fn=>fn()})
 await ui.loaded
 $('scores43').open=true
 $('scores43').ontoggle()
 return {ui,saved,$,Web,state,local,ScoreScan43,ScoreTransfer43}
}
test('score panel separates verified club, challenge and physical transfer copies, and persists all three',async()=>{
 const {ui,saved,$,Web,state}=await start()
 const before=structuredClone(state.cards)
 assert.equal($('probe43').hidden,true)
 await $('readClub43').onclick()
 assert.match($('scoreClub43').text,/내 클럽 3 \/ 4 4,460\+/)
 assert.match($('scoreClub43').text,/진화 1장 20/)
 assert.match($('scoreClub43').text,/Champions TOTW 1장 4,100/)
 assert.match($('scorePicker43').text,/Example · 2장 · 360점/)
 assert.equal($('probe43').hidden,false)
 Web.scan=async(log,protect,resume,hist,report,ref,probe)=>{
  assert.equal(protect||resume,false)
  assert.equal(ref,state.cards)
  const k=Web.cardKey(sample[2])
  assert.deepEqual([...probe.missing],[k])
  probe.found.set(k,35)
  probe.found.set(Web.cardKey(sample[0]),9999)
  return []
 }
 await $('probe43').onclick()
 assert.match($('scoreClub43').text,/내 클럽 4장 4,495/)
 assert.equal($('probe43').hidden,true)
 await $('readTransfer43').onclick()
 assert.match($('scoreTransfer43').text,/이적 명단 2장 16,600/)
 assert.equal($('scoreTotals43').text,'클럽 4,495 · 이적 16,600')
 assert.deepEqual(state.cards,before)
 const english=await start(saved,'en-US')
 assert.equal(english.$('scoreTotals43').text,'Club 4,495 · List 16,600')
 assert.equal(english.$('probe43').hidden,true)
 state.cards.shift();state.revision++;ui.refresh()
 assert.equal($('scoreTotals43').text,'클럽 4,475 · 이적 16,600')
 await ui.clear('test')
 assert.ok(!saved['studio.score43.club.test'])
 assert.ok(saved['studio.score43.list.test'])
})
test('squad score requires a valid scan and refreshes with the roster while transfer totals stay separate',async()=>{
 const {ui,$,state,saved}=await start()
 state.cards[2].active=true
 state.cards[3].active=true
 state.revision++
 await $('readClub43').onclick()
 const club=()=>$('scoreClub43').text.replace(/\s+/g,' ')
 assert.match(club(),/활성 스쿼드 제외 —/)
 assert.match($('scoreClubInfo43').text,/보호를 켜고/)
 state.scanned=true;ui.refresh()
 assert.match(club(),/내 클럽 3 \/ 4 4,460\+ 활성 스쿼드 제외 2장 360/)
 await $('readTransfer43').onclick()
 assert.doesNotMatch($('scoreTransfer43').text,/활성 스쿼드 제외/)
 for(const flag of ['issue','pending']){
  state[flag]=true;ui.refresh()
  assert.match(club(),/활성 스쿼드 제외 —/)
  state[flag]=false
 }
 state.cards[2].active=false;state.revision++;ui.refresh()
 assert.match(club(),/활성 스쿼드 제외 2 \/ 3 360\+/)
 const second=await start(saved,'en-US')
 second.state.scanned=true
 second.state.cards[3].active=true
 second.state.revision++
 second.ui.refresh()
 assert.match(second.$('scoreClub43').text,/Excl\. active squad 2 \/ 3 360\+/)
 assert.equal(second.$('scoreTotals43').text,'Club 4,460+ · List 16,600')
})
test('abort, changed inventory, failed storage and a different club never commit partial results',async()=>{
 for(const reason of ['stop','version','owner','failure']){
  const {ui,$,state,local,ScoreScan43,saved}=await start()
  await $('readClub43').onclick()
  const before=structuredClone(saved)
  ScoreScan43.read=async()=>{
   if(reason==='stop')state.stop=true
   if(reason==='version')state.revision++
   if(reason==='owner')state.owner='other'
   if(reason==='failure')local.set=async()=>{throw Error('failure')}
   return {name:'Uncommitted',rows:[{...sample[1],points:9999}]}
  }
  await $('readClub43').onclick()
  assert.deepEqual(saved,before)
  assert.doesNotMatch($('scorePicker43').text,/Uncommitted/)
  if(reason==='owner'){
   assert.equal($('scoreTotals43').text,'')
   assert.equal($('scorePicker43').text,'')
   state.owner='test'
   await ui.tick('test')
  }
  assert.match($('scorePicker43').text,/Example/)
 }
})
test('unverified transfer cards stay in the denominator and do not inflate the club',async()=>{
 const {$,ScoreTransfer43,state}=await start()
 ScoreTransfer43.read=async()=>({rows:[market,{...market,status:'active',points:null}]})
 await $('readTransfer43').onclick()
 assert.match($('scoreTransfer43').text,/이적 명단 1 \/ 2 8,300\+/)
 assert.match($('scoreTransfer43').text,/판매 중 0 \/ 1 —/)
 assert.doesNotMatch($('scoreClub43').text,/8,300/)
 state.issue=true
 await $('readClub43').onclick()
 assert.equal($('probe43').hidden,true)
 assert.equal($('scoreIssue43').hidden,false)
})
