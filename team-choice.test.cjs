// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test')
const assert=require('node:assert/strict')
const S=require('./solver'),R=require('./reference'),{sets}=require('./data')
const city='Manchester City OR Newcastle Utd: Min. 2 Players'
const benfica='SL Benfica OR Sporting CP: Min. 2 Players'
const parse=(line,choices={},badges=[],name='Test')=>S.parseChallenge(name,['GK','ST'],
 [...[line].flat(),'Number of Players in the Squad: 2'],new Map([[line,{c:badges}]]),new Map(Object.entries(choices)))
function verify(d,ids){
 assert.deepEqual(d.errors,[])
 assert.equal(d.rules[0].field,'c')
 assert.deepEqual(d.rules[0].values,ids)
}
test('Manchester City OR Newcastle Utd needs one explicit choice, which remains editable',()=>{
 const d=parse(city)
 assert.match(d.errors[0],/동명 구단/)
 assert.deepEqual(d.rules,[])
 assert.deepEqual(d.clubChoices,[{key:'manchester city',label:'Manchester City',selected:'',options:[
  {id:'10',league:'Premier League (ENG 1)',side:'men'},
  {id:'116017',league:'Barclays WSL (ENG 1)',side:'women'}
 ]}])
 assert.throws(()=>S.eligible(d,{protect:''}),/동명 구단/)
 for(const id of ['10','116017']){
  const selected=parse(city,{'manchester city':id})
  verify(selected,[id,'13'])
  assert.equal(selected.rules[0].v,2)
  assert.deepEqual(selected.clubChoices,[{...d.clubChoices[0],selected:id}])
  const i=sets.push(selected)-1
  const pair=c=>[c,'13'].map((c,j)=>({c,a:'Card '+j,l:c==='116017'?'2216':'13',n:'14',r:75,u:true}))
  try{
   assert.ok(S.check(i,pair(id)).valid)
   assert.ok(!S.check(i,pair(id==='10'?'116017':'10')).valid)
  }finally{sets.pop()}
 }
})
test('aliases share a choice key and duplicate labels or IDs do not create extra options',()=>{
 const other='Man City OR Manchester City OR Newcastle United: Min. 1 Player'
 const d=parse([city,other],{'manchester city':'10'})
 verify(d,['10','13'])
 assert.deepEqual(d.rules[1].values,['10','13'])
 assert.equal(d.clubChoices.length,1)
 assert.equal(d.clubChoices[0].options.length,2)
 assert.equal(d.clubChoices[0].label,'Manchester City')
 verify(parse('Newcastle United: Min. 1 Player'),['13'])
})
test('Benfica and Sporting resolve without assigning the chosen side to the other club',()=>{
 const d=parse(benfica)
 assert.deepEqual(d.clubChoices[0].options,[
  {id:'234',league:'Liga Portugal (POR 1)',side:'men'},
  {id:'131358',league:'Liga Portugal Feminino (POR 1)',side:'women'}
 ])
 for(const id of ['234','131358'])verify(parse(benfica,{'sl benfica':id}),[id,'237'])
 verify(parse('FC Porto OR Sporting CP: Min. 1 Player'),['236','237'])
 assert.deepEqual(parse('Nacional: Min. 1 Player').clubChoices[0].options,[
  {id:'111325',league:'Libertadores (LIB)',side:'men'},
  {id:'1891',league:'Liga Portugal (POR 1)',side:'men'}
 ])
})
test('multiple ambiguous clubs in a single OR remain independently selectable',()=>{
 const line='Manchester City OR SL Benfica: Min. 1 Player'
 const d=parse(line,{'manchester city':'10'})
 assert.deepEqual(d.clubChoices.map(q=>q.selected),['10',''])
 assert.ok(d.errors.length)
 assert.deepEqual(d.rules,[])
 verify(parse(line,{'manchester city':'116017','sl benfica':'234'}),['116017','234'])
 for(const wrong of ['13','234','999999','',10]){
  const bad=parse(city,{'manchester city':wrong})
  assert.ok(bad.errors.length)
  assert.equal(bad.clubChoices[0].selected,'')
 }
})
test('every shared name in the bundled directory offers exactly its own IDs and leagues',()=>{
 const grouped=new Map()
 for(const [league,,teams] of R.leagues)for(const [name,id] of teams){
  if(!grouped.has(name))grouped.set(name,[])
  grouped.get(name).push([id,league])
 }
 for(const [name,entries] of grouped){
  if(entries.length<2)continue
  const line='Club: '+name+': Min. 1 Player'
  const [q]=parse(line).clubChoices
  assert.deepEqual(q.options.map(x=>[x.id,x.league]),entries,name)
  for(const {id,side} of q.options){
   assert.ok(['men','women'].includes(side),name)
   verify(parse(line,{[q.key]:id}),[id])
  }
 }
})
test('badges and qualified labels take priority and inconsistent evidence remains blocked',()=>{
 const chosen={'manchester city':'10'}
 for(const badges of [['116017'],['116017','13'],['116017','116017']]){
  const d=parse(city,chosen,badges)
  verify(d,['116017','13'])
  assert.deepEqual(d.clubChoices,[])
 }
 assert.equal(parse(city,{},['13']).clubChoices[0].selected,'')
 verify(parse(city,chosen,['13']),['10','13'])
 const qualified='Manchester City (Barclays WSL): Min. 1 Player'
 const d=parse(qualified,chosen)
 verify(d,['116017'])
 assert.deepEqual(d.clubChoices,[])
 for(const invalid of [parse(qualified,chosen,['10']),parse(city,chosen,['10','116017']),parse(city,chosen,['234'])]){
  assert.ok(invalid.errors.length)
  assert.deepEqual(invalid.rules,[])
 }
})
test('legacy fixture defaults can be changed or cleared but cannot override badges',()=>{
 const fixture=(choices,badges)=>parse('FC Barcelona OR Real Sociedad: Min. 1 Player',choices,badges,'FC Barcelona - Real Sociedad')
 const d=fixture()
 verify(d,['241','457'])
 assert.deepEqual(d.clubChoices.map(q=>[q.selected,q.defaultId]),[['241','241'],['457','457']])
 verify(fixture({'fc barcelona':'116325'}),['116325','457'])
 assert.ok(fixture({'fc barcelona':''}).errors.length)
 assert.ok(fixture({'fc barcelona':'457'}).errors.length)
 verify(fixture({'fc barcelona':'241'},['116325']),['116325','457'])
})
test('refresh keeps exact IDs, deduplicates existing choices and leaves unknown sides blank',t=>{
 t.after(()=>S.setDirectory(null))
 const groups=Object.fromEntries(R.leagues.map(([name,l,teams])=>[l,{name,teams}]))
 S.setDirectory({total:R.leagues.length,groups})
 const d=parse(city,{'manchester city':'10'})
 verify(d,['10','13'])
 assert.equal(d.clubChoices[0].options.length,2)
 S.setDirectory({total:1,groups:{98765:{name:'New League',teams:[['Manchester City','987654']]}}})
 const extra=parse(city,{'manchester city':'987654'})
 verify(extra,['987654','13'])
 assert.deepEqual(extra.clubChoices[0].options.at(-1),{id:'987654',league:'New League',side:''})
 S.setDirectory(null)
 assert.ok(parse(city,{'manchester city':'987654'}).errors.length)
})
