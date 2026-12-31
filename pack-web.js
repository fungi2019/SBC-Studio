// SPDX-License-Identifier: GPL-3.0-only
// English EA Web App only. Read visible controls. Never issue network requests,
// interact with store prices, select a player pick or dispatch a bulk discard.
// Like the squad editor, the pack menus can listen for a mouse press/release
// instead of a standalone click. Send one gesture and never retry it.
function packPress38(el,check,enabled){
 check()
 el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 const box=el.getBoundingClientRect()
 const params={view:window,bubbles:true,cancelable:true,button:0,
  clientX:box.left+box.width/2,clientY:box.top+box.height/2}
 for(const type of ['mousedown','mouseup','click']){
  check()
  if(el.isConnected===false||!enabled(el))break
  el.dispatchEvent(new MouseEvent(type,{...params,buttons:type==='mousedown'?1:0}))
 }
}
const PackWeb=(()=>{
const clean=v=>String(v??'').normalize('NFC').replace(/[\uE000-\uF8FF]/g,' ').replace(/\s+/g,' ').trim()
const titleOf=e=>clean(e?.innerText)||clean(e?.getAttribute?.('aria-label'))
const visible=e=>!!e&&e.isConnected!==false&&!!e.getClientRects().length&&
 !e.closest('[hidden],[aria-hidden=true]')&&getComputedStyle(e).visibility!=='hidden'
const all=(sel,root=document)=>Array.from(root.querySelectorAll(sel)).filter(visible)
const enabled=e=>visible(e)&&!e.disabled&&!e.closest('.disabled,[disabled],[aria-disabled=true],[aria-busy=true]')
const one=xs=>xs.length===1?xs[0]:null
const controls=(re,root=document)=>all('button,[role=button]',root).filter(e=>enabled(e)&&re.test(titleOf(e)))
const title=()=>{
 const headings=all('h1.title')
 return titleOf(one(headings.filter(e=>e.closest('.ut-navigation-bar-view')))||one(headings))
}
const modalSelector='[role=dialog],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog'
const dialogs=()=>{
 const boxes=all(modalSelector).filter(e=>titleOf(e))
 return boxes.filter(e=>!boxes.some(v=>v!==e&&e.contains(v)))
}
const has=(e,re)=>e&&re.test(String(e.className))
const rawLines=e=>String(e?.innerText??'').split(/\r?\n/).map(clean).filter(Boolean)
const screenItems=/^(?:Unassigned(?: Items)?|New Items|Keep Items|Pack Results|Items to Deal With)(?:\s*\(?\d+\)?)?$/i
const myPacks=/^My Packs(?:\s*\(?\d+\)?)?$/i
const gatedPack=/\b(?:player pick|picks?|choose|preview|purchase|buy now|buy pack|rent|loan|pre-order|store pack offer)\b|\b\d[\d,]*\s*(?:(?:FC|FIFA)\s*)?(?:coins?|points?)\b/i
const playerSel='.player.item'
const otherType=e=>String(e?.className||'').toLowerCase().split(/\s+/).find(t=>
 ['vanity','consumable','manager','kit','badge','ball','stadium','staff','clubitem','chemistrystyle'].includes(t))
const sectionSel='h1,h2,h3,h4,.sectionHeader,.list-header,.ut-section-header-view,.ut-item-list-header,.section-header'
const dupTitle=/^(?:(?:untradeable|untradable|tradeable|tradable) )?duplicates?(?: (?:items?|players?))?(?:\s*\(?\d+\)?)?$/i
const normalTitle=/^(?:new |keep )?(?:items|players)(?:\s*\(?\d+\)?)?$/i
const positiveNumber=s=>{const n=Number(String(s).replace(/,/g,''));return Number.isSafeInteger(n)&&n>0?n:null}
const badge=(row,key)=>{
 // The small list card and the full-size preview can use different themes,
 // e.g. /clubs/light/748.png and /clubs/dark/748.png.
 const values=new Set(Array.from(row.querySelectorAll('img')).map(e=>e.src?.split('/'+key+'/')[1]
   ?.split(/[?#]/)[0].split('/').pop().split('.')[0].replace(/^p(?=\d)/i,'')).filter(v=>/^\d+$/.test(v)))
 return values.size===1?[...values][0]:undefined
}
function identity(row){
 const players=all(playerSel,row),p=one(players)
 const names=all('.name',row).filter(e=>clean(e.innerText))
 const name=names.find(e=>!e.closest(playerSel))||names[0],a=titleOf(name)
 if(!players.length){
  const item=one(all('.item',row))
  const itemType=otherType(item)
  return {kind:itemType?'other':'unknown',itemType,a:a||rawLines(row)[0]||'',u:null}
 }
 if(!p)return {kind:'unknown',a,u:null}
 const cls=String(p.className),r=positiveNumber(titleOf(one(all('.rating',row))))
 const pos=[...new Set(all('.position,.otherPositions',row).map(titleOf).filter(x=>/^[A-Z]{2,4}$/.test(x)))]
 const n=badge(row,'flags'),c=badge(row,'clubs'),l=badge(row,'leagues'),faceId=badge(row,'players')
 const loan=has(p,/\bloan\b/i)||!!row.querySelector('.loan')||/\bloan\b/i.test(titleOf(row))
 const evo=row.querySelector('[class*="academy-"],[class*="evolution-"]')?'unknown':''
 const special=!/\b(?:common|rare)\b/i.test(cls)||/\b(?:special|totw|inform|icon|hero)\b/i.test(cls)
 const incomplete=!a||!r||r>99||!pos.length||!n||!l||!c||/ut-item-loading/.test(cls)
 return {kind:'player',a,r,pos,n,c,l,faceId,loan,evo,special,incomplete,rare:/\brare\b/i.test(cls),u:null}
}
const packSel='.ut-store-pack-details-view,.ut-store-pack-tile-view,.ut-pack-list-item-view,.ut-owned-pack-view'
const footerSel='.ut-store-pack-details-view--footer,.pack-footer,.ut-pack-footer'
const openLabel=/^Open(?: (?:1 )?Pack)?$/i
const currentTab='.ea-filter-bar-item-view.selected,[role=tab][aria-selected=true],.ut-tab.selected'
const packTabs=()=>all('.ea-filter-bar-item-view,[role=tab]').filter(e=>myPacks.test(titleOf(e)))
const activeOwned=()=>myPacks.test(title())||(/^(?:Store|Packs)$/i.test(title())&&
 myPacks.test(titleOf(one(all(currentTab)))))
// After the last owned pack, the Web App drops My Packs and selects paid
// Global Limits. Treat that screen as zero owned packs, never as openable.
const noOwned=()=>title()==='Packs'&&!packTabs().length&&/^Global Limits$/i.test(titleOf(one(all(currentTab))))
const forbiddenPack=e=>!visible(e)||gatedPack.test(titleOf(e))||
 !!all('[class*="price"],.currency-coins,.currency-points,.purchase,.preview-pack',e).length
function ownedPacks(){
 if(!activeOwned())return []
 const cards=all(packSel).filter(p=>!p.parentElement?.closest(packSel)&&!forbiddenPack(p))
 return cards.flatMap(p=>{
  const footer=one(all(footerSel,p))||p
  const button=one(controls(openLabel,footer))
  const header=one(all('.ut-store-pack-details-view--title,.tileTitle,.pack-title',p))
  const name=titleOf(header&&all('span',header)[0])||titleOf(header)||titleOf(one(all('h1,h2,h3',p)))
  if(!button||!name||gatedPack.test(name)||button.closest(modalSelector))return []
  const u=has(p,/\bis-untrade?able\b/i)?true:has(p,/\bis-trade?able\b/i)?false:null
  const key=JSON.stringify([name,p.dataset?.packId||'',u])
  return [{name,key,u,button}]
 })
}
const actions={
 club:/^(?:(?:send|move|add)(?: (?:player|item))? to|(?:store|keep)(?: (?:player|item))? in) (?:my |your |the )?club$/i,
 storage:/^(?:(?:send|move|add)(?: (?:duplicate|player|item))? to|(?:store|keep)(?: (?:player|item))? in) (?:my |your |the )?SBC storage$/i,
 transfer:/^(?:(?:send|move|add)(?: (?:player|item))? to|place(?: (?:player|item))? on) (?:my |your |the )?transfer list$/i,
 quick:/^quick sell(?: (?:player|item|this item|this player))?(?: (?:for )?[\d,]+(?: coins?)?)?$/i
}
const rowSel='li.listFUTItem'
const detailSel='.DetailView,.DetailPanel,.ut-item-details-view,.ut-item-details-panel-view,.ut-item-details-container,.ut-item-detail-view,.ut-item-details-header-view,.itemDetails,.ut-item-action-view,.ut-item-actions-view,.ut-item-action-list-view,.ut-item-details-action-view'
const rowSelected=e=>has(e,/(?:^|\s)(?:selected|is-selected)(?:\s|$)/)||e.getAttribute('aria-selected')==='true'
const untrade=/(?:^|[\s-])untrade?able(?:$|[\s-])/i
const trade=/(?:^|[\s-])trade?able(?:$|[\s-])/i
const duplicate=/(?:^|[\s-])duplicate(?:s|Item)?(?:$|[\s-])/i
function marks(row){
 const labels=[row,...all('.name,.item,[class*="tradable"],[class*="tradeable"],[class*="duplicate"]',row)]
 const classes=labels.map(e=>e.className).join(' '),lines=rawLines(row)
 return {untradeable:untrade.test(classes)||lines.some(s=>/^untrade?able$/i.test(s)),
  tradeable:trade.test(classes)||lines.some(s=>/^trade?able$/i.test(s)),
  duplicate:duplicate.test(classes)||lines.some(s=>dupTitle.test(s))}
}
function itemRows(){
 if(!screenItems.test(title()))return []
 const sections=all(sectionSel).filter(e=>dupTitle.test(titleOf(e))||normalTitle.test(titleOf(e)))
 return all(rowSel).filter(row=>!row.closest(modalSelector+','+detailSel+',.ut-pinned-item')).map(row=>{
  const {kind,...q}=identity(row),m=marks(row)
  const marker=sections.filter(e=>e.compareDocumentPosition(row)&4).at(-1)
  const section=titleOf(marker)
  const duplicate=m.duplicate||dupTitle.test(section)?true:normalTitle.test(section)?false:null
  const noTrade=m.untradeable||/^untrade?able duplicates?/i.test(section)
  const canTrade=m.tradeable||/^trade?able duplicates?/i.test(section)
  q.u=noTrade===canTrade?null:noTrade
  const key=JSON.stringify([kind,row.dataset?.itemId||'',q.a,q.r,q.n,q.l,q.c,q.pos?.[0],q.faceId,q.rare,q.special,q.evo,q.loan,q.itemType])
  return {row,key,kind,q,duplicate,conflict:noTrade&&canTrade}
 })
}
function countFull(text,label){
 const lines=rawLines({innerText:text})
 return lines.some((line,j)=>{
  const at=line.toLowerCase().indexOf(label)
  if(at<0)return false
  const after=line.slice(at+label.length)||(' '+(lines[j+1]||''))
  if(/^\s*(?:is |appears to be )?(?:currently |already )?(?:at capacity|full|out of space|has reached (?:its |the )?(?:capacity|limit))\b/i.test(after))return true
  if(/(?:not enough (?:room|space)|no (?:room|space) (?:left|available)|reached the maximum)\b/i.test(line))return true
  if(label==='sbc storage'&&/\b(?:already (?:have|exists?|in|stored)|only (?:keep|store) one|already a duplicate)\b/i.test(line))return true
  const m=after.match(/^\s*[:(]?\s*(\d+)\s*(?:\/|of)\s*(\d+)\b/i)
  return !!m&&Number(m[2])>0&&Number(m[1])>=Number(m[2])
 })
}
const fullFlags=()=>({transferFull:countFull(document.body.innerText,'transfer list'),storageFull:countFull(document.body.innerText,'sbc storage')})
function coinsFor(b){
 if(!b)return null
 const value=titleOf(b).match(/(?:^| )([\d,]+)(?: coins?)?$/i)?.[1]||
  titleOf(one(all('.currency-coins,.coins,.coin-value,.coins-value',b)))
 return /^[1-9]\d*(?:,\d{3})*$/.test(value)?positiveNumber(value):null
}
// Carousel clones and off-screen slides can still have nonempty client rects.
// Always resolve the active preview again just before a click.
function samePreview(detail,target){
 const slider=one(all('.slider',detail))
 if(!slider)return false
 const active=all('.tns-slide-active',slider)
 const current=active.length?one(active):slider
 if(!current)return false
 const p=current.matches(playerSel)?current:one(all(playerSel,current))
 if(target.kind==='other'){
  const v=current.matches('.item')?current:one(all('.item',current))
  if(!v||p||otherType(v)!==target.q.itemType)return false
  const label=titleOf(all('.name',v).find(el=>titleOf(el)))
  return !label||!target.q.a||label.toUpperCase()===target.q.a.toUpperCase()
 }
 if(!p||target.kind!=='player')return false
 const name=titleOf(all('.name.main-view',p).find(el=>titleOf(el)))||titleOf(all('.name',p).find(el=>titleOf(el)))
 const rating=titleOf(all('.rating',p).find(el=>titleOf(el)))
 const {q}=target
 if(!name||name.toUpperCase()!==q.a.toUpperCase()||rating&&Number(rating)!==q.r)return false
 return [['clubs','c'],['flags','n'],['leagues','l'],['players','faceId']].every(([part,k])=>{
  const id=badge(p,part)
  return !id||!q[k]||id===q[k]
 })
}
function actionLabel(button){
 const text=titleOf(one(all('.btn-text',button)))
 const sub=titleOf(one(all('.btn-subtext',button)))
 return text?clean(text+' '+sub):titleOf(button)
}
function selectedActions(items,target){
 if(!target||one(items.filter(x=>rowSelected(x.row)))!==target)return null
 const {row,q}=target
 const detail=all('.DetailView')
 if(detail.length&&(detail.length!==1||!samePreview(detail[0],target)))return null
 const scoped=all('button,[role=button]').filter(b=>{
  if(b.closest(modalSelector+',.ut-tab-bar-item,.ut-navigation-bar-view'))return false
  if(detail.length&&(!b.closest('.ut-button-group')||!b.closest('.DetailPanel')||b.closest('.DetailView')!==detail[0]))return false
  const parent=b.closest(rowSel)
  return !parent||parent===row
 })
 const buttons=scoped.filter(enabled)
 const found={}
 for(const [action,re] of Object.entries(actions)){
  const b=one(buttons.filter(b=>re.test(actionLabel(b))))
  if(!b)continue
  const panel=b.closest(detailSel)
  if(panel&&!detail.length){
   const shown=all('.name',panel).map(titleOf).filter(Boolean)
   if(shown.some(name=>name!==q.a))continue
   if(all('.rating',panel).some(el=>+titleOf(el)!==q.r))continue
  }
  if(action==='quick'&&!row.contains(b)&&!panel)continue
  if(action==='quick'&&b.closest('footer,.ut-button-group--bulk,.bulk-actions,.actionTab'))continue
  found[action]=b
 }
 // The market accordion is evidence only. "List on Transfer Market" is
 // never dispatched or substituted for "Send to Transfer List".
 const listing=!!one(buttons.filter(b=>/^List on Transfer Market$/i.test(actionLabel(b))))
 const disabledTransfer=!!one(scoped.filter(b=>!enabled(b)&&actions.transfer.test(actionLabel(b))))
 const cannotTrade=scoped.some(b=>/^This item cannot be traded\.?$/i.test(actionLabel(b)))
 const swap=scoped.some(b=>/^Swap Duplicate Item from (?:My )?Club$/i.test(actionLabel(b)))
 return {found,listing,disabledTransfer,cannotTrade,swap}
}
function enrich(items,target){
 const menu=selectedActions(items,target)
 if(!menu)return null
 const {found,listing,disabledTransfer,cannotTrade,swap}=menu
 const {row,conflict,...out}=target,coins=coinsFor(found.quick)
 const flags=fullFlags()
 const canTransfer=!!found.transfer
 if(cannotTrade){
  if(out.q.u===false||canTransfer||coins)return null
  out.q.u=true
 }
 if(conflict||out.q.u===true&&(canTransfer||listing&&coins))out.q.u=null
 // Missing untradeable styling alone is not evidence of tradeability.
 else if(out.q.u==null&&(canTransfer||listing&&coins&&!found.storage))out.q.u=false
 else if(out.q.u==null&&found.storage&&!coins)out.q.u=true
 if(!canTransfer&&disabledTransfer&&listing&&coins&&out.kind==='player'&&out.q.u===false)flags.transferFull=true
 if(out.duplicate==null&&found.club)out.duplicate=false
 if((found.storage||swap)&&!found.club)out.duplicate=true
 if(out.q.u!==false||!coins||out.kind!=='player'||out.q.incomplete||out.q.special||out.q.evo||out.q.loan)delete found.quick
 if(out.q.u!==false||flags.transferFull)delete found.transfer
 if(out.q.u!==true||flags.storageFull)delete found.storage
 if(out.duplicate===true)delete found.club
 if(out.kind!=='player'){delete found.transfer;delete found.storage}
 return {found,item:{...out,actions:Object.keys(found),coins,...flags}}
}
const messages={
 account:['클럽이 바뀌었거나 확인되지 않습니다.','Club changed or unavailable.'],
 busy:['화면이 변경됐습니다. 동작을 반복하지 않습니다.','The screen changed. No action was repeated.'],
 dialog:['EA 팝업을 직접 확인하세요.','Review the EA prompt manually.'],
 packs:['스토어에서 내 팩(My Packs)을 여세요.','Open My Packs in the Store.'],
 items:['스토어의 미배정 아이템을 다시 여세요.','Reopen Unassigned in the Store.'],
 open:['팩 개봉 결과 미확인 · 다시 열지 않습니다.','Pack opening unconfirmed. No retry.'],
 unchanged:['개봉 요청 후에도 같은 팩 목록이 보입니다. 보유 팩과 미배정 아이템을 확인하세요. 자동 재시도하지 않습니다.','The same pack list is still visible. Check My Packs and Unassigned. No automatic retry.'],
 ambiguous:['동일 카드가 여러 장입니다. 한 장을 직접 정리하세요.','Several identical cards. Handle one manually.'],
 selected:['선택한 아이템과 동작을 확인할 수 없습니다.','Cannot verify the selected item and its actions.'],
 quick:['단일 거래 가능 선수와 퀵셀 금액을 확인하세요.','Verify one tradeable player and the quick sell value.'],
 storageFull:['SBC 스토리지에 빈자리가 없습니다.','SBC Storage is full.'],
 transferFull:['이적 대상 목록에 빈자리가 없습니다.','The transfer list is full.'],
 uncertain:['이동 결과 미확인 · 재시도 없이 정지했습니다.','Item action unconfirmed. Stopped without retrying.'],
 failed:['EA가 이동을 거절했습니다. 화면을 확인하세요.','EA rejected the item action. Check the screen.']
}
const emptyItems=/^(?:you have no unassigned items|no unassigned items|you have no items to deal with|all items (?:have been )?(?:stored|sent))[.!]?$/i
const done=()=>screenItems.test(title())&&rawLines(document.body).some(v=>emptyItems.test(v))
function state(){
 const packs=[],items=[]
 let screen='other'
 if(screenItems.test(title())){
  const rows=itemRows()
  for(const {row,conflict,...item} of rows)items.push(item)
  if(items.length)screen='items'
  else if(done())screen='empty'
 }else if(activeOwned()||noOwned()){
  screen='packs'
  for(const {button,...pack} of ownedPacks())packs.push(pack)
 }
 return {screen,packs,items,...fullFlags()}
}
const actionReceipts={
 club:/^(?:(?:your |the )?(?:item|player) (?:has been |was )?)?(?:successfully )?(?:sent|stored|moved|added) (?:to|in) (?:my |your |the )?club(?: successfully)?[.!]?$/i,
 storage:/^(?:(?:your |the )?(?:item|player) (?:has been |was )?)?(?:successfully )?(?:sent|stored|moved|added) (?:to|in) (?:my |your |the )?SBC storage(?: successfully)?[.!]?$/i,
 transfer:/^(?:(?:your |the )?(?:item|player) (?:has been |was )?)?(?:successfully )?(?:sent|moved|added|placed) (?:to|on) (?:my |your |the )?transfer list(?: successfully)?[.!]?$/i,
 quick:/^(?:quick sell successful|(?:item|player) (?:has been |was )?quick sold(?: for [\d,]+ coins?)?)[.!]?$/i
}
function confirmOne(box,action,item){
 const message=titleOf(box)
 if(!message||/\b(?:all|remaining|multiple|items|players|swap|purchase|bid|evolution|active squad|loan|warning|in use|auction|transfer market|untrade?able)\b/i.test(message))return null
 if(!controls(/^(?:No|Cancel|Back)$/i,box).length)return null
 if(action==='quick'){
  if(!/\bquick sell\b/i.test(message)||!item.coins||item.q.u!==false)return null
  if(!/\b(?:(?:this|1|one) (?:player|item)|(?:player|item) for)\b/i.test(message)&&!message.includes(item.q.a))return null
  const amount=message.match(/\b(?:for|receive|worth)\s+([\d,]+)\b/i)||message.match(/\b([\d,]+)\s+coins?\b/i)
  if(!amount||positiveNumber(amount[1])!==item.coins)return null
 }else{
  const dest={club:'club',storage:'sbc storage',transfer:'transfer list'}[action]
  if(!dest||!message.toLowerCase().includes(dest)||!/\b(send|move|store|add|place)\b/i.test(message)||/\b(?:sell|discard)\b/i.test(message))return null
 }
 if(all('.name',box).some(n=>titleOf(n)!==item.q.a))return null
 if(all('.rating',box).some(r=>+titleOf(r)!==item.q.r))return null
 return one(controls(/^(?:Yes|Confirm)$/i,box).concat(controls(actions[action],box)))
}
const unassignedLabel=/^(?:(?:you have )?\d+ )?(?:unassigned(?: items?)?|items? to deal with)(?:\s*\(?\d+\)?)?[.!]?$/i
const tileSel='.ut-tile,.ut-unassigned-tile-view,.ut-store-unassigned-view,.ut-unassigned-items-tile-view,.ut-store-tile-view'
function unassignedTile(requireCount=false){
 if(!/^(?:Store|Home)$/i.test(title()))return null
 const present=v=>/^[1-9]\d*(?: items?(?: remaining)?)?$/i.test(v)||unassignedLabel.test(v)&&/\b[1-9]\d*\b/.test(v)
 const exact=one(all('h1.tileHeader').filter(h=>{
  const tile=h.closest('.ut-unassigned-tile-view.tile')
  return tile&&enabled(h)&&/^Unassigned Items$/i.test(titleOf(h))&&(!requireCount||rawLines(tile).some(present))
 }))
 if(exact)return exact
 const hits=all('h1,h2,h3,button,[role=button],.tileTitle,'+tileSel).filter(e=>{
  if(!enabled(e)||e.closest('.ut-navigation-bar-view,.ut-tab-bar-item,'+packSel+','+modalSelector))return false
  const parent=e.closest(tileSel)||e,lines=rawLines(parent)
  if(gatedPack.test(titleOf(parent))||!lines.some(line=>unassignedLabel.test(line)))return false
  if(!unassignedLabel.test(titleOf(e))&&e!==parent)return false
  if(e!==parent&&e.closest('button')&&!unassignedLabel.test(titleOf(e.closest('button'))))return false
  return !requireCount||lines.some(present)
 })
 // Prefer the precise heading to a wrapping tile which may have other actions.
 return one(hits.filter(e=>!hits.some(child=>e!==child&&e.contains(child))))
}
function create({guard,owner,lang='ko'}){
 const fail=code=>{throw Object.assign(Error(messages[code][lang==='en'?1:0]),{code})}
 const check=()=>{
  if(guard()===false||!owner||Web.clubName()!==owner)fail('account')
 }
 const clear=()=>{check();if(dialogs().length)fail('dialog')}
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 async function wait(read,code,limit=7000){
  for(let i=0;i<Math.ceil(limit/125);i++){
   check()
   const result=read()
   if(result)return result
   await sleep(125)
  }
  fail(code)
 }
 // A timeout is not permission to retry.
 function click(el,allowDialog=false){
  if(allowDialog)check();else clear()
  if(!enabled(el))fail('busy')
  packPress38(el,check,enabled)
 }
 async function stable(read,code,limit=6000){
  let last=null
  return wait(()=>{
   const value=read(),signature=value?JSON.stringify(value):null
   const ok=signature&&signature===last
   last=signature
   return ok&&value
  },code,limit)
 }
 function resolve(item){
  if(!item?.key)fail('busy')
  const rows=itemRows(),matching=rows.filter(x=>x.key===item.key)
  // Repeated non-player consumables are interchangeable only for storage.
  // Players must always resolve to one and only one physical row.
  if(matching.length>1&&!matching.every(x=>x.kind==='other'&&!x.duplicate))fail('ambiguous')
  if(!matching.length)fail('busy')
  return {rows,target:matching.find(x=>rowSelected(x.row))||matching[0]}
 }
 async function inspect(item){
  clear()
  const {target}=resolve(item)
  if(!rowSelected(target.row)){
   if(target.kind==='unknown'||target.row.closest('button,[role=button]'))fail('selected')
   const anchor=one(all('.rowContent.has-tap-callback',target.row))||
    all('.name',target.row).find(e=>titleOf(e)&&!e.closest('button,[role=button]'))||target.row
   if(anchor.closest('button,[role=button]')&&anchor!==target.row)fail('selected')
   click(anchor)
   await sleep(250)
  }
  return stable(()=>{
   clear()
   const {rows,target}=resolve(item)
   const current=enrich(rows,target)?.item
   return current&&(current.actions.length||current.storageFull||current.transferFull||current.duplicate)&&current
  },'selected')
 }
 async function move(item,action,{allowQuick=false}={}){
  clear()
  if(!Object.hasOwn(actions,action)||!item?.actions?.includes(action))fail('selected')
  const {rows,target}=resolve(item)
  const selected=enrich(rows,target)
  if(!selected||selected.item.duplicate!==item.duplicate||selected.item.q.u!==item.q.u)fail('busy')
  const live=selected.item
  if(action==='transfer'&&live.transferFull)fail('transferFull')
  if(action==='storage'&&live.storageFull)fail('storageFull')
  if(action==='quick'&&(allowQuick!==true||!item.coins||live.coins!==item.coins||!selected.found.quick))fail('quick')
  if(!selected.found[action]||live.kind==='unknown'||live.kind==='other'&&action!=='club')fail('selected')
  const prior=rawLines(document.body),from=title()
  const remaining=rows.filter(v=>v!==target).map(v=>v.key).sort()
  let confirmed=false,success=false,stableHits=0,rejected=''
  click(selected.found[action])
  return wait(()=>{
   const flags=fullFlags(),boxes=dialogs()
   const now=rawLines(document.body),fresh=now.filter(v=>!prior.includes(v))
   const capacity=action==='transfer'?'transfer list':action==='storage'?'sbc storage':null
   // Rejection messages can be toasts or one-button notices. Never mistake
   // a count changing from 99/100 to 100/100 for a failed transfer.
   if(rejected){if(!boxes.length)fail(rejected);return false}
   if(capacity&&flags[action+'Full']&&fresh.some(v=>!/[\d,]+\s*(?:\/|of)\s*[\d,]+/i.test(v)&&countFull(v,capacity))&&
     screenItems.test(title())&&itemRows().some(x=>x.key===item.key)){
    const code=action+'Full'
    if(!boxes.length)fail(code)
    const ok=boxes.length===1&&countFull(boxes[0].innerText,capacity)&&one(all('button,[role=button]',boxes[0]))
    if(!ok||!/^OK$/i.test(titleOf(ok))||/\b(?:sell|discard|buy|bid|swap|submit|confirm)\b/i.test(titleOf(boxes[0])))fail('dialog')
    rejected=code
    click(ok,true)
    return false
   }
   if(fresh.some(v=>/\b(?:failed to|could not|unable to|error (?:sending|storing|moving|selling)|there was a problem)\b/i.test(v)))fail('failed')
   if(boxes.length){
    if(confirmed){stableHits=0;return false}
    const button=boxes.length===1&&confirmOne(boxes[0],action,live)
    if(!button)fail('dialog')
    const pair=resolve(item)
    if(one(pair.rows.filter(x=>rowSelected(x.row)))!==pair.target||pair.target.row!==target.row)fail('busy')
    confirmed=true
    click(button,true)
    return false
   }
   success ||= fresh.some(v=>actionReceipts[action].test(v))
   const after=itemRows(),keys=after.map(v=>v.key).sort()
   const oneGone=title()===from&&keys.length===remaining.length&&keys.every((k,i)=>k===remaining[i])
   const lastGone=!remaining.length&&(done()||activeOwned()||success&&/^(?:Packs|Store)$/i.test(title()))
   const identicalKept=action==='club'&&target.kind==='other'&&remaining.includes(item.key)&&oneGone
   const changed=identicalKept||!keys.includes(item.key)&&(success&&screenItems.test(title())&&keys.length||oneGone&&keys.length||lastGone)
   stableHits=changed?stableHits+1:0
   return stableHits>=3
  },'uncertain',9000)
 }
 async function open(pack){
  clear()
  const find=()=>ownedPacks().find(p=>p.key===pack?.key&&p.name===pack.name)
  const chosen=find()
  if(!chosen)fail('packs')
  await sleep(140)
  const current=find()
  if(!current||current.button!==chosen.button)fail('busy')
  const before=JSON.stringify(state().packs)
  click(current.button)
  let skipped=false
  return stable(()=>{
   clear()
   const value=state()
   if(value.screen==='items')return value
   if(!skipped){
    const animation=one(all('.ut-pack-animation-view,.ut-pack-opening-view,.ut-pack-reveal-view'))
    const skip=animation&&one(controls(/^Skip$/i,animation))
    if(skip){skipped=true;click(skip)}
   }
   return null
  },'open',22000).catch(e=>{
   if(e.code==='open'&&activeOwned()&&JSON.stringify(state().packs)===before)fail('unchanged')
   throw e
  })
 }
 async function resume({items=false}={}){
  clear()
  const on=()=>state().screen
  const ready=()=>on()==='items'||!items&&on()==='packs'
  const tile=()=>one(all('h1,h2,h3,button,[role=button]').filter(e=>!e.closest('.ut-navigation-bar-view,'+packSel)&&/^Packs(?:\s*\(?\d+\)?)?$/i.test(titleOf(e))))
  const nav=re=>one(all('button.ut-tab-bar-item').filter(e=>re.test(titleOf(e))))
  const store=()=>nav(/^Store(?:\s*\(?\d+\)?)?$/i)
  const home=()=>nav(/^Home$/i)
  const tab=()=>one(packTabs())
  const code=items?'items':'packs'
  if(ready())return state()
  if(screenItems.test(title())&&!done())fail('items')
  if(done()){
   const back=one(all('button.ut-navigation-button-control').filter(e=>e.closest('.ut-navigation-bar-view')))
   if(back){
    click(back)
    await wait(()=>!screenItems.test(title()),code)
    // The just-opened pack is re-rendered for up to a second while EA
    // reloads the inventory. Never count or re-open that stale tile.
    await sleep(1350)
    clear()
   }
  }
  // A saved SBC can return to Home, Store or directly to Unassigned. Never
  // open another pack while the caller is restoring an outstanding item.
  if(!ready()&&!unassignedTile(!items)&&title()!=='Store'&&(items||title()!=='Packs')){
   const entry=store()||(items&&home())
   if(!entry)fail(code)
   click(entry)
   await wait(()=>/^(?:Store|Packs|Home)$/i.test(title())||ready(),code)
   if(items&&title()==='Packs'){
    const back=one(all('button.ut-navigation-button-control').filter(e=>e.closest('.ut-navigation-bar-view')))
    if(back){click(back);await wait(()=>title()!=='Packs',code)}
   }
  }
  if(!ready()&&items&&!unassignedTile()){
   for(let tick=0;tick<12&&!ready()&&!unassignedTile();tick++){await sleep(125);clear()}
   if(!ready()&&!unassignedTile()&&home()&&title()!=='Home'){
    click(home())
    await wait(()=>unassignedTile()||ready(),code)
   }
  }
  if(!ready()&&(items||unassignedTile(true))){
   const entry=unassignedTile(!items)
   if(!entry)fail(code)
   click(entry)
   await wait(()=>on()==='items','items',12000)
  }
  if(!ready()&&!items&&title()==='Store'){
   await wait(()=>tile()||ready()||tab(),code)
   if(!ready()&&!tab()){
    click(tile())
    await wait(()=>ready()||title()==='Packs',code)
   }
  }
  if(!ready()&&!items&&/^(?:Packs|Store)$/i.test(title())){
   await wait(()=>tab()||ready(),code)
   if(!ready())click(tab())
  }
  return stable(()=>{
   clear()
   const value=state()
   if(value.screen==='items')return value
   if(!items&&value.screen==='packs'&&(noOwned()||value.packs.length||all(packSel).length||
    rawLines(document.body).some(v=>/no (?:more )?packs|do not have any packs|my packs\s*\(?0\)?$/i.test(v))))return value
  },code)
 }
 return {state,open,inspect,move,resume}
}
return {create}
})()
if(typeof module!=='undefined')module.exports=PackWeb
