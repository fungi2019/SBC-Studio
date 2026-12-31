// SPDX-License-Identifier: GPL-3.0-only
// Deterministic screen simulation. No live submissions, network or account data.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const Solver=require('./solver.js')
const source=['pack-web.js','pack-points.js'].map(s=>fs.readFileSync(__dirname+'/'+s,'utf8')).join('\n')
const work='.ut-one-click-sbc-work-area-item-view'
const tabs='.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view'
const pack={a:'Duplicate',r:51,n:'3',l:'4',c:'5',pos:['CB'],u:true,special:false}
const other={...pack,c:'19'}
const owner='Local Club',name='Upgrade',route={name,group:name,filter:'Upgrades',owner,target:7500}
function node(text='',cls='',children={},action=()=>{}){
 return {innerText:text,textContent:text,className:cls,disabled:false,hidden:false,children,
  classList:{contains:c=>cls.split(/\s+/).includes(c)},
  getClientRects(){return this.hidden?[]:[{}]},getAttribute(){return null},
  querySelectorAll(sel){return this.children[sel]||[]},
  querySelector(sel){return this.querySelectorAll(sel)[0]||null},
  contains(el){return Object.values(children).some(x=>x.includes(el))},
  closest(){return this.disabled?this:null},scrollIntoView(){},
  getBoundingClientRect(){return {left:2,top:3,width:28,height:15}},
  dispatchEvent(e){if(e.type==='click')action()}}
}
function row(q,active,tap){
 const sub={
  '.player.item':[node('',q.style||'player item common bronze')],
  '.name':[node(q.show||'')],'.rating':[node(String(q.r))],'.position':[node(q.pos[0])],
  img:['flags/'+q.n,'clubs/dark/'+q.c,'leagues/'+q.l].map(k=>({src:'https://assets/'+k+'.png'})),
  [work+'--trade-indicator']:[node('',q.u?'untradeable':'')],
  [work+'--score-value']:[node(String(q.points||20))]}
 if(q.active)sub[work+'--squad-indicator']=[node()]
 return node('','ut-one-click-sbc-work-area-item-view'+(active?' ut-one-click-sbc-work-area-item-view--selected':''),sub,tap)
}
function scene(o={}){
 const events=[],account={owner},body={innerText:''}
 const document={body,querySelectorAll:selector=>dom[selector]||[]}
 let dom={},time=0,page=0,sourceTab='club',stage=o.menu?'menu':'pick',score=200,choice=null,filter='All',clicked=0,loadAt=null
 const pages={storage:o.pages||[[pack]],club:o.club||[[{...other,u:false}]]}
 function settle(){
  if(!o.staleAfter)pages[sourceTab][page]=pages[sourceTab][page].filter(v=>v!==choice)
  choice=null
  stage='pick'
  score+=o.delta??20
  draw()
 }
 const openSbc=()=>{stage='pick';draw()}
 function draw(){
  dom={button:[]}
  body.innerText=''
  if(stage==='menu'){
   const tile=(title,value)=>node(title,'',{'.tileTitle':[node(title,'',{},openSbc)],
    '.ut-sbc-set-tile-view--score-value':[node(value)]})
   dom['.ut-sbc-set-tile-view']=[tile(name,'200/7,500'),tile('Closed','100/100'),tile('Squad',''),tile('Twin','50/90'),tile('Twin','60/100')]
   dom['button.ea-filter-bar-item-view']=['All','Upgrades'].map(v=>node(v,v===filter?'selected':'',{},()=>{filter=v;draw()}))
   return
  }
  const active=pages[sourceTab][page]
  dom[tabs]=['club','storage'].map((v,i)=>{
   let text=i?'SBC Storage':'Club'
   if(v===sourceTab&&choice)text+='\n'+(o.overselect?2:1)
   return node(text,v===sourceTab?'selected':'',{},()=>{
    const old=dom[work]
    sourceTab=v;page=0;events.push(v);draw()
    if(o.delay){dom[work]=old;loadAt=time+o.delay}
   })
  })
  if(stage==='pick'){
   dom[work]=active.map(q=>row(q,q===choice,()=>{choice=q;events.push('select');draw()}))
   const review=node('Review Selection','',{},()=>{stage='review';events.push('review');draw()})
   review.disabled=!choice
   dom.button.push(review)
   if(page+1<pages[sourceTab].length)dom.button.push(node('Next','',{},()=>{page++;events.push('next');draw()}))
   if(page>0)dom.button.push(node('Previous','',{},()=>{page--;events.push('prev');draw()}))
  }else{
   delete dom[tabs]
   body.innerText='Review Selection (1 Selected)\nConfirm Submission'
   dom[work]=[row(o.replace||choice,false)]
   dom['.ut-one-click-sbc-review-view']=[node(body.innerText,'',{[work]:dom[work]})]
   if(o.noReviewRules)dom['.ut-one-click-sbc-review-requirements-view--requirements li']=[node(o.reviewMin||'OVR Min: 45')]
   dom.button.push(node('Confirm Submission','',{},()=>{
    stage='modal';events.push('submit-screen')
    if(o.skip)return settle()
    draw()
   }))
   if(stage==='modal'){
    const confirm=node('Confirm','',{},()=>{
     clicked++
     events.push('final')
     settle()
    })
    const prefix=o.warning?'Warning: active squad. ':''
    const prompt=node(prefix+'You will permanently submit 1 Player for '+(o.points||20)+' Score.','',{button:[confirm,node('Cancel')]})
    dom['[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog']=[prompt]
   }
  }
 }
 draw()
 const Web={title:()=>stage==='menu'?'SBC':name,clubName:()=>account.owner,
  detect:()=>stage==='menu'?null:Solver.pointChallenge(name,(score+(choice?20:0))+'/7,500',
   time<(o.loadRules||0)||o.noReviewRules&&stage!=='pick'?[]:['OVR Min: 45']),
  visit:async()=>openSbc()}
 const ctx={Web,Solver,document,window:{},MouseEvent:class{constructor(type){this.type=type}},
  getComputedStyle:()=>({visibility:'visible'}),Date:{now:()=>time},
  setTimeout:(f,ms)=>{time+=ms;if(loadAt!=null&&time>=loadAt){loadAt=null;events.push('loaded');draw()}f()}}
 const api=vm.runInNewContext(source+'\nPackPoints',ctx)
 const req={owner,source:'storage',route,card:pack,lang:'en',guard:()=>true,
  confirm:async info=>{events.push('user');return true},beforeSubmit:async()=>{events.push('durable')}}
 return {api,account,events,req,dom:()=>dom,clicked:()=>clicked,run:arg=>api.submit({...req,...arg})}
}
test('lists only open unambiguous point challenges and can navigate to one',async()=>{
 const s=scene({menu:true})
 assert.equal(s.api.current(),null)
 const items=await s.api.list({owner,guard:()=>true})
 assert.deepEqual(Array.from(items,d=>[d.name,d.current,d.target]),[[name,200,7500]])
 assert.equal(s.clicked(),0)
 const result=await s.run({route:items[0]})
 assert.equal(result.newScore,220)
 assert.equal(s.api.current().current,220)
})
test('one untradeable from storage, no club fallback, with explicit attribute disclosure and receipt',async()=>{
 const s=scene({pages:[[other],[pack],[{...pack,r:56}]],club:[[pack]]})
 const r=await s.run({confirm:async info=>{
  assert.equal(info.identity,'attributes')
  assert.equal(info.position,'CB')
  assert.equal(info.slot,1)
  assert.equal(info.page,2)
  assert.equal(info.target,7500)
  s.events.push('user')
  return true
 }})
 assert.equal(r.confirmed,true)
 assert.equal(r.source,'storage')
 assert.equal(r.newScore,220)
 assert.deepEqual(s.events,['storage','next','next','prev','select','review','user','durable','submit-screen','final'])
})
test('club candidate must match the existing club card including its tradeability',async()=>{
 const q={...pack,u:false,show:'Duplicate'}
 const s=scene({club:[[other,q]]})
 const r=await s.run({card:q,source:'club'})
 assert.equal(r.source,'club')
 assert.equal(r.identity,'name')
 assert.equal(s.clicked(),1)
 assert.equal(s.events.includes('storage'),false)
})
test('wrong source, missing or different name, wrong badge, trade, ambiguous or protected is never consumed',async()=>{
 for(const pages of [[[other]],[[{...pack,show:'Other'}]],[[{...pack,u:false}]],[[pack,pack]],[[other,pack],[pack]],
  [[{...pack,active:true}]],[[{...pack,style:'player item special'}]],[[{...pack,style:'player item common loan'}]]]){
  const s=scene({pages,club:[[pack]]})
  await assert.rejects(s.run())
  assert.equal(s.clicked(),0)
  assert(!s.events.includes('select'))
 }
})
test('blocked cards, wrong club, untrusted route, missing confirmation and stop reject before any click',async()=>{
 for(const arg of [{owner:'Other'},{card:{...pack,u:false}},{card:{...pack,evo:true}},{card:{...pack,active:true}},
  {card:{...pack,protected:true}},{guard:()=>false},{route:{...route,owner:'Other'}},{confirm:null},{beforeSubmit:null}]){
  const s=scene()
  await assert.rejects(s.run(arg))
  assert.deepEqual(s.events,[])
 }
})
test('multiple selected, changed review, warning, score mismatch and user cancellation never send Confirm',async()=>{
 for(const config of [{overselect:true},{replace:other},{warning:true},{points:25},{}]){
  const s=scene(config)
  await assert.rejects(s.run(Object.keys(config).length?{}:{confirm:async()=>false}))
  assert.equal(s.clicked(),0)
  assert.equal(s.events.includes('durable'),!!(config.warning||config.points))
 }
})
test('account switching or failed persistence prevents final click',async()=>{
 for(const mode of ['account','save']){
  const s=scene()
  await assert.rejects(s.run({beforeSubmit:async()=>{
   if(mode==='account')s.account.owner='another'
   else throw Error('failed write')
  }}))
  assert.equal(s.clicked(),0)
 }
})
test('stale and wrong score receipts are uncertain and never retried',async()=>{
 for(const delta of [0,10,50]){
  const s=scene({delta})
  await assert.rejects(s.run(),e=>e.uncertain&&/unverified/i.test(e.message))
  assert.equal(s.clicked(),1)
 }
})
test('if EA omits secondary dialog, persist before submit and require the actual points increase',async()=>{
 const s=scene({skip:true})
 assert.equal((await s.run()).newScore,220)
 assert.deepEqual(s.events,['storage','select','review','user','durable','submit-screen'])
})
test('delayed criteria, source tab and 30 + 22 cards use the active SBC Storage row only',async()=>{
 const fill=(n,start)=>Array.from({length:n},(_,i)=>({...pack,c:String(i+start)}))
 const s=scene({club:[[pack]],pages:[fill(30,50),[...fill(21,90),pack]],delay:1200,loadRules:550,noReviewRules:true})
 const result=await s.run({confirm:async v=>{
  assert.equal(v.page,2)
  assert.equal(v.slot,22)
  assert.equal(v.current,200)
  assert.equal(s.api.current().current,220) // EA forecast only
  return true
 }})
 assert.equal(result.confirmed,true)
 assert.equal(s.clicked(),1)
 assert(s.events.indexOf('loaded')<s.events.indexOf('select'))
})
test('permanently stale Club list cannot be mistaken for SBC Storage',async()=>{
 const s=scene({club:[[pack]],pages:[[other]],delay:30000})
 await assert.rejects(s.run(),/selected player list/)
 assert.deepEqual(s.events,['storage'])
})
test('a temporary forecast and the same still-present duplicate do not verify submission',async()=>{
 const s=scene({staleAfter:true})
 await assert.rejects(s.run(),e=>e.uncertain&&/unverified/i.test(e.message))
 assert.equal(s.clicked(),1)
})
test('changed review rules never lead to a submission',async()=>{
 const s=scene({noReviewRules:true,reviewMin:'OVR Min: 50'})
 await assert.rejects(s.run(),/changed on review/)
 assert.equal(s.clicked(),0)
})
test('manual receipt reads storage counts, excludes the forecast, and checks the target and owner',()=>{
 const s=scene(),click=el=>el.dispatchEvent({type:'click'})
 const t={name,club:owner,before:200,wanted:220,target:7500}
 const snap=()=>s.api.manualPicker()
 assert.equal(snap().clean,true)
 assert.equal(snap().current,200)
 click(s.dom()[tabs][1])
 click(s.dom()[work][0])
 s.dom()[tabs][1].innerText='SBC Storage (1)'
 assert.equal(snap().storageCount,1)
 assert.equal(snap().clubCount,0)
 assert.equal(snap().current,220)
 assert.equal(snap().clean,false)
 assert.equal(s.api.manualResult(t),false)
 click(s.dom().button[0])
 assert.equal(s.api.manualReview().points,20)
 assert.equal(s.api.manualResult(t),false)
 click(s.dom().button[0])
 assert.equal(s.api.manualResult(t),false)
 click(s.dom()['[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog'][0].querySelector('button'))
 assert.equal(s.api.manualResult(t),true)
 assert.equal(s.api.manualResult({...t,name:'Other'}),false)
 assert.equal(s.api.manualResult({...t,target:8000}),false)
 assert.equal(s.api.manualResult({...t,wanted:240}),false)
 s.account.owner='other'
 assert.equal(s.api.manualResult(t),false)
 assert.equal(s.clicked(),1)
})
test('manual result uses only a unique SBC menu tile matching the exact target and delta',()=>{
 const s=scene({menu:true})
 const t={name,club:owner,before:180,wanted:200,target:7500}
 assert.equal(s.api.manualResult(t),true)
 assert.equal(s.api.manualResult({...t,wanted:210}),false)
 assert.equal(s.api.manualResult({...t,name:'Twin',before:40,wanted:50,target:90}),false)
})

