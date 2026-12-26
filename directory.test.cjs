// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test')
const assert=require('node:assert/strict')
const S=require('./solver'), R=require('./reference'), {seeds}=require('./data')
const teams=R.leagues.flatMap(([league,l,rows])=>rows.map(([name,id])=>({league,l,name,id})))
test('the player list can find Gibson by country, club, league, name or OVR',()=>{
 const {labels,playerFilter}=require('./directory')
 const card={a:'Gibson',n:'42',l:'2233',c:'131363',r:75}
 assert.deepEqual(labels(card),['Scotland',"Scottish Women's League (SCO 1)",'Glasgow City FC'])
 for(const f of ['Scotland','Glasgow City',"Scottish Women’s League",'gibs','75'])assert.ok(playerFilter(f)(card),f)
 assert.ok(!playerFilter('Scottish Prem')(card))
 assert.ok(!playerFilter('Scotland')({...card,n:'14',c:'1359'}))
})
function parse(label,mission='Test',imgs={}){
 const line=label+': Min. 1 Player'
 return S.parseChallenge(mission,['GK'],[line,'Number of Players in the Squad: 1'],new Map([[line,imgs]]))
}
function verify(label,field,ids,mission,imgs){
 const d=parse(label,mission,imgs)
 assert.deepEqual(d.errors,[],label)
 assert.equal(d.rules.length,1,label)
 const rule=d.rules[0]
 assert.equal(rule.kind,'ids',label)
 assert.equal(rule.field,field,label)
 assert.deepEqual(rule.values,Array.isArray(ids)?ids:[ids],label)
}
test('reference reproduces all 1,073 English menu entries and their relationships',()=>{
 const json=JSON.stringify(R)
 // Regression fingerprint of the original visible options in picker order.
 let h=0x811c9dc5
 for(let i=0;i<json.length;i++)h=Math.imul(h^json.charCodeAt(i),16777619)
 assert.deepEqual([json.length,h>>>0],[24912,16216212])
 assert.deepEqual(S.directoryCounts(),[166,68,839])
 for(const rows of [R.nations,R.leagues,teams.map(t=>[t.name,t.id])]){
  assert.ok(rows.every(([name,id])=>name.trim()===name&&/^[1-9]\d*$/.test(id)))
  assert.equal(new Set(rows.map(q=>q[1])).size,rows.length)
 }
 assert.equal(new Set(teams.map(t=>t.name)).size,768)
 assert.equal(teams.filter(t=>t.l==='78'||t.l==='2136').length,69)
 assert.deepEqual(R.leagues.filter(l=>!l[2].length).map(l=>l[1]),['2249'])
 assert.equal(seeds.flat().length,88)
 for(const q of seeds.flat()){
  assert.ok(R.nations.some(n=>n[1]===q.n),q.a)
  assert.ok(teams.some(t=>t.id===q.c&&t.l===q.l),q.a)
 }
})
test('every nation and both full and short forms of each league parse to the correct field',()=>{
 for(const [name,n] of R.nations)verify(name,'n',n)
 for(const [name,l] of R.leagues){
  verify(name,'l',l)
  verify(name.replace(/ \([^)]+\)$/,''),'l',l)
 }
 verify('Players from Switzerland or Korea Republic','n',['47','167'])
 verify('Ligue 1 McDonald’s','l','16')
 verify('Scottish Women’s League','l','2233')
 verify('United States','n','95')
 verify('Players from Scotland / Wales','n',['42','50'])
 assert.ok(parse('Unknown nation').errors.length)
 assert.ok(parse('England or Arsenal').errors.length)
 assert.ok(parse('Scotland or Premier League').errors.length)
 assert.ok(parse('Scotland or Not a country').errors.length)
})
test('all 839 club entries can be identified by league or badge. Ambiguities remain blocked',()=>{
 for(const {name,id,l,league} of teams){
  verify('Club: '+name+' ('+league+')','c',id)
  verify('Club: '+name,'c',id,'Test',{c:[id]})
  const same=teams.filter(t=>t.name===name)
  if(same.length>1)assert.ok(parse('Club: '+name).errors[0]?.includes('동명 구단'),name)
  else if(!['78','2136'].includes(l))verify(name,'c',id)
 }
 verify('Scotland','n','42')
 verify('Scotland','c','1359','Test',{c:['1359']})
 verify('Scotland','n','42','Test',{n:['42']})
 assert.ok(parse('Scotland','Test',{c:['1359'],n:['42']}).errors.length)
 verify('Club: Scotland (Men’s National)','c','1359')
 verify('Club: Scotland (Women’s Intl. Cup)','c','113984')
 verify('Scottish Prem','l','50')
 verify('Falkirk or Dundee United','c',['79','181'])
 verify('FK Bodø/Glimt','c','918')
 assert.ok(parse('Arsenal').errors.length)
 assert.ok(parse('Arsenal','Test',{c:['11']}).errors.length)
 assert.ok(parse('Scotland','Test',{n:['14']}).errors.length)
 assert.ok(parse('Vietnam').errors.length) // Only the national team is in this picker.
})
test('preset mappings and distinct Man Utd and Manchester Utd labels survive a fresh directory',t=>{
 t.after(()=>S.setDirectory(null))
 const extra={total:68,nations:R.nations,groups:Object.fromEntries(R.leagues.map(([name,l,teams])=>[l,{name,teams}]))}
 for(const db of [null,extra]){
  S.setDirectory(db)
  verify('RB Leipzig or Borussia Dortmund','c',['112172','22'],'RB Leipzig - Borussia Dortmund')
  verify('Borussia Dortmund','c','22')
  verify('RB Leipzig','c','116021','Test',{c:['116021']})
  verify('Arsenal or Manchester United','c',['1','11'],'Arsenal - Manchester United')
  verify('Players from FC Barcelona or Real Sociedad','c',['241','457'],'FC Barcelona - Real Sociedad')
  verify('Milano FC or Como 1907','c',['131681','1745'],'Milano FC v Como 1907')
  verify('Man Utd','c','11')
  verify('Manchester Utd','c','116012')
  assert.deepEqual(S.directoryCounts(),[166,68,839])
 }
})
test('complete refresh extends bundled reference, incomplete refresh cannot introduce names',t=>{
 t.after(()=>S.setDirectory(null))
 const extra={total:2,nations:[['Test Nation','990']],groups:{991:{name:'Test League (TST 1)',teams:[['Test Team',992],['Celtic','993']]}}}
 S.setDirectory(extra)
 assert.ok(parse('Test Team').errors.length)
 verify('Celtic','c','78')
 S.setDirectory({...extra,total:1})
 verify('Test Nation','n','990')
 verify('Test League','l','991')
 verify('Test Team','c','992')
 verify('Scotland','n','42')
 assert.ok(parse('Celtic').errors.length)
 S.setDirectory(null)
 verify('Celtic','c','78')
 assert.ok(parse('Test Team').errors.length)
})
