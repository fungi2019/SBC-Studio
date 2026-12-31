// SPDX-License-Identifier: GPL-3.0-only
// Separate score observations from both the solver and the submission ledger.
const ScorePanel43=(()=>{
function mount(env){
 const {$,language31}=env,box=$('scores43'),summary=ScoreSummary43
 const t=(ko,en)=>language31.locale().startsWith('ko')?ko:en
 const number=n=>n.toLocaleString(language31.locale())
 const when=at=>new Date(at).toLocaleString(language31.locale(),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
 const value=r=>!r?'—':r.known===r.count?number(r.points):r.known?number(r.points)+'+':'—'
 const qty=r=>number(r.count)+t('장',r.count===1?' card':' cards')
 const key=(club,kind)=>'studio.score43.'+kind+'.'+club
 let owner,sequence=0,club=null,transfer=null,ready=false,cache=null
 box.innerHTML=`<summary><span id="scoreTitle43"></span><b id="scoreTotals43"></b></summary>
 <small id="scoreLegend43"></small><small role="status" id="scoreMsg43"></small>
 <div class="scoreCard"><div id="scoreClub43"></div>
 <small id="scoreClubInfo43"></small>
 <small id="scorePicker43"></small>
 <small class="warn" id="scoreIssue43" hidden></small>
 <button id="readClub43" class="wide"></button>
 <small id="scoreHint43"></small>
 <button id="probe43" class="wide" hidden></button>
 <small id="probeHint43" hidden></small></div>
 <div class="scoreCard"><div id="scoreTransfer43"></div>
 <small id="transferInfo43"></small><button id="readTransfer43" class="wide"></button></div>`
 const put=(id,s)=>$(id).textContent=s
 const msg=(s,warn=false)=>{$('scoreMsg43').className=warn?'warn':'';put('scoreMsg43',s)}
 function el(type,text,style){
  const e=document.createElement(type)
  if(text!=null)e.textContent=text
  if(style)e.className=style
  return e
 }
 function draw(id,title,stats,squadReady=false){
  const parent=$(id),expanded=parent.querySelector?.('details')?.open
  const names={bronze:t('브론즈','Bronze'),silver:t('실버','Silver'),gold:t('골드','Gold'),special:t('스페셜','Special'),
   evo:t('진화','Evolutions'),unknown:t('종류 미확인','Unknown type'),active:t('판매 중','Listed'),
   unsold:t('유찰','Unsold'),available:t('보관 중','Available')}
  function line(r,name,main=false){
   const d=el('div',null,'scoreRow'+(main?' scoreTotal':''))
   d.append(el('span',name??names[r.key]??r.label),el('span',!r?'':r.known===r.count?qty(r):number(r.known)+' / '+number(r.count)),el('span',value(r)))
   return d
  }
  parent.replaceChildren(line(stats?.total,title,true))
  if(!stats)return
  if(stats.outside){
   const outside=line(squadReady?stats.outside:null,t('활성 스쿼드 제외','Excl. active squad'))
   outside.className='scoreRow scoreNet'
   parent.append(outside)
  }
  for(const r of stats.groups)if(r.count)parent.append(line(r))
  if(stats.promos.length||stats.states?.length){
   const detail=el('details')
   detail.open=!!expanded
   detail.append(el('summary',stats.states?.length?t('보관 상태 및 스페셜 세부 내역','Status and special cards'):t('스페셜 세부 내역','Special card breakdown')))
   for(const rows of [stats.states,stats.promos])if(rows?.length){
    const group=el('div',null,'scoreMinor')
    for(const r of rows)group.append(line(r))
    detail.append(group)
   }
   parent.append(detail)
  }
 }
 function inventory(){
  const revision=env.revision()
  if(!cache||cache.revision!==revision){
   const cards=env.cards(owner)
   cache={revision,cards,...summary.inventory(cards,club?.entries)}
  }
  return cache
 }
 function render(){
  put('scoreTitle43',t('SBC 점수','SBC scores'))
  const {cards,stats,missing}=inventory()
  const has=cards.length>0,show=has&&(stats.total.known||club)
  const totals=[]
  if(show)totals.push(t('클럽 ','Club ')+value(stats.total))
  if(transfer)totals.push(t('이적 ','List ')+value(transfer.stats.total))
  put('scoreTotals43',totals.join(' · '))
  if(!box.open)return
  const issue=has&&env.issue()
  put('scoreLegend43',t('확인한 장수 / 전체 장수 · +는 확인된 점수만 합산','Verified / total cards · + means a partial score'))
  const scanned=has&&env.squadScanned(owner)
  const squadReady=scanned&&!issue&&!env.scanPending()
  draw('scoreClub43',t('내 클럽','My club'),has?stats:null,squadReady)
  const hint=!has?t('클럽을 먼저 수집하면 종류별 점수가 표시됩니다.','Scan your club for totals by type.'):
   !scanned?t('활성 스쿼드 보호를 켜고 클럽을 전체 갱신하세요.','Enable active squad protection and rescan the club.'):
   !squadReady?t('활성 스쿼드 제외 점수는 명단 확인 후 표시됩니다.','Resolve roster changes or finish the club scan to see the remaining score.'):
   t('마지막 스쿼드 수집 기준 · 유형별 점수는 활성 선수 포함','Last squad scan · Types include squad players.')
  put('scoreClubInfo43',hint+(has?t(' · 임대·보류 제외',' Loans and holds excluded.'):'')+(club?.at?t(' · 점수 확인 ',' · Scores ')+when(club.at):''))
  put('scorePicker43',club?.picker?t('최근 SBC 목록 · ','Last SBC list · ')+club.picker.name+' · '+
   qty(club.picker.total)+' · '+value(club.picker.total)+t('점',' pts')+' · '+when(club.picker.at):'')
  $('scoreIssue43').hidden=!issue
  if(issue)put('scoreIssue43',t('명단 변동을 확인하세요. 위 수치는 저장된 명단 기준입니다.','Check roster changes. Totals use the saved list.'))
  put('readClub43',t('클럽 점수 읽기','Read club scores'))
  put('scoreHint43',t('점수형 SBC의 Club 첫 페이지에서 필터와 선수 선택을 지우고 시작하세요.','Start on page 1 of Club in a point SBC. Clear filters and selections.'))
  $('probe43').hidden=$('probeHint43').hidden=!club?.picker||!missing.size||!!issue
  put('probe43',t('미확인 '+number(missing.size)+'장 점수 보충','Check '+number(missing.size)+' missing scores'))
  put('probeHint43',t('클럽으로 이동해 미확인 선수의 상세를 엽니다.','Opens My Club and checks missing scores in Player Bio.'))
  draw('scoreTransfer43',t('이적 명단','Transfer List'),transfer?.stats)
  put('transferInfo43',(transfer?when(transfer.at)+' · ':'')+t('판매 완료 제외 · 중복 포함 · 클럽과 별도','Sold excluded. Copies count separately from the club.'))
  put('readTransfer43',t('이적 명단에서 점수 읽기','Read scores on Transfer List'))
 }
 let loading
 function tick(current){
  if(current!==owner)loading=loadAccount(current)
  return loading
 }
 async function loadAccount(current){
  const epoch=++sequence
  owner=current;ready=false;club=transfer=cache=null
  box.hidden=!owner
  msg('')
  render()
  if(!current)return
  try{
   const load=async kind=>{
    const k=key(current,kind),v=(await chrome.storage.local.get(k))[k]
    return v?.owner===current?v:null
   }
   const [a,b]=await Promise.all([load('club'),load('list')])
   if(epoch!==sequence)return
   if(Array.isArray(a?.entries)&&a.entries.every(v=>Array.isArray(v)&&v.length===2))club=a
   if(b?.stats?.total&&Array.isArray(b.stats.groups)&&Array.isArray(b.stats.promos))transfer=b
   ready=true;cache=null;render()
  }catch{
   if(epoch===sequence){ready=true;club=transfer=cache=null;render();msg(t('저장 점수 불러오기 실패','Could not load saved scores.'),true)}
  }
 }
 function refresh(){
  const live=Web.clubName()
  if(live!==owner)return tick(live)
  render()
 }
 async function collect(kind){
  const account=owner,epoch=sequence,version=env.revision()
  if(!ready)await loading
  if(!account||Web.clubName()!==account||epoch!==sequence||!ready){await refresh();return}
  await env.run(async()=>{
   const lang=t('ko','en')
   const guard=()=>!env.stopped()&&epoch===sequence&&version===env.revision()&&account===Web.clubName()
   const check=()=>{if(!guard())throw Error(t('수집 중지 · 클럽과 명단을 확인하세요.','Stopped. Check the club and inventory.'))}
   const params={owner:account,lang,guard,onPage:(i,n)=>msg(kind==='list'?
    t('이적 명단 ','Transfer List ')+i+' / '+n:t(i+'쪽 · '+n+'장 확인','Page '+i+' · '+n+' cards'))}
   try{
    check()
    msg(t('화면 확인 중…','Checking screen…'))
    let result,done
    if(kind==='list'){
     const {rows}=await ScoreTransfer43.read(params)
     const stats=summary.transfers(rows)
     result={owner:account,at:Date.now(),stats}
     done=t('이적 명단 · ','Transfer List · ')+qty(stats.total)+' · '+value(stats.total)+t('점',' pts')
    }else{
     const {cards,scores,missing}=inventory()
     let picker=club?.picker
     const values=new Map(scores)
     if(kind==='probe'){
      if(!picker||!missing.size||env.issue())throw Error(t('클럽 명단을 확인하세요.','Check your club list.'))
      const found=new Map()
      await Web.scan(s=>{check();msg(language31.translate(s))},false,false,[],()=>{},cards,{missing,found})
      for(const [k,n] of found)if(missing.has(k))values.set(k,n)
      done=t('상세에서 '+found.size+'장 추가 확인','Verified '+found.size+' more cards in Player Bio')
     }else{
      const {rows,name}=await ScoreScan43.read(params)
      const total=summary.physical(rows).total
      picker={name,total,at:Date.now()}
      for(const [k,n] of summary.link(cards,rows))values.set(k,n)
      done=t('SBC 목록 · ','SBC list · ')+qty(total)+' · '+value(total)+t('점',' pts')
     }
     result={owner:account,at:Date.now(),picker,entries:summary.encode(cards,values)}
    }
    check()
    const list=kind==='list'
    await chrome.storage.local.set({[key(account,list?'list':'club')]:result})
    if(epoch!==sequence||account!==Web.clubName())return
    if(list)transfer=result
    else{club=result;cache=null}
    msg(done)
   }catch(e){
    if(epoch===sequence)msg(env.stopped()?t('수집 중지 · 이전 점수 유지','Stopped. Previous scores kept.'):language31.translate(e.message),true)
   }finally{refresh()}
  })
 }
 function clear(account){
  if(!account)return
  if(account===owner){sequence++;cache=club=null;ready=true;msg('');render()}
  return chrome.storage.local.remove(key(account,'club'))
 }
 $('readClub43').onclick=()=>collect('club')
 $('probe43').onclick=()=>collect('probe')
 $('readTransfer43').onclick=()=>collect('list')
 box.ontoggle=()=>{if(box.open)refresh()}
 $('language31').addEventListener?.('change',()=>{msg('');refresh()})
 const loaded=tick(Web.clubName())
 return {tick,refresh,clear,loaded}
}
return {mount}
})()
if(typeof module!=='undefined')module.exports=ScorePanel43
