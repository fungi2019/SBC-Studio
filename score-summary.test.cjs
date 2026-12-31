// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const source=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
const Protection=require('./protection')
const Web=vm.runInNewContext(source('web.js')+'\nWeb',{Solver:require('./solver')})
const lib={}
vm.runInNewContext(source('score-summary.js'),{Web,Protection,module:lib})
const {build,link,encode,inventory,physical,transfers}=lib.exports
const card=(a,r,extra)=>({a,r,n:'10',l:'2',c:'20',pos:['CM'],u:true,special:false,...extra})
function promo(a,bioLabel,bioScore,extra){
 const edition=Protection.describe({special:true,bioLabel})
 return card(a,85,{special:true,bioLabel,edition,bioScore,...extra})
}
const observed=(...pairs)=>new Map(pairs.map(([q,v])=>[Web.cardKey(q),v]))
const stats=r=>[r.key,r.count,r.known,r.points]
test('gross score counts each eligible club card once, with base rares and protection flags intact',()=>{
 const cards=[card('A',45),card('B',64,{rare:true}),card('C',65),card('D',74,{protected:true}),
  card('E',75,{active:true}),card('F',99,{u:false,rare:true}),promo('Special','FUT Champions',2625)]
 const scores=observed([cards[0],4],[cards[2],10],[cards[3],12],[cards[4],20],[cards[5],900])
 const before=structuredClone(cards)
 const r=build(cards,scores)
 assert.deepEqual(stats(r.total),['total',7,6,3571])
 assert.deepEqual(Array.from(r.groups,stats),[
  ['bronze',2,1,4],['silver',2,2,22],['gold',2,2,920],['special',1,1,2625]])
 assert.deepEqual(Array.from(r.promos,stats),[['promo:fut-champions',1,1,2625]])
 assert.equal(r.excluded,0)
 assert.deepEqual(cards,before)
})
test('special subtotals include new promos, ICON, Hero, TOTW, evolutions and unknowns without estimating',()=>{
 const cards=[promo('One','FC Heritage',500),promo('Two','FC Heritage',0),promo('Three','ICON',900),
  promo('Four','Hero',400),promo('Five','Team of the Week',200),
  card('Six',68,{special:true,points:9999}),card('Seven',79,{evo:'completed'}),
  promo('Eight','Future Promo',300,{evo:'progress'})]
 const r=build(cards,observed([cards[0],800],[cards[6],100]))
 assert.deepEqual(stats(r.total),['total',8,5,2400])
 assert.deepEqual(stats(r.groups[3]),['special',8,5,2400])
 assert.deepEqual(Array.from(r.promos,stats),[
  ['icon',1,1,900],['promo:fc-heritage',2,1,800],['hero',1,1,400],['totw',1,1,200],
  ['evo',1,1,100],['promo:future-promo',1,0,0],['unknown',1,0,0]])
 assert.equal(r.promos[1].label,'FC Heritage')
})
test('only positive observed scores and consistent Player Bio evidence count',()=>{
 const verified=promo('One','FUT Champions',2625)
 const cards=[verified,card('Base',83,{bioScore:999}),promo('No Label','Hero',200,{bioLabel:''}),
  promo('Conflict','ICON',300,{bioLabel:'Hero'}),promo('Negative','TOTW',-50),
  promo('Wrong type','POTM', '500'),card('Unknown',79,{score:100,points:250})]
 assert.deepEqual(stats(build(cards).total),['total',7,1,2625])
 for(const bad of [null,0,-1,1.2,'50',Infinity,NaN,Number.MAX_SAFE_INTEGER+1]){
  assert.deepEqual(stats(build([verified],observed([verified,bad])).total),['total',1,0,0])
 }
 const huge=observed([cards[1],Number.MAX_SAFE_INTEGER],[cards[6],900])
 assert.deepEqual(stats(build([cards[1],cards[6]],huge).total),['total',2,1,Number.MAX_SAFE_INTEGER])
})
test('invalid ratings, loan and incomplete cards are excluded even if a score is present',()=>{
 const cards=[card('A',44),card('B',100),card('C',69.5),card('D','70'),
  promo('E','TOTW',500,{loan:true}),promo('F','ICON',900,{incomplete:true})]
 const r=build([...cards,null],observed(...cards.map(q=>[q,100])))
 assert.equal(r.excluded,7)
 assert.deepEqual(stats(r.total),['total',0,0,0])
 assert.equal(r.promos.length,0)
 assert.equal(build([]).groups.length,4)
})
test('repeated keys cannot duplicate points or transfer a visible score across ambiguous variants',()=>{
 const first=promo('Shared','FUT Champions',400,{faceId:'100'})
 const values=observed([first,600])
 const repeated=build([first,{...first}],values)
 assert.deepEqual(stats(repeated.total),['total',1,1,600])
 assert.equal(repeated.excluded,1)
 for(const diff of [{faceId:'101'},{bioScore:700},{pos:['ST']},{u:false},promo('Shared','Winter Wildcards',500)]){
  const second={...first,...diff}
  for(const cards of [[first,second],[second,first]]){
   const r=build(cards,values)
   assert.deepEqual(stats(r.total),['total',1,0,0])
   assert.equal(r.excluded,1)
   assert.equal(r.promos[0].count,1)
   if(diff.edition)assert.equal(r.promos[0].key,'unknown')
  }
 }
 const other={...first,c:'31',bioScore:0}
 assert.deepEqual(stats(build([first,other],values).total),['total',2,1,600])
})
test('outside squad has its own verified count and includes protected, non-active cards',()=>{
 const first=card('First',85,{active:true})
 const evo=card('Evo',82,{active:false,evo:'completed'})
 const held=promo('Protected','Winter Wildcards',4100,{protected:true,active:false})
 const unavailable=card('Unknown',72,{active:true})
 const loan=card('Loan',92,{loan:true})
 const cards=[first,evo,held,unavailable,loan]
 const stored=encode(cards,observed([first,900],[evo,20],[loan,41000]))
 const before=structuredClone(cards)
 const result=inventory(cards,stored).stats
 assert.deepEqual(stats(result.total),['total',4,3,5020])
 assert.deepEqual(stats(result.outside),['outside',2,2,4120])
 assert.deepEqual(stats(result.groups[3]),['special',2,2,4120])
 assert.deepEqual(cards,before)
 const changed=cards.map(q=>({...q,active:!q.active}))
 assert.deepEqual(stats(inventory(changed,stored).stats.outside),['outside',2,1,900])
 assert.deepEqual(stats(inventory(cards.map(q=>({...q,active:true})),stored).stats.outside),['outside',0,0,0])
 assert.deepEqual(stats(inventory(cards.map(q=>({...q,active:false})),stored).stats.outside),['outside',4,3,5020])
 assert.equal(physical(cards).outside,undefined)
 assert.equal(transfers([{...first,status:'active',points:900}]).outside,undefined)
})
test('a repeated key marked active on either occurrence cannot inflate remaining points',()=>{
 const q=card('Double',83,{active:false})
 const stored=encode([q],observed([q,350]))
 for(const cards of [[q,{...q,active:true}],[{...q,active:true},q]]){
  const result=inventory(cards,stored).stats
  assert.deepEqual(stats(result.total),['total',1,1,350])
  assert.deepEqual(stats(result.outside),['outside',0,0,0])
 }
})
test('physical items keep repetitions and count unknown scores without borrowing Bio values',()=>{
 const known=card('Same',73,{points:10})
 const unknown=promo('One','Winter Wildcards',4000,{points:null})
 const r=physical([known,{...known},{...known,points:20},unknown,{...unknown,points:0},
  {...known,loan:true},{...known,incomplete:true}])
 assert.deepEqual(stats(r.total),['total',5,3,40])
 assert.deepEqual(stats(r.groups[1]),['silver',3,3,40])
 assert.deepEqual(Array.from(r.promos,stats),[['promo:winter-wildcards',2,0,0]])
 assert.equal(r.excluded,2)
})
test('transfer totals include identical physical copies across statuses and ignore sold and unrelated entries',()=>{
 const q=card('Same',78,{points:35,status:'available'})
 const rows=[q,{...q},{...q,status:'active'},{...q,status:'unsold'},
  promo('Special','FUT Champions',0,{status:'active',points:2625}),
  {...q,points:null,status:'unsold'},{...q,status:'sold'},{...q,status:'watchlist'},
  {...q,status:undefined},{...q,loan:true}]
 const before=structuredClone(rows)
 const r=transfers(rows)
 assert.deepEqual(stats(r.total),['total',6,5,2765])
 assert.deepEqual(Array.from(r.states,stats),[
  ['available',2,2,70],['unsold',2,1,35],['active',2,2,2660]])
 assert.deepEqual(stats(r.groups[2]),['gold',5,4,140])
 assert.deepEqual(Array.from(r.promos,stats),[['promo:fut-champions',1,1,2625]])
 assert.deepEqual(rows,before)
 assert.equal(transfers([{...q,status:'sold'}]).states.length,0)
})
test('picker scores are tied to the actual evolution state, source attributes and exact observed value',()=>{
 const base=card('Player',82,{faceId:'12',active:true})
 const done={...base,evo:'completed'},pending={...base,evo:'progress'}
 const cards=[base,done,pending]
 const rows=cards.map((q,i)=>({...q,a:'',points:[350,20,50][i]}))
 const scored=link(cards,rows.slice().reverse())
 assert.deepEqual(structuredClone(scored),observed([base,350],[done,20],[pending,50]))
 const restored=inventory(cards,JSON.parse(JSON.stringify(encode(cards,scored))))
 assert.deepEqual(stats(restored.stats.total),['total',3,3,420])
 assert.deepEqual(stats(restored.stats.groups[2]),['gold',1,1,350])
 assert.deepEqual(Array.from(restored.stats.promos,stats),[['evo',2,2,70]])
 assert.equal(restored.missing.size,0)
 for(const patch of [{evo:'progress'},{evo:''},{u:false},{faceId:'99'},{a:'Someone else'},
  {r:83},{n:'11'},{c:'21'},{l:'3'},{pos:['LB']},{special:true},{loan:true},{incomplete:true},
  {points:null},{points:0},{points:1.5},{points:'20'},{points:Number.MAX_SAFE_INTEGER+1}]){
  assert.equal(link([done],[{...rows[1],...patch}]).size,0,JSON.stringify(patch))
 }
 const uncertain={...done,evo:'unknown'}
 assert.equal(link([uncertain],[{...uncertain,points:20}]).size,0)
})
test('anonymous picker rows require matching multiplicity and unambiguous points, names and faces',()=>{
 const a=card('First',76,{faceId:'1'}),b=card('Second',76,{faceId:'2'})
 const row=card('',76,{points:35}),other=card('Other',64,{points:4})
 const complete=link([a,b],[row,{...row}])
 assert.deepEqual(structuredClone(complete),observed([a,35],[b,35]))
 for(const rows of [[row],[row,row,row],[row,{...row,points:75}],
  [{...row,a:'First'},{...row,a:'First'}],[{...row,faceId:'2'},{...row,faceId:'2'}],
  [{...row,a:'First',faceId:'2'},row],[{...row,faceId:'4'},row]]){
  const linked=link([a,b,other],[...rows,other])
  assert.deepEqual(structuredClone(linked),observed([other,4]))
 }
 assert.equal(link([a,{...a}],[row,row]).size,0)
})
test('name and face observations need a distinct assignment, independent of picker order',()=>{
 const a=card('A',77,{faceId:'10'}),b=card('B',77,{faceId:'20'})
 const name=card('A',77,{points:35}),face=card('',77,{points:35,faceId:'10'})
 for(const refs of [[a,b],[b,a]]){
  for(const rows of [[name,face],[face,name]])assert.equal(link(refs,rows).size,0)
 }
 // The face-only observation can use either reference when a portrait
 // is unavailable, so a later named match must be allowed to displace it.
 const blank={...b,faceId:undefined}
 for(const rows of [[name,face],[face,name]]){
  assert.deepEqual(structuredClone(link([a,blank],rows)),observed([a,35],[blank,35]))
 }
 const c=card('C',77,{faceId:'30'})
 const conflict=[name,face,card('B',77,{points:35})]
 assert.equal(link([a,blank,c],conflict).size,0)
})
test('an unidentified rarity is distinct from a confirmed non-rare in both cache directions',()=>{
 const unknown=card('A',77),ordinary={...unknown,rare:false},rare={...unknown,rare:true}
 for(const source of [unknown,ordinary,rare]){
  const record=encode([source],observed([source,35]))
  for(const target of [unknown,ordinary,rare]){
   const result=inventory([target],record)
   assert.equal(result.stats.total.known,Number(source===target))
   assert.equal(result.missing.size,Number(source!==target))
  }
 }
})
test('cache signatures survive round trips but not a changed variant, badge, face, position or trade state',()=>{
 const q=promo('Cached','Winter Wildcards',0,{faceId:'300',bioFingerprint:'first',rare:false})
 const entries=JSON.parse(JSON.stringify(encode([q],observed([q,750]))))
 assert.equal(entries.length,1)
 assert.equal(inventory([{...q,protected:true}],entries).scores.get(Web.cardKey(q)),750)
 for(const patch of [{faceId:'301'},{pos:['RW']},{u:false},{c:'21'},{l:'99'},{n:'12'},{r:84},
  {evo:'completed'},{rare:true},{special:false},{incomplete:true},{bioFingerprint:'second'},
  {bioLabel:'New season',edition:Protection.describe({special:true,bioLabel:'New season'})}]){
  const changed={...q,...patch}
  const r=inventory([changed],entries)
  assert.equal(r.scores.size,0,JSON.stringify(patch))
  assert.deepEqual([...r.missing],[Web.cardKey(changed)])
  assert.deepEqual(stats(r.stats.total),['total',1,0,0])
 }
 assert.equal(encode([q],observed([q,0])).length,0)
 assert.equal(encode([{...q,loan:true}],observed([{...q,loan:true},100])).length,0)
})
test('inventory includes confirmed partial ICONs and exposes missing coverage without using unavailable cards',()=>{
 const icon=promo('Historic','ICON',900,{incomplete:true,l:undefined,pos:[],faceId:'500'})
 const unresolved=card('Mystery',87,{special:true,incomplete:true,l:undefined,pos:[]})
 const untouched=card('New',61,{points:4000})
 const cards=[icon,unresolved,untouched,card('Loan',76,{loan:true})]
 const before=inventory(cards)
 assert.deepEqual(stats(before.stats.total),['total',3,1,900])
 assert.deepEqual(Array.from(before.stats.promos,stats),[['icon',1,1,900],['unknown',1,0,0]])
 assert.deepEqual([...before.missing],[Web.cardKey(unresolved),Web.cardKey(untouched)])
 assert.equal(before.stats.excluded,1)
 assert.equal(link([icon],[{...icon,points:1000}]).size,0)
 const entries=encode(cards,observed([icon,1000],[unresolved,600]))
 const after=inventory(cards,entries)
 assert.deepEqual(stats(after.stats.total),['total',3,2,1600])
 assert.deepEqual(Array.from(after.stats.promos,stats),[['icon',1,1,1000],['unknown',1,1,600]])
 assert.deepEqual([...after.missing],[Web.cardKey(untouched)])
 assert.deepEqual(stats(build(cards).total),['total',1,0,0])
})
