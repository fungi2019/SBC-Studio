// SPDX-License-Identifier: GPL-3.0-only
// Temporary, read-only squad monitor. The caller owns the job and verifies slots.
const Compact40=(()=>{
const css=`
:host{pointer-events:none!important}
#main,#chip,#abort30,#halt13{display:none!important}
#compact40{position:fixed;z-index:2;display:flex;flex-direction:column;transform:translateY(-50%);
 box-sizing:border-box;padding:10px;border-radius:15px;border:1px solid #456076;
 background:#0e1928f7;color:#f2f8ff;box-shadow:0 9px 35px #0006;
 font:13px/1.4 "Segoe UI","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;
 overflow:hidden;pointer-events:auto}
#compact40 *{min-width:0;box-sizing:border-box}
#compact40 .bar40{display:flex;align-items:center;gap:7px;flex:none}
#compact40 .status40,#compact40 .title40,#compact40 .player40,#compact40 .mode40{
 white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
#compact40 .mode40{color:#91efce;font-size:12px;font-weight:700;flex:1}
#compact40 .count40{font-size:14px;font-weight:700;white-space:nowrap}
#compact40 button{flex:none;display:flex;align-items:center;justify-content:center;cursor:pointer;
 min-height:34px;border-radius:8px;border:1px solid #446079;color:#eff8ff;background:#213347;
 margin:0;padding:0 10px;font:inherit;font-weight:700}
#compact40 button:hover{background:#39516b}
#compact40 button:focus-visible,#compact40 ul:focus-visible{outline:2px solid #b8fff0;outline-offset:2px}
#compact40 .stop40{min-width:66px;background:#fbad9e;color:#391617;border-color:transparent;gap:6px}
#compact40 .stop40:before{content:"";width:9px;height:9px;background:currentColor;border-radius:2px}
#compact40 .stop40:hover{background:#ffcabf}
#compact40 .stop40:disabled{opacity:.78;cursor:default}
#compact40 .title40{flex:none;font-size:14px;line-height:20px;font-weight:700;margin:6px 1px}
#compact40 .track40{flex:none;height:4px;background:#2e4358;border-radius:3px;overflow:hidden}
#compact40 .fill40{height:100%;background:#83f1cb}
#compact40 ul{margin:7px 0 0;padding:0;list-style:none;display:grid;min-height:0;
 grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 5px;overflow-y:auto;overscroll-behavior:contain;
 scrollbar-width:thin;scrollbar-color:#60768e transparent}
#compact40 li{margin:0;height:27px;display:flex;gap:4px;align-items:center;border-radius:6px;
 padding:0 4px;background:#19283a;color:#e5efff}
#compact40 .mark40{flex:none;width:11px;text-align:center;font-size:11px;color:#8197ac}
#compact40 .role40{flex:none;min-width:28px;text-align:center;font-size:10px;color:#b8c9dc;font-weight:600}
#compact40 .rating40{flex:none;min-width:22px;padding:1px 3px;border-radius:4px;color:#1a2030;
 font-size:11px;text-align:center;font-weight:800;background:#f3d18b}
#compact40 .silver40{background:#d1dcec}#compact40 .bronze40{background:#e6ad84}
#compact40 .totw40{background:#ffe584;color:#292313}
#compact40 .special40{background:#c9b4fd;color:#241943}
#compact40 .player40{font-size:12px}
#compact40 li[data-state="placed"]{background:#112c32;color:#c8e2dd}
#compact40 li[data-state="placed"] .mark40{color:#83f1cb}
#compact40 li[data-state="active"]{box-shadow:inset 0 0 0 1px #83f1cb;color:white;background:#15453f}
#compact40 li[data-state="active"] .mark40{color:#a0ffe3}
#compact40 .status40{flex:none;margin:7px 1px 0;font-size:12px;color:#bdcedf}
#compact40[data-single="true"] ul{grid-template-columns:minmax(0,1fr)}
#compact40[data-folded="true"]{padding:6px 8px;border-radius:12px}
#compact40[data-folded="true"] .title40,#compact40[data-folded="true"] ul,
#compact40[data-folded="true"] .status40,#compact40[data-folded="true"] .track40{display:none}
#compact40[data-small="true"] .mode40{display:none}
#compact40[data-small="true"] .bar40{justify-content:space-between;gap:4px}
#compact40[data-small="true"] button{padding:0 7px;min-height:30px}
#compact40[data-small="true"] .stop40{min-width:54px}
#compact40[data-small="true"] .count40{font-size:12px}
#compact40[data-dock="true"]{padding:3px}
#compact40[data-dock="true"] .fold40,#compact40[data-dock="true"] .count40{display:none}
#compact40[data-dock="true"] .stop40{width:100%;min-width:0;padding:0 3px;gap:3px}
`
// All bounds are in viewport coordinates. A changing search rail takes priority
// over the pitch, even when the pitch briefly extends under the search results.
function frame(w,h,pitch,rail,fold){
 const gap=8
 const limit=rail&&rail.left>0&&rail.left<w ? rail.left : pitch?w:Math.round(w*.67)
 const edge=Math.max(gap,limit-gap)
 const low=Math.max(gap,(pitch?.left??0)+gap),high=Math.min(edge,(pitch?.right??w)-gap)
 const left=high-low>=190?low:gap,right=high-low>=190?high:edge
 // With an almost full-screen search panel, keep a small Stop control in
 // the navigation strip. The full list returns when the pitch reappears.
 if(right-left<170||h<110){
  const width=Math.min(Math.max(0,w-4),Math.max(54,Math.min(78,limit-4)))
  return {left:2,top:Math.min(h/2,28),width,height:Math.min(46,h),folded:true,single:true,small:true,dock:true}
 }
 const tight=right-left<190||h<160
 const folded=!!fold||tight
 const width=Math.max(0,Math.min(folded?286:400,right-left))
 const top=Math.max(gap,(pitch?.top??0)+gap),bottom=Math.min(h-gap,(pitch?.bottom??h)-gap)
 const y=bottom-top>=180?Math.round((top+bottom)/2):Math.round(h/2)
 return {left:Math.round(left+(right-left-width)/2),width,top:y,height:Math.min(386,Math.max(0,2*(Math.min(y,h-y)-gap))),
  folded,single:width<350,small:width<246}
}
function visibleBounds(sel){
 return [...document.querySelectorAll(sel)].map(el=>el.getBoundingClientRect()).filter(r=>
  r.width>0&&r.height>0&&r.bottom>0&&r.top<window.innerHeight&&r.left<window.innerWidth&&r.right>0)
}
function measure(folded){
 const field=visibleBounds('.ut-squad-pitch-view.sbc')[0]||visibleBounds('.ut-squad-overview.ui-layout-left')[0]
 const nodes=field?[]:visibleBounds('.ut-squad-slot-view')
 const pitch=field||(nodes.length>=3?{
  left:Math.min(...nodes.map(r=>r.left)),right:Math.max(...nodes.map(r=>r.right)),
  top:Math.min(...nodes.map(r=>r.top)),bottom:Math.max(...nodes.map(r=>r.bottom))
 }:null)
 const rail=visibleBounds('.ut-navigation-container-view.ui-layout-right')
  .filter(r=>r.height>window.innerHeight*.25&&r.left>0).sort((a,b)=>a.left-b.left)[0]
 return frame(window.innerWidth,window.innerHeight,pitch,rail,folded)
}
function mount({root,language31,stop}){
 let ui=null,timer,folded=false,mode,rows=[],done=[],current=-1,stopping=false
 const t=(ko,en)=>language31.locale()==='ko-KR'?ko:en
 const make=(parent,tag,cls,label)=>{
  const e=document.createElement(tag)
  e.className=cls
  if(label!=null)e.textContent=label
  parent.append(e)
  return e
 }
 function layout(){
  if(!ui)return
  const f=measure(folded),{box,toggle}=ui
  const key=JSON.stringify(f)
  if(ui.key===key)return
  ui.key=key
  Object.assign(box.style,{width:f.width+'px',left:f.left+'px',top:f.top+'px',maxHeight:f.height+'px'})
  Object.assign(box.dataset,{folded:String(f.folded),single:String(f.single),small:String(f.small),dock:String(!!f.dock)})
  toggle.textContent=f.folded?t('펼치기','Show'):t('접기','Hide')
  toggle.setAttribute('aria-expanded',String(!f.folded))
  toggle.title=f.folded?t('배치 목록 펼치기','Show squad list'):t('배치 목록 접기','Collapse squad list')
  toggle.hidden=f.folded&&!folded
 }
 const toggle=()=>{folded=!folded;layout()}
 function start(title,kind='place'){
  if(ui)end()
  if(!root.append)return
  mode=kind;folded=false;stopping=false
  const box=document.createElement('div')
  box.id='compact40';box.lang=t('ko','en')
  box.setAttribute('role','region')
  box.setAttribute('aria-label',t('SBC 진행 상황','SBC progress'))
  make(box,'style','',css)
  const bar=make(box,'div','bar40')
  const label=mode==='daily'?t('출석 · 자동 제출','Daily · auto-submit'):
   mode==='repeat'?t('반복 · 자동 제출','Repeat · auto-submit'):t('선수 배치 · 미제출','Placement only')
  make(bar,'span','mode40',label)
  const count=make(bar,'span','count40')
  const fold=make(bar,'button','fold40')
  fold.type='button';fold.onclick=toggle
  const abort=make(bar,'button','stop40',t('중지','Stop'))
  abort.type='button'
  abort.onclick=()=>{
   if(stopping||!ui)return
   stopping=true;abort.disabled=true
   stop()
   note(t('중지 요청됨','Stop requested'))
  }
  const heading=make(box,'div','title40',title)
  const track=make(box,'div','track40')
  track.setAttribute('role','progressbar')
  track.setAttribute('aria-label',t('배치 확인','Verified slots'))
  const fill=make(track,'div','fill40')
  const list=make(box,'ul','list40')
  list.setAttribute('aria-label',t('배치할 선수','Planned squad'))
  const status=make(box,'div','status40',t('준비 중','Preparing'))
  status.setAttribute('role','status')
  list.hidden=track.hidden=true
  ui={box,toggle:fold,count,heading,track,fill,list,status,abort}
  root.append(box)
  layout()
  window.addEventListener('resize',layout)
  timer=window.setInterval(layout,450)
 }
 function note(message){
  if(!ui)return
  const text=language31.translate(String(message||''))
  ui.status.textContent=text
  ui.status.title=text
  ui.status.hidden=!text
  layout()
 }
 function plan(mission,p){
  if(!ui)return
  const {heading,list,track}=ui
  if(mission?.name)heading.textContent=heading.title=mission.name
  list.replaceChildren()
  rows=(p?.s||[]).map((q,i)=>{
   const role=mission?.pos?.[i]||q.pos?.[0]||'–'
   const row=make(list,'li','slot40')
   const mark=make(row,'span','mark40')
   mark.setAttribute('aria-hidden','true')
   make(row,'span','role40',role)
   const grade=q.totw?'totw':q.special?'special':q.r<65?'bronze':q.r<75?'silver':'gold'
   const tier={totw:'TOTW',special:q.bioLabel||q.edition?.label||t('특수','Special'),
    bronze:t('브론즈','Bronze'),silver:t('실버','Silver'),gold:t('골드','Gold')}[grade]
   make(row,'span','rating40 '+grade+'40',q.r)
   make(row,'span','player40',q.a)
   const label=[role,'OVR '+q.r,tier,q.a].join(' · ')
   return {row,mark,label}
  })
  track.hidden=list.hidden=!rows.length
  current=-1;done=rows.map(()=>false)
  progress({done,active:-1})
 }
 function progress(update){
  if(!ui||!update)return
  if(Array.isArray(update.done)&&update.done.length===rows.length)done=update.done.map(v=>v===true)
  current=Number.isInteger(update.active)?update.active:-1
  const n=done.filter(Boolean).length
  ui.count.textContent=rows.length?n+'/'+rows.length:''
  ui.track.setAttribute('aria-valuemax',String(rows.length||1))
  ui.track.setAttribute('aria-valuenow',String(n))
  ui.fill.style.width=(100*n/(rows.length||1))+'%'
  for(const [i,{row,mark,label}] of rows.entries()){
   const active=i===current&&!done[i]
   const state=done[i]?'placed':active?'active':'pending'
   if(row.dataset.state===state)continue
   row.dataset.state=state
   mark.textContent=done[i]?'✓':active?'▶':'·'
   row.title=label+' · '+(done[i]?t('배치 확인','Placed'):active?t('진행 중','In progress'):t('대기','Pending'))
   row.setAttribute('aria-label',row.title)
   if(active){
    // Scroll this list only. Scrolling the EA page can change the active search.
    const a=row.getBoundingClientRect(),b=ui.list.getBoundingClientRect()
    if(a.top<b.top)ui.list.scrollTop-=b.top-a.top
    else if(a.bottom>b.bottom)ui.list.scrollTop+=a.bottom-b.bottom
   }
  }
  layout()
 }
 function end(){
  if(!ui)return
  window.clearInterval(timer)
  window.removeEventListener('resize',layout)
  ui.box.remove();ui=null
  rows=[];done=[];current=-1
 }
 return {start,plan,progress,note,toggle,active:()=>!!ui,end}
}
return {mount,frame}
})()
if(typeof module!=='undefined')module.exports=Compact40
