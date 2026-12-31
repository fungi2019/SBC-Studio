// SPDX-License-Identifier: GPL-3.0-only
// Only the rating is included in the link. No lookup runs during polling.
const ScorePrice43=(()=>{
function mount({$,language31}){
 const box=$('price43')
 let shown=''
 const current=()=>Web.title()==='Transfer List'?ScoreTransfer43.selectedPlayer():null
 function tick(){
  const q=current()
  if(!q){
   if(shown){box.replaceChildren();shown='';box.hidden=true}
   return
  }
  const ko=language31.locale()==='ko-KR'
  const key=JSON.stringify([q.a,q.r,ko])
  if(key===shown)return
  const link=document.createElement('a'),hint=document.createElement('small')
  link.href='https://www.futbin.com/27/players?player_rating='+q.r+'-'+q.r
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.textContent=q.a+' · '+q.r+(ko?' OVR 시세 ↗':' OVR prices ↗')
  hint.textContent=ko?'FUTBIN · 같은 OVR의 모든 선수':'FUTBIN · All players at this OVR'
  // Selection can change between polls, including before a middle click.
  link.onclick=link.onauxclick=event=>{
   const live=current()
   if(live?.a!==q.a||live.r!==q.r){event.preventDefault();tick()}
  }
  box.replaceChildren(hint,link)
  box.hidden=false;shown=key
 }
 return {tick}
}
return {mount}
})()
if(typeof module!=='undefined')module.exports=ScorePrice43
