// SPDX-License-Identifier: GPL-3.0-only
// One user-selected point SBC, one duplicate, one irreversible confirmation.
// Separate from the squad solver: never use Club as a fallback for SBC Storage.
const PackPoints=(()=>{
const work='.ut-one-click-sbc-work-area-item-view'
const reviewView='.ut-one-click-sbc-review-view'
const tabsSelector='.ut-one-click-sbc-work-area-view--tabs .ea-filter-bar-item-view'
const dialogSelector='[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog'
const clean=s=>String(s||'').replace(/[\uE000-\uF8FF]/g,'').replace(/\s+/g,' ').trim().normalize('NFC')
const label=e=>clean(e?.innerText)
const norm=s=>clean(s).toLowerCase()
const visible=e=>e?.isConnected!==false&&!!e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
const all=(sel,root=document)=>[...root.querySelectorAll(sel)].filter(visible)
const single=a=>a.length===1?a[0]:null
const enabled=e=>visible(e)&&!e.disabled&&!e.closest('[disabled],.disabled,[aria-disabled="true"],[aria-busy="true"]')
const selected=e=>e.classList.contains('selected')||e.classList.contains('ut-one-click-sbc-work-area-item-view--selected')||
 e.getAttribute('aria-selected')==='true'||e.getAttribute('aria-pressed')==='true'
const button=(name,root=document)=>single(all('button',root).filter(e=>label(e)===name))
const modals=()=>all(dialogSelector).filter(e=>label(e))
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const integer=s=>/^\d{1,3}(?:,\d{3})+$|^\d+$/.test(s)?Number(s.replaceAll(',','')):NaN
function progress(text){
 const parts=text.split('/').map(s=>integer(s.trim()))
 return parts.length===2&&parts.every(Number.isSafeInteger)&&parts[0]>=0&&parts[0]<parts[1]?parts:null
}
function current(){
 let d=Web.detect()
 if(d?.score&&!d.lines?.length&&single(all(reviewView))){
  const checklist=all('.ut-one-click-sbc-review-requirements-view--requirements li').map(label)
  if(checklist.length)d=Solver.pointChallenge(d.name,d.score,checklist)
 }
 return d?.score?{...d,group:d.name,owner:Web.clubName()}:null
}
function context({owner,guard,lang}){
 const msg=(ko,en)=>lang==='en'?en:ko
 const fail=(ko,en)=>{throw Error(msg(ko,en))}
 function check(){
  if(guard?.()===false||!owner||Web.clubName()!==owner)
   fail('점수형 SBC 중지 · 클럽 확인 필요','Stopped. Check the signed-in club.')
 }
 async function wait(read,ko,en,timeout=4800){
  const end=Date.now()+timeout
  do{
   check()
   const v=read()
   if(v)return v
   await sleep(120)
  }while(Date.now()<end)
  fail(ko,en)
 }
 function tap(el){
  check()
  if(!enabled(el))fail('버튼이 변경되었습니다. 직접 확인하세요.','The control changed. Check the screen.')
  packPress38(el,check,enabled)
 }
 return {check,wait,tap,fail}
}
const category=name=>single(all('button.ea-filter-bar-item-view').filter(e=>label(e)===name))
function tiles(){
 return all('.ut-sbc-set-tile-view').flatMap(tile=>{
  const title=single(all('.tileTitle',tile)),name=label(title)
  const score=label(single(all('.ut-sbc-set-tile-view--score-value',tile)))
  const parts=progress(score)
  return title&&name&&parts&&!tile.closest('.disabled,.complete,.completed,[aria-disabled="true"]')?
   [{title,name,group:name,score,current:parts[0],target:parts[1]}]:[]
 })
}
async function openMenu(io){
 const ready=()=>Web.title()==='SBC'&&(category('All')||category('Upgrades'))
 if(ready())return
 const nav=()=>single(all('button.ut-tab-bar-item').filter(e=>label(e)==='SBC'))
 io.tap(nav())
 await sleep(550)
 if(!ready()&&nav()?.classList.contains('ut-tab-bar-item--default-to-root'))io.tap(nav())
 await io.wait(ready,'SBC 목록을 직접 연 뒤 다시 시도하세요.','Open the SBC list and try again.')
}
async function chooseCategory(io,filter){
 if(!selected(category(filter))){
  io.tap(category(filter))
  await io.wait(()=>category(filter)&&selected(category(filter)),'SBC 분류 변경 실패','Could not change SBC category.')
 }
 await sleep(450)
 await io.wait(()=>all('.ut-sbc-set-tile-view').length,'SBC 목록 확인 필요','Wait for SBC tiles to load.')
}
async function list(options){
 const io=context(options)
 io.check()
 await openMenu(io)
 const result=new Map(),duplicates=new Set()
 for(const filter of ['All','Upgrades']){
  if(!category(filter))continue
  await chooseCategory(io,filter)
  const group=tiles()
  for(const {title,...item} of group){
   if(group.filter(t=>t.name===item.name).length>1||result.has(item.name)&&result.get(item.name).target!==item.target)
    duplicates.add(item.name)
   else result.set(item.name,{...item,filter,owner:options.owner})
  }
 }
 return [...result.values()].filter(x=>!duplicates.has(x.name))
}
async function openRoute(io,route){
 if(current()?.name===route.name)return
 if(Web.title()!=='SBC'||!tiles().some(t=>t.name===route.name)){
  // Saved routes may already have a direct group path. A score tile can
  // also be under Upgrades even when it is missing from All.
  if(!route.filter){
   try{await Web.visit({name:route.name,group:route.group||route.name})}catch{io.check()}
   if(current()?.name===route.name)return
  }
  await openMenu(io)
 }
 for(const filter of [...new Set([route.filter,'Upgrades','All'])]){
  if(!['All','Upgrades'].includes(filter)||!category(filter))continue
  await chooseCategory(io,filter)
  const hit=single(tiles().filter(t=>t.name===route.name))
  if(!hit||route.target!=null&&hit.target!==route.target)continue
  io.tap(hit.title)
  await io.wait(()=>current()?.name===route.name,'선택한 점수형 SBC를 직접 열어 주세요.','Open the selected point SBC manually.')
  return
 }
 io.fail('해당 점수형 SBC를 직접 연 뒤 다시 시도하세요.','Open the exact point SBC and try again.')
}
function state(){
 const tabs=all(tabsSelector)
 function read(re){
  const tab=single(tabs.filter(el=>re.test(label(el))))
  if(!tab)return null
  return {el:tab,active:selected(tab),count:+(label(tab).match(/\d+/)?.[0]||0)}
 }
 const club=read(/^Club(?:\s*\(?\d+\)?)?$/i),storage=read(/^SBC Storage(?:\s*\(?\d+\)?)?$/i)
 return club&&storage&&club.active!==storage.active?{club,storage,total:club.count+storage.count}:null
}
function item(el){
 const player=single(all('.player.item',el)),classes=player?.className||''
 const images=[...el.querySelectorAll('img')].map(e=>e.src||'')
 const id=key=>single([...new Set(images.map(u=>u.match(new RegExp('/'+key+'/(?:[^/]+/)*(\\d+)\\.'))?.[1]).filter(Boolean))])
 const face=single([...new Set(images.map(u=>u.match(/\/players\/(?:[^/]+\/)*p?(\d+)\./i)?.[1]).filter(Boolean))])
 const indicator=el.querySelector(work+'--trade-indicator')
 const name=clean(el.querySelector('.name')?.textContent)
 const r=integer(label(el.querySelector('.rating'))),position=label(el.querySelector('.position'))
 const points=integer(label(el.querySelector(work+'--score-value')))
 const blocked=!enabled(el)||!player||!/(?:^|\s)(?:common|rare)(?:\s|$)/i.test(classes)||
  /special|loan|academy-|evolution|ut-item-loading|totw|inform|icon|hero/i.test(classes)||!!el.querySelector('.loan,[class*="academy-"],[class*="evolution-"]')||
  visible(el.querySelector(work+'--squad-indicator'))
 return {el,name,r,position,n:id('flags'),l:id('leagues'),c:id('clubs'),face,points,
  blocked,rare:!!player?.classList.contains('rare'),u:indicator?indicator.classList.contains('untradeable'):null}
}
const rows=()=>all(work).map(item)
const pageKey=a=>JSON.stringify(a.map(v=>[v.name,v.r,v.position,v.n,v.l,v.c,v.face,v.u,v.rare,v.points]))
function identity(v,q){
 if(v.r!==q.r||v.position!==q.pos[0]||['n','l','c'].some(k=>!v[k]||v[k]!==String(q[k]))||v.u!==q.u)return null
 if(v.name&&norm(v.name)!==norm(q.a))return null
 if(typeof q.rare==='boolean'&&q.rare!==v.rare)return null
 if(v.face&&q.faceId&&String(q.faceId)!==v.face)return null
 return v.name?'name':v.face&&q.faceId?'face':'attributes'
}
function acceptable(q){
 return clean(q?.a)&&Number.isSafeInteger(q.r)&&q.r>=45&&q.r<=99&&q.n&&q.l&&q.c&&q.pos?.[0]&&typeof q.u==='boolean'&&
  !q.special&&!q.evo&&!q.loan&&!q.active&&!q.incomplete&&!q.totw&&!q.protected
}
function sameRules(d,baseline){
 return d?.name===baseline.name&&d.target===baseline.target&&!d.errors?.length&&d.min===baseline.min&&d.max===baseline.max
}
function readyToPick(io,source,baseline){
 io.check()
 const d=current(),s=state(),review=button('Review Selection')
 if(!sameRules(d,baseline)||d.current!==baseline.current||!s?.[source].active||s.total!==0||modals().length||
    !review||enabled(review)||all(work).some(selected))
  io.fail('선수 선택, 출처 또는 점수가 변경되었습니다.','The selection, source or score changed.')
}
// Scan to the end when EA does not show the name. Two cards with the
// same visible attributes are never resolved by index or first match.
async function find(io,source,baseline,q,oldSource){
 const read=()=>readyToPick(io,source,baseline)
 const control=name=>{
  const buttons=all('button').filter(e=>label(e)===name)
  if(buttons.length>1)io.fail('페이지 이동 버튼 중복 · 직접 확인하세요.','Multiple page controls. Review manually.')
  return buttons[0]
 }
 const page=async(last='',stale=null)=>{
  let previous='',since=0
  return io.wait(()=>{
   const a=rows(),key=pageKey(a)
   // The tabs switch before the list. New nodes are also acceptable when
   // both sources happen to contain the same single duplicate.
   const old=stale&&stale.key===key&&a.some(v=>stale.nodes.has(v.el))
   if(!a.length||key===last||old||a.some(v=>!v.r||!v.position||!v.blocked&&(!v.n||!v.l||!v.c||v.u==null||!v.points))){
    previous='';return false
   }
   const snapshot=JSON.stringify([key,enabled(control('Next')),enabled(control('Previous'))])
   if(previous!==snapshot){previous=snapshot;since=Date.now();return false}
   return Date.now()-since>=(stale?480:240)&&a
  },'선수 목록을 읽지 못했습니다. 선택한 탭을 확인하세요.','Could not read the selected player list.')
 }
 const move=async(direction,a)=>{
  read()
  const b=control(direction)
  if(!enabled(b))io.fail('선수 페이지 이동 실패','Could not navigate the player list.')
  io.tap(b)
  await sleep(220)
  return page(pageKey(a))
 }
 let a=await page('',oldSource),count=0,match=null
 const pages=[]
 while(enabled(control('Previous'))&&++count<=100)a=await move('Previous',a)
 if(enabled(control('Previous')))io.fail('첫 페이지 확인 실패','Could not verify the first page.')
 for(;;){
  read()
  const key=pageKey(a)
  if(pages.length>=100||pages.includes(key))io.fail('페이지 중복 또는 탐색 한도','Repeated page or page limit.')
  pages.push(key)
  for(const [i,v] of a.entries()){
   const proof=identity(v,q)
   if(!proof)continue
   if(match)io.fail('같은 조건의 선수가 여러 명입니다. 직접 확인하세요.','Several players match. Review them manually.')
   if(v.blocked||!Number.isSafeInteger(v.points)||v.points<1)
    io.fail('보호 선수 또는 점수 확인 필요','Protected player or unverified point value.')
   match={slot:i+1,page:pages.length,identity:proof,points:v.points,position:v.position,rare:v.rare,key}
  }
  if(!enabled(control('Next')))break
  a=await move('Next',a)
 }
 if(!match)io.fail('지정한 탭에 일치하는 선수가 없습니다.','No matching player in the selected source.')
 for(let i=pages.length-1;i>=match.page;i--){
  a=await move('Previous',a)
  if(pageKey(a)!==pages[i-1])io.fail('선수 목록 순서 변경','The player list changed.')
 }
 read()
 const now=rows(),target=now[match.slot-1]
 if(pageKey(now)!==match.key||target.blocked||identity(target,q)!==match.identity)
  io.fail('선수 목록 변경 · 직접 확인하세요.','The player list changed. Review it manually.')
 io.tap(target.el)
 return match
}
function review(io,base,card,found){
 io.check()
 const d=current(),target=single(rows()),box=single(all(reviewView))
 // The review screen has no source tabs. Bind it to the selection checked
 // directly before Review and recheck its one card and forecast each time.
 if(!sameRules(d,base)||!box||!target||!box.contains(target.el)||target.blocked||!identity(target,card)||target.points!==found.points||target.rare!==found.rare||
   !/Review Selection\s*\(1 Selected\)/i.test(label(box))||all(tabsSelector).length||
   (d.current!==base.current&&d.current!==Math.min(d.target,base.current+found.points)))
  io.fail('검토 화면의 선수, 수량 또는 점수가 다릅니다.','Player, count or score changed on review.')
}
function confirmation(){
 const dialogs=modals()
 const boxes=dialogs.filter(d=>!dialogs.some(p=>p!==d&&d.contains(p)))
 const dialog=single(boxes)
 if(!dialog)return null
 const t=label(dialog)
 const m=t.match(/permanently submit 1 Players? for ([\d,]+) Score\b/i)
 const yes=button('Confirm',dialog)
 if(!m||!enabled(yes)||!button('Cancel',dialog)||
   /active squad|in use|currently in|loan|evolution|special item|buy now|quick sell|transfer market|warning/i.test(t))return null
 return {yes,points:integer(m[1])}
}
function receipt(base,wanted,source,card){
 const d=current(),s=state(),dialogs=modals()
 const reviewButton=button('Review Selection')
 // A selected card already increases the header score. Only count it when
 // the review is gone and EA has returned to a clean, unselected picker.
 if(all(reviewView).length||button('Confirm Submission')||enabled(reviewButton))return false
 if(!dialogs.length&&reviewButton&&sameRules(d,base)&&d.current===wanted&&s?.total===0&&!all(work).some(selected)){
  return !s[source].active||!rows().some(v=>identity(v,card))
 }
 return wanted===base.target&&namedReward(base.name,dialogs)
}
function namedReward(name,dialogs){
 const claimed=single(all('button').filter(b=>enabled(b)&&/^Claim Rewards?[!.]?$/i.test(label(b))))
 if(!claimed||dialogs.some(d=>!d.contains(claimed)))return false
 const box=dialogs[0]||claimed.parentElement?.parentElement
 return !!box&&box!==document.body&&box.innerText.split('\n').some(line=>clean(line)===name)
}

// Manual point exchanges are observations only. A picker can display the
// forecast before confirmation, so a changed header alone is not a receipt.
function manualPicker(){
 if(!all(tabsSelector).length)return null
 const s=state(),d=current(),reviewButton=button('Review Selection')
 if(!s||!d?.owner||!d.name||!reviewButton||all(reviewView).length||modals().length)return null
 const cleanPicker=s.total===0&&!enabled(reviewButton)&&!button('Confirm Submission')&&!all(work).some(selected)
 return {name:d.name,club:d.owner,current:d.current,target:d.target,clubCount:s.club.count,
  storageCount:s.storage.count,total:s.total,clean:cleanPicker}
}
function manualReview(){
 const box=single(all(reviewView))
 const count=integer(label(box).match(/Review Selection\s*\(([\d,]+) Selected\)/i)?.[1]||'')
 if(!count||!button('Confirm Submission'))return null
 const a=all(work,box).map(item)
 if(a.length!==count||!a.every(v=>Number.isSafeInteger(v.points)&&v.points>0))return {count}
 return {count,points:a.reduce((n,v)=>n+v.points,0)}
}
function scoreTile43(t){
 const hits=all('.ut-sbc-set-tile-view').filter(el=>label(single(all('.tileTitle',el)))===t.name)
 if(!hits.length)return null
 if(hits.length!==1)return false
 const parts=label(single(all('.ut-sbc-set-tile-view--score-value',hits[0]))).split('/').map(v=>integer(v.trim()))
 return parts.length===2&&parts[0]===t.wanted&&parts[1]===t.target
}
// EA replaces the picker on completion. The reward panel can be dismissed
// before the next poll. Match its own title, not a title in the list behind it.
function rewardOpen43(){
 return all('.game-rewards-view').length>0
}
function manualFinal43(t){
 if(!t||t.rewardOpen||!t.club||Web.clubName()!==t.club||!t.name||
    !Number.isSafeInteger(t.before)||t.before<0||!Number.isSafeInteger(t.target)||
    t.before>=t.target||t.wanted!==t.target||!Number.isSafeInteger(t.points)||
    t.points<t.target-t.before)return false
 const panel=single(all('.game-rewards-view'))
 if(!panel||all(reviewView).length||button('Confirm Submission')||all(tabsSelector).length||
    all('.ut-one-click-sbc-submit-confirm-popup-view').length)return false
 const claim=single(all('button',panel).filter(b=>enabled(b)&&/^Claim Rewards?[!.]?$/i.test(label(b))))
 if(!claim||!panel.innerText.split('\n').some(line=>clean(line)===t.name))return false
 // Another SBC can have the same target. If this tile is visible, require
 // its own final score (EA caps overpayments at the target).
 return scoreTile43(t)!==false
}
function manualResult(t){
 if(!t||Web.clubName()!==t.club||!Number.isSafeInteger(t.wanted)||t.wanted<=t.before||
    all(reviewView).length||button('Confirm Submission'))return false
 if(t.rewardOpen||all('.ut-one-click-sbc-submit-confirm-popup-view').length)return false
 if(rewardOpen43())return manualFinal43(t)
 const p=manualPicker()
 if(p?.clean&&p.club===t.club&&p.name===t.name&&p.target===t.target&&p.current===t.wanted)return true
 if(Web.title()==='SBC'&&!modals().length&&!all(work).length){
  const matched=scoreTile43(t)
  if(matched!==null)return matched
 }
 return t.wanted===t.target&&namedReward(t.name,modals())
}

let busy=false
async function submit(opts){
 const {source,owner,route,confirm,beforeSubmit}=opts,io=context(opts)
 const card={...opts.card,pos:[...(opts.card?.pos||[])]}
 io.check()
 if(busy||!['storage','club'].includes(source)||!acceptable(card)||source==='storage'&&!card.u||
   !route?.name||route.owner&&route.owner!==owner||typeof confirm!=='function'||typeof beforeSubmit!=='function')
  io.fail('출처, 보호 설정, 클럽 또는 점수형 SBC 확인 필요','Check source, protection, club and point SBC.')
 busy=true
 let pending=false
 try{
  await openRoute(io,route)
  let baselineKey=''
  const base=await io.wait(()=>{
   const d=current()
   if(!state()||!d||d.errors?.length||!d.lines?.length||!button('Review Selection')){baselineKey='';return false}
   const key=JSON.stringify([d.name,d.score,d.lines])
   if(baselineKey!==key){baselineKey=key;return false}
   return d
  },'점수형 SBC 탭과 조건을 확인하세요.','Check the point SBC tabs and requirements.')
  if(base.name!==route.name||base.errors?.length||!progress(base.score)||card.r<base.min||card.r>base.max||
     route.target!=null&&route.target!==base.target||state().total||modals().length||all(work).some(selected)||enabled(button('Review Selection')))
   io.fail('SBC 조건, 현재 점수 또는 기존 선택을 확인하세요.','Check SBC requirements, progress and existing selections.')
  let stale=null
  if(!state()[source].active){
   const a=rows()
   stale={nodes:new Set(a.map(x=>x.el)),key:pageKey(a)}
   io.tap(state()[source].el)
   await io.wait(()=>state()?.[source].active,'선수 출처 전환 실패','Could not switch player source.')
  }
  const found=await find(io,source,base,card,stale)
  const apply=await io.wait(()=>{
   const s=state(),buttonEl=button('Review Selection'),a=rows(),v=a[found.slot-1]
   if(!s?.[source].active||!sameRules(current(),base)||modals().length||s.total>1||pageKey(a)!==found.key||v?.blocked)
    io.fail('선택한 탭이나 선수 목록이 달라졌습니다.','The selected tab or player list changed.')
   return s[source].count===1&&s.total===1&&enabled(buttonEl)&&a.filter(x=>selected(x.el)).length===1&&selected(v.el)&&buttonEl
  },'한 장만 선택되었는지 직접 확인하세요.','Check that only one player was selected.')
  io.tap(apply)
  await io.wait(()=>single(all(reviewView))&&enabled(button('Confirm Submission'))&&/Review Selection\s*\(1 Selected\)/i.test(clean(document.body.innerText)),
   '단일 선수 검토 화면 확인 필요','Check the single-player review screen.')
  const validate=()=>review(io,base,card,found)
  validate()
  const info={name:base.name,source,owner,card:{...card,pos:[...card.pos]},points:found.points,identity:found.identity,position:found.position,
   page:found.page,slot:found.slot,score:base.score,current:base.current,target:base.target}
  if(await confirm({...info})!==true)io.fail('사용자 취소 · 미제출','Cancelled. Not submitted.')
  validate()
  if(modals().length)io.fail('다른 팝업을 먼저 닫으세요.','Close other dialogs first.')
  // Persist before the *first* potentially irreversible action. Some EA
  // configurations can skip the normal secondary confirmation dialog.
  const wanted=Math.min(base.target,base.current+info.points)
  await beforeSubmit({...info})
  pending=true
  validate()
  if(modals().length)io.fail('확인 화면이 변경되었습니다.','Confirmation screen changed.')
  io.tap(button('Confirm Submission'))
  let firstClean
  const done=()=>{
   if(!receipt(base,wanted,source,card)){firstClean=undefined;return false}
   firstClean??=Date.now()
   return Date.now()-firstClean>=480
  }
  const final=await io.wait(()=>confirmation()||done(),'EA 확인창을 직접 확인하세요.','Check the EA confirmation dialog.')
  if(final!==true){
   validate()
   if(final.points!==info.points)io.fail('EA 확인 점수 불일치','EA confirmation score mismatch.')
   io.tap(final.yes)
   await io.wait(done,'제출 결과 미확정 · 재시도하지 말고 실제 점수를 확인하세요.','Submission unverified. Check the score before doing anything else.',12000)
  }
  return {...info,newScore:wanted,confirmed:true}
 }catch(error){
  if(pending)error.uncertain=true
  throw error
 }finally{busy=false}
}
return {list,current,submit,manualPicker,manualReview,manualResult,manualFinal43,rewardOpen43}
})()
if(typeof module!=='undefined')module.exports=PackPoints
