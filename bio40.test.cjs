// SPDX-License-Identifier: GPL-3.0-only
// Run the public scanner against an EA-style list and a scoped Player Bio.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const Bio40=require('./bio40.js')
const Protection=require('./protection.js')
const stats='PAC\n86\nSHO\n83\nPAS\n77\nDRI\n81\nDEF\n52\nPHY\n72'
function fixture(options={}){
 let now=0,screen='Home',active=null,article=null,club='TEST'
 const actions=[],logs=[]
 function el(innerText,children={},click,cls=''){
  return {innerText,className:cls,classList:{contains:k=>cls.split(' ').includes(k)},
   closest:()=>null,getClientRects:()=>[1],querySelectorAll:s=>children[s]||[],
   querySelector:s=>children[s]?.[0]||null,scrollIntoView(){},
   getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),
   dispatchEvent:e=>{if(e.type==='click')click?.()}}
 }
 function player(a='Fujino',type='specials',attributes=options.stats??stats,pinned=false){
  const img=['flags/163','leagues/2216','clubs/116017','players/p'+(pinned&&options.otherFace?'44078':'44077')].map(x=>({src:'/img/'+x+'.png'}))
  if(a==='Icon')img.splice(1,1)
  if(options.noFace)img.pop()
  const children={img,'.name':[el(a,{},null,'untradeable')],'.rating':[el('85')],
   '.position,.otherPositions':[el('CAM')],'.player.item':[el('',{},null,'small player item '+type+' ut-item-loaded')]}
  if(type==='evo'||a==='Graduate')children['.ut-item-player-state-indicator-view']=[el('',{},null,type==='evo'?'academy-timed-active':'academy-graduate')]
  const row=el(a+'\n85 CAM\n'+attributes,children,()=>{
   actions.push('select '+a)
   if(!options.noSelection)active=row
   if(options.stopOnSelect)Web.stop()
  })
  children['.rowContent.has-tap-callback']=[el(a,{},()=>row.dispatchEvent({type:'click'}))]
  row.classList.contains=k=>k==='selected'&&active===row
  return row
 }
 let page=[player('Base','common'),player('Fujino'),player('Loan','specials loan'),player('Evo','evo')]
 if(options.redraw)page[2]=player('Second')
 if(options.duplicate)page.push(player())
 if(options.extra)page.push(player('Icon'),player('Graduate','common'))
 const more=el(options.wrongAction?'Quick Sell':'Player Bio',{},()=>{
  actions.push('open')
  const actual=active.querySelector('.name').innerText
  const type=actual==='Evo'?'evo':['Base','Graduate'].includes(actual)?'common':'specials'
  const pinned=player(options.pinned||actual,type,options.pinnedStats,true)
  pinned.closest=s=>s.includes('.ut-player-bio-view')?article:null
  const label=options.rarity||'FUT Champions'
  const rarity=el('Rarity\n'+label,{h1:[el('Rarity')],'h2.label':[el(label)]})
  const score=options.scores?.[actual]??options.score??'2,625'
  article=el('Score: '+score+'\nFull Name\nAoba Fujino\nRarity\n'+label,{
   'li.listFUTItem':[pinned],'.ut-item-bio-row-view':options.noLabel?[]:[rarity]})
  if(options.stopInBio)Web.stop()
  if(options.switchClub)club='OTHER'
 })
 const back=el('',{},()=>{
  actions.push('back')
  if(!options.stuck)article=null
  if(options.redraw&&active===page[1]){
   // The still-visible list has the same cards, but the old disconnected row
   // has lost layout-dependent line breaks in innerText.
   const detached=page[2]
   page[2]=player('Second')
   detached.innerText='Second85CAM'
  }
  if(options.shift)page.reverse()
  if(options.changeSelection)active=page[0]
 })
 const bar=el('Player Bio',{'.ut-navigation-button-control':[back]})
 const document={
  body:{get innerText(){return 'Est. Jan 2020\n'+club+'\nPlayers\n'+page.length+' Items\nScore: 99,999'}},
  querySelectorAll(s){
   if(s==='h1.title')return [el(screen)]
   if(s==='button.ut-tab-bar-item')return [el('Club',{},()=>screen='Club')]
   if(screen==='Club')return [el('Players',{},()=>screen='My Club Players')]
   if(screen==='Club Search')return ['button','button,h1,h2,h3,span,div,p,label,li'].includes(s)?
    [el('Reset'),el('Rating High to Low'),el('Search',{},()=>screen='My Club Players')]:[]
   if(screen!=='My Club Players')return []
   if(s==='button')return [el('Search',{},()=>screen='Club Search')]
   if(s==='li.listFUTItem')return article?[...page,article.querySelector('li.listFUTItem')]:page
   if(s==='.DetailPanel button.more'&&active&&!article)return [more]
   if(s==='.ut-player-bio-view'&&article)return [article]
   if(s==='.ut-navigation-bar-view.navbar-style-secondary'&&article&&!options.noBack)return [bar]
   return []
  }
 }
 const vmctx=vm.createContext({document,window:{},location:{pathname:'/ultimate-team/web-app/'},
  getComputedStyle:()=>({visibility:'visible'}),MouseEvent:class{constructor(type){this.type=type}},
  Date:class extends Date{static now(){return now}},setTimeout(fn,ms){now+=ms;fn()}})
 for(const file of ['data','reference','directory','protection','bio40','solver','repeat','web']){
  vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),vmctx)
 }
 const Web=vm.runInContext('Web',vmctx)
 const scan=async(reference=[],probe)=>Array.from(await Web.scan(s=>logs.push(s),false,false,[],()=>{},reference,probe))
 return {Web,scan,actions,logs}
}
const find=cards=>cards.find(q=>q.a==='Fujino')
test('automatic special bio reads only matching Rarity and Score, excluding pinned, common, loan and evo rows',async()=>{
 const {actions,scan,logs}=fixture()
 const result=await scan(),q=find(result)
 assert.equal(result.length,4)
 assert.deepEqual(actions,['select Fujino','open','back'])
 assert.ok(logs.some(s=>s.includes('특수 카드 확인')))
 assert.equal(q.bioLabel,'FUT Champions')
 assert.equal(q.bioScore,2625)
 assert.equal(q.edition.key,'promo:fut-champions')
 assert.equal(q.totw,false)
 assert.equal(Protection.blocked(q),true)
 assert.ok(q.bioFingerprint)
 assert.ok(result.filter(p=>p!==q).every(p=>!p.bioLabel))
})
test('verified Rarity distinguishes TOTW, icons, heroes, and unseen campaign variants',async()=>{
 for(const [rarity,key] of [['Team of the Week','totw'],['Base Icon','icon'],['Base Hero','hero'],
  ['Winter Wildcards ICON Red','promo:winter-wildcards-icon-red'],['Future Hero','promo:future-hero']]){
  const q=find(await fixture({rarity}).scan())
  assert.equal(q.bioLabel,rarity)
  assert.equal(q.edition.key,key)
  assert.equal(q.totw,key==='totw')
 }
})
test('returning from the first Bio can replace the remaining rows without breaking collection',async()=>{
 const f=fixture({redraw:true})
 const cards=await f.scan()
 assert.equal(cards.find(q=>q.a==='Second').bioLabel,'FUT Champions')
 assert.deepEqual(f.actions,['select Fujino','open','back','select Second','open','back'])
})
test('a recovery pass may only add verified metadata to a previously unknown unique player',async()=>{
 const raw=find(await fixture({noLabel:true}).scan())
 const known=find(await fixture().scan())
 const ctx=vm.createContext({Protection})
 for(const file of ['data','reference','directory','solver','web']){
  let source=fs.readFileSync(__dirname+'/'+file+'.js','utf8')
  if(file==='web')source=source.replace('return {list30,','return {merge,list30,')
  vm.runInContext(source,ctx)
 }
 const merge=vm.runInContext('Web.merge',ctx)
 for(const duplicate of [false,true]){
  const cp={cards:new Map()}
  assert.equal(merge(cp,[{...raw,active:true}]),1)
  assert.equal(merge(cp,duplicate?[known,known]:[known]),0)
  const [q]=cp.cards.values()
  assert.equal(q.active,true)
  assert.equal(q.bioLabel,duplicate?undefined:'FUT Champions')
  assert.equal(q.edition.kind,duplicate?'unknown':'promo')
 }
})
test('cache requires unique full strong identity and never imports arbitrary saved flags',async()=>{
 const old=await fixture().scan()
 find(old).totw=true
 const same=fixture()
 const cached=find(await same.scan(old))
 assert.deepEqual(same.actions,[])
 assert.equal(cached.bioLabel,'FUT Champions')
 assert.equal(cached.totw,false)
 for(const [options,reference] of [[{stats:stats.replace('81','79')},old],[{stats:''},old],[{},[...old,find(old)]]]){
  const changed=fixture({...options,rarity:'Winter Wildcards Hero Red'})
  const q=find(await changed.scan(reference))
  assert.equal(q.bioLabel,'Winter Wildcards Hero Red')
  assert.deepEqual(changed.actions,['select Fujino','open','back'])
 }
 const dup=fixture({duplicate:true})
 assert.equal(find(await dup.scan(old)).bioLabel,undefined)
 assert.deepEqual(dup.actions,[])
})
test('unknown cards stay protected on missing or mismatched evidence',async()=>{
 for(const options of [{pinned:'Wrong'},{pinnedStats:stats.replace('86','85')},{noLabel:true},{noSelection:true},
  {wrongAction:true},{changeSelection:true},{rarity:'Loading'},{rarity:'Gold Rare'}]){
  const {scan,actions}=fixture(options)
  const q=find(await scan())
  assert.equal(q.bioLabel,undefined,JSON.stringify(options))
  assert.equal(Protection.blocked(q),true)
  if(options.noSelection||options.wrongAction)assert.deepEqual(actions,['select Fujino'])
  else assert.deepEqual(actions,['select Fujino','open','back'])
 }
})
test('lost scan page, account change and user stop fail closed without further clicks',async()=>{
 for(const [options,actions] of [[{stopOnSelect:true},['select Fujino']],[{stopInBio:true},['select Fujino','open']],
  [{switchClub:true},['select Fujino','open']],[{noBack:true},['select Fujino','open']],
  [{shift:true},['select Fujino','open','back']],[{stuck:true},['select Fujino','open','back']]]){
  const f=fixture(options)
  await assert.rejects(f.scan())
  assert.deepEqual(f.actions,actions)
 }
})
test('fingerprint uses visible outfield/GK stats only when complete',()=>{
 const q={a:'Fujino',r:85,pos:['CAM'],n:'163',l:'2216',c:'116017',u:true,special:true}
 const fp=s=>Bio40.fingerprint({innerText:s,querySelectorAll:()=>[]},q)
 assert.equal(fp(stats),fp('86 PAC 83 SHO 77 PAS 81 DRI 52 DEF 72 PHY'))
 assert.equal(fp(stats),fp('PAC SHO PAS DRI DEF PHY 86 83 77 81 52 72'))
 assert.ok(fp('DIV 83 HAN 81 KIC 74 REF 88 SPD 47 POS 84'))
 assert.equal(fp('PAC 86 SHO 83 PAS 77 DRI 81 DEF 52'),'')
})
test('separate score probe visits only target bios and leaves the original inventory untouched',async()=>{
 const reference=await fixture({extra:true}).scan()
 const f=fixture({extra:true,scores:{Base:'35',Evo:'20',Graduate:'50',Icon:'1,700'}})
 const {cardKey}=f.Web
 const original=structuredClone(reference)
 const missing=new Set(reference.map(cardKey)),found=new Map([[cardKey(find(reference)),999]])
 assert.deepEqual(await f.scan(reference,{missing,found}),[])
 assert.deepEqual(f.actions.filter(s=>s.startsWith('select ')),['select Base','select Evo','select Icon','select Graduate'])
 const values=Object.fromEntries(reference.map(q=>[q.a,found.get(cardKey(q))]))
 assert.deepEqual(values,{Base:35,Fujino:999,Loan:undefined,Evo:20,Icon:1700,Graduate:50})
 assert.equal(f.Web.pending(),0)
 assert.deepEqual(structuredClone(reference),original)
 assert.equal(missing.size,6)
})
test('score probe bypasses the special cache and rejects conflicting, duplicate or malformed observations',async()=>{
 const ref=await fixture().scan(),k=fixture().Web.cardKey(find(ref))
 for(const options of [{score:'3,375'},{pinned:'Other'},{duplicate:true},{otherFace:true},{score:'15,5'},{score:'1.5'},{score:'2 625'},
   {score:'0'},{score:'-1'},{score:'2,625\nScore: 2,625'},{score:'9007199254740992'},{rarity:'Gold Rare'},
   {changeSelection:true},{noSelection:true},{wrongAction:true},{pinnedStats:stats.replace('86','85')}]){
  const f=fixture(options),probe={missing:new Set([k]),found:new Map()}
  await f.scan(ref,probe)
  assert.equal(probe.found.get(k),options.score==='3,375'?3375:undefined,JSON.stringify(options))
  assert.equal(f.Web.pending(),0)
 }
 const f=fixture()
 await f.scan([...ref,find(ref)],{missing:new Set([k]),found:new Map()})
 assert.deepEqual(f.actions,[])
})
test('score probe requires strong partial identity and does not create a checkpoint after interruption',async()=>{
 const ref=await fixture({extra:true}).scan(),k=fixture().Web.cardKey(ref.find(q=>q.a==='Icon'))
 for(const opts of [{noFace:true},{switchClub:true},{stopInBio:true},{shift:true}]){
  const f=fixture({extra:true,...opts}),probe={missing:new Set([k]),found:new Map()}
  if(opts.noFace)await f.scan(ref,probe)
  else await assert.rejects(f.scan(ref,probe))
  assert.equal(probe.found.size,0)
  assert.equal(f.Web.pending(),0)
 }
})
