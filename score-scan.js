// SPDX-License-Identifier: GPL-3.0-only
// Observe the Club picker without touching any card, filter, review or submit control.
const ScoreScan43=(()=>{
const gridSelector='.ut-one-click-sbc-work-area-view--grid'
const tabsSelector='.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view.selected'
const itemSelector='.ut-one-click-sbc-work-area-item-view'
const clean=s=>String(s??'').normalize('NFC').replace(/[\uE000-\uF8FF]/g,'').replace(/\s+/g,' ').trim()
const visible=e=>e&&e.isConnected!==false&&e.getClientRects().length&&
 !e.closest('[hidden],[aria-hidden="true"]')&&getComputedStyle(e).visibility!=='hidden'
const all=(root,sel)=>[...root.querySelectorAll(sel)].filter(visible)
const one=a=>a.length===1?a[0]:null
const usable=e=>visible(e)&&!e.disabled&&!e.closest('[disabled],.disabled,[aria-disabled="true"],[aria-busy="true"]')
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function readCard(el){
 const player=one(all(el,'.player.item')),cls=player?.className||''
 const r=Number(clean(el.querySelector('.rating')?.innerText))
 const position=clean(el.querySelector('.position')?.innerText)
 const score=clean(el.querySelector(itemSelector+'--score-value')?.innerText)
 if(!player||/ut-item-loading/.test(cls)||!Number.isInteger(r)||r<45||r>99||
    !/^[A-Z]{2,4}$/.test(position)||!/^([0-9]+|[0-9]{1,3}(,[0-9]{3})+)$/.test(score))return null
 const points=Number(score.replaceAll(',',''))
 if(!Number.isSafeInteger(points))return null
 const images=[...el.querySelectorAll('img')].map(i=>i.src||'')
 const id=re=>one([...new Set(images.map(s=>s.match(re)?.[1]).filter(Boolean))])||undefined
 const state=el.querySelector('.ut-item-player-state-indicator-view')?.className||''
 const evo=state.includes('academy-graduate')?'completed':state.includes('academy-timed-active')?'progress':
  /academy-|evolution/i.test(state)||el.querySelector('[class*="academy-"],[class*="evolution-"]')?'unknown':''
 const trade=el.querySelector(itemSelector+'--trade-indicator')
 // Small cards often omit the name. An ICON can also lack a league badge.
 return {a:clean(el.querySelector('.name')?.textContent),r,pos:[position],points,
  n:id(/\/flags\/(?:[^/]+\/)*(\d+)\./i),l:id(/\/leagues\/(?:[^/]+\/)*(\d+)\./i),
  c:id(/\/clubs\/(?:[^/]+\/)*(\d+)\./i),faceId:id(/\/players\/(?:[^/]+\/)*p?(\d+)\./i),
  u:trade?trade.classList.contains('untradeable'):null,evo,
  special:!cls.includes('common')||cls.includes('special'),loan:cls.includes('loan')||!!el.querySelector('.loan')}
}
async function read({owner,guard,onPage,lang}){
 const fail=(ko,en)=>{throw Error(lang==='en'?en:ko)}
 function check(){
  if(guard?.()===false||!owner||Web.clubName()!==owner)
   fail('점수 수집 중지 · 클럽 확인 필요','Score scan stopped. Check the signed-in club.')
 }
 check()
 const base=PackPoints.current()
 const {name,current,target}=base||{}
 if(!name||base.owner!==owner||!Number.isSafeInteger(current)||!Number.isSafeInteger(target)||current<0||current>=target)
  fail('미완료 점수형 SBC의 Club 탭을 여세요.','Open the Club tab of an unfinished point SBC.')
 function context(){
  check()
  const grid=one(all(document,gridSelector))
  if(!grid)return null
  const picker=PackPoints.manualPicker(),tab=one(all(document,tabsSelector))
  if(!tab||clean(tab.innerText)!=='Club'||!picker?.clean||picker.total!==0||picker.club!==owner||
     picker.name!==name||picker.current!==current||picker.target!==target)
   fail('점수형 SBC의 Club 탭에서 선수 선택을 모두 해제하세요.','Keep the same point SBC open on Club with no players selected.')
  // Anchor pagination to the same picker. Never use unrelated page controls.
  const buttons=all(grid,'button.pagination')
  function control(label){
   const hits=buttons.filter(b=>clean(b.innerText)===label)
   if(hits.length>1)fail('페이지 버튼 중복 · 수집 중지','Duplicate pagination controls. Scan stopped.')
   return usable(hits[0])?hits[0]:null
  }
  return {grid,Next:control('Next'),Previous:control('Previous')}
 }
 function inspect(){
  const view=context()
  if(!view)return null
  const rows=all(view.grid,itemSelector).map(readCard)
  if(!rows.length||rows.some(q=>!q))return null
  // Compare whole pages, keeping every occurrence of indistinguishable cards.
  const key=JSON.stringify(rows.map(q=>JSON.stringify(q)).sort())
  return {...view,rows,key}
 }
 async function page(index,from,returnKey){
  const end=Date.now()+5300
  let since,prior
  do{
   const view=inspect()
   if(!view||view.key===from||returnKey&&view.key!==returnKey||index>0&&!view.Previous||
      returnKey&&!index&&view.Previous){
    prior=null
   }else{
    const key=view.key+!!view.Previous+!!view.Next
    if(key!==prior){prior=key;since=Date.now()}
    // The page bar can lag behind the last row, especially on a full page.
    const delay=returnKey?110:view.Next?160:view.rows.length>=30?620:370
    if(Date.now()-since>=delay){
     if(!index&&view.Previous)fail('Club 첫 페이지에서 시작하세요.','Start on the first Club page.')
     return view
    }
   }
   await sleep(60)
  }while(Date.now()<end)
  fail('선수 점수 또는 페이지 전환을 확인하지 못했습니다.','Could not verify the player scores or page transition.')
 }
 function move(view,direction){
  const button=view[direction]
  const valid=el=>{
   const v=inspect()
   return !!v&&v[direction]===el&&v.grid===view.grid&&v.key===view.key
  }
  if(!button||!valid(button))
   fail('페이지 버튼이나 선수 목록이 변경되었습니다.','The page control or player list changed.')
  packPress38(button,check,valid)
 }
 const rows=[],visited=new Set(),keys=[]
 let view=await page(0)
 // EA can replace the entire grid on each transition. Restore the offset
 // on the corresponding new scrolling element, not a detached old node.
 function scroller(grid){
  let e=grid.querySelector('.ut-one-click-sbc-item-grid-view--grid')||grid
  while(e&&e!==document.body){
   if(e.scrollHeight>e.clientHeight&&/^(auto|scroll|overlay)$/.test(getComputedStyle(e).overflowY))return e
   e=e.parentElement
  }
  return grid
 }
 const scrollTop=scroller(view.grid).scrollTop
 for(;;){
  if(visited.has(view.key)||keys.length===119&&view.Next)fail('같은 페이지 반복 또는 탐색 한도 초과','Repeated page or scan limit reached.')
  visited.add(view.key);keys.push(view.key)
  rows.push(...view.rows)
  onPage?.(keys.length,rows.length)
  check()
  if(!view.Next)break
  move(view,'Next')
  view=await page(keys.length,view.key)
 }
 for(let i=keys.length-2;i>=0;i--){
  move(view,'Previous')
  view=await page(i,view.key,keys[i])
 }
 const first=inspect()
 if(first?.key!==keys[0]||first.Previous)fail('첫 페이지 복귀 확인 필요','Check the first page of the picker.')
 scroller(first.grid).scrollTop=scrollTop
 return {rows,name,current,target}
}
return {read}
})()
if(typeof module!=='undefined')module.exports=ScoreScan43
