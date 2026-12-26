// SPDX-License-Identifier: GPL-3.0-only
const {test}=require('node:test')
const assert=require('node:assert/strict')
const Solver=require('./solver.js')
const {sets}=require('./data.js')

const pos='GK RB CB CB CB LB CM CM CAM ST ST'.split(' ')
const challenge=(first='Scotland: Min. 1 Player')=>Solver.parseChallenge('Falkirk - Dundee United',pos,[
 first,'Clubs in Squad: Min. 5','Gold: Min. 1 Players','Player Quality: Min. Silver',
 'Total Chemistry: Min. 14','Number of Players in the Squad: 11'
])
const keeper={a:'Gibson',pos:['GK'],r:75,n:'42',l:'2233',c:'131363',u:false}
const squad=[keeper,...pos.slice(1).map((p,j)=>({a:'Silver '+j,pos:[p],r:70,n:'14',l:'13',c:String(j+1),u:true}))]

test('Scotland resolves to flag 42 even with a matching club name',t=>{
 Solver.setDirectory({groups:{test:{teams:[['Scotland','999']]}}})
 t.after(()=>Solver.setDirectory(null))
 const d=challenge()
 assert.deepEqual(d.errors,[])
 assert.deepEqual(d.rules[0],{kind:'ids',field:'n',values:['42'],op:'min',v:1,label:'Scotland'})
 assert.equal(d.min,65)
 assert.equal(d.chem,14)
 assert.deepEqual(d.rules.slice(1).map(r=>[r.kind,r.field,r.op,r.v]),[['distinct','c','min',5],['tier','r','min',1]])
 assert.deepEqual(challenge('Players from Scotland or England: Min. 1').rules[0].values,['42','14'])
 const league=challenge('Scottish Premiership: Min. 1 Player').rules[0]
 assert.equal(league.field,'l')
 assert.deepEqual(league.values,['50'])
})

test('Falkirk - Dundee United accepts the Scottish GK only when tradeable cards are allowed',async t=>{
 const i=sets.push(challenge())-1
 t.after(()=>sets.pop())
 const options={trade:false,protect:'',market:false,max:83,prices:[200,400,800],runs:1,steps:1}
 assert.equal(await Solver.solve(i,squad,options),null)
 assert.match(Solver.diagnose(i,squad,options),/Scotland .*0\/1.*1장\)/)
 const allowed={...options,trade:true}
 const result=await Solver.solve(i,squad,allowed)
 assert.equal(result?.valid,true)
 assert.equal(result.s[0],keeper)
 assert.equal(Solver.diagnose(i,squad,allowed),'')
 const other=[{...keeper,n:'14',l:'42',c:'42'},...squad.slice(1)]
 assert.equal(Solver.check(i,other).valid,false)
 assert.match(Solver.diagnose(i,other,allowed),/Scotland .*0\/1.*0장\)/)
})
