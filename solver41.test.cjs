// SPDX-License-Identifier: GPL-3.0-only
const {test}=require('node:test')
const assert=require('node:assert/strict')
const Solver=require('./solver')
const {sets}=require('./data')
const card=(a,r=76,overrides={})=>({a,r,n:'1',l:'1',c:'1',u:true,pos:['ST'],special:false,...overrides})
const cards=(n,r)=>Array.from({length:n},(_,k)=>card('Player '+k,r))
function challenge(n,quality='Min. Gold',rules=[]){
 const d=Solver.parseChallenge('Upgrade',Array(n).fill('ST'),[
  'Player Quality: '+quality,'Number of Players in the Squad: '+n,...rules])
 assert.deepEqual(d.errors,[])
 return sets.push(d)-1
}
const settings={max:78,trade:false,protect:'',market:false,totw:false,catalog:[],prices:[200,400,800],reserve:5,runs:1,steps:1}
async function solve(i,pool,options={}){
 const progress=[]
 const plan=await Solver.solve(i,pool,{...settings,...options},msg=>progress.push(msg))
 if(plan)assert.deepEqual(plan,{...Solver.check(i,plan.s),s:plan.s})
 return {plan,searches:progress.length}
}

test('ordinary upgrades find a verified minimum before random search or a market pass',async()=>{
 for(const [slots,quality,rating] of [[7,'Min. Gold',76],[1,'Bronze',62],[1,'Silver',70]]){
  const i=challenge(slots,quality),pool=cards(180,rating)
  const {plan,searches}=await solve(i,pool,{market:true,locks:Array(slots).fill(null)})
  assert.equal(searches,0)
  assert.equal(plan.buy,0)
  assert.equal(plan.valid,true)
  assert.equal(plan.s.length,slots)
  assert.equal(new Set(plan.s.map(q=>q.a)).size,slots)
  assert.equal(Solver.reserves(pool,settings)(plan.s),0)
  await assert.rejects(Solver.solve(i,pool,settings,()=>{},()=>true),/계산 중지/)
 }
})
test('the lower bound respects protected names, card eligibility, trade premium and OVR cap',async()=>{
 const i=challenge(2)
 const pool=[card('Tradeable',75,{u:false}),card('A',78),card('B',76),card('Protected',75),
  card('Active',75,{active:true}),card('Loan',75,{loan:true}),card('Evo',75,{evo:true}),
  card('Unknown',75,{incomplete:true}),card('Special',75,{special:true}),card('Silver',70),card('High',79)]
 const snapshot=structuredClone(pool)
 for(const trade of [true,false]){
  const {plan,searches}=await solve(i,pool,{trade,protect:' protected ',reserve:0})
  assert.equal(searches,0)
  assert.deepEqual(plan.s.map(q=>q.a),['B','A'])
 }
 assert.deepEqual(pool,snapshot)
 assert.equal((await solve(i,[pool[0],pool[1]],{reserve:0})).plan,null)
 assert.equal((await solve(i,[pool[1],card('Too high',79)],{reserve:0})).plan,null)
})
test('reserves block the shortcut as well as the original search',async()=>{
 const i=challenge(7)
 assert.equal((await solve(i,cards(12,76))).searches,0)
 const short=await solve(i,cards(11,76))
 assert.equal(short.plan,null)
 assert.ok(short.searches>0)
 assert.equal((await solve(i,cards(6,76))).plan,null)
})
test('locks, duplicate names, extra rules and explicitly allowed specials retain the original search',async()=>{
 const i=challenge(2),a=card('A',75),b=card('B',76),c=card('C',77)
 const locked=await solve(i,[a,b,c],{reserve:0,locks:[null,Solver.key(c)]})
 assert.ok(locked.searches>0)
 assert.equal(locked.plan.s[1],c)
 const duplicate=await solve(i,[a,card('a',75),b],{reserve:0})
 assert.ok(duplicate.searches>0)
 assert.equal(new Set(duplicate.plan.s.map(q=>q.a.toLowerCase())).size,2)
 const rare=await solve(challenge(2,'Gold',['Rare Players: Min. 1']),[a,card('Rare',76,{rare:true})],{reserve:0})
 assert.ok(rare.searches>0)
 assert.ok(rare.plan.s.some(q=>q.rare))
 const special=card('Promo',75,{special:true,bioLabel:'FUT Champions',manualSpecial:true})
 assert.equal((await solve(i,[a,special],{reserve:0})).plan,null)
 const allowed=await solve(i,[a,special],{reserve:0,manualSpecial:true})
 assert.ok(allowed.searches>0)
 assert.ok(allowed.plan.s.includes(special))
})
test('a missing player can still come from the market and catalog-only requests keep their search',async()=>{
 const i=challenge(2),a=card('A'),b=card('B'),catalog=[card('Candidate',75,{price:600})]
 const missing=await solve(i,[a],{reserve:0,market:true,onlyCatalog:true,catalog})
 assert.equal(missing.plan.buy,1)
 assert.equal(missing.plan.price,600)
 assert.ok((await solve(i,[a,b],{market:true,reserve:0,onlyCatalog:true,catalog})).searches)
})
