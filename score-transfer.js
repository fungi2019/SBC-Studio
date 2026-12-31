// SPDX-License-Identifier: GPL-3.0-only
// Transfer List only. A row is a physical item, not a unique club player.
const ScoreTransfer43=(()=>{
const sections=new Map([['Available Items','available'],['Unsold Items','unsold'],['Active Transfers','active']])
const clean=s=>String(s??'').normalize('NFC').replace(/[\uE000-\uF8FF]/g,' ').replace(/\s+/g,' ').trim()
const text=e=>clean(e?.innerText)
const one=a=>a.length===1?a[0]:null
const visible=e=>e&&e.isConnected!==false&&e.getClientRects().length&&
 !e.closest('[hidden],[aria-hidden="true"]')&&getComputedStyle(e).visibility!=='hidden'
const all=(sel,root=document)=>[...root.querySelectorAll(sel)].filter(visible)
const enabled=e=>visible(e)&&!e.disabled&&!e.closest('[disabled],.disabled,[aria-disabled="true"],[aria-busy="true"]')
const selected=e=>e.classList.contains('selected')
const articles=()=>all('.ut-player-bio-view')
const navs=()=>all('.ut-navigation-bar-view.navbar-style-secondary').filter(e=>text(e)==='Player Bio')
const showing=()=>articles().length||navs().length
const back=()=>{
 const nav=one(navs())
 return nav&&one(all('.ut-navigation-button-control',nav))
}
const bioButton=()=>one(all('.DetailPanel button.more').filter(b=>text(b)==='Player Bio'&&enabled(b)))
function player(el){
 const names=all('.name',el).filter(n=>text(n))
 const anchor=names.find(n=>!n.closest('.player.item'))||names[0]
 const a=text(anchor),r=Number(text(one(all('.rating',el))))
 const position=text(one(all('.position',el)))
 const cls=one(all('.player.item',el))?.className||''
 if(!a||!Number.isInteger(r)||r<45||r>99||!cls||cls.includes('ut-item-loading'))return null
 const state=el.querySelector('.ut-item-player-state-indicator-view')?.className||''
 const evo=state.includes('academy-graduate')?'completed':state.includes('academy-timed-active')?'progress':
  /academy-|evolution/i.test(state)||el.querySelector('[class*="academy-"],[class*="evolution-"]')?'unknown':''
 const special=!/\b(?:common|rare)\b/i.test(cls)||/\b(?:specials?|totw|inform|hero|icon)\b/i.test(cls)
 const photo=one([...new Set([...el.querySelectorAll('img')].map(i=>i.src?.match(/\/players\/(?:[^/]+\/)*p?(\d+)\./)?.[1]).filter(Boolean))])
 return {el,anchor,photo,card:{a,r,pos:position?[position]:[],special,evo}}
}
function matchesBio(entry,article){
 const pinned=one(all('li.listFUTItem',article)),p=pinned&&player(pinned)
 const q=entry.card
 return !!p&&p.card.a===q.a&&p.card.r===q.r&&p.card.special===q.special&&
  (!p.card.pos[0]||!q.pos[0]||p.card.pos[0]===q.pos[0])&&(!p.photo||!entry.photo||p.photo===entry.photo)
}
// A price lookup needs only the selected row, never a scan of every card.
function selectedPlayer(){
 const root=one(all('.ut-transfer-list-view'))
 const el=root&&one(all('.ut-sectioned-item-list-view .itemList li.listFUTItem.selected',root))
 const entry=el&&player(el)
 if(!entry)return null
 const bios=articles()
 return !bios.length||bios.length===1&&matchesBio(entry,bios[0])?entry.card:null
}
function details(entry){
 const article=one(articles())
 if(!article||!back()||!matchesBio(entry,article))return null
 const section=one(all('.ut-item-bio-row-view',article).filter(e=>/^rarity$/i.test(text(e.querySelector('h1')))))
 const label=text(section?.querySelector('h2.label'))
 const bioLabel=label.length<=88&&!/[<>\u0000-\u001F\u202A-\u202E\u2066-\u2069]/u.test(label)?label:''
 const tokens=[...text(article).matchAll(/\bScore:\s*([^\s]+)/gi)]
 const raw=one(tokens)?.[1]||''
 const n=/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)?Number(raw.replaceAll(',','')):NaN
 return {bioLabel,points:Number.isSafeInteger(n)&&n>0?n:null}
}
function snapshot(){
 const root=one(all('.ut-transfer-list-view'))
 if(!root)return null
 const lists=all('.ut-sectioned-item-list-view',root)
 if(!lists.length)return null
 const entries=[]
 for(const list of lists){
  const status=sections.get(text(one(all('h2.title',list))))
  if(!status)continue
  for(const el of all('.itemList li.listFUTItem',list)){
   if(!all('.player.item',el).length)continue
   const item=player(el)
   if(!item)return null
   item.card.status=status
   entries.push(item)
  }
 }
 return {root,entries,key:JSON.stringify(entries.map(v=>[v.card,v.photo]))}
}
function scroller(view){
 let e=view.entries[0]?.el.parentElement||view.root
 while(e&&e!==document.body){
  if(e.scrollHeight>e.clientHeight&&/^(auto|scroll|overlay)$/.test(getComputedStyle(e).overflowY))return e
  e=e.parentElement
 }
 return view.root
}
async function read({owner,guard,onPage,lang}){
 const fail=(ko,en)=>{throw Error(lang==='en'?en:ko)}
 const changed=()=>fail('이적 대상 목록이 변경되었습니다.','The Transfer List changed.')
 function check(){
  if(guard?.()===false||!owner||Web.clubName()!==owner)
   fail('점수 수집 중지 · 클럽 확인 필요','Score scan stopped. Check the signed-in club.')
  if(Web.title()!=='Transfer List'||all('[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view').length)
   fail('이적 대상 목록을 열고 팝업을 닫으세요.','Open the Transfer List and close any dialogs.')
 }
 async function poll(fn,limit=15){
  for(let i=0;i<limit;i++){
   check()
   const result=fn()
   if(result)return result
   await new Promise(resolve=>setTimeout(resolve,80))
  }
  check()
  return null
 }
 function press(el,valid){
  check()
  if(!enabled(el)||!valid(el))changed()
  packPress38(el,check,e=>enabled(e)&&valid(e))
 }
 const first=await poll(snapshot)
 if(!first)changed()
 const current=()=>{
  const view=snapshot()
  if(view?.key!==first.key)changed()
  return view
 }
 const chosen=(entries,i)=>selected(entries[i].el)&&entries.filter(v=>selected(v.el)).length===1
 const original=first.entries.findIndex(v=>selected(v.el)),initialBio=!!showing()
 const top=scroller(first).scrollTop
 async function select(i){
  const list=current().entries
  if(chosen(list,i))return true
  const anchor=list[i].anchor
  if(!enabled(anchor)||anchor.closest('button,a,[role="button"]'))return false
  press(anchor,e=>list[i].anchor===e&&text(e)===list[i].card.a&&!e.closest('button,a,[role="button"]'))
  // Selecting another row closes the previous Bio. Require that boundary
  // even when two adjacent cards display exactly the same player.
  return !!await poll(()=>!showing()&&chosen(current().entries,i))
 }
 async function inspect(i){
  if(!await select(i))return null
  if(!showing()){
   const button=await poll(()=>!showing()&&bioButton(),9)
   if(!button)return null
   const list=current().entries
   if(!chosen(list,i))changed()
   press(button,e=>selected(list[i].el)&&!showing()&&bioButton()===e)
  }
  let previous=null,confirmedLabel=''
  const info=await poll(()=>{
   const detail=details(first.entries[i])
   if(!detail){previous=null;confirmedLabel='';return null}
   confirmedLabel=previous?.bioLabel===detail.bioLabel?detail.bioLabel:''
   if(detail.points&&previous?.points===detail.points&&previous.bioLabel===detail.bioLabel)return detail
   previous=detail
   return null
  },20)
  if(!chosen(current().entries,i))changed()
  return info||{bioLabel:confirmedLabel,points:null}
 }
 const rows=[]
 for(const [i,entry] of first.entries.entries()){
  check()
  const info=await inspect(i)
  rows.push({...entry.card,points:info?.points??null,bioLabel:info?.bioLabel||''})
  onPage?.(i+1,first.entries.length)
 }
 check()
 if(original>=0&&!chosen(current().entries,original)){
  if(initialBio)await inspect(original)
  else await select(original)
 }
 if(!initialBio&&showing()){
  const exit=await poll(back)
  if(!exit)changed()
  press(exit,e=>back()===e)
  if(!await poll(()=>!showing()))changed()
 }
 check()
 scroller(current()).scrollTop=top
 return {rows}
}
return {read,selectedPlayer}
})()
if(typeof module!=='undefined')module.exports=ScoreTransfer43
