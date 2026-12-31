// SPDX-License-Identifier: GPL-3.0-only
// Exercise the public scanner against visible rows and buttons, with a virtual clock.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const page=(start,n=20)=>Array.from({length:n},(_,i)=>start+i)

function fixture(total,pages,{interrupt,delayNext=0,filtered,recentFault,bands,ratings={},incomplete=[]}={}){
 let now=0,shown=0,index=0,screen='Home',club='TEST'
 let choosing=false,rarity='',showFiltered=false
 let sorting=false,byRecent=false
 const clicks=[],reports=[],searches=[],logs=[]
 const element=(innerText,children={},click)=>({
  innerText,classList:{contains:()=>false},getClientRects:()=>[1],closest:()=>null,
  querySelectorAll:s=>children[s]||[],querySelector:s=>children[s]?.[0]||null,
  scrollIntoView(){},getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),
  dispatchEvent:e=>{if(e.type==='click'){clicks.push(innerText);click?.()}}
 })
 function card(id){
  const img=['flags/1','leagues/1','clubs/'+id].map(k=>({src:'/img/'+k+'.png'}))
  if(incomplete.includes(id))img.pop()
  return element('',{img,'.name':[element(id===null?'':'P'+id)],'.rating':[element(String(ratings[id]??76))],
   '.position,.otherPositions':[element('ST')],'.player.item':[{className:'player item common'}]})
 }
 let rows=pages.map(p=>p.map(card))
 function input(i,range){
  return Object.assign(element(''),{min:'45',max:'99',type:range?'range':'tel',value:'',getAttribute(){return null},
   focus(){},blur(){},dispatchEvent(e){
    if(e.type!=='input')return
    if(bands.stopOnInput===searches.length+1){delete bands.stopOnInput;Web.stop()}
    if(bands.frozen===searches.length+1){this.value=range?this[i?'max':'min']:'';return}
    if(!range&&bands.onlySliders)return
    numbers[i].value=sliders[i].value=this.value
   }})
 }
 const numbers=[input(0,false),input(1,false)],sliders=[input(0,true),input(1,true)]
 const reset=()=>{for(let i=0;i<2;i++){numbers[i].value='';sliders[i].value=i?'99':'45'}}
 reset()
 function filter(){
  const labels=bands.invalid?['Min Price','Max Price']:['Min OVR','Max OVR']
  return element(labels.join('\n'),{'.titles label':labels.map(s=>element(s)),
   'input.ut-number-input-control':numbers,'input[type="range"].min':[sliders[0]],'input[type="range"].max':[sliders[1]]})
 }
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
  body:{get innerText(){return 'Est. Jan 2020\n'+club+'\nPlayers\n'+(total===null?'':total+' Items')+
    (showFiltered&&!specials.length||bands&&screen==='My Club Players'&&!rows[index].length&&!bands.spinner?'\nNo results found':'')}},
  querySelectorAll(s){
   if(s==='h1.title')return [element(screen)]
   if(s==='button.ut-tab-bar-item')return ['Club','Squads'].map(label=>element(label,{},()=>screen=label))
   if(s==='.ut-squad-slot-view .rating')return recentFault==='active'?[]:[element('76')]
   if(s==='.ut-squad-slot-view')return [card(1)]
   if(screen==='Squads')return [element('Active Squad')]
   if(screen==='Club')return [element('Players',{},()=>show(0))]
   if(screen==='Club Search'){
    if(s==='.ut-club-search-filters-view'&&bands&&bands.hide!==searches.length+1)return [element('Club Search',{'.ut-double-range-control':[filter()]})]
    if(s==='.ut-double-range-control'&&bands&&bands.hide!==searches.length+1)return [filter()]
    if(!['button','li','button,h1,h2,h3,span,div,p,label,li'].includes(s))return []
    const recentOption=element('Most Recent',{},()=>{byRecent=true;sorting=recentFault==='open'})
    if(sorting)return [recentOption]
    if(s==='li')return choosing?[element('Team of the Week',{},()=>{choosing=false;rarity='Team of the Week'})]:[]
    return [element('Reset',{},()=>{rarity='';byRecent=false;reset()}),
     element(byRecent&&recentFault!=='sort'?'Most Recent':'Rating High to Low',{},()=>sorting=true),
     element(rarity||'Rarity',{},()=>choosing=true),element('Search',{},()=>{
      showFiltered=!!rarity
      if(byRecent&&recentFault==='switch')club='OTHER'
      if(bands&&!byRecent&&!rarity){
       const [lo,hi]=sliders.map(s=>+s.value)
       searches.push([lo,hi])
       const result=bands.results(lo,hi)
       rows=(result.length?result:[[]]).map(p=>p.map(card))
       if(bands.switchOn===searches.length)club='OTHER'
      }
      show(byRecent&&recentFault==='previous'?1:0)
     })]
   }
   if(screen!=='My Club Players')return []
   if(s==='li.listFUTItem.has-auction-data'&&recentFault==='auction')return [rows[index][0]]
   if(s==='li.listFUTItem'||s==='.paginated li.listFUTItem')return showFiltered?specials:rows[index]
   if(s!=='button')return []
   const buttons=[element(bands&&!rows[index].length?'Modify Search':'Search',{},()=>screen='Club Search')]
   if(index>0)buttons.push(element('Previous',{},()=>{
    show(index-1)
    const refresh=bands?.onPrevious?.(searches.at(-1),index)
    if(refresh)rows[index]=refresh.map(card)
   }))
   if(!showFiltered&&index+1<rows.length&&now-shown>=delayNext)buttons.push(element('Next',{},advance))
   return buttons
  }
 }
 const context=vm.createContext({
  document,window:{},location:{pathname:'/ultimate-team/web-app/'},getComputedStyle:()=>({visibility:'visible'}),
  MouseEvent:class{constructor(type){this.type=type}},Event:class{constructor(type){this.type=type}},KeyboardEvent:class{constructor(type){this.type=type}},
  Date:class extends Date{static now(){return now}},
  setTimeout(fn,ms){now+=ms;fn()}
 })
 for(const f of ['data.js','reference.js','directory.js','solver.js','repeat.js','web.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),context)
 const Web=vm.runInContext('Web',context)
 const scan=(protect=false,reference=[],resume=false)=>Web.scan(s=>logs.push(s),protect,resume,[],r=>reports.push(r),reference)
 return {Web,clicks,reports,scan,searches,logs}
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
  const {scan,Web,clicks,logs}=fixture(count,[page(1),page(21,3)])
  const cards=await scan()
  const shown=count===null?'웹앱 수량 미표시':'웹앱 표시 '+count+'장'
  assert.equal(logs.at(-1),'수집 결과 · '+shown+' · 수집 23장')
  assert.deepEqual(Array.from(cards,q=>q.a).sort(),page(1,23).map(i=>'P'+i).sort())
  assert.equal(Web.pending(),0)
  assert.deepEqual(clicks.filter(x=>x==='Next'||x==='Previous'),['Next'])
 }
})
test('ignore unreadable rows and duplicates, preserve active squad protection',async()=>{
 const {scan,logs}=fixture(25,[page(1),[20,null,21,22]])
 const cards=await scan(true,[{a:'Old card',r:76,n:'1',l:'1',c:'77'}])
 assert.match(logs.at(-1),/미확인 카드 있음/)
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

const ranges=[[84,99],[80,83],[75,79],[45,74]]
function splitFixture(options={}){
 const ratings=options.ratings||{1:99,2:84,3:83,4:80,5:79,6:75,7:74,8:45}
 function results(lo,hi){
  const all=Object.keys(ratings).map(Number).filter(i=>ratings[i]>=lo&&ratings[i]<=hi)
  return Array.from({length:Math.ceil(all.length/20)},(_,i)=>all.slice(20*i,20*i+20))
 }
 const bands={results,...options}
 return fixture(options.total??804,[[1]],{ratings,bands,interrupt:options.interrupt,incomplete:options.incomplete})
}
test('club scans use four exact, disjoint ranges including 84/83, preserve icons and active protection',async()=>{
 for(const onlySliders of [false,true]){
  const {scan,searches,reports,Web,logs}=splitFixture({onlySliders,incomplete:[2],total:8})
  const cards=await scan(true)
  assert.deepEqual(searches,ranges)
  assert.deepEqual(Array.from(cards,q=>q.r),[45,74,75,79,80,83,84,99])
  assert.deepEqual(Array.from(cards.filter(q=>q.active),q=>q.a),['P1'])
  assert.equal(cards.find(q=>q.a==='P2').incomplete,true)
  assert.equal(reports.length,1)
  assert.equal(reports[0].count,8)
  assert.equal(reports[0].incomplete,1)
  assert.match(logs.at(-1),/미확인 카드 있음/)
  assert.deepEqual(Array.from(reports[0].pages,p=>p.range),ranges.map(b=>b.join('–')))
  assert.equal(Web.pending(),0)
 }
})
test('empty bands require explicit empty results, and an all-empty rescan never erases prior cards',async()=>{
 const single=splitFixture({ratings:{1:83}})
 assert.deepEqual(Array.from(await single.scan(),q=>q.r),[83])
 assert.deepEqual(single.searches,ranges)
 assert(single.clicks.includes('Modify Search'))
 for(const spinner of [true,false]){
  const f=splitFixture({spinner,results:()=>[]})
  await assert.rejects(f.scan())
  assert.equal(f.reports.length,0)
  assert.equal(f.searches.length,spinner?1:4)
  assert(!f.searches.some(([lo,hi])=>lo===45&&hi===99))
 }
})
test('visible malformed, frozen, disappearing and ignored controls never switch to an unrestricted scan',async()=>{
 for(const opts of [{invalid:true},{frozen:1},{frozen:3},{hide:2},{switchOn:3},{results:()=>[[7]]}]){
  const f=splitFixture(opts)
  await assert.rejects(f.scan())
  assert.equal(f.reports.length,0)
  assert.deepEqual(f.searches,ranges.slice(0,f.searches.length))
 }
 const legacy=fixture(3,[[1,2,3]])
 assert.equal((await legacy.scan()).length,3)
 assert.ok(legacy.logs.some(s=>s.includes('OVR 필터 없음')))
})
test('stopping between ranges resumes the unfinished band without replaying completed ranges',async()=>{
 const f=splitFixture({stopOnInput:3})
 await assert.rejects(f.scan())
 assert.equal(f.reports.length,0)
 assert.ok(f.Web.pending())
 assert.deepEqual(f.searches,ranges.slice(0,2))
 f.Web.start()
 const cards=await f.scan(false,[],true)
 assert.deepEqual(f.searches,ranges)
 assert.equal(cards.length,8)
 assert.equal(f.Web.pending(),0)
})
test('score-only pass narrows OVR bands, skips resolved targets and never returns a replacement list',async()=>{
 const reference=await splitFixture().scan()
 const f=splitFixture()
 const key=id=>f.Web.cardKey(reference.find(q=>q.a==='P'+id))
 const missing=new Set([key(1),key(3),key(4),key(6),key(8)])
 const found=new Map([[key(1),200],[key(4),100]])
 const run=()=>f.Web.scan(()=>{},true,false,[],()=>assert.fail('inventory report'),reference,{missing,found})
 assert.equal((await run()).length,0)
 assert.deepEqual(f.searches,[[82,83],[75,76],[45,46]])
 assert.ok(!f.clicks.includes('Squads'))
 assert.equal(f.Web.pending(),0)
 assert.equal(found.size,2)
 const calls=f.clicks.length
 missing.clear()
 assert.equal((await run()).length,0)
 assert.equal(f.clicks.length,calls)
})
test('a score probe cannot consume or overwrite a stopped inventory scan, or leave a checkpoint of its own',async()=>{
 const f=splitFixture({stopOnInput:2})
 const reference=await splitFixture().scan()
 const probe={missing:new Set(reference.map(f.Web.cardKey)),found:new Map()}
 await assert.rejects(f.scan())
 const before=f.Web.pending(),clicks=f.clicks.length
 assert.ok(before)
 f.Web.start()
 for(const resume of [false,true]){
  await assert.rejects(f.Web.scan(()=>{},false,resume,[],()=>{},reference,probe),/이어서 수집 대기/)
  assert.equal(f.Web.pending(),before)
  assert.equal(f.clicks.length,clicks)
 }
 assert.equal((await f.scan(false,[],true)).length,8)
 assert.equal(f.Web.pending(),0)
 const g=splitFixture({stopOnInput:2})
 await assert.rejects(g.Web.scan(()=>{},false,false,[],()=>{},reference,probe))
 assert.equal(g.Web.pending(),0)
 assert.equal(probe.found.size,0)
})
test('resuming an ignored range filter reopens that search and keeps earlier completed cards',async()=>{
 let ignored=true
 const f=splitFixture({results(lo,hi){
  if(lo===84)return [[1,2]]
  if(lo===80&&ignored){ignored=false;return [[1,2]]}
  return [lo===80?[3,4]:lo===75?[5,6]:[7,8]]
 }})
 await assert.rejects(f.scan(),/OVR/)
 assert.equal(f.reports.length,0)
 f.Web.start()
 const cards=await f.scan(false,[],true)
 assert.deepEqual(f.searches,[ranges[0],ranges[1],...ranges.slice(1)])
 assert.equal(cards.length,8)
 assert.equal(f.Web.pending(),0)
})
test('resume preserves completed bands and current band cards after a stopped Next',async()=>{
 const ratings={1:95,2:80,...Object.fromEntries(page(3,25).map(i=>[i,76])),28:65}
 const f=splitFixture({ratings,interrupt:'stop'})
 await assert.rejects(f.scan())
 assert.equal(f.reports.length,0)
 assert.ok(f.Web.pending())
 f.Web.start()
 const cards=await f.scan(false,[],true)
 assert.deepEqual(f.searches,ranges)
 assert.equal(cards.length,28)
 assert.equal(f.Web.pending(),0)
})
test('a vanished Next on a full band end triggers narrower searches and deduplicates confirmed rows',async()=>{
 const ratings=Object.fromEntries([...page(1,20).map(i=>[i,83]),[21,80],[22,75],[23,60]])
 const f=splitFixture({ratings,results(lo,hi){
  if(lo===80&&hi===83)return [page(1)] // 80 OVR card is inaccessible here
  const ids=Object.keys(ratings).map(Number).filter(i=>ratings[i]>=lo&&ratings[i]<=hi)
  return ids.length?[ids]:[]
 }})
 const cards=await f.scan()
 assert.equal(cards.length,23)
 assert.equal(new Set(cards.map(q=>q.a)).size,23)
 assert.equal(cards.find(q=>q.a==='P21').r,80)
 assert.ok(f.searches.some(([lo,hi])=>lo===80&&hi===81))
 assert(f.logs.some(s=>s.includes('구간 재분할')))
 assert(f.searches.every(([lo,hi])=>hi<84||lo>=84))
})
test('partial overlap repairs trigger narrower searches, full repairs avoid them',async()=>{
 for(const recovered of [1,2]){
  const ratings=Object.fromEntries(page(1,43).map(i=>[i,i<=21?83:80]))
  const f=splitFixture({ratings,total:43,results(lo,hi){
   if(lo===80&&hi===83)return [page(1),page(19),[41,42,43]]
   if(lo===82&&hi===83)return [page(1),[21]]
   if(lo===80&&hi===81)return [page(22),[42,43]]
   return []
  },onPrevious([lo,hi],index){
   if(lo===80&&hi===83&&index===0)return [...page(1,20-recovered),...page(39,recovered)]
  }})
  const cards=await f.scan()
  const record=f.reports[0].pages.find(p=>p.range==='80–83'&&p.p===2)
  assert.equal(record.deficit,2)
  assert.equal(record.recovered,recovered)
  assert.deepEqual(f.searches,recovered===1?[...ranges.slice(0,2),[82,83],[80,81],...ranges.slice(2)]:ranges)
  assert.equal(cards.length,43)
  assert.ok(cards.some(q=>q.a==='P40'))
 }
})
test('unreadable rows are counted only in the final disjoint searches',async()=>{
 for(const unresolved of [false,true]){
  const f=splitFixture({ratings:{1:79,2:76},total:2,results(lo,hi){
   if(lo===75&&hi===79)return [[1,null]]
   if(lo===78&&hi===79)return [[1]]
   if(lo<=76&&hi>=76)return unresolved?[[2,null]]:[[2]]
   return []
  }})
  assert.equal((await f.scan()).length,2)
  assert.equal(f.reports[0].missing,unresolved?1:0)
  assert.equal(f.logs.at(-1).includes('미확인 카드 있음'),unresolved)
 }
})
test('genuine last page with no Next ends normally at 7, 20 and 40 cards',async()=>{
 for(const count of [7,20,40]){
  const ratings=Object.fromEntries(page(1,count).map((i,j)=>[i,83-j%4]))
  const f=splitFixture({ratings,total:count})
  const result=await f.scan()
  assert.equal(result.length,count)
  assert.equal(new Set(result.map(q=>q.a)).size,count)
  assert.equal(f.reports.length,1)
  assert.equal(f.Web.pending(),0)
  if(count===7)assert.deepEqual(f.searches,ranges)
  assert.ok(f.searches.length<=10)
 }
})
