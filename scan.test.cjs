// SPDX-License-Identifier: GPL-3.0-only
// Exercise the public scanner against visible rows and buttons, with a virtual clock.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const page=(start,n=20)=>Array.from({length:n},(_,i)=>start+i)

function fixture(total,pages,{interrupt,delayNext=0,filtered,recentFault}={}){
 let now=0,shown=0,index=0,screen='Home',club='TEST'
 let choosing=false,rarity='',showFiltered=false
 let sorting=false,byRecent=false
 const clicks=[],reports=[]
 const element=(innerText,children={},click)=>({
  innerText,classList:{contains:()=>false},getClientRects:()=>[1],closest:()=>null,
  querySelectorAll:s=>children[s]||[],querySelector:s=>children[s]?.[0]||null,
  scrollIntoView(){},getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),
  dispatchEvent:e=>{if(e.type==='click'){clicks.push(innerText);click?.()}}
 })
 function card(id){
  const img=['flags/1','leagues/1','clubs/'+id].map(k=>({src:'/img/'+k+'.png'}))
  return element('',{img,'.name':[element(id===null?'':'P'+id)],'.rating':[element('76')],
   '.position,.otherPositions':[element('ST')],'.player.item':[{className:'player item common'}]})
 }
 const rows=pages.map(p=>p.map(card))
 const specials=(filtered||[]).map(id=>{
  const row=card(id)
  row.querySelector('.player.item').className='player item special'
  return row
 })
 function show(i){index=i;shown=now;screen='My Club Players'}
 function advance(){
  if(interrupt==='stuck')return
  if(interrupt==='stop'){Web.stop();interrupt=null}
  if(interrupt==='switch')club='OTHER'
  show(index+1)
 }
 const document={
  body:{get innerText(){return 'Est. Jan 2020\n'+club+'\nPlayers\n'+(total===null?'':total+' Items')+(showFiltered&&!specials.length?'\nNo results found':'')}},
  querySelectorAll(s){
   if(s==='h1.title')return [element(screen)]
   if(s==='button.ut-tab-bar-item')return ['Club','Squads'].map(label=>element(label,{},()=>screen=label))
   if(s==='.ut-squad-slot-view .rating')return recentFault==='active'?[]:[element('76')]
   if(s==='.ut-squad-slot-view')return [card(1)]
   if(screen==='Squads')return [element('Active Squad')]
   if(screen==='Club')return [element('Players',{},()=>show(0))]
   if(screen==='Club Search'){
    const recentOption=element('Most Recent',{},()=>{byRecent=true;sorting=recentFault==='open'})
    if(sorting)return [recentOption]
    if(s==='li')return choosing?[element('Team of the Week',{},()=>{choosing=false;rarity='Team of the Week'})]:[]
    return [element('Reset',{},()=>{rarity='';byRecent=false}),
     element(byRecent&&recentFault!=='sort'?'Most Recent':'Rating High to Low',{},()=>sorting=true),
     element(rarity||'Rarity',{},()=>choosing=true),element('Search',{},()=>{
      showFiltered=!!rarity
      if(byRecent&&recentFault==='switch')club='OTHER'
      show(byRecent&&recentFault==='previous'?1:0)
     })]
   }
   if(screen!=='My Club Players')return []
   if(s==='li.listFUTItem.has-auction-data'&&recentFault==='auction')return [rows[index][0]]
   if(s==='li.listFUTItem'||s==='.paginated li.listFUTItem')return showFiltered?specials:rows[index]
   if(s!=='button')return []
   const buttons=[element('Search',{},()=>screen='Club Search')]
   if(index>0)buttons.push(element('Previous',{},()=>show(index-1)))
   if(!showFiltered&&index+1<pages.length&&now-shown>=delayNext)buttons.push(element('Next',{},advance))
   return buttons
  }
 }
 const context=vm.createContext({
  document,window:{},location:{pathname:'/ultimate-team/web-app/'},getComputedStyle:()=>({visibility:'visible'}),
  MouseEvent:class{constructor(type){this.type=type}},Date:class extends Date{static now(){return now}},
  setTimeout(fn,ms){now+=ms;fn()}
 })
 for(const f of ['data.js','reference.js','directory.js','solver.js','repeat.js','web.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),context)
 const Web=vm.runInContext('Web',context)
 const scan=(protect=false,reference=[])=>Web.scan(()=>{},protect,false,[],r=>reports.push(r),reference)
 return {Web,clicks,reports,scan}
}

test('recent arrivals verify Most Recent and only read the first club page with optional active protection',async()=>{
 for(const protect of [true,false]){
  const {Web,clicks}=fixture(750,[page(1),page(21)])
  const cards=protect?await Web.recentCards('TEST',()=>{}):await Web.recentCards('TEST',()=>{},false)
  assert.deepEqual(clicks,[...(protect?['Squads','Active Squad']:[]),'Club','Players','Search','Reset','Rating High to Low','Most Recent','Search'])
  assert.deepEqual(Array.from(cards,q=>q.a),page(1).map(i=>'P'+i))
  assert.deepEqual(Array.from(cards.filter(q=>q.active),q=>q.a),protect?['P1']:[])
  assert.equal(Web.pending(),0)
 }
})
test('recent arrivals reject another account, unverifiable sort or protection, later pages and auction results',async()=>{
 for(const recentFault of ['switch','sort','open','active','previous','auction']){
  const {Web,clicks}=fixture(40,[page(1),page(21)],{recentFault})
  await assert.rejects(Web.recentCards('TEST',()=>{}),undefined,recentFault)
  assert.ok(!clicks.includes('Next'))
 }
 const {Web,clicks}=fixture(3,[page(1,3)])
 await assert.rejects(Web.recentCards('OTHER',()=>{}))
 assert.deepEqual(clicks,[])
})
test('recent arrivals leave a stopped full scan checkpoint intact',async()=>{
 const {Web,scan}=fixture(40,[page(1),page(21)],{interrupt:'stop'})
 await assert.rejects(scan())
 const pending=Web.pending()
 assert.ok(pending)
 Web.start()
 await Web.recentCards('TEST',()=>{},false)
 assert.equal(Web.pending(),pending)
})
test('TOTW filter checks only matching pages, keeps roster identities and distinguishes zero results',async()=>{
 for(const filtered of [[1,99],[]]){
  const {Web,clicks}=fixture(400,[page(1),page(21)],{filtered})
  const pool=[1,2,3].map(id=>({a:'P'+id,r:76,c:String(id),n:'1',l:'1',special:id<3,pos:['ST']}))
  const matched=await Web.filteredRarity('totw',pool,()=>{})
  assert.deepEqual(clicks,['Club','Players','Search','Reset','Rarity','Team of the Week','Search'])
  assert.deepEqual(matched.map(Web.cardKey),pool.map(Web.cardKey))
  assert.deepEqual(matched.map(q=>q.totw),[!!filtered.length,false,false])
 }
})
test('club count is advisory even when it equals an intermediate page or is missing',async()=>{
 for(const count of [23,24,800,20,18,0,null]){
  const {scan,Web,clicks}=fixture(count,[page(1),page(21,3)])
  const cards=await scan()
  assert.deepEqual(Array.from(cards,q=>q.a).sort(),page(1,23).map(i=>'P'+i).sort())
  assert.equal(Web.pending(),0)
  assert.deepEqual(clicks.filter(x=>x==='Next'||x==='Previous'),['Next'])
 }
})
test('ignore unreadable rows and duplicates, preserve active squad protection',async()=>{
 const {scan}=fixture(25,[page(1),[20,null,21,22]])
 const cards=await scan(true,[{a:'Old card',r:76,n:'1',l:'1',c:'77'}])
 assert.equal(cards.length,22)
 assert.equal(new Set(cards.map(q=>q.a)).size,22)
 assert.ok(!cards.some(q=>q.a==='Old card'))
 assert.deepEqual(Array.from(cards.filter(q=>q.active),q=>q.a),['P1'])
 assert.ok(cards.some(q=>q.a==='P22'&&!q.active))
})
test('a completely unreadable list cannot replace the previous inventory',async()=>{
 const {scan,reports}=fixture(1,[[null]])
 await assert.rejects(scan())
 assert.equal(reports.length,0)
})
test('late Next still advances even after reaching the displayed count',async()=>{
 const {scan}=fixture(20,[page(1),[21]],{delayNext:3600})
 assert.equal((await scan()).length,21)
})
test('overlap recovery never stops at an intermediate total or pads a persistent gap',async()=>{
 const {scan,clicks,reports}=fixture(39,[page(1),page(20),[41,42]])
 const cards=await scan()
 assert.ok(clicks.includes('Previous'))
 assert.equal(cards.length,41)
 assert.ok(cards.some(q=>q.a==='P42')&&!cards.some(q=>q.a==='P40'))
 assert.equal(reports[0].count,41)
 assert.equal(reports[0].total,39)
})
test('resume after a stop keeps the current scan and finishes at the last page',async()=>{
 const {scan,Web}=fixture(300,[page(1),page(21),[41,42]],{interrupt:'stop'})
 await assert.rejects(scan())
 assert.ok(Web.pending())
 Web.start()
 const cards=await Web.scan(()=>{},false,true)
 assert.equal(cards.length,42)
 assert.equal(Web.pending(),0)
})
test('stop, club switch and a stuck Next cannot commit a partial scan',async()=>{
 for(const interrupt of ['stop','switch','stuck']){
  const {scan,reports,clicks}=fixture(20,[page(1),[21]],{interrupt})
  await assert.rejects(scan())
  assert.ok(clicks.includes('Next'))
  assert.equal(reports.length,0)
 }
})
