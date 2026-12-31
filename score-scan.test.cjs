// SPDX-License-Identifier: GPL-3.0-only
// Club picker fixtures only. The test clock never sends network requests.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const code=['pack-web.js','pack-points.js','score-scan.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const grid='.ut-one-click-sbc-work-area-view--grid',work='.ut-one-click-sbc-work-area-item-view'
const tabs='.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view'
function el(text='',style='',children={},click=()=>{throw Error('Unexpected click')}){
 return {innerText:text,textContent:text,className:style,classList:{contains:c=>style.split(' ').includes(c)},
  getAttribute(){return null},getClientRects(){return this.hidden?[]:[{}]},
  closest(){return null},querySelectorAll:s=>children[s]||[],querySelector(s){return this.querySelectorAll(s)[0]||null},
  scrollIntoView(){},getBoundingClientRect(){return {left:0,top:0,width:80,height:20}},
  dispatchEvent(e){if(e.type==='click')click()}}
}
function card(q){
 const player=el('','small player item '+(q.special?'specials':'common')+' ut-item-loaded')
 const children={'.player.item':[player],'.name':[el(q.a)],'.rating':[el('82')],'.position':[el('CB')],
  img:['flags/10','clubs/dark/25',q.icon?'transparent':'leagues/9','players/dark/p'+q.id].map(v=>({src:'https://example.invalid/'+v+'.png?v=7'})),
  [work+'--trade-indicator']:[el('',q.trade?'':'untradeable')],[work+'--score-value']:[el(q.score??'20')]}
 if(q.squad)children[work+'--squad-indicator']=[el()]
 if(q.evo)children['.ut-item-player-state-indicator-view']=[el('',q.evo)]
 if(q.loan)children['.loan']=[el()]
 const result=el('','',children)
 result.hidden=q.hidden
 return result
}
function scene(pages,opts={}){
 const owner='Club One',name='Points One',events=[],progress=[]
 const s={page:opts.index||0,storage:!!opts.storage,owner,name,current:230,target:15000,selected:false,time:0}
 let dom={},load,bar
 const document={body:{},querySelectorAll:sel=>dom[sel]||[]}
 function draw(index){
  s.page=index
  const rows=pages[index].map(card)
  const club=el('Club',s.storage?'':'selected'),store=el('SBC Storage',s.storage?'selected':'')
  const review=el('Review Selection')
  review.disabled=!s.selected
  const nav=[]
  function control(label,dest){
   const b=el(label,'flat pagination',{},()=>{
    events.push(label)
    if(!opts.stale)load={index:dest,time:s.time+(opts.lag||0)}
   })
   nav.push(b)
   return b
  }
  if(index)control('Previous',index-1)
  if(index+1<pages.length){
   s.next=control('Next',index+1)
   if(opts.duplicate)control('Next',index+1)
   if(opts.barLag){s.next.hidden=true;bar=s.time+opts.barLag}
  }
  s.grid=el('','',{[work]:rows,'button.pagination':nav})
  Object.assign(s.grid,{scrollHeight:1250,clientHeight:500,scrollTop:s.time?7:128})
  const unrelated=el('Next','pagination')
  dom={[grid]:[s.grid],[work]:rows,[tabs]:[club,store],[tabs+'.selected']:[s.storage?store:club],
   button:[unrelated,review,...nav],'button.pagination':[unrelated,...nav]}
 }
 draw(s.page)
 const context={document,window:{},MouseEvent:class{constructor(type){this.type=type}},
  getComputedStyle:()=>({visibility:'visible',overflowY:'auto'}),Date:{now:()=>s.time},
  Web:{clubName:()=>s.owner,detect:()=>({name:s.name,score:s.current+'/'+s.target,current:s.current,target:s.target})},
  setTimeout:(fn,ms)=>{
   s.time+=ms
   if(load&&s.time>=load.time){draw(load.index);load=null}
   if(bar&&s.time>=bar){s.next.hidden=false;bar=null}
   opts.poll?.(s,events)
   fn()
  }}
 const api=vm.runInNewContext(code+'\nScoreScan43',context)
 const read=()=>api.read({owner,lang:'en',guard:()=>{if(s.stop)throw Error('user stop')},
  onPage:(index,total)=>{progress.push([index,total]);opts.onPage?.(s,index)}})
 return {s,events,progress,read}
}
test('reads every occurrence, including protected, evolved and partial cards, and restores page and scroll',async()=>{
 const s=scene([[{id:4,squad:true},{id:4,squad:true},{id:99,hidden:true,score:'?'}],
  [{id:5,evo:'academy-graduate'},{id:6,evo:'academy-timed-active',trade:true}],
  [{id:9,icon:true,special:true,score:'14,400'},{id:10,a:'Loan',loan:true}]],{lag:65,barLag:120})
 const report=await s.read()
 assert.deepEqual(s.events,['Next','Next','Previous','Previous'])
 assert.deepEqual(s.progress,[[1,2],[2,4],[3,6]])
 assert.equal(s.s.page,0)
 assert.equal(s.s.grid.scrollTop,128)
 assert.equal(report.name,'Points One')
 assert.equal(report.current,230)
 assert.equal(report.target,15000)
 assert.deepEqual(Array.from(report.rows,q=>q.faceId),['4','4','5','6','9','10'])
 const [a,b,c,d,e,f]=report.rows
 assert.deepEqual(a,b)
 assert.equal(a.a,'')
 assert.equal(a.c,'25')
 assert.equal(a.l,'9')
 assert.equal(a.n,'10')
 assert.equal(a.pos[0],'CB')
 assert.equal(c.evo,'completed')
 assert.equal(c.r,82)
 assert.equal(c.points,20)
 assert.equal(c.u,true)
 assert.equal(d.evo,'progress')
 assert.equal(d.u,false)
 assert.equal(e.special,true)
 assert.equal(e.l,undefined)
 assert.equal(e.points,14400)
 assert.equal(f.loan,true)
})
test('full size 25-page round trip waits for delayed pagination and keeps all 727 scores',async()=>{
 const pages=Array.from({length:25},(_,p)=>Array.from({length:p===24?7:30},(_,i)=>({id:100+p*30+i})))
 const s=scene(pages,{barLag:240})
 const report=await s.read()
 assert.equal(report.rows.length,727)
 assert.equal(s.events.length,48)
 assert.deepEqual(s.progress.at(-1),[25,727])
 assert.equal(s.s.page,0)
})
test('rejects Storage, earlier pages, invalid scores, stale lists and duplicate controls',async()=>{
 const pages=[[{id:1}],[{id:2}]]
 for(const opts of [{storage:true},{index:1},{duplicate:true}]){
  const s=scene(pages,opts)
  await assert.rejects(s.read())
  assert.equal(s.events.length,0)
 }
 for(const score of ['','1,35','--','2.5']){
  const s=scene([[{id:2,score}]])
  await assert.rejects(s.read(),/verify/)
 }
 const stale=scene(pages,{stale:true})
 await assert.rejects(stale.read(),/verify/)
 assert.deepEqual(stale.events,['Next'])
 const loop=scene([...pages,pages[0]])
 await assert.rejects(loop.read(),/Repeated/)
 assert.deepEqual(loop.events,['Next','Next'])
})
test('changing the source, score, selection, owner or control and stopping prevent further navigation',async()=>{
 const pages=[[{id:1}],[{id:2}]]
 for(const change of [s=>s.stop=true,s=>s.owner='Other',s=>s.name='Other',s=>s.current++,s=>s.next.innerText='Submit']){
  const s=scene(pages,{onPage:change})
  await assert.rejects(s.read())
  assert.deepEqual(s.events,[])
 }
 const selected=scene(pages,{poll:s=>s.grid.querySelector(work).getAttribute=k=>k==='aria-selected'?'true':null})
 await assert.rejects(selected.read(),/selected/)
 assert.deepEqual(selected.events,[])
 const stopped=scene(pages,{poll:(s,events)=>{if(events.length)s.stop=true}})
 await assert.rejects(stopped.read(),/user stop/)
 assert.deepEqual(stopped.events,['Next'])
 const changed=scene(pages,{onPage:(s,p)=>{if(p===2)s.current++}})
 await assert.rejects(changed.read())
 assert.deepEqual(changed.events,['Next'])
})
