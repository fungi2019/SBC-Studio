// SPDX-License-Identifier: GPL-3.0-only
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const chile=['Liga Chile (CHI 1)','2249'],spfl=['Scottish Prem (SPFL)','50']

function fixture({leagues=[chile,spfl],flags=[['England','14'],['England','14'],['Scotland','42']],teams,busy=false}={}){
 let now=0,open='',league='',opens=0
 const image=(type,key='default')=>'/images/mobile/'+type+'/dark/'+key+'.png'
 const element=(innerText,click=()=>{})=>({
  innerText,textContent:innerText,closest:()=>null,getClientRects:()=>[1],scrollIntoView(){},
  getBoundingClientRect:()=>({left:0,top:0,width:10,height:10}),
  dispatchEvent:e=>{if(e.type==='click')click()}
 })
 const labels={flags:flags||[],leagues}
 const fields=(flags?['flags','leagues','clubs']:['leagues','clubs']).map(type=>{
  const label=element(type,()=>{
   if(open===type){open='';return}
   assert.equal(open,'')
   open=type
   if(type==='clubs')opens++
  })
  const container={
   classList:{contains:s=>s==='is-open'&&open===type},
   matches:()=>busy,querySelector:()=>null,
   querySelectorAll(selector){
    if(selector!=='ul.inline-list li'||open!==type)return []
    const rows=labels[type]??(teams?teams(league,opens,now):league==='2249'?[]:[['Falkirk','79'],['Dundee United','181']])
    const any={...element('Any'),style:{backgroundImage:image(type)},getClientRects:()=>[]}
    return [any,...rows.map(([name,key])=>({
     ...element(name,()=>{if(type==='leagues')league=key;open=''}),style:{backgroundImage:image(type,key)}
    }))]
   }
  }
  return {
   ...element(type),closest:s=>s==='.inline-list-select'?container:null,
   querySelector:s=>s==='span.label'?label:s==='img'?{src:image(type,type==='leagues'&&league||'default')}:null
  }
 })
 const document={querySelectorAll(s){
  if(s==='h1.title')return [element('Club Search')]
  if(s==='button')return [element('Reset',()=>{assert.equal(open,'');league=''})]
  return s==='.ut-search-filter-control--row'?fields:[]
 }}
 const ctx=vm.createContext({
  document,window:{},location:{pathname:'/ultimate-team/web-app/'},getComputedStyle:()=>({visibility:'visible'}),
  MouseEvent:class{constructor(type){this.type=type}},Date:class extends Date{static now(){return now}},
  setTimeout(fn,ms){now+=ms;fn()}
 })
 const Web=vm.runInContext(fs.readFileSync(__dirname+'/web.js','utf8')+'\nWeb',ctx)
 const snapshots=[]
 const scan=(db={groups:{}})=>Web.collectDirectory(db,async db=>snapshots.push(structuredClone(db)),()=>{})
 return {scan,snapshots,opens:()=>opens}
}

test('directory de-duplicates featured flags and continues past the verified empty Chile list',async()=>{
 const a=fixture()
 await a.scan()
 assert.equal(a.opens(),3)
 const result=a.snapshots.at(-1)
 assert.equal(result.total,2)
 assert.deepEqual(result.nations,[['England','14'],['Scotland','42']])
 assert.deepEqual(result.groups['2249'].teams,[])
 assert.deepEqual(result.groups['50'].teams,[['Falkirk','79'],['Dundee United','181']])
})
test('a previously empty Chile entry is refreshed and newly available clubs win over the placeholder',async()=>{
 const a=fixture({leagues:[chile],teams:(id,count)=>count===1?[]:[['Example','123']]})
 await a.scan({groups:{2249:{name:chile[0],teams:[]}}})
 assert.deepEqual(a.snapshots.at(-1).groups['2249'].teams,[['Example','123']])
})
test('missing, busy or conflicting directory options cannot be marked complete',async()=>{
 for(const options of [{leagues:[spfl],teams:()=>[]},{busy:true},{flags:[['England','42'],['Scotland','42']]},{flags:[['Scotland','42'],['Scotland','14']]}]){
  const a=fixture(options)
  await assert.rejects(a.scan(),/목록 표시 실패|검색 결과 확인 실패/)
  assert.equal(a.snapshots.length,0)
 }
})
test('a search view without a nation menu can still collect clubs',async()=>{
 const a=fixture({flags:null,leagues:[spfl]})
 await a.scan()
 assert.equal(a.snapshots.at(-1).groups['50'].teams.length,2)
})
