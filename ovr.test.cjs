// SPDX-License-Identifier: GPL-3.0-only
// Run the public placement flow with real parsing, identity checks and a virtual EA panel.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')

function fixture(options={}){
 const q={a:'Pauels',r:73,c:'131358',n:'21',l:'2228',pos:['GK'],u:true,special:false,...options.q}
 const searches=[],clicks=[],logs=[],edits=[]
 let screen='pitch',now=0,choosing='',suggest=false,placed=null,selected=null,pages=[],page=0
 const el=(innerText='',children={},click)=>({
  innerText,children,classList:{contains:()=>false},getClientRects:()=>[1],closest:()=>null,
  querySelectorAll:s=>children[s]||[],querySelector:s=>children[s]?.[0]||null,getAttribute:()=>null,
  scrollIntoView(){},getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),
  dispatchEvent(evt){if(evt.type==='click'){clicks.push(this.innerText);click?.()}}
 })
 function player(v){
  const name=el(v.a,{},()=>{selected=v;screen='compare'})
  name.classList.contains=c=>c==='untradeable'&&v.u
  const img=['flags/'+v.n,'leagues/'+v.l,'clubs/'+v.c].map(k=>({src:'/img/'+k+'.png'}))
  const row=el(v.a,{img,'.name':[name],'.rating':[el(String(v.r))],'.position,.otherPositions':[el('GK')],
   '.player.item':[{className:'player item '+(v.special?'special':'common')+(v.loan?' loan':'')}]})
  if(v.evo)row.children['.ut-item-player-state-indicator-view']=[{className:'academy-graduate'}]
  return row
 }
 const slot=el('',{'.label':[el('GK')]})
 slot.classList.contains=c=>c==='ui-slot-selected'
 const pitch=[slot,...Array.from({length:10},()=>({...el('',{'.label':[el('Locked')]}),classList:{contains:c=>c==='locked'}}))]
 const rows=['My Club','Quality','Rarity','Position','Chemistry Style'].map(label=>el(label,{},()=>choosing=label))
 const name=Object.assign(el(),{value:'',focus(){},blur(){suggest=false},placeholder:'Type Player Name',
  dispatchEvent(evt){if(evt.type==='input')suggest=!!options.name}})
 const selection=el(q.a,{'.btn-text':[el(q.a)],'.btn-subtext':[el(String(q.r))]},()=>suggest=false)
 name.closest=s=>s==='.inline-container'?{querySelectorAll:s=>s==='.playerResultsList button'&&suggest?[selection]:
  s==='.playerResultsEmpty'&&!suggest&&name.value?[el('No results Found')]:[]}:null
 const labels=options.unrelated?['Min Price','Max Price']:['Min OVR','Max OVR']
 const rating=el(labels.join('\n'))
 function bound(index,slider=false){
  const label=labels[index]
  return Object.assign(el(),{type:slider?'range':'tel',placeholder:slider?'':'Any',className:slider?(index?'max':'min'):'ut-number-input-control',
   min:'45',max:'99',value:slider?(index?'99':'45'):'',focus(){},blur(){},
   dispatchEvent(evt){
    if(evt.type!=='input')return
    edits.push([label,this.value])
    if(options.stop)Web.stop()
    if(options.sliderOnly&&!slider)return
    if(options.desync){
     if(slider)this.value=index?'99':'45'
     return
    }
    if(options.strict&&index===0&&this.value===high.value){
     this.value='45';min.value='';low.value='45';return
    }
    if(options.strict&&index===1&&this.value===low.value){
     this.value='99';max.value='';high.value='99';return
    }
    if(index===0)low.value=min.value=this.value
    else high.value=max.value=this.value
   }})
 }
 const min=bound(0),max=bound(1),low=bound(0,true),high=bound(1,true)
 const bounds=options.reverse?[max,min]:[min,max]
 rating.children['.titles label']=(options.reverse?labels.slice().reverse():labels).map(s=>el(s))
 rating.children['input.ut-number-input-control']=bounds
 rating.children['input[type="range"].min']=[low]
 rating.children['input[type="range"].max']=[high]
 const form=el('Filter By\nSort By\nOVR Range\nThe OVR ranges from 45-99\n'+rating.innerText+'\nMy Club\nQuality\nRarity\nPosition\nChemistry Style',
  {'.ut-search-filter-control--row':rows,'.ut-double-range-control':options.missing?[]:[rating]})
 const reset=el('Reset',{},()=>{
  name.value=min.value=max.value=choosing='';suggest=false;rows[1].innerText='Quality';rows[2].innerText='Rarity'
  low.value='45';high.value='99'
 })
 const other={...q,a:'Other'}
 const search=el('Search',{},()=>{
  screen='results';page=0
  const type=name.value?'name':min.value||max.value?'ovr':'tier'
  searches.push([type,type==='ovr'?low.value:'',type==='ovr'?high.value:'',rows[1].innerText,rows[2].innerText])
  pages=options[type]||[[q]]
  if(typeof pages==='function')pages=pages(q,other)
  pages=pages.map(cards=>cards.map(player))
 })
 const nav=el('Club Search',{'button.ut-navigation-button-control':[el('Back',{},()=>screen='form')]})
 const doc={
  body:{get innerText(){return 'Est. Jan 2020\nTEST\n'+(screen==='compare'?'Compare\n'+selected.a:screen==='results'&&!pages[page].length?'No results found':'')}},
  querySelectorAll(s){
   if(s==='h1.title')return [el('Placement')]
   if(s==='.ut-squad-slot-view')return pitch
   if(s==='.sbc-requirements-checklist li')return [el('Number of Players in the Squad: 1')]
   if(s==='button.actionTab')return placed?[el('Submit')]:[]
   if(s==='button'){
    const controls=[el('Work Area')]
    if(screen==='pitch')controls.push(el('Add Player',{},()=>screen='form'))
    if(screen==='form')controls.push(reset,search)
    if(screen==='results'&&page+1<pages.length)controls.push(el('Next',{},()=>page++))
    if(screen==='compare')controls.push(el('Swap Player',{},()=>{
     placed=selected;Object.assign(slot.children,player(placed).children);screen='pitch'
    }))
    return controls
   }
   if(screen==='form'){
    if(s==='.ut-club-search-filters-view.sbc')return [form]
    if(s==='.ut-club-search-filters-view.sbc input[placeholder="Type Player Name"]')return [name]
    if(s==='button,h1,h2,h3,span,div,p,label,li')return rows
    if(s==='li'&&choosing)return ['Silver','Gold','Bronze','Team of the Week'].map(label=>el(label,{},()=>{
     rows[choosing==='Rarity'?2:1].innerText=label;choosing=''
    }))
   }
   if(screen==='results'){
    if(s==='li.listFUTItem')return pages[page]
    if(s==='.ut-navigation-bar-view')return [nav]
   }
   return []
  }
 }
 class Event{constructor(type){this.type=type}}
 const ctx=vm.createContext({document:doc,window:{},location:{pathname:'/ultimate-team/web-app/'},
  getComputedStyle:()=>({visibility:'visible'}),MouseEvent:Event,KeyboardEvent:Event,Event,
  Date:class extends Date{static now(){return now}},setTimeout(fn,ms){now+=ms;fn()}})
 for(const f of ['data.js','reference.js','directory.js','solver.js','repeat.js','web.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx)
 const Web=vm.runInContext('Web',ctx),index=vm.runInContext('SBCData.sets.push(Web.detect())-1',ctx)
 const place=()=>Web.place(index,{s:[q]},msg=>logs.push(msg))
 return {place,searches,clicks,logs,edits,q,placed:()=>placed}
}

test('name match places immediately, without touching rating or tier filters',async()=>{
 const f=fixture({name:q=>[[q]]})
 await f.place()
 assert.equal(f.placed(),f.q)
 assert.deepEqual(f.searches.map(x=>x[0]),['name'])
 assert.deepEqual(f.edits,[])
})
test('missing name suggestions, empty results or wrong identity use OVR before quality',async()=>{
 for(const name of [null,[[]],(q,other)=>[[other]]]){
  const f=fixture({name})
  await f.place()
  assert.equal(f.placed(),f.q)
  assert.deepEqual(f.searches.at(-1),['ovr','73','73','Quality','Rarity'])
  assert.equal(f.searches.length,name?2:1)
  assert.ok(f.logs.some(x=>x.includes('OVR')))
  assert.ok(!f.clicks.includes('Next'))
 }
})
test('strict ranges include the target; reversed fields and boundary OVR are handled',async()=>{
 for(const [r,lo,hi] of [[73,'72','73'],[45,'45','46'],[99,'98','99']]){
  const f=fixture({strict:true,reverse:true,q:{r}})
  await f.place()
  assert.deepEqual(f.searches,[['ovr',lo,hi,'Quality','Rarity']])
 }
})
test('multiple pages of the same OVR still match name, club, trade status and card type',async()=>{
 const f=fixture({ovr:(q,other)=>[[other,{...q,c:'12'},{...q,u:false},{...q,loan:true},{...q,evo:true},{...q,special:true}],[q]]})
 await f.place()
 assert.equal(f.placed(),f.q)
 assert.equal(f.clicks.filter(s=>s==='Next').length,1)
 assert.equal(f.searches.length,1)
})
test('range events synchronize both number fields and sliders, or safely reset before quality',async()=>{
 const f=fixture({sliderOnly:true})
 await f.place()
 assert.deepEqual(f.searches,[['ovr','73','73','Quality','Rarity']])
 const g=fixture({desync:true})
 await g.place()
 assert.deepEqual(g.searches,[['tier','','','Silver','Rarity']])
})
test('absent or unrelated numeric fields are untouched, preserving the old quality fallback',async()=>{
 for(const options of [{missing:true},{unrelated:true}]){
  const f=fixture(options)
  await f.place()
  assert.deepEqual(f.edits,[])
  assert.deepEqual(f.searches,[['tier','','','Silver','Rarity']])
 }
})
test('a required TOTW keeps its dedicated rarity search and protected cards never start a search',async()=>{
 const f=fixture({q:{r:81,special:true,totw:true}})
 await f.place()
 assert.deepEqual(f.edits,[])
 assert.deepEqual(f.searches,[['tier','','','Quality','Team of the Week']])
 for(const key of ['active','loan','evo','special']){
  const g=fixture({q:{[key]:true}})
  await assert.rejects(g.place(),/보호 카드/)
  assert.deepEqual(g.searches,[])
 }
})
test('OVR miss or ignored filters reset both values before falling back to quality',async()=>{
 for(const ovr of [[[]],(q,other)=>[[other]],(q,other)=>[[{...other,r:75}],[other]]]){
  const f=fixture({ovr})
  await f.place()
  assert.equal(f.searches.length,2)
  assert.deepEqual(f.searches.at(-1),['tier','','','Silver','Rarity'])
  assert.ok(!f.clicks.includes('Next'))
 }
})
test('ambiguity and user stop never fall through to quality or placement',async()=>{
 const f=fixture({ovr:q=>[[q,q]]})
 await assert.rejects(f.place(),/동일 카드 여러 장/)
 assert.equal(f.searches.length,1)
 assert.equal(f.placed(),null)
 const g=fixture({stop:true})
 await assert.rejects(g.place(),/중지/)
 assert.equal(g.searches.length,0)
 assert.equal(g.placed(),null)
})
test('tier fallback can still paginate, but exhausted searches never place a similar card',async()=>{
 const f=fixture({ovr:[[]],tier:(q,other)=>[[other],[q]]})
 await f.place()
 assert.equal(f.clicks.filter(x=>x==='Next').length,1)
 assert.equal(f.placed(),f.q)
 const g=fixture({name:[[]],ovr:[[]],tier:q=>[[{...q,u:false}]]})
 await assert.rejects(g.place(),/일치 카드 없음/)
 assert.equal(g.placed(),null)
 assert.deepEqual(g.searches.map(x=>x[0]),['name','ovr','tier'])
})
