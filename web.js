// SPDX-License-Identifier: GPL-3.0-only
const Web=(()=>{
let stopped=false
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
const list=(sel,root=document)=>[...root.querySelectorAll(sel)].filter(visible),clean=s=>s.replace(/\s+/g,' ').trim()
const exact=(text,sel='button,h1,h2,h3,span,div,p,label,li')=>list(sel).reverse().find(e=>clean(e.innerText)===text)
const guard=()=>{if(stopped)throw Error('중지됨. 배치된 카드는 그대로 유지됩니다.');if(!location.pathname.includes('/ultimate-team/web-app'))throw Error('EA 웹앱에서 실행하세요.')}
async function until(fn,msg,ms=6500){
 let start=Date.now()
 do{guard();let x=fn();if(x)return x;await sleep(120)}while(Date.now()-start<ms)
 throw Error(msg+' · 화면을 확인하세요.')
}
async function tap(el,timing,resolve){
 guard()
 if(!visible(el)||el.closest('[disabled],.disabled,.actionTab')||/^(Submit|Clear Squad|Exchange Players|Buy Now|Quick Sell|List on Transfer Market)$/i.test(clean(el.innerText)))throw Error('실행할 수 없는 버튼입니다.')
 el.scrollIntoView({block:'nearest'});await sleep(90);guard()
 if(resolve)el=resolve();if(!visible(el)||el.closest('.disabled,[disabled],.actionTab'))throw Error('화면이 바뀌었습니다.')
 const box=el.getBoundingClientRect(),params={bubbles:true,cancelable:true,view:window,clientX:box.left+box.width/2,clientY:box.top+box.height/2}
 if(timing)timing.start=Date.now()
 for(const type of ['mousedown','mouseup','click'])el.dispatchEvent(new MouseEvent(type,{...params,buttons:type==='mousedown'?1:0}))
 if(!timing)await sleep(440)
}
const press=async(text,sel)=>tap(await until(()=>exact(text,sel),text+' 찾기 실패'))
const menu=name=>press(name,'button.ut-tab-bar-item')
const title=()=>list('h1.title')[0]?.innerText.trim()
function ids(e){
 const imgs=[...e.querySelectorAll('img')],id=k=>imgs.find(x=>x.src.includes('/'+k+'/'))?.src.split('/').pop().split('.')[0]
 return {n:id('flags'),l:id('leagues'),c:id('clubs')}
}
function evolution(e){
 const state=e.querySelector('.ut-item-player-state-indicator-view')?.className||''
 if(state.includes('academy-graduate'))return 'completed'
 if(state.includes('academy-timed-active'))return 'progress'
 if(/academy-|evolution/i.test(state)||e.querySelector('[class*="academy-"],[class*="evolution-"]'))return 'unknown'
 return ''
}
const protectedRow=e=>!!(evolution(e)||e.querySelector('.loan'))
function card(e){
 const x=list('.name',e).find(x=>x.innerText.trim()),r=Number(e.querySelector('.rating')?.innerText),cls=e.querySelector('.player.item')?.className||''
 const q={evo:evolution(e),a:x?.innerText.trim(),r,pos:[...e.querySelectorAll('.position,.otherPositions')].map(x=>x.innerText.trim()).filter(p=>/^[A-Z]{2,4}$/.test(p)),u:!!x?.classList.contains('untradeable'),special:!cls.includes('common')||cls.includes('special'),loan:cls.includes('loan'),...ids(e)}
 q.loan ||= !!e.querySelector('.loan')
 if(q.a&&q.r&&q.c&&q.l&&q.n&&q.pos.length)return typeof Protection==='undefined'?q:Protection.read(e,q)
}
const getRows=()=>list('li.listFUTItem').map(card).filter(Boolean)
const next=()=>list('button').find(e=>clean(e.innerText)==='Next'&&!e.disabled&&!e.classList.contains('disabled'))
async function activeSquad(log){
 log('활성 스쿼드 선수 확인 중')
 await menu('Squads');await press('Active Squad')
 await until(()=>list('.ut-squad-slot-view .rating').length,'활성 스쿼드 확인 실패')
 await sleep(800)
 const result=list('.ut-squad-slot-view').map(e=>{
 const r=Number(e.querySelector('.rating')?.innerText)
 if(!r)return null
 const z=ids(e)
 return {r,...z}
 }).filter(Boolean)
 if(!result.length)throw Error('활성 스쿼드를 확인하지 못했습니다.')
 return result
}

function readClubRow(e){
 const v=card(e)
 if(v)return v
 // Icon cards can render a transparent league badge. Count them but never submit them.
 const a=list('.name',e).find(x=>x.innerText.trim())?.innerText.trim()
 const r=Number(e.querySelector('.rating')?.innerText)
 if(!a||!r)return null
 const q={a,r,evo:evolution(e),...ids(e),pos:[],special:true,loan:!!e.querySelector('.loan'),u:false,incomplete:true}
 return typeof Protection==='undefined'?q:Protection.read(e,q)
}

const variant=q=>[+!!q.loan,q.evo||''].join(':')
const cardKey=q=>Solver.key(q).normalize('NFC')+'|'+variant(q)
// The page is a viewport, not an inventory record. Compare unordered content only for navigation.
const signature=cards=>JSON.stringify(cards.map(cardKey).sort())
function merge(cp,data){
 const before=cp.cards.size
 for(const q of data){
  let key=cardKey(q),old=cp.cards.get(key)
  if(!old&&(q.incomplete||cp.partial)){
   const matches=[...cp.cards.values()].filter(v=>(q.incomplete||v.incomplete)&&variant(v)===variant(q)&&v.a===q.a&&v.r===q.r&&
     ['n','l','c'].every(k=>!v[k]||!q[k]||v[k]===q[k]))
   if(matches.length===1){
    old=matches[0]
    if(q.incomplete)continue
    cp.cards.delete(cardKey(old))
   }
  }
  if(q.incomplete)cp.partial=true
  if(!old||old.incomplete&&!q.incomplete)cp.cards.set(key,q)
  else if(!q.incomplete){
   // A recovery pass can be the first one to obtain Player Bio for this row.
   if(q.bioLabel&&!old.bioLabel&&typeof Protection!=='undefined'&&
      data.filter(v=>cardKey(v)===key).length===1){
    const updated=Protection.bioUpdate(old,q)
    if(updated){
     old=updated
     cp.cards.set(key,old)
    }
   }
   old.loan ||= q.loan
   old.special ||= q.special
   old.u &&= q.u
  }
 }
 return cp.cards.size-before
}

function clubRows(){
 const unpinned=e=>!e.closest?.('.ut-player-bio-view,.ut-bio-view')
 const rows=list('.paginated li.listFUTItem').filter(unpinned)
 return rows.length?rows:list('li.listFUTItem').filter(unpinned)
}
function clubTotal(){
 const n=document.body.innerText.match(/Players\s*([\d,]+)\s*Items?\b/i)
 return n?Number(n[1].replaceAll(',','')):null
}
function snapshotPage(){
 if(title()!=='My Club Players')return {reason:'선수 목록 화면이 닫혔습니다'}
 const rows=clubRows()
 if(!rows.length)return {reason:'카드 표시 대기 중'}
 const data=rows.map(readClubRow).filter(Boolean)
 if(!data.length)return {reason:'카드 이름과 OVR 확인 대기 중'}
 return {data,missing:rows.length-data.length,sig:signature(data)}
}


class ScanDelay extends Error {}
const inBand=(q,[lo,hi])=>Number.isInteger(q.r)&&q.r>=lo&&q.r<=hi
const emptyClub=()=>!clubRows().length&&!next()&&!previous()&&
 /^(?:no results found|no items found|no players found|no results matching.*)[.!]?$/im.test(document.body.innerText)
async function readPage(cp,log,from,timing){
 let first=null,changes=0,order=null
 let last='',stable=0,reason='',peak=0,empty=0,outside=0
 for(let tick=0;tick<150;tick++){
  checkContext(cp)
  const info=snapshotPage()
  reason=info.reason
  if(cp.band){
   // The previous range can briefly remain visible while EA changes pages.
   // Neither an old row nor an empty spinner may complete a new range.
   if(reason&&!from&&cp.page===1&&!cp.cards.size&&emptyClub()){
    if(++empty>=8)return {data:[],keys:new Set(),more:false,missing:0,sig:'[]'}
   }else empty=0
   if(info.data?.some(q=>!inBand(q,cp.band))){
    if(++outside>=25)throw Error('OVR 범위를 벗어난 검색 결과')
    reason='화면 전환 대기'
   }else outside=0
  }
  let shifted=false
  if(!reason&&from){
   const common=info.data.filter(q=>from.keys.has(cardKey(q))).length
   shifted=common>0
   if(info.sig!==from.sig)peak=Math.max(peak,common)
   // A disappearing row while the old page unloads is not a new page.
   if(info.sig===from.sig||info.missing&&common===info.data.length)reason='화면 전환 대기'
   if(tick>=60&&reason)throw new ScanDelay(reason)
  }
  if(!reason){
   const more=!!next()
   const seq=JSON.stringify(info.data.map(cardKey))
   if(first===null&&timing?.start!=null)first=Date.now()-timing.start
   if(order!==null&&order!==seq)changes++
   order=seq
   const key=JSON.stringify([more,info.missing,info.data])
   stable=key===last?stable+1:0;last=key
   const short=more&&info.data.length+info.missing<20
   const internal=new Set(info.data.map(cardKey)).size<info.data.length
   // The navigation bar can load after the cards. Check both for the entire
   // end-of-list grace period, including on resumes and after local repairs.
   const endCheck=!!cp.stats&&!more
   let wait=timing?6:4
   if(internal)wait=9
   if(!more||info.data.some(q=>q.incomplete))wait=10
   if(shifted)wait=16
   if(info.missing)wait=20
   if(endCheck)wait=cp.band&&info.data.length+info.missing<20&&!info.missing?20:40
   if(short)wait=50
   if(stable>=wait){
    const probe=cp.scoreProbe
    if(!info.missing&&typeof Bio40!=='undefined'&&typeof Protection!=='undefined'&&
       info.data.some(q=>probe?probe.targets.has(cardKey(q)):q.special&&!q.evo&&!q.loan)&&
       !list('li.listFUTItem.has-auction-data').length&&!list('button.icon-transfer.selected').length){
     const owner=checkpoint?.part===cp?checkpoint:cp
     await Bio40.enrich(info.data,owner,{list,log,tap,sleep,rows:clubRows,key:cardKey,read:readClubRow,protection:Protection,
      check:()=>checkContext(cp),guard:()=>{guard();if(clubName()!==cp.club)throw Error('클럽 변경 감지')}})
     checkContext(cp)
     if(more!==!!next()){stable=0;last='';continue}
    }
    return {...info,keys:new Set(info.data.map(cardKey)),more,short,first,changes,peak,order}
   }
   reason=endCheck?'다음 버튼 확인 중':'카드 표시 안정화 중'
  }else{stable=0;last=''}
  if(tick&&tick%15===0)log(reason+' · '+cp.cards.size+'장 유지')
  await sleep(200)
 }
 throw new ScanDelay(reason)
}

async function sortClub(recent=false,account,scan){
 const verify=()=>{
  guard()
  if(account&&clubName()!==account)throw Error('클럽 변경 감지')
 }
 verify()
 if(!scan||title()!=='Club Search'){
  const open=()=>exact('Search','button')||exact('Modify Search','button')
  const entry=await until(open,'클럽 검색 창을 열 수 없습니다')
  verify()
  await tap(entry)
 }
 await until(()=>title()==='Club Search'&&exact('Reset','button'),'클럽 검색 창을 열 수 없습니다')
 await sleep(300)
 verify()
 await press('Reset','button')
 if(recent&&!exact('Most Recent')){await press('Rating High to Low');await press('Most Recent')}
 const target=recent?'Most Recent':'Rating High to Low'
 const other=exact('Most Recent')?'Most Recent':'Rating Low to High'
 if(!exact(target)){
 await press(other);await press(target)
 }
 if(recent){
  if(clubName()!==account)throw Error('클럽 변경 감지')
  await until(()=>title()==='Club Search'&&exact(target)&&!exact(target,'li')&&!exact('Rating High to Low')&&!exact('Rating Low to High'),'검색 결과 확인 실패')
 }
 if(scan){
  verify()
  if(scan.band)await setClubBand(scan,verify)
  verify()
  const valid=()=>{
   verify()
   if(title()!=='Club Search'||!exact(target)||exact(target,'li')||list('button.icon-transfer.selected').length)throw Error('검색 결과 확인 실패')
   if(scan.band&&!bandApplied(scan.band))throw Error('OVR 범위 설정 실패')
   return exact('Search','button')
  }
  await tap(valid(),undefined,valid)
 }else await press('Search','button')
 await until(()=>title()==='My Club Players','선수 검색 결과 대기 실패')
 await sleep(650)
 verify()
}

let checkpoint=null
const previous=()=>list('button').find(e=>clean(e.innerText)==='Previous'&&!e.disabled&&!e.classList.contains('disabled'))
const clubName=()=>document.body.innerText.match(/Est\. [^\n]+\n([^\n]+)/)?.[1]?.trim()||''
function checkContext(cp){
 guard()
 if(title()!=='My Club Players'||cp.club!==clubName())throw Error('같은 클럽의 선수 목록에서만 이어갈 수 있습니다.')
}

async function move(cp,log,from,back=false){
 for(let attempt=0;attempt<3;attempt++){
  checkContext(cp)
  const timing={}
  const cur=snapshotPage()
  // A late response may have arrived after the previous timeout.
  if(!cur.reason&&cur.sig===from.sig){
   const button=back?previous():next()
   if(!button)throw new ScanDelay('페이지 이동 버튼을 찾지 못했습니다')
   await tap(button,timing)
  }else if(!cur.reason&&cur.data.filter(q=>from.keys.has(cardKey(q))).length>=Math.ceil(from.keys.size*.75)){
   const refreshed=await readPage(cp,log)
   merge(cp,refreshed.data)
   if(refreshed.data.filter(q=>from.keys.has(cardKey(q))).length>=Math.ceil(from.keys.size*.75)){
    from=refreshed
    const button=back?previous():next()
    if(!button)throw new ScanDelay('페이지 이동 버튼을 찾지 못했습니다')
    await tap(button,timing)
   }
  }
  try{return await readPage(cp,log,from,timing)}
  catch(e){
   checkContext(cp)
   if(!(e instanceof ScanDelay)||attempt===2)throw e
   log('현재 구간 재시도 · '+cp.cards.size+'장 유지')
   await sleep(1000*(attempt+1))
  }
 }
}
// Independent of the Web App's cached count. Bound runaway navigation even
// if a broken list keeps yielding new signatures.
const maxScanPages=2000
// Keep only per-page counters between scans. A slow response alone is not a gap.
function learnedPages(history,club,range=''){
 const stats=new Map()
 for(const run of history.slice(-5)){
  if(!club||run?.club!==club||!Array.isArray(run.pages))continue
  const seen=new Set()
  for(const x of run.pages){
   if(!x||(x.range||'')!==range||seen.has(x.p)||x.p<2||x.p>maxScanPages)continue
   seen.add(x.p)
   const s=stats.get(x.p)||{p:x.p,hits:0,score:0}
   if(x.dup||x.changed||x.short){
    s.hits++
    s.score+=1+(x.recovered?2:0)+(x.changes?1:0)+(x.first>500?1:0)
   }
   stats.set(x.p,s)
  }
 }
 return new Set([...stats.values()].filter(x=>x.hits>=2).sort((a,b)=>b.score-a.score).slice(0,2).map(x=>x.p))
}
function continuity(cp,view){
 let longest=0,run=0,last=-2
 for(const q of view.data){
  const pos=cp.positions.get(cardKey(q))
  run=pos===undefined?0:pos===last+1?run+1:1
  longest=Math.max(longest,run)
  last=pos
 }
 return longest
}
function compareVisit(cp,p,v){
 const prior=cp.orders.get(p),record=cp.stats.get(p)
 if(record)record.missing=v.missing
 if(record&&prior&&prior!==v.order)record.changed=true
 cp.orders.set(p,v.order)
}
// Prior cards guide navigation only. Only merge() can supply inventory.
function direction13(cp,view,p){
 const known=[...view.keys].filter(k=>cp.base.has(k)).length
 const repeated=view.data.length-view.keys.size
 const low=Math.min(...view.data.map(q=>q.r)),high=Math.max(...view.data.map(q=>q.r))
 const trusted=cp.base.size>0&&known>=view.keys.size*.65
 let nearby=0,ahead=0,passed=0
 const band=cp.stats.get(Math.max(1,p-3))?.high??high
 if(trusted)for(const [key,r] of cp.base){
  if(cp.cards.has(key))continue
  if(r>band)passed++
  else if(r>high)nearby++
  else if(r<low)ahead++
 }
 // Ties have no reliable order. Adjacent overlaps take priority over the old roster.
 const adjacent=[...view.keys].some(k=>cp.positions.get(k)>=(p-3)*20)
 const changed=[p-1,p-2].some(j=>cp.stats.get(j)?.changed)
 const forward=trusted&&!nearby&&!adjacent&&!changed&&ahead>0&&!view.short
 return {known,repeated,low,high,nearby,ahead,passed,trusted,forward}
}
async function collectPages(cp,log){
 let view=await readPage(cp,log),prior=null
 const visited=new Set()
 while(cp.page<=maxScanPages){
  if(!view.data.length)break
  const p=cp.page,expected=(p-1)*20+(view.more?20:view.data.length+view.missing)
  const run=continuity(cp,view)
  const added=merge(cp,view.data)
  const overlap=view.data.length-added
  const record=cp.stats.get(p)||{p,dup:overlap,run,first:view.first,changes:view.changes,peak:view.peak,short:view.short,deficit:Math.max(0,expected-cp.cards.size),changed:false,recovered:0}
  const guide=direction13(cp,view,p)
  Object.assign(record,guide)
  cp.stats.set(p,record)
  compareVisit(cp,p,view)
  if(!added&&visited.has(view.sig))throw new ScanDelay('같은 화면 반복')
  visited.add(view.sig)
  // Always reach the stable end. The displayed total can be stale in either
  // direction, and cannot tell us whether to save, stop early or backtrack.
  if(!view.more)break
  const predicted=cp.learned.has(p)&&!cp.checked.has(p)
  const suspect=view.short||overlap>0||prior&&prior.data.at(-1).r>view.data[0].r+1
  log('고유 카드 '+cp.cards.size+'장 · '+p+'쪽 신규 '+added+'장 · 누적 부족 '+record.deficit+'장')
  // Treat the high-water mark as a recovery target, never as an inventory size.
  const deficit=Math.max(0,expected-cp.cards.size)
  const widened=deficit>cp.unresolved
  const localGap=deficit>0&&guide.trusted&&guide.nearby>0&&cp.stats.get(p-1)?.forward
  const consider=localGap||widened||predicted||view.short||(!deficit&&suspect&&cp.misses<2)
  const skip=guide.forward&&!predicted||cp.budget<=0||p<=cp.skipUntil
  if(consider&&skip){
   record.deferred=true
   log(p+'쪽 · 기존 명단 일치 '+guide.known+'장 · 앞 구간 미확인 후보 '+guide.nearby+'장 · 다음 쪽 우선')
  }
  if(previous()&&p>1&&!cp.checked.has(p)&&consider&&!skip){
   cp.checked.add(p)
   const before=cp.cards.size
   const seenBack=new Set([view.sig])
   const recentShift=[p-1,p-2].some(k=>cp.stats.get(k)?.changed)
   let probed=false,steps=0
   const maxSteps=Math.min(3,cp.budget)
   record.depth=0
   do{
    log(p+'쪽 기준 '+cp.cards.size+'/'+expected+'장 · '+(cp.page-1)+'쪽 확인 중')
    view=await move(cp,log,view,true)
    cp.page--
    steps++;cp.budget--
    record.depth++
    compareVisit(cp,cp.page,view)
    merge(cp,view.data)
    record.recovered=cp.cards.size-before
    // If the prior page is unchanged, the current page itself may be stale.
    if(!probed&&!recentShift&&!guide.nearby&&record.depth===1&&view.order===prior?.order&&cp.cards.size<expected){
     probed=true
     view=await move(cp,log,view)
     cp.page++
     compareVisit(cp,p,view)
     merge(cp,view.data)
     record.recovered=cp.cards.size-before
     if(cp.cards.size>=expected)break
     record.depth=0
     continue
    }
    if(seenBack.has(view.sig))break
    seenBack.add(view.sig)
   }while(cp.cards.size<expected&&cp.page>1&&steps<maxSteps&&previous())
   record.backClicks=steps
   record.furthest=Math.min(cp.page,p-1)
   while(cp.page<p){
    log(p+'쪽 복귀 중 · '+cp.cards.size+'장 확보 · '+(cp.page+1)+'쪽 확인')
    view=await move(cp,log,view)
    cp.page++
    compareVisit(cp,cp.page,view)
    merge(cp,view.data)
    record.recovered=cp.cards.size-before
   }
   record.remaining=Math.max(0,expected-cp.cards.size)
   if(record.recovered){
    cp.misses=0
   }else{
    if(suspect)cp.misses++
    cp.skipUntil=p+3
   }
   log(p+'쪽 복귀 · 누적 '+cp.cards.size+'장 · 부족 '+record.remaining+'장')
  }
  // Do not retrace an exhausted range on each normal page for the same gap.
  cp.unresolved=Math.max(0,expected-cp.cards.size)
  view.data.forEach((q,i)=>cp.positions.set(cardKey(q),(p-1)*20+i))
  if(!view.more)break
  if(p===maxScanPages)throw Error('화면 이동 한도 초과')
  prior=view
  view=await move(cp,log,view)
  cp.page++
 }
 checkContext(cp)
 if(view.more||next())throw new ScanDelay('다음 버튼 확인 중')
 const lastSize=view.data.length+(view.missing||0)
 cp.lastFull=lastSize>=20
 // Earlier page deficits can be partially or fully repaired on later visits.
 // Evaluate overlap against the final set of unique rows in this band.
 cp.unresolved=Math.max(0,(cp.page-1)*20+lastSize-cp.cards.size)
 return [...cp.cards.values()].sort((a,b)=>a.r-b.r)
}
async function autoCollect(cp,log){
 let lastSize=-1,stalls=0
 for(let recovery=0;;recovery++){
  try{return await collectPages(cp,log)}
  catch(e){
   checkContext(cp)
   if(!(e instanceof ScanDelay))throw e
   stalls=lastSize===cp.cards.size?stalls+1:1
   if(stalls>2||recovery>=8)throw Error('자동 재시도 한도 · '+e.message)
   lastSize=cp.cards.size
   log('자동 이어서 수집 '+stalls+'/2 · '+lastSize+'장 유지 · 다음 미수집 카드 탐색 중')
   for(let tick=0;tick<10*stalls;tick++){await sleep(200);checkContext(cp)}

  }
 }
}

// Four inclusive, non-overlapping ranges. In particular never page across
// 84 -> 83, where an unrestricted EA list can lose the Next button.
const inventoryBands=[[84,99],[80,83],[75,79],[45,74]]
function bandCheckpoint(cp){
 const band=cp.bands[cp.index],range=band?band.join('–'):''
 const learned=learnedPages(cp.history,cp.club,range)
 const base=new Map(cp.reference.filter(q=>!q.incomplete&&(!band||inBand(q,band))).map(q=>[cardKey(q),q.r]))
 return {club:cp.club,band,range,base,learned,scoreProbe:cp.scoreProbe,budget:8,skipUntil:0,unresolved:0,checked:new Set(),
  stats:new Map(),orders:new Map(),positions:new Map(),misses:0,cards:new Map(),page:1}
}
// A score-only pass owns no inventory checkpoint. Stage results until the
// final identity and account checks, and never return a partial club list.
function prepareProbe43(request,reference){
 const targets=new Map(),duplicates=new Set()
 for(const q of reference){
  const k=cardKey(q)
  if(q.loan||!request.missing.has(k)||request.found.has(k))continue
  if(targets.has(k))duplicates.add(k)
  targets.set(k,q)
 }
 for(const k of duplicates)targets.delete(k)
 if(!reference.length)for(const k of request.missing)if(!request.found.has(k))targets.set(k,null)
 const ratings=[...targets.values()].map(q=>q?.r)
 const bands=reference.length?inventoryBands.flatMap(([lo,hi])=>{
  const values=ratings.filter(r=>Number.isInteger(r)&&r>=lo&&r<=hi)
  if(!values.length)return []
  const min=Math.min(...values),max=Math.max(...values)
  // Keep a one-point gap on clients whose sliders reject equal bounds.
  return [[min===max?Math.max(lo,min-1):min,min===max&&min===lo?lo+1:max]]
 }):inventoryBands.slice()
 return {targets,bands,found:new Map(),seen:new Map()}
}
async function scan(log,protect=true,resume=false,history=[],report=()=>{},reference=[],scoreProbe=null){
 if(scoreProbe&&(resume||checkpoint))throw Error('이어서 수집 대기 중 · 클럽 수집을 먼저 완료하세요.')
 const probe=scoreProbe?prepareProbe43(scoreProbe,reference):null
 if(probe&&(!probe.targets.size||!probe.bands.length))return []
 if(resume){
  if(!checkpoint||checkpoint.protect!==protect)throw Error('이전 수집과 동일한 활성 보호 설정이 필요합니다.')
  if(checkpoint.club!==clubName()||!['My Club Players','Club Search'].includes(title()))throw Error('같은 클럽의 선수 목록에서만 이어갈 수 있습니다.')
  // Keep completed bands. Resume in place only when EA is still on the
  // original result list. If it was replaced, request the unfinished band.
  const part=checkpoint.part
  if(part&&(title()!=='My Club Players'||!part.anchor||part.anchor!==clubRows()[0]||
    part.signature!==snapshotPage().sig))checkpoint.part=null
  return finish(checkpoint,log,report)
 }
 checkpoint=null
 const club=clubName()
 if(!club)throw Error('로그인한 클럽을 확인할 수 없습니다.')
 const active=protect&&!probe?await activeSquad(log):[]
 await menu('Club')
 const players=await until(()=>exact('Players','h1,h2,h3'),'선수 목록 열기 실패')
 if(clubName()!==club)throw Error('클럽 변경 감지')
 const total=clubTotal()
 if(total!==null)log('웹앱에서 확인한 클럽 수량 '+total+'장')
 await tap(players)
 await until(()=>title()==='My Club Players'&&clubRows().length,'선수 목록 열기 실패')
 await sleep(340)

 const cp={club,protect,active,total,history,reference,cards:new Map(),bands:probe?.bands||inventoryBands.slice(),index:0,pages:[],page:1}
 if(!probe){
  checkpoint=cp
  return finish(checkpoint,log,report)
 }
 cp.scoreProbe=probe
 await finish(cp,log,report)
 checkContext(cp)
 for(const [k,n] of probe.found)if(scoreProbe.missing.has(k)&&!scoreProbe.found.has(k))scoreProbe.found.set(k,n)
 return []
}
async function finish(cp,log,report){
 const {active,pages}=cp
 try{
  while(cp.index<cp.bands.length){
   guard()
   if(cp.club!==clubName())throw Error('클럽 변경 감지')
   let part=cp.part||bandCheckpoint(cp)
   if(part.band)log('OVR '+part.range+' · '+(cp.index+1)+'/'+cp.bands.length+' · 누적 '+cp.cards.size+'장')
   if(!cp.part){
    const options={band:part.band,legacy:cp.index===0&&!cp.started}
    await sortClub(false,cp.club,options)
    cp.started=true
    if(!options.band){
     log('OVR 필터 없음 · 전체 목록 수집')
     cp.bands=[null]
     part=bandCheckpoint(cp)
    }
    if(previous()||list('li.listFUTItem.has-auction-data').length)throw Error('검색 결과 확인 실패')
    cp.part=part
   }
   const progress=s=>log(part.band?'OVR '+part.range+' · '+s:s)
   const cards=await autoCollect(part,progress)
   checkContext(cp)
   const records=[...part.stats.values()]
   // A full last page can be a real multiple of 20 or a dropped Next.
   // Recheck just this band in narrower searches. Keep confirmed rows,
   // including partial icon/hero cards, and never add an unobserved card.
   const suspect=part.lastFull||records.some(x=>x.missing||x.short||x.dup&&part.unresolved>0)
   const split=suspect&&part.band&&part.band[1]>part.band[0]
   if(split){
    const [lo,hi]=part.band,mid=Math.floor((lo+hi)/2)
    progress('구간 재분할')
    cp.bands.splice(cp.index,1,[mid+1,hi],[lo,mid])
   }else cp.index++
   merge(cp,cards)
   pages.push(...records.map(x=>({...x,range:part.range,rescanned:!!split})))
   cp.page=pages.length+1
   cp.part=null
  }
 }catch(e){
  if(cp.scoreProbe)throw e
  const part=cp.part
  if(part){
   const page=snapshotPage()
   // A changed filter or invalid response must be searched again on resume.
   // Never reinterpret those visible rows as belonging to the stopped range.
   if(!page.data||cp.club!==clubName()||part.band&&page.data.some(q=>!inBand(q,part.band)))cp.part=null
   else{
    part.anchor=clubRows()[0]
    part.signature=page.sig
    cp.page=pages.length+part.page
   }
  }
  const count=cp.cards.size+(cp.part?[...part.cards.keys()].filter(k=>!cp.cards.has(k)).length:0)
  throw Error(e.message+' · '+count+'장 임시 유지 · 클럽 목록에서 이어서 수집 가능')
 }
 checkContext(cp)
 if(cp.scoreProbe)return
 if(!cp.cards.size){checkpoint=null;throw Error('OVR 구간 수집 결과 없음')}
 const pool=[...cp.cards.values()].sort((a,b)=>a.r-b.r)
 const incomplete=pool.filter(q=>q.incomplete).length
 // Keep parent ranges for navigation history, but count unreadable rows
 // only in the final, non-overlapping searches.
 const missing=pages.reduce((n,x)=>n+(x.rescanned?0:x.missing),0)
 report({club:cp.club,pages,total:cp.total,count:pool.length,missing,incomplete})
 const shown=cp.total===null?'웹앱 수량 미표시':'웹앱 표시 '+cp.total+'장'
 const note=missing||incomplete?' · 미확인 카드 있음':''
 log('수집 결과 · '+shown+' · 수집 '+pool.length+'장'+note)
 checkpoint=null
 return pool.map(q=>({...q,active:active.some(v=>v.r===q.r&&(!v.c||q.c===v.c)&&(!v.n||q.n===v.n)&&(!v.l||q.l===v.l))}))
}
function quotes(strict=true){
 if(title()!=='Search Results'||!list('button.icon-transfer.selected').length)throw Error('이적시장 검색 결과에서 실행하세요.')
 const result=[]
 for(const row of list('li.listFUTItem.has-auction-data')){
 if(/expired|ended|sold|outbid/i.test(row.innerText))continue
 const v=card(row),s=row.innerText
 const price=Number(s.match(/Buy Now(?: Price)?[\s:]+([\d,]+)/i)?.[1]?.replaceAll(',',''))
 if(v&&!v.loan&&!v.evo&&!v.special&&price>0)result.push({...v,price})
 }
 if(strict&&!result.length)throw Error('영문 이적시장 검색 결과에서 Buy Now 가격을 읽지 못했습니다. 직접 입력해 주세요.')
 return result
}
async function challenges(){
 await menu('SBC');await press('Challenges','button');await sleep(550)
 let labels=list('h1,h2,h3').map(e=>e.innerText.trim()).filter(s=>s&&s!=='SBC')
 if(!labels.length)throw Error('챌린지 목록을 찾지 못했습니다.')
 return [...new Set(labels)]
}
const pitch=()=>list('.ut-squad-slot-view').filter(e=>e.querySelector('.label')).slice(0,11)
const slots=()=>pitch().filter(e=>!e.classList.contains('locked'))
// Read-only inventory reconciliation for manual score exchanges.
function pointRows(){
 return list('.ut-one-click-sbc-work-area-item-view').map((e,i)=>{
  const q={...ids(e),r:Number(e.querySelector('.rating')?.innerText),p:e.querySelector('.position')?.innerText.trim(),
   a:e.querySelector('.name')?.textContent?.trim(),u:e.querySelector('.ut-one-click-sbc-work-area-item-view--trade-indicator')?.classList.contains('untradeable'),
   points:Number(e.querySelector('.ut-one-click-sbc-work-area-item-view--score-value')?.innerText.replaceAll(',','').trim())}
  const cls=e.querySelector('.player.item')?.className||''
  const blocked=cls.includes('ut-item-loading')||!cls.includes('common')||cls.includes('special')||cls.includes('loan')||protectedRow(e)||e.classList.contains('disabled')||e.classList.contains('selected')
  return {e,q,blocked,slot:i+1,id:JSON.stringify([q.r,q.p,q.n,q.l,q.c,q.u,q.points])}
 })
}
function manualScore(pool,expected){
 const text=document.body.innerText
 const count=Number(text.match(/Review Selection\s*\(([\d,]+) Selected\)/i)?.[1]?.replaceAll(',',''))
 if(!count||!text.includes('Confirm Submission'))return null
 const rows=pointRows(),keys=[]
 if(rows.length!==count||expected!==count)return []
 for(const {q,blocked} of rows){
  if(blocked||!q.n||!q.l||!q.c||!q.p||typeof q.u!=='boolean')return []
  const hits=pool.filter(v=>(!q.a||q.a===v.a)&&v.r===q.r&&v.n===q.n&&v.c===q.c&&v.l===q.l&&v.pos?.[0]===q.p&&v.u===q.u&&!v.loan&&!v.evo&&!v.special&&!v.incomplete)
  if(hits.length!==1)return []
  keys.push(cardKey(hits[0]))
 }
 return new Set(keys).size===count?keys:[]
}
async function filteredRarity(kind,pool,log){
 const label=kind==='totw'?'Team of the Week':'Rare'
 await menu('Club')
 await press('Players','h1,h2,h3')
 await until(()=>title()==='My Club Players'&&clubRows().length,'클럽 열기 실패')
 await press('Search','button')
 await until(()=>title()==='Club Search'&&exact('Reset','button'),'검색 창 대기 실패')
 await press('Reset','button');await press('Rarity')
 const option=exact(label,'li')
 if(!option)throw Error(label+' 필터가 없습니다. 선수 상세에서 희귀도를 확인하세요.')
 await tap(option)
 if(!exact(label)||exact(label,'li'))throw Error('희귀도 선택 확인 실패')
 await press('Search','button')
 await until(()=>title()==='My Club Players','검색 결과 확인 실패')
 await sleep(1100)
 const keys=new Set(),seen=new Set()
 let prev='',emptyHits=0
 for(let j=1;j<=100;j++){
  const a=await until(()=>{
   if(title()!=='My Club Players')throw Error('선수 목록 화면이 닫혔습니다')
   const rows=clubRows()
   if(j===1&&!rows.length&&!next()&&/^(?:no results found|no items found|no players found|no results matching.*)[.!]?$/im.test(document.body.innerText)){
    return ++emptyHits>=5?[]:false
   }
   emptyHits=0
   const data=rows.map(card).filter(Boolean)
   if(!data.length||signature(data)===prev)return false
   if(kind==='totw'&&data.some(q=>!q.special))return false
   return data
  },label+' 결과가 없거나 확인하지 못했습니다.')
  if(!a.length)break
  prev=signature(a)
  if(seen.has(prev))throw Error('희귀도 검색 화면 반복')
  seen.add(prev)
  for(const q of a)if(!q.loan&&!q.evo&&!q.incomplete)keys.add(cardKey(q))
  log(label+' 확인 '+keys.size+'장')
  if(!next())break
  if(j===100)throw Error('화면 이동 한도 초과')
  await tap(next());await sleep(550)
 }
 return pool.map(q=>{
  const edition=q.special&&typeof Protection!=='undefined'?Protection.describe(q).kind:null
  const eligible=kind!=='totw'||q.special&&(!edition||edition==='totw'||edition==='unknown')
  return {...q,[kind]:eligible&&keys.has(cardKey(q))}
 })
}
function bio(pool){
 const selected=clubRows().filter(e=>e.classList.contains('selected'))
 const views=list('.ut-player-bio-view')
 if(selected.length!==1||views.length!==1)throw Error('클럽에서 선수 한 명의 Player Bio → Info를 열어 주세요.')
 const q=card(selected[0])
 if(!q||q.evo||q.loan)throw Error('이 카드의 등급을 반영할 수 없습니다.')
 const info=Bio40.detail(views[0],selected[0],q,{list,read:readClubRow})
 if(!info)throw Error('이 카드의 등급을 반영할 수 없습니다.')
 const hits=pool.filter(x=>cardKey(x)===cardKey(q)&&x.special===q.special)
 const fp=Bio40.fingerprint(selected[0],q),hit=hits[0]
 if(hits.length!==1||hit.u!==q.u||hit.incomplete||hit.pos?.[0]!==q.pos[0]||
   hit.bioFingerprint&&fp!==hit.bioFingerprint)throw Error('클럽 갱신 후 다시 확인하세요.')
 return {q:hit,...info,fp,edition:Protection.read(selected[0],q,info.label).edition}
}

// Keep picks in this tab only. A new account, formation, badge or requirement
// must never inherit an answer from an unrelated challenge with the same title.
const clubPicks=new Map()
function chooseClub(previous,key,id){
 const current=detect()
 if(!previous?.choiceScope||current?.choiceScope!==previous.choiceScope||
    current.fingerprint!==previous.fingerprint)return false
 const group=current.clubChoices.find(c=>c.key===key)
 if(!group||id!==''&&!group.options.some(o=>o.id===id))return false
 const picks=new Map(clubPicks.get(current.choiceScope))
 if(id===(group.defaultId||''))picks.delete(key)
 else picks.set(key,id)
 if(picks.size)clubPicks.set(current.choiceScope,picks)
 else clubPicks.delete(current.choiceScope)
 return true
}
function detect(){
 const name=title()
 if(!name||name==='My Club Players'||name==='Club Search')return null
 const icons=new Map()
 const rows=list('.sbc-requirements-checklist li').map(e=>{
  const line=clean(e.innerText.replace(/[\uE000-\uF8FF✓✔✕✗]/g,''))
  const links=icons.get(line)||{n:[],l:[],c:[]}
  for(const image of list('img',e)){
   const hit=image.src?.match(/\/(flags|clubs|leagues)\/(?:[^/]+\/)?(\d+)\.png(?:[?#]|$)/)
   if(hit)links[({flags:'n',clubs:'c',leagues:'l'})[hit[1]]].push(hit[2])
  }
  if(links.n.length||links.c.length||links.l.length)icons.set(line,links)
  return line
 }).filter(Boolean)
 const lines=[...new Set(rows)]
 const score=list('.ut-one-click-sbc-header-view--score-value')[0]?.innerText.trim()
 if(score)return Solver.pointChallenge(name,score,lines)
 if(!pitch().length||!exact('Work Area','button'))return null
 const pos=slots().map(e=>e.querySelector('.label').innerText.trim())
 const layout=pitch().map(e=>e.classList.contains('locked')?'#':e.querySelector('.label').innerText.trim())
 const signature=[name,layout,lines.slice().sort(),[...icons].sort()]
 const owner=clubName(),scope=JSON.stringify([owner,...signature])
 const d=Solver.parseChallenge(name,pos,lines,icons,clubPicks.get(scope))
 if(pitch().length!==11)d.errors.push('포메이션 로딩 중')
 if(d.clubChoices.length){
  d.choiceScope=scope
  signature.push([owner,d.clubChoices.map(({key,selected})=>[key,selected]).sort()])
 }
 d.fingerprint=JSON.stringify(signature)
 return d
}
const ready=d=>title()===d.name&&slots().length===d.pos.length&&!!exact('Work Area','button')
// A manual exception belongs to one confirmed rarity only. A permissive
// family setting by itself never makes an anonymous special eligible.
function manualEdition(q){
 if(q.manualSpecial!==true||q.special!==true||q.totw||q.buy||q.active||q.protected||
    q.evo||q.loan||q.incomplete||!q.a?.trim()||!q.n||!q.l||!q.c||!q.pos?.[0]||
    !Number.isInteger(q.r)||q.r<45||q.r>99||typeof q.u!=='boolean'||
    typeof q.bioLabel!=='string'||typeof Protection==='undefined')return null
 const label=clean(q.bioLabel)
 if(!label||/^(?:rarity|quality|position|any|all|specials?|bronze|silver|gold)$|^rarity\s|\b(?:loan|evolutions?)\b/i.test(label))return null
 const edition=Protection.describe({bioLabel:label,special:true})
 if(!['promo','hero','icon'].includes(edition.kind)||Protection.describe(q).key!==edition.key||
    q.edition&&q.edition.kind!=='unknown'&&q.edition.key!==edition.key)return null
 return edition
}
function slotEdition(e){
 const cls=e?.querySelector('.player.item')?.className
 if(!cls||typeof Protection==='undefined')return null
 return Protection.read(e,{special:!cls.includes('common')||cls.includes('special')}).edition
}
const manualMission=d=>d.dynamic&&!d.score&&d.chem===0
function retainedEdition(q,v,d){
 if(q.manualSpecial)return manualMission(d)&&v.a===q.a&&!!v.edition&&manualEdition(q)?.key===v.edition.key
 if(q.special)return q.totw&&v.edition?.kind==='totw'
 return !v.edition||v.edition.kind==='base'
}
function capture(i){
 const d=SBCData.sets[i]
 if(!ready(d))return null
 return verify(i).map(e=>{
  if(!filled(e))return null
  if(protectedRow(e))throw Error('임대 또는 진화 카드가 배치돼 있습니다.')
  const name=list('.name',e).find(x=>x.innerText.trim())?.innerText.trim()
  return {...ids(e),a:name,r:Number(e.querySelector('.rating')?.innerText),edition:slotEdition(e)}
 })
}
function resolveLocks(i,pool,records){
 const d=SBCData.sets[i]
 return (records||[]).map((v,j)=>{
  if(!v)return null
  const candidates=pool.filter(q=>!q.active&&!q.protected&&!q.evo&&!q.loan&&!q.incomplete&&retainedEdition(q,v,d)&&(d.free||q.pos.includes(d.pos[j]))&&(!v.a||v.a===q.a)&&v.r===q.r&&v.c===q.c&&v.n===q.n&&v.l===q.l)
  if(candidates.length!==1)throw Error((j+1)+'번 기존 카드를 확정할 수 없습니다. 배치를 확인하세요.')
  return Solver.key(candidates[0])
 })
}

async function open(i){
 const d=SBCData.sets[i]
 if(ready(d)){if(d.dynamic)verify(i);return}
 if(d.dynamic)throw Error(d.name+" 편집 화면을 다시 열어 주세요. 계산 결과는 유지됩니다.")
 if(!exact(d.group,'h1,h2,h3')||!exact('Challenges','button'))await challenges()
 await press(d.group,'h1,h2,h3')
 if(d.name!==d.group){
 await until(()=>exact('Challenge List'),'그룹 열기 실패')
 await openChild14(d.name)
 }
 await until(()=>ready(d),'선택한 SBC를 직접 연 뒤 다시 시도하세요')
}
function verify(i){
 const d=SBCData.sets[i]
 if(!ready(d))throw Error('선택한 SBC 편집 화면이 아닙니다.')
 let s=slots()
 if(s.some((e,j)=>e.querySelector('.label').innerText.trim()!==d.pos[j]))throw Error('포메이션이 변경되었습니다.')
 if(d.dynamic){
  const current=detect()
  if(!current||current.errors.length||current.fingerprint!==d.fingerprint)throw Error('SBC 조건이 달라졌습니다. 다시 인식하세요.')
  return s
 }
 const text=document.body.innerText
 if(!text.includes('Total Chemistry: Min. '+d.chem)||d.rating&&!text.includes('Team Rating: Min. '+d.rating))throw Error('현재 조건이 등록된 조건과 다릅니다.')
 return s
}
const matches=(slot,q)=>{let z=ids(slot);return !protectedRow(slot)&&Number(slot.querySelector('.rating')?.innerText)===q.r&&z.c===q.c&&z.n===q.n&&z.l===q.l}
const nameWords=s=>clean(s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' '))
function candidate26(q,buttons){
 const word=nameWords(q.a)
 const matches=buttons.map(el=>({el,name:clean(el.querySelector('.btn-text')?.innerText||''),rating:Number(el.querySelector('.btn-subtext')?.innerText)}))
 .filter(b=>b.name&&(' '+nameWords(b.name)+' ').includes(' '+word+' ')&&b.rating===q.r)
 return matches.length===1?matches[0]:null
}
const nameInput=()=>list('.ut-club-search-filters-view.sbc input[placeholder="Type Player Name"]')[0]
async function direct26(q){
 if(q.totw||q.special||clean(q.a).length<2||!nameInput())return false
 await press('Reset','button')
 await clearPosition()
 const input=nameInput()
 if(!input||input.value||input.disabled)return false
 const box=input.closest('.inline-container')
 if(!box)return false
 const choices=()=>list('.playerResultsList button',box)
 if(choices().length)return false
 guard()
 input.scrollIntoView({block:'nearest'})
 input.focus({preventScroll:true})
 input.value=q.a
 input.dispatchEvent(new Event('input',{bubbles:true}))
 input.dispatchEvent(new KeyboardEvent('keyup',{key:q.a.slice(-1),bubbles:true}))
 const end=Date.now()+2500
 let selected=null,empty=0
 while(Date.now()<end){
  guard()
  if(!visible(input)||input.value!==q.a)throw Error('선수 검색 화면 변경 · 중지')
  const buttons=choices()
  if(buttons.length){
   await sleep(120)
   selected=candidate26(q,choices())
   break
  }
  if(list('.playerResultsEmpty',box).some(e=>/^no results found[.!]?$/i.test(clean(e.innerText)))){
   if(++empty>=3)break
  }else empty=0
  await sleep(100)
 }
 if(!selected){input.blur();return false}
 await tap(selected.el)
 const confirmed=()=>nameInput()&&nameWords(nameInput().value)===nameWords(selected.name)&&!choices().length
 if(!confirmed())return false
 const rows=searchRows()
 if(!['My Club','Quality','Rarity','Position'].every((v,i)=>clean(rows[i]?.innerText||'')===v))return false
 return true
}
function resultRows(q){
 const rows=list('li.listFUTItem').filter(e=>!e.closest('.ut-pinned-item')).map(e=>[e,card(e)])
 if(!q?.manualSpecial)return rows.filter(x=>x[1])
 const edition=manualEdition(q)
 const conflict=()=>{throw Error(q.a+' 카드 종류 불일치')}
 if(!edition)conflict()
 if(rows.some(([,v])=>!v))return []
 for(const [row,v] of rows){
  // An ignored rarity filter must not degrade into a walk through the club.
  const live=v.edition||slotEdition(row)
  const cls=row.querySelector('.player.item')?.className||''
  if(!cls||cls.includes('ut-item-loading'))return []
  if(!v.special||!live||live.kind!=='unknown'&&live.key!==edition.key)conflict()
  if(live.kind==='unknown'&&!/\b(?:specials?|promo)\b/i.test(cls))conflict()
  if(!same26(q,v))continue
  if(v.pos[0]!==q.pos[0])conflict()
  const stats=q.bioFingerprint&&typeof Bio40!=='undefined'&&Bio40.fingerprint(row,v)
  if(stats&&stats!==q.bioFingerprint)conflict()
  if(live.kind==='unknown'&&!stats){
   const labels=list('.ut-navigation-bar-view h1,.ut-navigation-bar-view h2,.ut-navigation-bar-view .subtitle,.ut-club-search-results-view .ut-search-filter-control--row')
   if(!labels.some(el=>clean(el.innerText)===clean(q.bioLabel)))return []
  }
 }
 return rows
}
const same26=(q,v)=>Solver.key(v)===Solver.key(q)&&!!v.special===!!q.special&&!v.evo&&!v.loan&&v.u===q.u
// Restrict edits to the SBC My Club form. Never infer OVR from unrelated
// pairs such as min/max price, or from a filter's row number.
function ratingFields37(){
 const forms=list('.ut-club-search-filters-view.sbc')
 if(forms.length!==1||clean(searchRows()[0]?.innerText||'')!=='My Club')return null
 return parseRatingFields(list('.ut-double-range-control',forms[0]))
}
function parseRatingFields(raw){
 const labelsFor=e=>list('.titles label',e).map(label=>clean(label.innerText).toLowerCase())
 const controls=raw.filter(e=>labelsFor(e).includes('min ovr'))
 if(controls.length!==1)return null
 const control=controls[0],labels=labelsFor(control)
 const numbers=list('input.ut-number-input-control',control)
 if(numbers.length!==2||labels.length!==2||!labels.includes('max ovr'))return null
 if(labels[0]==='max ovr')numbers.reverse()
 const sliders=['min','max'].map(side=>control.querySelector('input[type="range"].'+side))
 if(sliders.some(e=>!e||+e.min!==45||+e.max!==99))return null
 if([...numbers,...sliders].some(e=>e.disabled||e.readOnly||e.closest('.disabled,[aria-disabled="true"]')))return null
 return {numbers,sliders}
}
function ratingSet37(input,value){
 guard()
 input.focus({preventScroll:true})
 input.value=String(value)
 input.dispatchEvent(new Event('input',{bubbles:true}))
 input.dispatchEvent(new Event('change',{bubbles:true}))
 if(input.type!=='range')input.dispatchEvent(new KeyboardEvent('keyup',{key:input.value.slice(-1),bubbles:true}))
 input.blur()
}
function ratingPair37(fields=ratingFields37()){
 if(!fields||nameInput()?.value)return null
 const values=fields.sliders.map(e=>Number(e.value))
 // At the two natural endpoints the corresponding text box may show “Any”.
 return fields.numbers.every((el,i)=>(el.value===''?(i?99:45):Number(el.value))===values[i]&&
  el.validity?.valid!==false&&el.getAttribute('aria-invalid')!=='true')?values:null
}
function clubRatingFields(){
 if(title()!=='Club Search'||list('button.icon-transfer.selected').length||
    list('.ut-club-search-filters-view.sbc').length)return null
 const forms=list('.ut-club-search-filters-view')
 return forms.length===1?parseRatingFields(list('.ut-double-range-control',forms[0])):null
}
const bandApplied=band=>{
 const values=ratingPair37(clubRatingFields())
 return !!values&&values.every((v,i)=>v===band[i])
}
async function setClubBand(scan,verify){
 let fields=clubRatingFields()
 for(let n=0;!fields&&n<8;n++){
  await sleep(125);verify()
  fields=clubRatingFields()
 }
 if(!fields){
  // Older clients without OVR fields can still use the previous scanner.
  // An incomplete control or a failure in a later band is never a fallback.
  if(scan.legacy&&!list('.ut-double-range-control').length&&
     !/\b(?:OVR Range|Min OVR|Max OVR)\b/i.test(document.body.innerText)){
   scan.band=null
   return
  }
  throw Error('OVR 범위 설정 실패')
 }
 const pair=scan.band
 for(let i=0;i<2;i++){
  verify()
  fields=clubRatingFields()
  if(!fields)throw Error('OVR 범위 설정 실패')
  if(ratingPair37(fields)?.[i]===pair[i])continue
  ratingSet37(fields.numbers[i],pair[i])
  await sleep(140)
  verify()
  const slider=clubRatingFields()?.sliders[i]
  if(slider&&Number(slider.value)!==pair[i]&&visible(slider)){
   ratingSet37(slider,pair[i])
   await sleep(140)
  }
 }
 await until(()=>{verify();return bandApplied(pair)},'OVR 범위 설정 실패',2000)
}
async function prepareRating37(q){
 const r=q.r
 if(q.totw||q.special||!Number.isInteger(r)||r<45||r>99)return null
 await press('Reset','button')
 await clearPosition()
 if(nameInput()?.value||!ratingFields37())return null
 // Prefer an exact rating; also accept a one-point range if the UI enforces a gap.
 const limits=[[r,r]]
 if(r>45)limits.push([r-1,r])
 if(r<99)limits.push([r,r+1])
 for(const values of limits){
  for(let i=0;i<2;i++){
   guard()
   const fields=ratingFields37()
   if(!fields||nameInput()?.value)return null
   if(ratingPair37(fields)?.[i]===values[i])continue
   ratingSet37(fields.numbers[i],values[i])
   await sleep(80)
   const slider=ratingFields37()?.sliders[i]
   if(!slider||nameInput()?.value)return null
   if(Number(slider.value)!==values[i]&&visible(slider)){
    ratingSet37(slider,values[i])
    await sleep(80)
   }
  }
  guard()
  const actual=ratingPair37(),search=exact('Search','button')
  if(actual&&search&&!search.disabled&&!search.classList.contains('disabled')&&
     limits.some(([lo,hi])=>lo===actual[0]&&hi===actual[1]))return actual
 }
 return null
}
async function returnToSearch37(q){
 guard()
 if(exact('Search','button')&&searchRows().length)return
 const nav=list('.ut-navigation-bar-view').filter(e=>clean(e.innerText)==='Club Search')
 const back=nav.length===1&&list('button.ut-navigation-button-control',nav[0])[0]
 if(!back)throw Error(q.a+' 검색 결과 확인 실패 · 검색 화면을 다시 여세요.')
 await tap(back)
 await until(()=>exact('Search','button')&&searchRows().length,'클럽 검색 복귀 실패')
}
async function locate26(q,log){
 if(q.manualSpecial){
  log(q.a+' '+q.r+' · '+clean(q.bioLabel))
  await searchManualEdition(q)
  return findPlayer(q)
 }
 if(await direct26(q)){
  log(q.a+' '+q.r+' · 이름 검색')
  await press('Search','button')
  const hit=await findPlayer(q,'name')
  if(hit)return hit
  await returnToSearch37(q)
 }
 const range=await prepareRating37(q)
 if(range){
  log(q.a+' '+q.r+' · OVR 범위 검색 '+range.join('–'))
  await press('Search','button')
  const hit=await findPlayer(q,'ovr',range)
  if(hit)return hit
  await returnToSearch37(q)
 }
 log(q.a+' '+q.r+' · 등급 검색')
 await prepareCardSearch(q)
 if(nameInput()?.value)throw Error('이전 선수명 초기화 실패 · 검색 중지')
 await press('Search','button')
 return findPlayer(q)
}

async function findPlayer(q,mode='tier',range){
 let last=''
 const limit=mode==='name'?1:80
 for(let j=0;j<limit;j++){
  const end=Date.now()+(mode==='name'?3600:6500)
  let rows=null,empty=0
  while(Date.now()<end){
   guard()
   const a=resultRows(q)
   if(a.length&&signature(a.map(x=>x[1]))!==last){rows=a;break}
   if(!a.length&&/^(?:no results found|no items found|no players found|no results matching.*)[.!]?$/im.test(document.body.innerText)){
    if(++empty>=3)break
   }else empty=0
   await sleep(120)
  }
  if(!rows)break
  const found=rows.filter(([,v])=>same26(q,v))
  if(found.length===1)return found[0][0]
  if(found.length>1)throw Error(q.a+' 동일 카드 여러 장 · 직접 확인하세요.')
  // If the host discarded our OVR filters, do not walk an unfiltered list.
  if(range&&rows.some(([,v])=>v.r<range[0]||v.r>range[1]))break
  if(j+1===limit||!next())break
  last=signature(rows.map(x=>x[1]));await tap(next())
 }
 if(mode!=='tier')return null
 throw Error(q.a+' 일치 카드 없음 · 필터 및 보유 상태를 확인하세요.')
}

const filled=e=>!!e.querySelector('.rating')?.innerText.trim()
function locks(i,pool){return resolveLocks(i,pool,capture(i))}
async function addAt(i,j,q,log){
 const step=(j+1)+'/'+SBCData.sets[i].pos.length+' · '+q.a+' · '+SBCData.sets[i].pos[j]
 const target=()=>{
  const el=verify(i)[j]
  if(filled(el))throw Error(step+' 이미 채워진 칸입니다.')
  return el
 }
 for(let attempt=1;attempt<=3;attempt++){
  guard()
  const el=target()
  if(attempt>1)log(step+' 다시 선택 중 ('+attempt+'/3)')
  if(!(el.classList.contains('ui-slot-selected')&&exact('Add Player','button'))){
   await tap(el.querySelector('.label'))
  }
  for(let n=0;n<10;n++){
   guard()
   const button=exact('Add Player','button')
   if(button&&target().classList.contains('ui-slot-selected')&&!button.disabled){
    await tap(button)
    await until(()=>exact('Search','button')&&target().classList.contains('ui-slot-selected'),step+' 검색 창 전환 실패')
    await sleep(350)
    return
   }
   await sleep(160)
  }
 }
 throw Error(step+' 선택 실패 · 해당 빈칸을 직접 선택한 뒤 이어서 배치하세요.')
}
let placement=null
async function chooseFresh14(q,log){
 let reason='검색 결과 갱신 지연',last=null
 const resolve=()=>{
  const rows=resultRows(q)
  const matches=rows.filter(([,v])=>same26(q,v)&&cardKey(v)===cardKey(q))
  if(matches.length>1)throw Error(q.a+' 동일 카드 여러 장 · 직접 확인하세요.')
  if(!matches.length){
   const other=rows.find(([,v])=>Solver.key(v)===Solver.key(q))
   if(other){
    const [e,v]=other
    if(protectedRow(e)||v.loan||v.evo)throw Error(q.a+' 임대·진화 보호')
    reason=v.u!==q.u?'거래 상태 불일치':'카드 종류 불일치'
   }else reason='검색 목록에서 일치하는 카드 없음'
   return null
  }
  const [row,v]=matches[0]
  if(protectedRow(row)||v.loan||v.evo)throw Error(q.a+' 임대·진화 보호')
  if(row.closest('.disabled,[disabled]')){reason='선택 불가 카드';return null}
  return list('.name',row).find(e=>e.innerText.trim()===q.a)
 }
 for(let k=0;k<16;k++){
  guard()
  const el=resolve()
  if(el&&last){
   try{await tap(el,null,resolve);return}
   catch(e){if(e.message!=='화면이 바뀌었습니다.')throw e}
  }
  last=el
  if(k===3)log(q.a+' 카드 다시 확인 중')
  await sleep(160)
 }
 throw Error(q.a+' · '+reason+' · 배치 중지')
}
async function place(i,plan,log,progress){
 placement=null
 if(!plan||plan.buy||!Array.isArray(plan.s))throw Error('보유 선수 조합을 먼저 계산하세요.')
 const d=SBCData.sets[i]
 if(plan.s.some(q=>q.buy||q.evo||q.loan||q.incomplete||q.protected||q.active||
    (q.manualSpecial?!manualMission(d)||!manualEdition(q):q.special&&!q.totw)))throw Error('보호 카드 포함 · 다시 계산하세요.')
 if(!Solver.check(i,plan.s).valid)throw Error('보유 선수 조합을 먼저 계산하세요.')
 await open(i)
 const initial=verify(i)
 const existing=initial.map(filled)
 if(existing.every(Boolean))throw Error('빈 스쿼드 칸이 없습니다. 기존 카드를 유지했습니다.')
 const placed=(e,j)=>{
  const q=plan.s[j]
  if(!e||!matches(e,q))return false
  const edition=slotEdition(e),a=list('.name',e).find(x=>x.innerText.trim())?.innerText.trim()
  if(existing[j])return retainedEdition(q,{edition,a},d)
  if(!q.manualSpecial)return true
  return (!a||a===q.a)&&(!edition||edition.kind==='unknown'||edition.key===manualEdition(q)?.key)
 }
 if(initial.some((e,j)=>existing[j]&&!placed(e,j)))throw Error('기존 배치와 계산 결과가 다릅니다. 해당 미션을 연 상태에서 조합 찾기를 다시 누르세요.')
 for(const [j,q] of plan.s.entries()){
 const s=verify(i)
 if(s.some((e,k)=>existing[k]||k<j?!placed(e,k):filled(e)))throw Error('스쿼드 변경 감지')
 if(existing[j])continue
 progress?.({active:j,done:existing.map((v,k)=>!!v||k<j)})
 log((j+1)+'/'+SBCData.sets[i].pos.length+' · '+q.a+' '+q.r+' 배치 중')
 await addAt(i,j,q,log)
 await until(()=>exact('Search','button'),'클럽 검색 없음')
 await locate26(q,log)
 await chooseFresh14(q,log)
 await until(()=>exact('Swap Player','button'),'선수 비교 화면 없음')
 const swap=()=>{
  const segments=document.body.innerText.split('Compare'),compare=segments.at(-1)
  if(!slots()[j]?.classList.contains('ui-slot-selected')||
    !(q.manualSpecial?segments.length>1&&compare.split('\n').some(s=>clean(s)===q.a):compare.includes(q.a)))throw Error('선택 카드나 위치 불일치')
  return exact('Swap Player','button')
 }
 await tap(swap(),null,swap);await until(()=>placed(slots()[j],j),q.a+' 배치 확인 실패')
 progress?.({active:-1,done:existing.map((v,k)=>!!v||k<=j)})
 await sleep(850)
 }
 const ok=verify(i).every(placed)&&list('button.actionTab').some(e=>e.innerText.includes('Submit')&&!e.disabled&&!e.classList.contains('disabled'))
 if(ok&&!plan.s.some(q=>q.manualSpecial))placement={club:clubName(),title:title(),cards:plan.s.slice(),nodes:slots().map(e=>e.querySelector('.rating'))}
 return plan.s.length+(ok?'장 배치 완료 · EA 제출 버튼 활성화 · 미제출':'장 배치됨 · EA 요구 조건을 직접 확인하세요. 미제출')
}
// Only identify actual visible squad slots. Never deduct a proposed lineup.
function submittedKeys(pool){
 const squad=slots()
 if(!squad.length||(!exact('Work Area','button')&&!list('button.actionTab').some(e=>/Submit/i.test(e.innerText))))return []
 const result=[]
 for(const [j,el] of squad.entries()){
  if(!filled(el))return []
  const name=list('.name',el).find(x=>x.innerText.trim())?.innerText.trim()
  const choices=pool.filter(q=>!q.loan&&!q.evo&&!q.incomplete&&!q.special&&matches(el,q)&&(!name||nameWords(q.a)===nameWords(name)))
  if(choices.length===1)result.push(cardKey(choices[0]))
  else{
   const placed=placement?.cards[j]
   if(!placed||placement.title!==title()||placement.club!==clubName()||placement.nodes[j]!==el.querySelector('.rating')||!choices.some(q=>cardKey(q)===cardKey(placed)))return []
   result.push(cardKey(placed))
  }
 }
 return result.length===squad.length&&new Set(result).size===squad.length?result:[]
}
function isSquad12(){
 return !!slots().length&&!!(exact('Work Area','button')||list('button.actionTab').some(e=>/Submit/i.test(e.innerText)))
}
// After sending a purchase, the market may still show other listings of the
// same player. The listing disappearing is never evidence of ownership.
const transferScreen=/^(?:search results|transfer market|search the transfer market|transfer targets|transfer list|items won|won items|item won|item purchased|purchase successful)$/i
const clubReceipt=text=>text.match(/^\s*(?:(?:all |the |your |\d+ )?(?:items?|players?) (?:has been |have been |was |were )?)?(?:successfully )?(?:sent|stored|moved|added) (?:to|in) (?:my |your |the )?club(?: successfully)?[.!]?\s*$/im)?.[0].trim()||''
function moved12(t){
 const text=document.body.innerText
 const incoming=t.m.kind==='add',market=transferScreen.test(t.screen)
 const same=title()===t.screen
 if(!same&&!incoming)return false
 if(/^(?:failed to (?:send|store|move|list)|there was (?:an error|a problem) (?:sending|storing|moving|listing)|unable to (?:send|store|move|list))/im.test(text))return 'failed'
 if(incoming){
  const receipt=clubReceipt(text)
  if(!receipt)t.oldReceipt=''
  if(t.latest&&receipt&&receipt!==t.oldReceipt&&Date.now()-t.m.time<10000)return true
  if(market||!same)return false
 }
 const rows=list('li.listFUTItem').filter(e=>e.querySelector('.player.item'))
 const shown=rows.map(card)
 if(shown.some(q=>!q)||shown.some(q=>t.m.keys.includes(cardKey(q))))return false
 if(incoming){
  if(/You have no unassigned items/i.test(text))return true
  if(!shown.length)return false
  if(/^(?:unassigned|new items|keep items|pack results)/i.test(t.screen))return /(?:untradeable duplicates|duplicate items|^items$)/im.test(text)
  return false
 }
 return /^(?:item (?:sold|listed)|quick sell successful|item sent to transfer list)/im.test(text)
}


function transferRows(label,button){
 const screen=title()||''
 if(/sbc storage|swap.*duplicate/i.test(label))return {ignore:true}
 const incoming=/^(?:(?:send|move|store|keep|add)\b.*\bclub\b|send all|store all|send items|keep all)/i.test(label)
 const outgoing=/^(?:quick sell|list on transfer market|send to transfer list|move to transfer list)/i.test(label)
 if(!incoming&&!outgoing)return null
 const market=transferScreen.test(screen)
 const holding=market||/^(?:unassigned|new items|keep items|pack results)/i.test(screen)
 if(outgoing&&holding)return {ignore:true}
 const kind=incoming?'add':'remove',unknown={kind,unknown:true}
 if(!(incoming&&holding||outgoing&&screen==='My Club Players'))return unknown
 const all=/\ball\b|\bitems\b|\bremaining\b/i.test(label)
 // A transfer page can mix bids, listings and won items. Never import the
 // page as a batch or use an arbitrary matching auction behind a dialog.
 if(market&&(all||!/\bclub\b/i.test(label)))return unknown
 const items=list('li.listFUTItem')
 const marker=all&&incoming?list('h1,h2,h3,h4,span,div,p').find(e=>/^(?:untradeable duplicates|duplicates|duplicate items)$/i.test(clean(e.innerText))):null
 let rows=all?items.filter(e=>!marker||!!(e.compareDocumentPosition(marker)&4)):items.filter(e=>e.classList.contains('selected'))
 if(market){
  const dialog=button&&dialogs30().find(d=>d.contains(button))
  const row=button?.closest?.('li.listFUTItem')
  if(row&&items.includes(row))rows=[row]
  else if(dialog){
   if(list('.player.item',dialog).length!==1)return unknown
   rows=[dialog]
  }
 }
 if(!rows.length||(!all&&rows.length!==1))return unknown
 const players=rows.filter(e=>e.querySelector('.player.item'))
 if(!players.length)return rows.every(e=>e.querySelector('.consumable,.manager'))?{ignore:true}:unknown
 const cards=players.map(card)
 if(cards.some(q=>!q||q.evo||q.loan||q.incomplete))return unknown
 return {kind,cards,screen,oldReceipt:incoming?clubReceipt(document.body.innerText):''}
}
async function countOnly(club){
 guard()
 if(!club||clubName()!==club)throw Error('클럽 변경 · 다시 갱신하세요.')
 if(title()!=='Club')await menu('Club')
 let last=null,hits=0
 const result=await until(()=>{
  if(title()!=='Club'||clubName()!==club)return false
  const n=clubTotal()
  if(n===null)return false
  hits=n===last?hits+1:1;last=n
  return hits>=5&&{n}
 },'클럽 수량 확인 실패',8000)
 return result.n
}


async function recentCards(account,log,protect=true,reference=[]){
 const verify=()=>{
  guard()
  if(!account||clubName()!==account)throw Error('클럽 변경 감지')
 }
 verify()
 const active=protect?await activeSquad(log):[]
 verify()
 if(title()!=='Club')await menu('Club')
 const players=await until(()=>title()==='Club'&&exact('Players','h1,h2,h3'),'클럽 열기 실패')
 verify()
 await tap(players)
 await until(()=>title()==='My Club Players'&&clubRows().length,'최근 입고 목록 열기 실패')
 verify()
 await sortClub(true,account)
 // This is an additive snapshot. Never page through the club, replace the
 // main scan checkpoint, or infer ownership from visible auction rows.
 const cp={club:account,cards:new Map(),reference}
 const page=await readPage(cp,log)
 checkContext(cp)
 if(previous()||list('li.listFUTItem.has-auction-data').length||list('button.icon-transfer.selected').length)throw Error('검색 결과 확인 실패')
 return page.data.map(q=>({...q,active:active.some(v=>v.r===q.r&&(!v.c||q.c===v.c)&&(!v.n||q.n===v.n)&&(!v.l||q.l===v.l))}))
}

async function collectDirectory(db,commit,log){
 const row=type=>list('.ut-search-filter-control--row').find(e=>e.querySelector('img')?.src.includes('/'+type+'/'))
 const id=(src,type)=>src?.split('/'+type+'/')[1]?.match(/^[^/]+\/(\d+)\.png/)?.[1]
 const selected=t=>id(row(t)?.querySelector('img')?.src,t)
 const menuFor=t=>row(t)?.closest('.inline-list-select')
 const opened=t=>menuFor(t)?.classList.contains('is-open')
 const choices=t=>opened(t)?list('ul.inline-list li',menuFor(t)).filter(e=>clean(e.innerText)&&clean(e.innerText)!=='Any'):[]
 const leagueOption=league=>choices('leagues').find(e=>id(e.style.backgroundImage,'leagues')===league.key&&clean(e.innerText)===league.name)
 const clubOption=name=>choices('clubs').find(e=>clean(e.innerText)===name)
 async function close(t){
  if(!opened(t))return
  await tap(row(t).querySelector('span.label'))
  await until(()=>!opened(t),'검색 화면 변경')
 }
 // Liga Chile currently exposes just the hidden "Any" placeholder. Require
 // that exact state twice, including a fresh open. No other timeout is empty.
 function emptyChile(league){
  if(league?.key!=='2249'||league.name!=='Liga Chile (CHI 1)'||selected('leagues')!==league.key||selected('flags')||!opened('clubs'))return false
  const menu=menuFor('clubs'),items=menu.querySelectorAll('ul.inline-list li')
  return !menu.matches('[aria-busy="true"],.loading')&&!menu.querySelector('[aria-busy="true"],.loading')&&
   items.length===1&&!visible(items[0])&&clean(items[0].textContent)==='Any'&&/\/clubs\/[^/]+\/default\.png/.test(items[0].style.backgroundImage)
 }
 async function expand(t,league,retry=false){
  if(title()!=='Club Search')throw Error('검색 화면 변경')
  const field=await until(()=>row(t)?.querySelector('span.label'),'필터 찾기 실패')
  if(!opened(t))await tap(field)
  let since=null
  const rows=await until(()=>{
   if(title()!=='Club Search')throw Error('검색 화면 변경')
   const options=choices(t)
   if(options.length)return options
   if(t!=='clubs'||!emptyChile(league)){since=null;return false}
   since??=Date.now()
   return Date.now()-since>=2500&&[]
  },'목록 표시 실패')
  if(rows.length||retry)return rows
  await close(t)
  return expand(t,league,true)
 }
 if(title()!=='Club Search'){
  if(title()!=='My Club Players'){
   await menu('Club');await until(()=>title()==='Club'&&clubTotal()!=null,'클럽 열기 실패')
   await press('Players','h1,h2,h3')
  }
  await until(()=>title()==='My Club Players','선수 화면 확인 실패')
  await press('Search','button')
 }
 await until(()=>title()==='Club Search'&&row('leagues'),'검색 필터 없음')
 await press('Reset','button')
 if(row('flags')){
  const countries=new Map(),names=new Map()
  for(const option of await expand('flags')){
   const name=clean(option.innerText),key=id(option.style.backgroundImage,'flags')
   if(!key||countries.has(key)&&countries.get(key)!==name||names.has(name)&&names.get(name)!==key)throw Error('검색 결과 확인 실패')
   countries.set(key,name);names.set(name,key)
  }
  await close('flags')
  db.nations=[...names]
 }
 const options=await expand('leagues')
 const leagues=options.map(e=>({name:clean(e.innerText),key:id(e.style.backgroundImage,'leagues')}))
 if(!leagues.length||leagues.some(l=>!l.key)||new Set(leagues.map(l=>l.key)).size!==leagues.length)throw Error('리그 ID 확인 실패')
 for(const key of Object.keys(db.groups))if(!leagues.some(l=>l.key===key))delete db.groups[key]
 db.total=leagues.length
 for(const [i,l] of leagues.entries()){
  guard()
  if(db.groups[l.key]?.name===l.name&&db.groups[l.key].teams?.length)continue
  log((i+1)+'/'+leagues.length+' · '+l.name)
  if(!opened('leagues'))await expand('leagues')
  await tap(await until(()=>leagueOption(l),'리그 찾기 실패'))
  await until(()=>selected('leagues')===l.key,'리그 전환 실패')
  const opts=await expand('clubs',l)
  const teams=opts.map(e=>[clean(e.innerText),id(e.style.backgroundImage,'clubs')])
  if(new Set(teams.map(a=>a[0])).size!==teams.length)throw Error(l.name+' · 중복 구단명')
  for(const pair of teams){
   if(pair[1])continue
   if(!opened('clubs'))await expand('clubs')
   await tap(await until(()=>clubOption(pair[0]),'구단 찾기 실패'))
   pair[1]=await until(()=>clean(row('clubs').innerText)===pair[0]&&selected('clubs'),'구단 ID 확인 실패')
  }
  await close('clubs')
  if(selected('leagues')!==l.key||new Set(teams.map(a=>a[1])).size!==teams.length)throw Error('구단 ID 충돌')
  db.groups[l.key]={name:l.name,teams}
  await commit(db)
 }
 await close('leagues')
 await press('Reset','button')
}

// Reset restores the slot's position in the EA SBC search form.
function searchRows(){
 const form=list('.ut-club-search-filters-view.sbc')[0]
 return form?list('.ut-search-filter-control--row',form):[]
}
async function clearPosition(){
 const field=()=>{
  const rows=searchRows()
  if(clean(rows[0]?.innerText||'')!=='My Club'||clean(rows[4]?.innerText||'')!=='Chemistry Style')return null
  return rows[3]
 }
 const row=await until(field,'클럽 포지션 필터 식별 실패',3000)
 if(clean(row.innerText)!=='Position'){
  const buttons=list('button.ut-search-filter-control--row-button',row)
  if(buttons.length!==1)throw Error('포지션 해제 버튼 확인 실패')
  await tap(buttons[0])
 }
 const empty=()=>clean(field()?.innerText||'')==='Position'
 await until(empty,'포지션 필터가 남아 있어 검색 중지',2200)
 await sleep(180)
 if(!empty())throw Error('포지션이 다시 설정되어 검색 중지')
}
// Keep the entire selection scoped to the live My Club rarity menu. In
// particular, never fall back to Gold, a player name or an unfiltered list.
async function searchManualEdition(q){
 const label=clean(q.bioLabel),error='희귀도 선택 확인 실패'
 const button=text=>{
  const found=list('button').filter(b=>clean(b.innerText)===text)
  return found.length===1&&found[0]
 }
 const field=expected=>{
  const rows=searchRows()
  if(list('.ut-club-search-filters-view.sbc').length!==1||
     !['My Club','Quality',expected,'Position','Chemistry Style'].every((v,i)=>clean(rows[i]?.innerText||'')===v)||
     nameInput()?.value!=='')return null
  return rows[2]
 }
 const reset=()=>button('Reset')
 await tap(await until(reset,'검색 조건 초기화 실패'),null,reset)
 await clearPosition()
 const rarity=()=>field('Rarity')
 const row=await until(rarity,error,2500),menu=row.closest('.inline-list-select')
 if(!menu)throw Error(error)
 const toggle=()=>rarity()?.querySelector('span.label')||rarity()
 await tap(toggle(),null,toggle)
 const choice=()=>{
  if(!menu.classList.contains('is-open')||rarity()?.closest('.inline-list-select')!==menu)return null
  const options=list('ul.inline-list li',menu).filter(el=>clean(el.innerText)===label)
  if(options.length>1)throw Error(error)
  return options[0]
 }
 await tap(await until(choice,error,2800),null,choice)
 const search=()=>{
  const row=field(label),selected=row?.closest('.inline-list-select')
  if(!selected||selected.classList.contains('is-open')||!manualEdition(q)||clean(q.bioLabel)!==label)return null
  return button('Search')
 }
 await tap(await until(search,error,2200),null,search)
}
async function prepareCardSearch(q){
 const label=q.totw?'Team of the Week':q.r<65?'Bronze':q.r<75?'Silver':'Gold'
 const index=q.totw?2:1,field=q.totw?'Rarity':'Quality'
 const value=()=>clean(searchRows()[index]?.innerText||'')
 for(let k=0;k<3;k++){
  guard()
  if(!k||!exact(label,'li')){
   await press('Reset','button')
   await until(()=>value()===field,'검색 조건 초기화 실패')
   await press(field)
  }
  for(let tick=0;tick<15&&!exact(label,'li')&&value()!==label;tick++){guard();await sleep(140)}
  if(value()!==label&&exact(label,'li'))await press(label,'li')
  if(value()===label){
   await clearPosition()
   if(value()===label)return
  }
 }
 throw Error(q.a+' · '+label+' 필터 적용 실패 (3회)')
}
const tileSelector='.ut-sbc-set-tile-view h1.tileTitle'
const childSelector='.ut-sbc-challenge-table-row-view--title'
const named=(sel,name)=>list(sel).filter(e=>clean(e.innerText)===name)
function pathContext(){
 const children=list(childSelector)
 return children.length?{group:title(),children:children.map(e=>clean(e.innerText))}:null
}
async function openChild14(name){
 const row=()=>{
  const rows=named(childSelector,name)
  if(rows.length!==1||rows[0].closest('.disabled,.complete'))return null
  return rows[0]
 }
 const selected=()=>row()?.closest('.ut-sbc-challenge-table-row-view.selected')
 const target=await until(row,name+' 미션 없음 또는 완료')
 if(!selected())await tap(target)
 const action=()=>{
  if(!selected())return null
  const panels=list('.ut-sbc-requirements-view, .ut-sbc-challenge-details-view').filter(p=>list('h1',p).some(h=>clean(h.innerText)===name))
  if(panels.length!==1)return null
  const buttons=list('button',panels[0]).filter(b=>/^(Go to Challenge|Start Challenge)$/.test(clean(b.innerText))&&!b.closest('[disabled],.disabled'))
  return buttons.length===1?buttons[0]:null
 }
 await tap(await until(action,name+' 선택 및 상세 화면 불일치'),null,action)
}
async function visit(route){
 guard()
 const {name,group}=route
 const current=()=>{const d=detect();return d?.name===name&&d}
 if(!current()||group!==name){
  if(!list('button.ea-filter-bar-item-view').some(e=>clean(e.innerText)==='All')||title()!=='SBC')await menu('SBC')
  const allTab=()=>title()==='SBC'&&exact('All','button.ea-filter-bar-item-view')
  if(!allTab()){
   await sleep(600)
   if(!allTab()&&list('button.icon-sbc.selected.ut-tab-bar-item--default-to-root').length)await menu('SBC')
  }
  const all=await until(allTab,'SBC 전체 목록 없음')
  if(!all.classList.contains('selected'))await tap(all)
  await until(()=>named(tileSelector,group).length,group+' 목록에 없음 · 만료 또는 이름 변경',5000)
  const tiles=named(tileSelector,group)
  if(tiles.length!==1)throw Error(group+' 동명 SBC가 여러 개입니다. 직접 열어 주세요.')
  if(tiles[0].closest('.disabled,.complete'))throw Error(group+' 완료 또는 잠김')
  await tap(tiles[0])
  await until(()=>current()||pathContext()?.group===group,group+' 열기 실패')
  if(!current()){
   await openChild14(name)
  }
 }
 let prev
 return until(()=>{
  const d=current()
  if(!d||(!d.score&&!d.pos.length)){prev=null;return false}
  const stable=prev===d.fingerprint
  prev=d.fingerprint
  return stable&&d
 },name+' 화면 확인 실패')
}



// The market path may only navigate, enter a query, read listings and go back.
const marketForm='Search the Transfer Market'
async function marketBack(){
 if(title()!=='Search Results')throw Error('이적시장 결과 화면 변경')
 const buttons=list('button.ut-navigation-button-control')
 if(buttons.length!==1)throw Error('검색 복귀 버튼 확인 실패')
 await tap(buttons[0])
 await until(()=>title()===marketForm,'이적시장 복귀 실패')
}
async function marketQuote(q,owner){
 guard()
 if(!owner||clubName()!==owner)throw Error('클럽 변경 감지')
 if(q.special||q.totw)return {state:'unknown'}
 if(title()!==marketForm){
  await menu('Transfers')
  if(title()!=='Transfers')await until(()=>title()==='Transfers','이적 메뉴 없음')
  await press(marketForm)
 }
 await until(()=>title()===marketForm&&exact('Players','button.ea-filter-bar-item-view.selected'),'선수 검색 탭 아님')
 await press('Reset','button')
 const field=()=>list('input[placeholder="Type Player Name"]')[0]
 const input=field(),box=input?.closest('.inline-container')
 if(!box||input.value||list('input.ut-number-input-control').some(e=>e.value&&Number(e.value)!==0))throw Error('검색 조건 초기화 실패')
 const choices=()=>list('.playerResultsList button',box)
 input.focus({preventScroll:true});input.value=q.a
 input.dispatchEvent(new Event('input',{bubbles:true}))
 input.dispatchEvent(new KeyboardEvent('keyup',{key:q.a.slice(-1),bubbles:true}))
 const end=Date.now()+3000
 while(!choices().length&&Date.now()<end){guard();await sleep(120)}
 await sleep(160)
 const hit=candidate26(q,choices())
 if(!hit){input.blur();return {state:'unknown'}}
 await tap(hit.el)
 if(title()!==marketForm||clubName()!==owner||!field()||nameWords(field().value)!==nameWords(hit.name)||choices().length)throw Error('검색 대상 확인 실패')
 await press('Search','button.btn-standard.primary')
 await until(()=>title()==='Search Results'&&(list('li.listFUTItem.has-auction-data').length||/no results found|no items found|no results matching/i.test(document.body.innerText)),'매물 응답 없음',6000)
 await sleep(400)
 if(title()!=='Search Results'||clubName()!==owner)throw Error('이적시장 화면 변경')
 const rows=list('li.listFUTItem.has-auction-data')
 let result={state:rows.length?'unknown':'empty'}
 if(rows.length){
  const hits=quotes(false).filter(v=>Market27.key(v)===Market27.key(q))
  if(hits.length)result={state:'seen',price:Math.min(...hits.map(v=>v.price))}
 }
 await marketBack()
 return result
}


// Only an exact, unique single-challenge tile can authorize an exchange.
const caption30=e=>clean((e?.innerText||'').replace(/[\uE000-\uF8FF]/g,''))
function tile30(name){
 const hits=list('.ut-sbc-set-tile-view').filter(t=>list('.tileHeader h1,h1.tileTitle',t).some(h=>clean(h.innerText)===name))
 if(hits.length>1)throw Error('동명 SBC 중복 · 직접 확인하세요.')
 if(!hits.length)return null
 const tile=hits[0],labels=list('.sbc-status-container .repeat',tile)
 const closed=!!tile.closest('.complete,.refresh-cooldown,.disabled,[disabled]')
 const left=Repeat30.remaining(labels.length===1?caption30(labels[0]):'',closed)
 if(left&&!/\b0\s*\/\s*1\s*SBCs?\b/i.test(tile.innerText))throw Error('단일 미션 반복 SBC만 가능합니다.')
 return {tile,left}
}
async function list30(name){
 guard()
 const bar=()=>title()==='SBC'&&exact('All','button.ea-filter-bar-item-view')
 if(!bar()){
  await menu('SBC')
  if(!bar()&&list('button.icon-sbc.selected.ut-tab-bar-item--default-to-root').length){
   await sleep(550);if(!bar())await menu('SBC')
  }
 }
 await until(bar,'SBC 메뉴를 찾지 못했습니다.')
 const lookup=async()=>{
  // Favourites may be empty. The All/Upgrades filters remain usable.
  for(let i=0;i<14&&!list('.ut-sbc-set-tile-view h1').length;i++){guard();await sleep(120)}
  await sleep(400);guard()
  return tile30(name)
 }
 let hit=await lookup()
 for(const filter of (Repeat30.daily.includes(name)?['Upgrades','All']:['All','Upgrades'])){
  if(hit)break
  const item=exact(filter,'button.ea-filter-bar-item-view')
  if(!item||item.classList.contains('selected'))continue
  await tap(item)
  await until(()=>exact(filter,'button.ea-filter-bar-item-view')?.classList.contains('selected'),'필터 전환 실패')
  hit=await lookup()
 }
 if(!hit)throw Error(name+' 목록에 없음 · 만료 또는 화면 확인 필요')
 return hit.left
}
async function enter30(name,left){
 const resolve=()=>{
  const hit=tile30(name)
  if(!hit||hit.left!==left||!left)throw Error('반복 횟수 또는 대상 변경')
  return list('.tileHeader h1,h1.tileTitle',hit.tile).find(h=>clean(h.innerText)===name)
 }
 await tap(resolve(),null,resolve)
 let prev
 return until(()=>{
  const d=detect()
  if(!d||d.name!==name||!d.fingerprint){prev=null;return false}
  const stable=prev===d.fingerprint
  prev=d.fingerprint
  return stable&&d
 },name+' 편집 화면 진입 실패',11000)
}
const enabled30=e=>visible(e)&&!e.closest('.disabled,[disabled],[aria-disabled="true"]')
const dialogs30=()=>list('[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog').filter(e=>e.innerText.trim())
function submitButton30(i,p,pool,owner){
 guard()
 const d=SBCData.sets[i],keys=submittedKeys(pool),s=verify(i)
 if(!owner||clubName()!==owner||placement?.title!==d.name||placement.club!==owner||
  !Repeat30.safePlan(d.name,p)||!Solver.check(i,p.s).valid||keys.length!==p.s.length||
  s.some((el,j)=>placement.nodes[j]!==el.querySelector('.rating')||!matches(el,p.s[j])||
    keys[j]!==cardKey(p.s[j])||cardKey(placement.cards[j])!==keys[j]))throw Error('최종 제출 선수 또는 클럽 불일치')
 const b=list('button.actionTab').filter(el=>enabled30(el)&&/^Submit(?: Squad| Challenge)?$/i.test(caption30(el)))
 if(b.length!==1||dialogs30().length)throw Error('제출 버튼 비활성 또는 팝업 확인 필요')
 return b[0]
}
// Separate from tap(): never broaden navigation clicks to include Submit.
function dispatch30(el){
 guard()
 if(!enabled30(el))throw Error('대상 버튼 변경')
 const box=el.getBoundingClientRect()
 for(const type of ['mousedown','mouseup','click']){
  if(!enabled30(el))break
  el.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,view:window,
   clientX:box.left+box.width/2,clientY:box.top+box.height/2,buttons:type==='mousedown'?1:0}))
 }
}
function confirm30(d,p,pool,owner){
 const options=list('button').filter(e=>enabled30(e)&&!e.closest('.actionTab')&&/^(Submit(?: Squad| Challenge)?|Exchange Players|Confirm|Yes)$/i.test(caption30(e)))
 const candidates=options.filter(b=>{
  const box=b.closest('[role="dialog"],.ut-dialog-view,.ea-dialog-view,.ut-prompt-modal,.ut-popup-view,.ut-modal-view,.dialog-view,.ea-dialog,.ut-dialog')||b.parentElement?.parentElement
  if(!box||box===document.body||box.querySelector('.ut-tab-bar-item'))return false
  const t=caption30(box)
  const count=t.match(/(?:submit|exchange)\s+(\d+)\s+players?\b/i)
  if(count&&Number(count[1])!==p.s.length)return false
  return /\b(submit|submitting|exchange)\b/i.test(t)&&/\b(squad|players?|SBC|challenge)\b/i.test(t)
   &&!/(active squad|one or more of your squads|starting (?:11|xi)|evolution|loan|special item|in use|buy now|quick sell|transfer market|score|currently in|assigned to|warning)/i.test(t)
   &&list('button',box).some(el=>/^(Cancel|No|Back)$/i.test(caption30(el)))
 })
 if(!candidates.length)return false
 const keys=submittedKeys(pool)
 if(candidates.length!==1||clubName()!==owner||title()!==d.name||detect()?.fingerprint!==d.fingerprint||
    keys.length!==p.s.length||p.s.some((q,j)=>keys[j]!==cardKey(q)))throw Error('제출 확인창 또는 선수 불일치')
 dispatch30(candidates[0])
 return true
}
function reward30(name){
 const buttons=list('button').filter(e=>enabled30(e)&&/^Claim Rewards?[!.]?$/i.test(caption30(e)))
 if(buttons.length!==1)return null
 for(let e=buttons[0].parentElement;e&&e!==document.body&&!e.querySelector('.ut-tab-bar-item');e=e.parentElement){
  if(e.innerText.split('\n').some(line=>line.trim()===name))return buttons[0]
 }
 return null
}
async function exchange30(i,p,pool,owner,validate,evidence){
 const d=SBCData.sets[i],name=d.name
 validate()
 const prior=evidence()
 if(prior.named||prior.success||prior.failed||reward30(name))throw Error('기존 제출 결과를 먼저 닫으세요.')
 const b=submitButton30(i,p,pool,owner)
 dispatch30(b)
 let confirmed=false
 return until(()=>{
  validate()
  const now=evidence()
  if(now.failed)throw Error('EA 제출 거절 · 보류 내역 확인 필요')
  if(reward30(name))return true
  if(now.success&&(now.named||title()===name||title()==='SBC')&&!isSquad12())return true
  if(!confirmed)confirmed=confirm30(d,p,pool,owner)
  return false
 },'제출 결과 미확정 · 다시 제출하지 않고 보류합니다',18000)
}
async function finish30(name,validate){
 await sleep(550);validate()
 let reward=reward30(name)
 for(let count=0;!reward&&count<8&&title()!=='SBC';count++){
  await sleep(180);validate();reward=reward30(name)
 }
 if(reward){
  dispatch30(reward)
  await until(()=>!reward30(name),'보상 수령 화면 확인 필요',9000)
  await sleep(550)
 }
 validate()
 if(dialogs30().length||list('button').some(e=>/^Claim (?:All )?Rewards?$/i.test(caption30(e))))
  throw Error('보상 화면을 직접 확인하세요.')
}

return {list30,chooseClub,home30:()=>menu("Home"),enter30,submitButton30,exchange30,finish30,marketQuote,visit,pathContext,collectDirectory,recentCards,isSquad12,moved12,transferRows,countOnly,manualScore,bio,filteredRarity,detect,capture,resolveLocks,submittedKeys,cardKey,clubName,clubTotal,title,ready,pending:()=>checkpoint?.page||0,discard:()=>checkpoint=null,locks,scan,quotes,place,challenges,open,stop:()=>stopped=true,start:()=>stopped=false}
})()
