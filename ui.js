// SPDX-License-Identifier: GPL-3.0-only
;(async()=>{
const live=location.protocol==='https:', {sets,seeds,groups}=SBCData,host=document.createElement('div')
if(live)host.style.cssText='position:fixed;left:clamp(8px,8vw,112px);top:12px;z-index:2147483646;max-width:calc(100vw - 16px)'
const root=host.attachShadow({mode:'closed'}),$=id=>root.getElementById(id)
root.innerHTML=`<style>
:host{all:initial;color-scheme:dark;--mint:#79edc5;--muted:#b5c5d6;--line:#304155}
*{box-sizing:border-box} [hidden]{display:none!important}
main,#chip,#halt13,#abort30{font:13px/1.42 "Segoe UI","Malgun Gothic",sans-serif;color:#f4f8ff;background:#0e1723;border:1px solid #42536a;border-radius:16px;box-shadow:0 18px 44px #02070d59}
#main{padding:0 14px 6px;width:min(394px,calc(100vw - 18px));max-height:calc(100dvh - 74px);overflow:auto;scrollbar-gutter:stable;overflow-anchor:none;scrollbar-width:thin;scrollbar-color:#53687d transparent;overflow-wrap:anywhere;overscroll-behavior:contain}
header,.flex,.result,.line{display:flex;align-items:center;justify-content:space-between;gap:7px}
.flex>*{flex:1;min-width:0}header{position:sticky;top:0;background:#0e1723;z-index:1;padding:12px 0 9px}
h1,h2{margin:0;line-height:1.3;letter-spacing:-.3px}h1{font-size:19px;margin-right:auto}h2{font-size:14px}
header b{font-size:11px;letter-spacing:.15px}small,b,label,summary{font-size:12px}
small{color:var(--muted)}b,#progress,#info30,#status25{color:var(--mint)}
section,details{padding:10px 0;border-top:1px solid var(--line)}
details[open]>summary{margin-bottom:8px}summary{font-size:13px;color:#dbe7f7}summary::marker{color:var(--mint)}
button,select,input,textarea{font:inherit;font-weight:500;border-radius:8px;background:#1d2d40;color:#f5f8ff;border:1px solid #40526a;padding:7px 9px;min-width:0}
button,summary{cursor:pointer;font-weight:600}button:hover{background:#304b66}button:disabled{opacity:.48;cursor:default}
button.primary,#chip{background:var(--mint);color:#072b25;border:0;font-weight:700;padding:9px 11px}
button.primary:hover,#chip:hover{background:#b1ffe3}#chip{font-size:13px}
:focus-visible{outline:2px solid var(--mint);outline-offset:2px}
input[type=checkbox]{accent-color:var(--mint);vertical-align:middle;margin:0 5px 2px 0}
input[type=number]{width:68px}label{display:block;margin:6px 0}select,textarea,.wide{width:100%}textarea{resize:vertical}select{margin:6px 0}
#abort30,#halt13,#stop{background:#803434;color:white;border:1px solid #ffb0ac;border-radius:9px;font-weight:700}
#abort30,#halt13{min-width:150px;width:100%;padding:10px;margin-bottom:5px}#stop{flex:0 0 auto}
#note{color:#d4e5f4;white-space:pre-line;font-size:12px;padding:6px 0}
#note:empty,#progress:empty,#info30:empty,#plan:empty,#stop:disabled,#place:disabled{display:none}
#plan,#found{max-height:172px;overflow:auto;scrollbar-width:thin}
#rule{font-size:12px;color:#c5d6e6;margin-top:6px}
#teams36{border:1px solid #386359;border-radius:10px;background:#11282c;padding:8px;margin:7px 0}
#teams36 small{display:block}#teams36 label{font-weight:600;margin:8px 0 0}
#teams36 select{font-size:12px;margin:4px 0 0}#teams36 select:invalid{border-color:#efbe70}
#teams36 .counts{color:#d0e8e5;margin-top:7px}
.result{padding:5px 2px;border-bottom:1px solid #2b394c;font-size:12px}.result strong{flex:1}.result b{min-width:29px}
.result button,#names40 button{padding:2px 7px;font-size:11px}.buy,.risk{color:#ffce90}
#names40{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}#promos40 label{display:flex;align-items:center;gap:4px;padding:5px 2px;border-bottom:1px solid #24374a}
#promos40 small{margin-left:auto}#language31{flex:none;width:87px;padding:5px;margin:0}
#hide{white-space:nowrap;padding:5px 8px}#n30{flex:0 1 54px}#times30{min-width:0}#run30{flex:1.1}
#batch30{border:1px solid #315c58;background:#122e31;border-radius:12px;padding:9px 11px;margin-bottom:10px}
#batch30 label{margin-bottom:0}#daily30{padding:6px 10px}
#info30,#syncStatus,#progress,#age{display:block;font-size:12px;white-space:pre-line}
#info30:not(:empty),#syncStatus:not(:empty),#progress:not(:empty){margin-top:5px}
#sbc40{padding:10px 0 6px}#title40{font-size:16px}#criteria40{font-size:12px;padding:5px 8px;white-space:nowrap}
#club40 button{font-size:12px;padding:6px 9px}#club40 .line{flex-wrap:wrap}
#shelf25 .flex,#marketBox27 .flex{margin:5px 0}#arrivals35,#resume,#place{margin-top:5px}
#settings40{scroll-margin-top:60px}
#main details details:last-child{padding-bottom:0}#main summary{line-height:1.6}
#main>details>summary{font-size:13px;font-weight:650}
#main>details[open]>summary{color:var(--mint)}
.children43{margin:4px 0 3px 4px;padding:2px 0 3px 14px;border-inline-start:2px solid #355a60}
.children43>details{border-color:#293c4c;padding:8px 0}
.children43>details>summary{font-size:12px;color:#cee0ee;font-weight:500}
.children43>details>summary::marker{color:#8ca9bb}
.children43>details[open]>summary{color:#f4f8ff;font-weight:600}
#tools40 .children43>button{font-size:12px}
#tools40 #age{margin-bottom:8px}
#tools40 #dbInfo:not(:empty){display:block;margin:4px 0 8px}
#tools40 #clear{margin-top:5px;color:#ffd5c6}
#help43{border-top:1px solid #42586a}
#price43{padding:0 0 10px}
#price43 a{display:block;background:#132f32;border:1px solid #356160;color:var(--mint);font:600 13px/1.45 "Segoe UI","Malgun Gothic",sans-serif;padding:8px 10px;border-radius:8px;text-align:center;text-decoration:none}
#price43 a:hover{background:#1e4446;text-decoration:underline}
#price43 small{display:block;margin-top:4px}
#scores43{font-variant-numeric:tabular-nums}
#scores43 summary b{float:right;font-weight:500}
#scores43 .scoreCard{border-radius:10px;padding:9px 10px;margin:7px 0 0;border:1px solid #32465b;background:#121f2d}
#scores43 .scoreCard small{display:block;margin:4px 0}
#scores43 button{padding:6px;font-size:12px;margin-top:4px}
#scores43 .scoreRow{display:grid;grid-template-columns:minmax(0,1fr) minmax(50px,auto) minmax(73px,auto);gap:8px;padding:2px 0;align-items:baseline;font-size:12px}
#scores43 .scoreRow span:not(:first-child){text-align:right;white-space:nowrap}
#scores43 .scoreRow span:nth-child(2){color:var(--muted)}
#scores43 .scoreTotal{padding:0 0 5px;margin:0 0 4px;border-bottom:1px solid var(--line);font-size:13px;font-weight:600}
#scores43 .scoreTotal span:last-child{color:var(--mint);font-size:15px}
#scores43 .scoreNet{margin:0 0 5px;padding:5px 0 7px;border-bottom:1px solid var(--line);font-weight:600;color:var(--mint)}
#scores43 .scoreNet span:last-child{font-size:15px}
#scores43 .scoreTotal:has(+.scoreNet){margin:0;padding-bottom:0;border-bottom:0}
#scores43 .scoreTotal:has(+.scoreNet) span:last-child{color:inherit}
#scores43 details{padding:5px 0 0;margin-top:4px;border-top:1px solid var(--line)}
#scores43 details summary{font-weight:500;font-size:12px}
#scores43 .scoreMinor{margin-left:4px;padding-left:10px;border-inline-start:2px solid #355a60}
#scoreMsg43:not(:empty){display:block;margin-top:6px;color:var(--mint)}
#scoreMsg43.warn,#scores43 .warn{color:#ffcf93}
@media(max-width:390px){header,.flex,.line{flex-wrap:wrap}#times30{flex-basis:54%}header b{display:none}}
</style>
<button id="abort30" hidden>반복 중지</button><button id="halt13" hidden>클럽 수집 중지</button><button id="chip" hidden>SBC Studio</button>
<main id="main">
<header><h1>SBC Studio <b>0.4.4</b></h1><select aria-label="Language / 언어" id="language31"><option value="en">English</option><option value="ko">한국어</option></select><button id="hide">접기</button></header>
<section id="batch30" hidden>
<div class="line"><div><h2>데일리 출석</h2><small>브론즈·실버 각 최대 3회</small></div><button id="daily30" class="primary">지금 출석</button></div>
<label><input type="checkbox" id="login30" disabled>로그인 시 자동 출석</label>
<small id="info30" role="status"></small>
</section>
<section id="sbc40">
<select id="pick" hidden aria-label="SBC"></select>
<div class="line"><h2 id="title40">SBC를 열면 자동으로 읽습니다.</h2><button id="criteria40">사용 기준</button></div>
<div id="actions40" hidden>
<div id="rule"></div>
<div id="teams36" hidden><b>동명 구단 선택</b>
<small>이 SBC에만 적용됩니다. 웹앱을 새로고침하면 초기화됩니다.</small>
<div id="teamFields36"></div></div>
<div class="flex" id="solveBar40"><button class="primary" id="solve">조합 찾기</button></div>
<div class="flex" id="repeat40"><select id="times30" aria-label="반복 방식"><option value="count">횟수 지정</option><option value="until">보유 조합 소진까지</option></select><input aria-label="반복 횟수" id="n30" type="number" min="1" step="1" value="3"><button id="run30">반복 제출</button></div>
</div>
<small id="pointStatus41" role="status"></small>
<div class="flex"><div id="note" role="status"></div><button id="stop" disabled>중지</button></div>
<button id="place" class="primary wide" disabled>빈칸에 배치 / 이어서 배치</button>
<div id="plan"></div>
<small id="warning" class="risk">출석·반복은 자동 제출됩니다. 선수 영구 소모 및 EA 제재 위험이 있습니다.</small>
</section>
<section id="club40"><div class="line"><h2 id="count"></h2><button id="scan">클럽 수집</button></div>
<div id="progress" role="status"></div><button class="wide" id="resume" hidden>이어서 수집</button>
<small id="syncStatus"></small><div id="pending12"></div>
<button class="wide" id="arrivals35" hidden>최근 입고 반영 · 첫 페이지만</button>
</section>
<div id="price43" hidden></div>
<details id="scores43" hidden></details>
<details id="packs37" hidden></details>
<details id="settings40"><summary>자동화 설정</summary>
<div class="children43">
<b>카드 사용 기준</b>
<div id="limits40"><label id="maxOvr40">최대 OVR <input id="cap" type="number" min="45" max="99" value="78"></label></div>
<label><input type="checkbox" id="trade"> 거래 가능 카드도 허용</label>
<label><input type="checkbox" id="market" checked> 보유 조합을 못 찾으면 구매 후보 추천</label>
<label><input type="checkbox" id="totw"> 이주의 팀 필수 조건에만 TOTW 사용 허용</label>
<small>등급별 일반 카드 5장을 남깁니다. 자동 제출에는 특수 카드를 쓰지 않습니다.</small>
<section><b>선수 보호</b>
<label><input id="active" type="checkbox" checked> 수집 시 활성 스쿼드 보호</label>
<label><input id="icons40" type="checkbox" checked> 아이콘 보호</label>
<label><input id="heroes40" type="checkbox" checked> 영웅 보호</label>
<b>프로모별 보호</b>
<div id="promos40"></div>
<small>새 종류는 기본 보호합니다. 보호를 해제한 특수 카드는 조직력 조건이 없는 수동 조합에서만 사용할 수 있습니다. 임대·진화·미확인 카드는 항상 제외합니다.</small>
</section>
<details><summary>개별 선수 보호</summary>
<textarea id="protect" hidden></textarea><div id="names40"></div>
<input id="filter" class="wide" placeholder="영문 선수명·국적·리그·구단 또는 OVR"><div id="found"></div></details></div>
</details>
<details id="tools40"><summary>보조 기능</summary>
<div class="children43">
<small id="age"></small>
<details id="history12" hidden><summary>최근 카드 이동</summary><small id="historyRows12" style="white-space:pre-line"></small></details>
<button id="directory" class="wide">국적·리그·구단 DB 갱신</button><small id="dbInfo"></small>
<details id="shelf25" hidden><summary>바로가기 &nbsp; / &nbsp; 로그인 추천</summary>
<div class="flex"><select style="flex:3" id="recent25" aria-label="최근 본 SBC"></select><button id="again25">열기</button></div>
<div class="flex"><button id="pin25">로그인 추천 등록</button><button id="remove25">기록 삭제</button></div>
<small id="order25"></small><button id="run25" class="wide">등록한 SBC 조합 보기</button>
<small id="status25" role="status" style="display:block;color:#83f1cb"></small><div id="results25"></div></details>
<details id="marketBox27"><summary>구매 추천 · 선수 DB와 가격</summary>
<small id="db27"></small>
<div class="flex"><button id="import27">CSV 가져오기</button><button id="clear27">후보 DB 초기화</button></div>
<details><summary>신규 카드 확인 등록</summary>
<small>이미지를 기기에서만 미리 봅니다. 거래 가능한 카드의 소속과 버전을 대조하세요.</small>
<button id="preview27" class="wide">이미지 열기 / 닫기</button>
<img id="photo27" hidden style="max-width:100%;max-height:350px" alt="카드 확인용 이미지">
<small>이름,OVR,국가ID,리그ID,클럽ID,포지션,base 또는 rare 또는 totw,가정가</small>
<div id="entry27" style="padding:8px;border:1px solid #40526a;overflow-wrap:anywhere" contenteditable="plaintext-only" role="textbox" aria-label="새 카드 입력"></div>
<button id="add27" class="wide">확인한 카드 등록</button><small id="entryStatus27"></small></details>
<select id="platform27" aria-label="시세 구분"><option value="pc">PC 시세</option><option value="console">콘솔 시세</option></select>
<label><input type="checkbox" id="verify27"> 보유 조합 실패 시 이적시장 자동 조회</label>
<small>일반 카드 최대 20명 · 첫 페이지 기준 · 30분 재사용 · 자동화 제재 위험. 구매·입찰 없음. 실제 계정 플랫폼을 선택하세요.</small><br>
<small>브론즈 / 실버 / 골드 1장당 예상 코인입니다. 예시 단가이며 실시간 시세가 아닙니다.</small>
<div class="flex"><input type="number" id="bp" min="0" value="200"><input type="number" id="sp" min="0" value="400"><input type="number" id="gp" min="0" value="800"></div>
<button id="quotes" class="wide">현재 이적시장 결과에서 단가 읽기</button><label>추가 후보 또는 확인한 단가 · 한 줄에 한 명</label>
<small>이름,OVR,국가ID,리그ID,클럽ID,포지션,가격</small>
<textarea rows="3" id="extra" placeholder="Reitz,77,21,19,112172,CM/CDM,900"></textarea>
<small>일반 후보는 추정치로도 표시됩니다. 특수 카드는 확인된 정보만 사용하세요.</small></details>
<button id="clear">저장한 클럽 목록 삭제</button></div></details>
<details id="help43"><summary>사용 방법과 한계</summary><small id="langNote31">EA 웹앱 언어는 영어로 설정하세요.</small>
<p>영문 웹앱에서 원하는 SBC를 연 뒤 조합 찾기를 누르세요. 자동 조작 중에는 다른 메뉴를 누르지 마세요.</p>
<p>선택한 미션을 직접 열어 둬도 됩니다. 기존 카드가 일치하면 빈칸만 채우며 중지하면 이미 배치한 카드는 남습니다. 마지막 조건 판정은 웹앱에서 확인하세요.</p>
<p>팀 평점 하한은 산술평균으로 검사합니다. 상한이 있으면 안전하게 각 카드도 해당 수치 이하로 제한합니다. 조직력은 일반 카드 기준 추정치입니다. 탐색 실패는 불가능하다는 증명이 아닙니다. 확인된 제출은 즉시 차감합니다. EA 총수 차이만으로 명단을 바꾸지 않습니다. 결과 미확정 카드는 조합에서 보류합니다. 보류 내역을 펼쳐 실제 결과를 확인하세요. 저장된 선수가 0장일 때만 자동 수집합니다. 필요할 때 전체 갱신을 누르세요. 구매한 선수는 클럽으로 보내고 거래 가능 카드도 허용하세요.</p></details>
</main>`
const language31=await StudioLanguage.attach(root,live)
// Attach only after localization to avoid a flash of the Korean template.
document.body.append(host)
const mini=live?Compact40.mount({root,host,$,language31,stop:()=>$('stop').click()}):null
function position40(){
 if(!live||typeof window==='undefined'||mini?.active())return
 const rect=selector=>document.querySelector(selector)?.getBoundingClientRect()
 const pitch=rect('.ut-squad-pitch-view.sbc')||rect('.ut-squad-overview.ui-layout-left')
 const rail=rect('.ut-navigation-container-view.ui-layout-right')
 const left=pitch?.width?pitch.left:Math.min(112,window.innerWidth*.08)
 const right=rail?.width&&rail.left>190?rail.left:window.innerWidth
 const width=Math.min(394,Math.max(0,right-16))
 const x=pitch?.width?left+(pitch.width-width)/2:left
 host.style.left=Math.round(Math.max(8,Math.min(x,right-8-width)))+'px'
 // Keep a fixed top inset. Panel height changes with results, warnings and
 // collapsed sections. Feeding it back into top makes the controls drift.
 $('main').style.width=width+'px'
}
if(typeof window!=='undefined')window.addEventListener('resize',position40)
const canonical41=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?
 Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
const ask31=message=>confirm(language31.translate(message))
// In 0.4.2 only an empty-key movement could set this flag. It could
// outlive its hold. Recover only a reconciled list with a matching receipt.
const unidentified43='이동한 카드 식별 불가'
function resolvedLegacy43(data){
 if(data.dirty!==unidentified43||data.inventoryVersion!==4||!data.club||
    !Array.isArray(data.moves12)||data.moves12.length||!data.pool?.length)return false
 const last=data.log12?.[0]
 if(!last||last.text!==data.change||last.at!==data.date||!last.names?.length)return false
 const summary=last.text.match(/^(SBC 제출 · 제외|클럽 입고 · 추가) (\d+)장 · 현재 (\d+)장$/)
 return !!summary&&+summary[2]===last.names.length&&+summary[3]===data.pool.length&&
  data.log12.some(row=>row.text?.startsWith('SBC 제출 · 제외 ')&&row.names?.length)
}
// Store explicit choices independently of roster writes. A scan from a
// different tab must not revert a later protection choice.
const promoKey44=(club,key)=>'studio.promo44.'+JSON.stringify([club,key])
const archiveKey44=club=>'studio.known44.'+club
async function restorePromos44(data){
 if(!data.club)return
 let p=data.protection40
 if(p?.club!==data.club||!p.known?.length){
  // Older inventories may have a readable rarity but no policy record yet.
  const known=Protection.groups((data.pool||[]).filter(q=>q.special)).filter(g=>g.kind==='promo').map(g=>g.key)
  if(!known.length)return
  p={club:data.club,known,allowed:[],fresh:known}
 }
 const keys=p.known.map(k=>promoKey44(data.club,k))
 const prefs=await chrome.storage.local.get(keys)
 const allowed=new Set(p.allowed),decided=new Set()
 for(const [i,k] of p.known.entries()){
  const protect=prefs[keys[i]]
  if(typeof protect!=='boolean')continue
  decided.add(k)
  if(protect)allowed.delete(k)
  else allowed.add(k)
 }
 if(decided.size)data.protection40={...p,allowed:p.known.filter(k=>allowed.has(k)),fresh:p.fresh.filter(k=>!decided.has(k))}
}
async function readStudio(){
 const data=(await chrome.storage.local.get('studio')).studio||{}
 // A failed scan or unrecognized move used to schedule another scan. Keep
 // the last saved cards and leave unseen players out until a manual refresh.
 if(data.delta||data.dirty==='SBC 수량 확인')data.dirty='이전 버전 미확정 변동 확인 필요'
 else if(resolvedLegacy43(data))data.dirty=''
 else if(data.dirty==='카드 이동 식별 불가'||data.dirty?.startsWith('갱신 미완료 · ')){
  data.change=data.dirty+' · 저장된 명단 사용 중'
  data.dirty=''
 }
 await restorePromos44(data)
 return data
}
let saved=live?await readStudio():{},demo=!live,plan=null,busy=false,stop=false
let scores43,price43
const hasInventory=()=>Array.isArray(saved.pool)&&saved.pool.length>0
function inventoryIssue(){
 if(!hasInventory())return ''
 const account=Web.clubName()
 if(account&&account!==saved.club)return '클럽 변경 감지'
 if(saved.dirty)return saved.dirty
 if(saved.moves12?.some(m=>m.unidentified&&!m.keys.length))return unidentified43
 if(saved.inventoryVersion!==4)return '이전 버전 명단'
 if($('active').checked&&!saved.hasActiveScan)return '활성 보호 변경'
 return ''
}
const save=()=>live?chrome.storage.local.set({studio:saved}):null,log=s=>{mini?.note(s);$('note').textContent=s;if(scanning)$('progress').textContent=s};let scanning=false
let db=live?(await chrome.storage.local.get('clubDirectory24')).clubDirectory24:null
Solver.setDirectory(db&&Object.keys(db.groups).length===db.total?db:null)
function dbStatus(){
 const groups=Object.values(db?.groups||{})
 $('directory').hidden=demo
 const partial=db&&groups.length<db.total
 $('directory').textContent=partial?'구단 DB 이어서 수집':'국적·리그·구단 DB 갱신'
 const [n,l,c]=Solver.directoryCounts()
 $('dbInfo').textContent='국적 '+n+' · 리그 '+l+' · 구단 '+c+(partial?' · '+groups.length+'/'+db.total:'')
}
const index=()=>Number($('pick').value),pool=()=>demo?seeds.flat():usable12()
function invalidate(){plan=null;$('plan').replaceChildren();$('place').disabled=true}
const needsClub=d=>d.clubChoices?.some(c=>!c.selected)
const clubPrompt='동명 구단 선택에서 해당 팀을 지정하세요.'
function displayClubs(d){
 const wrap=$('teamFields36')
 wrap.replaceChildren()
 $('teams36').hidden=demo||!d.clubChoices?.length
 if($('teams36').hidden)return
 for(const c of d.clubChoices){
  const label=document.createElement('label'),field=document.createElement('select')
  label.textContent=c.label
  field.required=true
  field.disabled=busy
  field.append(new Option('팀 선택',''))
  for(const q of c.options){
   const side=q.side==='men'?'남자팀':q.side==='women'?'여자팀':''
   field.append(new Option([side,q.league,'ID '+q.id].filter(Boolean).join(' · '),q.id))
  }
  field.value=c.selected
  field.onchange=()=>{
   if(busy)return
   invalidate()
   try{
    const changed=Web.chooseClub(d,c.key,field.value)
    recognize(true)
    if(!changed)log('SBC 조건 변경 · 다시 열어 주세요.')
   }catch(e){display();log(e.message)}
  }
  label.append(field)
  wrap.append(label)
 }
 if(d.errors.length||!hasInventory()||inventoryIssue())return
 let options
 try{options=opts()}catch{return}
 const ok=Solver.eligible(d,options),cards=pool()
 const ids=new Set(d.rules.filter(r=>r.kind==='ids'&&r.field==='c').flatMap(r=>r.values))
 const summary=document.createElement('small')
 summary.className='counts'
 summary.textContent='카드 기준 통과 / 등록 수 · '+[...ids].map(c=>{
  const all=cards.filter(q=>q.c===c)
  const count=all.filter(q=>ok(q)&&(q.u||options.trade)).length
  return (SBCDirectory.labels({c})[2]||c)+' '+count+'/'+all.length
 }).join(' · ')
 wrap.append(summary)
}
// Protection choices belong to one club. An unseen edition has no opt-in.
function policy40(){
 const p=saved.protection40
 if(!p||p.club!==saved.club)return {club:saved.club,known:[],allowed:[],fresh:[]}
 return p
}
function inventory40(next,prev=policy40()){
 const same=prev.club===next.club,known=same?prev.known:[]
 const fresh=Protection.groups(next.pool,known).filter(g=>g.fresh).map(g=>g.key)
 next.protection40={club:next.club,known:[...known,...fresh],allowed:same?prev.allowed:[],fresh}
}
function policyOptions40(){
 const {known,allowed}=policy40()
 return {active:$('active').checked,icons:$('icons40').checked!==false,heroes:$('heroes40').checked!==false,
  promos:known.filter(key=>!allowed.includes(key)),known}
}
function manualPool40(mission){
 const all=pool()
 if(demo||!mission.dynamic||mission.chem!==0||mission.score||Web.clubName()!==saved.club)return all
 const policy=policyOptions40()
 return all.map(q=>{
  if(!q.special||q.totw||!q.bioLabel||Protection.blocked(q,policy))return q
  const e=Protection.describe(q)
  if(!['icon','hero','promo'].includes(e.kind)||e.key!==Protection.read(null,{special:true},q.bioLabel).edition.key)return q
  return {...q,manualSpecial:true}
 })
}
const protectedNames40=()=>[...new Set($('protect').value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))]
function protections40(){
 const p=policy40(),wrap=$('promos40'),owner=live&&Web.clubName()
 wrap.replaceChildren()
 const rows=Protection.groups(saved.pool||[],p.known)
 for(const g of rows){
  if(!['promo','unknown'].includes(g.kind))continue
  const label=document.createElement('label'),field=document.createElement('input'),name=document.createElement('span'),count=document.createElement('small')
  field.type='checkbox';field.dataset.policy=g.key
  field.checked=!p.allowed.includes(g.key)||!p.known.includes(g.key)
  field.disabled=busy||g.kind==='unknown'||!owner||owner!==saved.club
  name.textContent=g.kind==='unknown'?'미확인 특수 카드':g.label
  count.textContent=(p.fresh.includes(g.key)||g.fresh?'NEW · ':'')+g.count
  field.onchange=()=>{
   if(busy||Web.clubName()!==saved.club||g.kind!=='promo')return
   const state=policy40(),allowed=new Set(state.allowed)
   if(field.checked)allowed.delete(g.key)
   else allowed.add(g.key)
   const known=[...new Set([...state.known,g.key])]
   saved.protection40={...state,allowed:known.filter(k=>allowed.has(k)),known,fresh:state.fresh.filter(k=>k!==g.key)}
   changed('promo')
   return chrome.storage.local.set({[promoKey44(saved.club,g.key)]:field.checked}).catch(()=>log('로컬 저장 실패'))
  }
  label.append(field,name,count);wrap.append(label)
 }
 if(!rows.some(g=>g.kind==='promo'||g.kind==='unknown')){
  const hint=document.createElement('small');hint.textContent='클럽을 수집하면 발견한 프로모가 여기에 표시됩니다.';wrap.append(hint)
 }
 $('names40').replaceChildren()
 for(const name of protectedNames40()){
  const button=document.createElement('button')
  button.textContent=name+' ×';button.disabled=busy
  button.onclick=()=>{if(busy)return;$('protect').value=protectedNames40().filter(n=>n!==name).join(', ');changed()}
  $('names40').append(button)
 }
}
$('criteria40').onclick=()=>{
 const panel=$('settings40')
 panel.open=true;panel.scrollIntoView({block:'start'})
}
function display(){
 protections40()
 scores43?.refresh()
 if(live)$('packs37').hidden=demo
 const pending=live&&!demo&&Web.pending()
 dbStatus();$('resume').hidden=!pending
 $('resume').disabled=busy||!pending
 $('resume').textContent='수동으로 이어서 수집'
 $('scan').textContent=pending?'처음부터 수집':hasInventory()?'전체 갱신':'클럽 수집'
 $('active').parentElement.hidden=demo;$('count').textContent=(demo?'연습':'내 클럽')+' · '+pool().length+'장'+(!demo&&pending12().length?' (보류 제외)':'')
 $('age').textContent=demo?'기존 8개 조합의 예시 카드 · 실제 계정과 분리':saved.date?'최종 반영 '+saved.date:'영문 웹앱에서 클럽을 수집하세요.'
 if(!demo&&saved.pool?.length){
  const a=saved.pool
  $('age').textContent+=' · 임대 '+a.filter(q=>q.loan).length+'장 · 진화 '+a.filter(q=>q.evo).length+'장 보호 (진행 '+a.filter(q=>q.evo==='progress').length+', 완료 '+a.filter(q=>q.evo==='completed').length+')'
 }
 const issue=demo?'':inventoryIssue()
 $('arrivals35').hidden=demo||!hasInventory()||!!pending||!!issue
 $('arrivals35').disabled=busy
 // The progress line already contains the latest scan on this tab. Keep
 // sync warnings visible, and restore the saved summary after a reload.
 const summary=saved.change||'',progress=$('progress').textContent
 const repeated=progress&&(progress===summary||progress===language31.translate(summary))
 $('syncStatus').textContent=demo?'':issue?issue+' · 전체 갱신을 눌러 명단을 확인하세요.':pending12().length?'미확정 카드는 조합에서 제외 · 실제 결과를 확인하세요.':!hasInventory()?'조합을 찾을 때 클럽을 자동 수집합니다.':repeated?'':summary
 show12()
 $('history12').hidden=demo||!saved.log12?.length||saved.club!==Web.clubName()
 $('historyRows12').textContent=(saved.log12||[]).map(x=>x.at+' · '+x.text+'\n'+x.names.join(', ')).join('\n\n')
 for(let id of ['scan','clear','quotes'])$(id).disabled=demo||busy
 const d=sets[index()]
 $('marketBox27').hidden=demo; $('platform27').disabled=busy||demo; $('shelf25').hidden=!live||demo
 $('batch30').hidden=!live||demo
 $('login30').disabled=busy||!$('login30').dataset.ready
 $('n30').disabled=busy||$('times30').value==='until'
 const current=!!(d.dynamic&&previousScreen&&d.fingerprint===previousScreen)
 $('actions40').hidden=!current
 const holder=$(current?'solveBar40':'limits40')
 if($('maxOvr40').parentElement!==holder)holder.prepend($('maxOvr40'))
 $('title40').textContent=current?d.name:'SBC를 열면 자동으로 읽습니다.'
 $('repeat40').hidden=!!d.score||!!d.errors?.length||!!needsClub(d)
 position40()
 $('solve').textContent=d.score?'점수형 · 직접 진행':'조합 찾기'
 displayClubs(d)
 $('solve').disabled=busy||!!d.score||!!needsClub(d)
 $('place').textContent='빈칸에 배치 / 이어서 배치'
 $('rule').textContent=d.dynamic?[d.rule,needsClub(d)?clubPrompt:d.errors.length?'미지원 · '+d.errors.join(' / '):d.score?'점수 '+d.score:(d.ratingMax!=null?'개별 OVR도 '+d.ratingMax+' 이하로 제한 · ':'')+d.pos.length+'명 · '+(d.free?'포지션 자유':d.pos.join(' '))].join(' | '):d.rule+' · 조직력 '+d.chem+'+'+(d.rating?' · 평점 '+d.rating+'+':'')+(d.min===65?' · 실버 이상':'')
 $('place').disabled=demo||busy||!plan||!!plan.buy
}
function row(q,pos,container){
 const r=document.createElement('div');r.className='result'+(q.buy?' buy':'')
 for(const [tag,v] of [['b',pos],['strong',q.a+(q.special?' · '+Protection.describe(q).label:q.totw?' · TOTW':q.rare?' · Rare':'')],['span',q.r+' · '+(q.points?q.points.toLocaleString()+'점':q.buy?(q.quote==='seen'?'조회 ':q.quote==='manual'?'입력 ':'추정 ')+q.price+' C':q.active?'활성 보호':q.u?'거래 불가':'거래 가능')],['button','보호']]){
 const e=document.createElement(tag);e.textContent=v
 if(tag==='button')e.onclick=()=>{if(busy)return;$('protect').value=[...new Set([...protectedNames40(),q.a])].join(', ');changed()}
 r.append(e)}
 const labels=SBCDirectory.labels(q)
 r.title=(q.at?'조회 '+new Date(q.at).toLocaleString()+' · ':'')+'국가 / 리그 / 클럽 '+[q.n,q.l,q.c].map((id,j)=>labels[j]?labels[j]+' ('+id+')':id).join(' / ');$(container).append(r)
}
function search(){
 $('found').replaceChildren()
 const match=SBCDirectory.playerFilter($('filter').value)
 for(const q of pool().filter(q=>!q.loan&&!q.evo&&match(q)).slice(0,20))row(q,q.pos?.[0]||'–','found')
}
function opts(){
 const catalog=$('extra').value.split(/\n/).filter(x=>x.trim()).map(x=>{
 const [a,r,n,l,c,pos,price]=x.split(',').map(y=>y.trim())
 if(!a||![r,n,l,c,price].every(v=>/^\d+$/.test(v))||!pos||+price<=0)throw Error('추가 후보 형식을 확인하세요.')
 return {a,r:+r,n,l,c,pos:pos.toUpperCase().split('/'),price:+price,u:true}
 })
 const max=+$('cap').value,prices=['bp','sp','gp'].map(id=>+$(id).value)
 if(!Number.isInteger(max)||max<45||max>99||prices.some(v=>v<=0))throw Error('OVR 45~99 및 양수 단가를 입력하세요.')
 return {reserve:demo?0:5,max,prices,catalog,totw:$('totw').checked,market:$('market').checked,trade:$('trade').checked,protect:$('protect').value}
}
// Keep frequent edits separate from the inventory. Older installations saved
// all fields (even the original default cap) in the roster record.
const fieldKey41='studio.fields41',capKey43='studio.cap43'
// Single-field writes also avoid saving half-entered numbers or a stale
// checkbox in another tab. Keep the two older formats as read-only fallbacks.
const flags44=['trade','market','totw','active','icons40','heroes40','verify27']
const fieldIds44=[...flags44,'bp','sp','gp','extra','protect','platform27','times30','n30']
const prefKey44=id=>'studio.pref44.'+id
function validField44(id,v){
 if(flags44.includes(id))return typeof v==='boolean'?v:undefined
 if(id==='times30')return ['count','until'].includes(v)?v:undefined
 if(id==='platform27')return ['pc','console'].includes(v)?v:undefined
 if(id==='extra'||id==='protect')return typeof v==='string'?v:undefined
 if(['bp','sp','gp','n30'].includes(id)&&(typeof v==='string'||typeof v==='number')&&Number.isSafeInteger(+v)&&+v>0)return String(+v)
}
async function readFields41(){
 if(!live)return null
 const prefs=await chrome.storage.local.get([fieldKey41,...fieldIds44.map(prefKey44)])
 const fields={...prefs[fieldKey41]}
 for(const id of fieldIds44){
  const value=validField44(id,prefs[prefKey44(id)])
  if(value!==undefined)fields[id]=value
 }
 return fields
}
function validCap43(v){
 if(typeof v!=='string'&&typeof v!=='number')return null
 const n=Number(v)
 return Number.isInteger(n)&&n>=45&&n<=99?String(n):null
}
const readCap43=async()=>live?validCap43((await chrome.storage.local.get(capKey43))[capKey43]):null
let [fields41,cap43]=await Promise.all([readFields41(),readCap43()])
const controls41=[...root.querySelectorAll('input:not(#filter):not(#login30):not(#n30):not([data-pack]):not([data-policy]),textarea')].filter(e=>e.id)
function remember44(id){
 if(!live||demo)return
 const field=$(id),v=validField44(id,flags44.includes(id)?field.checked:field.value)
 if(v===undefined)return
 fields41[id]=v
 return chrome.storage.local.set({[prefKey44(id)]:v}).catch(()=>log('로컬 저장 실패'))
}
function changed(event){
 const field=event?.target
 invalidate()
 if(!field||field.id==='active')display()
 else if(sets[index()].clubChoices?.length)displayClubs(sets[index()])
 // Off the squad screen the cap sits BELOW this message. Replacing a
 // multi-line status here moves the spinner away from the pointer.
 if(!live||previousScreen&&!$('solve').disabled)log('조건을 반영하려면 조합 찾기를 누르세요.')
 if(demo)return
 if(event==='promo')return
 // Only explicit, valid OVR edits change this key. A second tab toggling
 // a checkbox must not restore its own older limit.
 if(field?.id==='cap'){
  const value=validCap43(field.value)
  if(value===null)return
  cap43=value
  chrome.storage.local.set({[capKey43]:value}).catch(()=>log('로컬 저장 실패'))
  return
 }
 return remember44(field?.id??'protect')
}
function initialCap41(){
 return cap43??validCap43(fields41?.cap)??validCap43(saved.fields?.cap)??$('cap').defaultValue
}
function loadFields(){
 const pref=id=>demo?undefined:validField44(id,fields41?.[id])??validField44(id,saved.fields?.[id])
 for(const e of controls41){
  const v=demo?undefined:e.id==='cap'?initialCap41():pref(e.id)
  if(e.type==='checkbox')e.checked=v??e.defaultChecked
  else e.value=v??e.defaultValue
  e.oninput=changed
 }
 $('times30').value=pref('times30')??'count'
 $('n30').value=pref('n30')??'3'
 $('n30').disabled=busy||$('times30').value==='until'
 $('platform27').value=pref('platform27')??validField44('platform27',saved.platform27)??'pc'
}
async function task(fn){
 if(busy)return
 busy=true;stop=false;if(live)Web.start()
 const locks=[...root.querySelectorAll('button:not(#stop):not(#halt13):not(#hide):not(#chip),input,textarea,select')].filter(e=>!e.disabled)
 locks.forEach(e=>e.disabled=true);$('stop').disabled=false
 try{await fn()}catch(e){log(e.message)}finally{mini?.end();scanning=false;busy=false;locks.forEach(e=>e.disabled=false);$('stop').disabled=true;display()}
}
const liveIndex=sets.length
let previousScreen='',candidateScreen='',screenOption=null
function recognize(force=false,d=Web.detect()){
 if(!live||demo)return
 if(!d){
  const last=previousScreen
  previousScreen='';candidateScreen=''
  if(last){
   $('actions40').hidden=true
   $('limits40').prepend($('maxOvr40'))
   $('title40').textContent='SBC를 열면 자동으로 읽습니다.'
   if(!plan)log('')
   position40()
  }
  if(force)throw Error('선수 배치 칸과 조건이 보이는 SBC 세부 화면을 여세요.')
  return
 }
 if(!force&&candidateScreen!==d.fingerprint){candidateScreen=d.fingerprint;return}
 if(!force&&previousScreen===d.fingerprint)return
 previousScreen=candidateScreen=d.fingerprint
 const same=sets[liveIndex]?.fingerprint===d.fingerprint&&index()===liveIndex
 if(!same){
  invalidate()
  $('main').scrollTop=0
 }
 sets[liveIndex]=d
 if(!screenOption){
  screenOption=new Option('',String(liveIndex))
  $('pick').prepend(screenOption)
 }
 screenOption.disabled=false
 screenOption.textContent='현재 화면 · '+d.name
 $('pick').value=String(liveIndex)
 display()
 if(needsClub(d))log(clubPrompt)
 else if(d.errors.length)log('자동 계산 불가 · '+d.errors.join(' / '))
 else if(d.score)log('점수형 SBC는 EA에서 직접 진행하세요. 일반 카드만 사용하고 등급별 5장을 남겨 주세요.')
 else if(d.min>Number($('cap').value))log('최소 OVR '+d.min+' · OVR 상한을 확인하세요.')
 else if(!same||!plan)log('')
}

for(let g of groups){let group=document.createElement('optgroup');group.label=g
 sets.forEach((d,i)=>{if(d.group===g)group.append(new Option(d.name,String(i)))})
 $('pick').append(group)}
if(!live)$('active').parentElement.hidden=true;$('pick').value='7';$('pick').onchange=changed
$('hide').onclick=()=>{$('main').hidden=true;$('chip').hidden=false}
$('chip').onclick=()=>{$('main').hidden=false;$('chip').hidden=true}
if(live)chrome.runtime.onMessage.addListener(m=>{if(m.toggle){if(mini?.active())mini.toggle();else $($('main').hidden?'chip':'hide').click()}})
$('halt13').onclick=$('stop').onclick=()=>{stop=true;if(live)Web.stop();$('halt13').disabled=true;log(scanning?'수집 중지 요청 · 기존 명단 유지':'중지 요청됨')}
$('filter').oninput=search
$('clear').onclick=async()=>{
 if(busy||!ask31('로컬에 저장된 선수 목록만 삭제할까요?'))return
 Web.discard();revision++
 for(const k of ['pool','scanHistory','date','delta','auditedAt','changes','change','dirty','moves12','log12'])delete saved[k]
 receipt=pointTicket41=pointBase41=review14=null;transfers12=[]
 $('progress').textContent=$('pointStatus41').textContent=''
 try{await Promise.all([save(),scores43?.clear(saved.club)]);log('로컬 목록 삭제 완료')}
 catch{log('로컬 저장 실패')}
 invalidate();display();search()
}

let revision=0,receipt=null,lastSection='',syncing=false
let review14=null,pointBase41=null,pointTicket41=null,reviewSeq43=0
function pointPicker41(){
 const picker=PackPoints.manualPicker()
 if(picker?.clean&&picker.club===saved.club&&Number.isSafeInteger(picker.current)&&
    picker.current>=0&&Number.isSafeInteger(picker.target)&&picker.target>picker.current)pointBase41=picker
 return picker
}
function startReview41(){
 const p=pointPicker41()
 const base=pointBase41
 if(!p?.total||p.club!==saved.club){review14=null;return}
 const same=base?.name===p.name&&base.club===p.club&&base.target===p.target
 review14={...p,before:same?base.current:null,time:Date.now(),sequence:++reviewSeq43}
}
function pointSnapshot41(name,dialog){
 const p=review14,view=PackPoints.manualReview()
 if(!p||p.name!==name||p.club!==saved.club||Date.now()-p.time>300000)return null
 const count=dialog?Number(dialog[1].replaceAll(',','')):view?.count
 if(!count||count!==p.total||view&&view.count!==count)return null
 const points=dialog?Number(dialog[2].replaceAll(',','')):view?.points
 const exact=Number.isSafeInteger(points)&&points>0&&(!view?.points||view.points===points)&&Number.isSafeInteger(p.before)
 const wanted=exact?Math.min(p.target,p.before+points):null
 return {...p,points,wanted,rewardOpen:PackPoints.rewardOpen43(),
  storageOnly:p.storageCount===count&&!p.clubCount,time:Date.now()}
}
function watchPoints41(p,move=null,provisional=false){
 pointBase41=null
 pointTicket41={...p,move,provisional}
 $('pointStatus41').textContent=p.name+' · '+(p.storageOnly?'SBC Storage':'Club')+' · '+p.total+'장 결과 확인 중'
}
function observePoint43(snap){
 // Score submissions have their own evidence. Never pass their Claim Rewards
 // through the generic squad receipt, even when the source is ambiguous.
 receipt=null
 const {point:p,name,keys,provisional}=snap
 const prior=pointTicket41
 const same=!provisional&&prior?.provisional&&prior.name===name&&prior.club===saved.club&&prior.sequence===snap.sequence
 const cards=p&&p.clubCount===p.total&&keys.length===p.total&&new Set(keys).size===keys.length?
  saved.pool.filter(q=>keys.includes(Web.cardKey(q))):[]
 const exact=!!p&&cards.length===p.total
 if(same){
  pointTicket41=null
  $('pointStatus41').textContent=''
  if(prior.move&&(!exact||!prior.move.keys.every(k=>keys.includes(k)))){
   // A changed review cannot identify the submitted players. Never replace
   // their old hold with different players and then debit those automatically.
   settle12(prior.move,false)
   queue12('sbc',name,[])
   return
  }
 }
 if(p?.storageOnly){watchPoints41(p,null,provisional);return}
 if(!exact){
  if(!provisional)queue12('sbc',name,[])
  // The secondary dialog is optional. Preserve the review's score evidence
  // without guessing club identities or creating a hold on cancellation.
  else if(p?.clubCount>0)watchPoints41({...p,unidentified:true},null,true)
  return
 }
 const move=queue12('sbc',name,cards)
 watchPoints41(p,move,provisional)
}
function checkPoints41(finalOnly=false){
 const t=pointTicket41
 if(!t)return
 const club=Web.clubName()
 if(club&&t.club!==club||t.move&&!pending12().includes(t.move)){
  pointTicket41=null;$('pointStatus41').textContent='';return
 }
 const now=Date.now()
 if(now-t.time>30000&&!(t.provisional&&now-t.time<=300000&&review14?.sequence===t.sequence&&PackPoints.manualReview())){
  pointTicket41=null
  $('pointStatus41').textContent=t.storageOnly?'스토리지 제출 점수 미확인 · 클럽 명단 유지':''
  return
 }
 if(!club)return
 if(!PackPoints.manualFinal43(t)){
  if(finalOnly)return
  if(!PackPoints.manualResult(t)){delete t.since;return}
  t.since??=now
  if(now-t.since<480)return
 }
 pointTicket41=null
 review14=null
 if(t.unidentified){
  // The submission is confirmed, but a mixed or ambiguous review cannot
  // prove which cards left the club. Block reuse until reconciliation.
  settle12(queue12('sbc',t.name,[]),true)
  $('pointStatus41').textContent=''
  return
 }
 if(t.move){
  settle12(t.move,true)
  if(pending12().includes(t.move)){$('pointStatus41').textContent='';return}
 }
 if(t.wanted<t.target)pointBase41={name:t.name,club:t.club,target:t.target,current:t.wanted}
 $('pointStatus41').textContent=t.name+' · '+(t.storageOnly?'SBC Storage':'Club')+' · '+t.total+'장 제출 확인 · '+t.wanted.toLocaleString()+' / '+t.target.toLocaleString()
}

const pending12=()=>saved.moves12||[]
function usable12(){
 const all=saved.pool||[]
 if(!pending12().length)return all
 const held=new Set(pending12().filter(m=>m.kind!=='add').flatMap(m=>m.keys))
 return all.filter(q=>!held.has(Web.cardKey(q)))
}
function show12(){
 const list=$('pending12')
 list.replaceChildren()
 if(demo||saved.club!==Web.clubName())return
 for(const m of pending12()){
  const box=document.createElement('details'),head=document.createElement('summary'),body=document.createElement('small')
  head.textContent=m.name+' · '+m.keys.length+'장 '+(m.kind==='add'?'입고 대기':'사용 보류')
  body.textContent=m.cards.map(q=>q.a+' '+q.r).join(', ')||'선수 식별 실패 · 전체 갱신 필요'
  box.append(head,body)
  for(const [ok,label] of [[true,m.kind==='add'?'입고 완료':m.kind==='sbc'?'제출 완료':'이동 완료'],[false,'취소·실패']]){
   if(ok&&!m.keys.length)continue
   const b=document.createElement('button')
   b.textContent=label;b.disabled=busy
   b.onclick=()=>{if(!busy&&ask31('실제 결과가 '+label+'인가요? 로컬 명단만 수정됩니다.'))settle12(m,ok)}
   box.append(b)
  }
  list.append(box)
 }
}
function persist12(expected=false){
 revision++;Web.discard()
 if(!demo){
  if(busy&&!expected){stop=true;Web.stop()}
  invalidate();search()
  $('results25')?.replaceChildren?.()
  const status=$('status25')
  if(status)status.textContent='선수 변동 · 추천을 다시 계산하세요.'
  $('progress').textContent=saved.change||saved.dirty||''
  display()
 }
 Promise.resolve(save()).catch(()=>{saved.dirty='로컬 저장 실패';if(!demo)display()})
}
function dirty(reason){
 saved.dirty=reason;saved.change=reason
 persist12()
}
function queue12(kind,name,cards){
 const keys=cards.map(Web.cardKey)
 const prior=pending12().find(v=>v.kind===kind&&v.name===name&&keys.length===v.keys.length&&keys.every(k=>v.keys.includes(k)))
 if(prior)return prior
 const m={kind,name,club:saved.club,keys,cards,time:Date.now()}
 saved.moves12=[...pending12(),m]
 saved.change=name+' · '+keys.length+'장 결과 확인 중'
 persist12()
 return m
}
let transfers12=[]
function settle12(m,ok,expected=false){
 if(!m||!saved.pool||!pending12().includes(m)||!m.club||saved.club!==m.club||Web.clubName()!==m.club)return
 if(receipt===m)receipt=null
 transfers12=transfers12.filter(t=>t.m!==m)
 // Keep an unknown move blocking only while the move itself is pending.
 // Do not leave a global flag behind after a cancellation or reconciliation.
 if(ok&&!m.keys.length){
  m.unidentified=true
  saved.change=unidentified43
  persist12()
  return
 }
 let change=m.name+' · 취소 또는 실패 · 명단 유지'
 if(ok){
  const items=new Map(saved.pool.map(q=>[Web.cardKey(q),q]))
  if(items.size!==saved.pool.length||new Set(m.keys).size!==m.keys.length||m.cards.some((q,i)=>Web.cardKey(q)!==m.keys[i])){dirty('카드 식별 충돌');return}
  const add=m.kind==='add'
  for(const [i,k] of m.keys.entries()){
   // Manual confirmation after a scan may include cards already absent.
   if(m.rescanned&&m.kind==='sbc'&&!items.has(k))continue
   if(items.has(k)===add){dirty('중복 이동 기록 확인 필요');return}
   if(add)items.set(k,m.cards[i]);else items.delete(k)
  }
  saved.pool=[...items.values()].sort((a,b)=>a.r-b.r)
  saved.date=new Date().toLocaleString(language31.locale())
  change=(add?'클럽 입고':m.kind==='sbc'?'SBC 제출':'클럽 이동')+' · '+(add?'추가 ':'제외 ')+m.keys.length+'장 · 현재 '+items.size+'장'
  saved.log12=[{text:change,at:saved.date,names:m.cards.map(q=>q.a+' '+q.r)},...(saved.log12||[])].slice(0,10)
 }
 saved.moves12=pending12().filter(v=>v!==m)
 if(!ok&&!m.keys.length&&saved.dirty===unidentified43&&!saved.moves12.some(v=>!v.keys.length))saved.dirty=''
 saved.change=change
 persist12(expected)
}
const submitLabel=/^(?:submit(?: squad| challenge| sbc)?|exchange players)[!.]?$/i
const claim12=/^claim(?: all)? rewards?[!.]?$/i
function evidence12(m){
 const lines=document.body.innerText.split(/\n/).map(x=>x.trim().toLowerCase()).filter(Boolean)
 const name=m.name.toLowerCase()
 const named=lines.some((x,i)=>{
  if(x!==name)return false
  const tail=lines.slice(i+1,i+65),end=tail.findIndex(y=>claim12.test(y))
  return end>=0&&(end<14||!tail.slice(0,end).some(y=>/^(?:home|settings|challenge list|complete|completed|start challenge|in progress|go to challenge)$/.test(y)))
 })
 const done=lines.some((x,i)=>x===name&&/^completed?[!.]?$/.test(lines[i+1]))
 const specific=lines.some(x=>x===name+' completed'||x===name+' complete'||/^(?:squad building challenge|challenge|sbc)(?: successfully)? (?:completed?|submitted)[!.]?$/.test(x)||/^congratulations[,! ]+you(?:'ve| have) (?:successfully )?completed (?:the |this |a )?(?:challenge|sbc|group|set)\b/.test(x))
 return {named,success:specific||named&&done||named&&lines.some(x=>/^(?:group|set) completed?[!.]?$/.test(x)),
 failed:lines.some(x=>/^(?:failed to submit|submission failed|there was (?:an error|a problem) submitting|challenge submission failed|unable to submit)/.test(x))}
}
function verifyReceipt(claim=false){
 const m=receipt
 if(!m||!saved.pool||syncing||m.club!==Web.clubName())return
 if(/^(?:Club|Home|Store|Unassigned|Packs|Transfer List|Transfer Targets|My Club Players)$/i.test(Web.title())){receipt=null;return}
 if(Date.now()-m.time>90000){receipt=null;return}
 const e=evidence12(m)
 if(e.failed&&!m.failed&&(Web.title()===m.name||Web.isSquad12?.())){settle12(m,false);return}
 if(!e.success)m.old=false
 if(!e.named)m.previousClaim=false
 if(!m.old&&(e.success||claim&&e.named&&!m.previousClaim)){settle12(m,true);return}
}
function checkTransfers12(){
 if(!transfers12.length||syncing)return
 for(const t of [...transfers12]){
  if(Web.clubName()!==t.m.club||Date.now()-t.m.time>60000){transfers12=transfers12.filter(x=>x!==t);continue}
  const state=Web.moved12(t)
  if(state==='failed'){settle12(t.m,false);continue}
  if(!state){t.hits=0;continue}
  if(!t.hits)t.since=Date.now()
  if(++t.hits>=2&&Date.now()-t.since>=250)settle12(t.m,true)
 }
}
function observeAction(label,snap,button){
 if(!saved.pool||syncing||!saved.club||saved.club!==Web.clubName())return
 if(snap?.manual){observePoint43(snap);return}
 if(submitLabel.test(label)){
  const keys=snap?.keys||Web.submittedKeys(saved.pool)
  const name=snap?.name||Web.title()||'SBC'
  if(receipt&&/^exchange/i.test(label)&&receipt.name===name&&receipt.club===saved.club&&Date.now()-receipt.time<90000)return
  if(!keys.length&&!snap?.sbc&&!Web.isSquad12?.())return
  if(!keys.length&&receipt?.keys.length&&receipt.name===name&&Date.now()-receipt.time<2500)return
  const cards=saved.pool.filter(q=>keys.includes(Web.cardKey(q)))
  const m=queue12('sbc',name,cards.length===keys.length?cards:[])
  const e=snap?.evidence||evidence12(m)
  m.time=Date.now();m.old=e.success;m.previousClaim=e.named;m.failed=e.failed
  receipt=m
  verifyReceipt()
  return
 }
 if(claim12.test(label)){
  if(pointTicket41){checkPoints41(true);return}
  if(receipt&&snap?.claim&&!receipt.previousClaim&&!receipt.old&&Date.now()-receipt.time<90000)settle12(receipt,true)
  else verifyReceipt(true)
  return
 }
 if(/^(?:cancel|no|cancel submission)$/i.test(label)){
  if(pointTicket41?.provisional&&Web.title()===pointTicket41.name){
   const t=pointTicket41
   if(t.move)settle12(t.move,false)
   if(Number.isSafeInteger(t.before))pointBase41={name:t.name,club:t.club,target:t.target,current:t.before}
   pointTicket41=null;$('pointStatus41').textContent='';return
  }
  if(receipt&&(Web.title()===receipt.name||Web.isSquad12?.()))settle12(receipt,false)
  else if(transfers12.length&&transfers12.at(-1).screen===Web.title())settle12(transfers12.at(-1).m,false)
  return
 }
 if(/^(?:start evolution|claim evolution|complete evolution|change active squad|send to active squad|swap player|quick sell recovery)/i.test(label)){
  dirty('진화·활성 선수 확인 필요');return
 }
 const event=snap?.event||Web.transferRows(label,button)
 if(event?.kind==='add'||event?.ignore)for(const t of transfers12)t.latest=false
 if(!event||event.ignore)return
 if(event.unknown){
  if(event.kind==='add'){
   // Incoming cards have never been available to the solver. Omitting an
   // unreadable pack cannot make the existing inventory unsafe.
   saved.change='미확인 입고 제외 · 누락된 선수는 최근 입고 반영으로 확인하세요.'
   persist12()
  }else dirty('클럽에서 나간 카드 확인 필요')
  return
 }
 const old=new Map(saved.pool.map(q=>[Web.cardKey(q),q]))
 const selected=new Map()
 for(const q of event.cards){
  const k=Web.cardKey(q)
  if(event.kind==='add'){
   if(old.has(k)){
    if(pending12().some(m=>m.kind!=='add'&&m.keys.includes(k)))dirty('제출 대기 카드 재입고 · 명단 확인 필요')
    continue
   }
   const active=saved.pool.some(v=>v.active&&v.r===q.r&&v.c===q.c&&v.n===q.n&&v.l===q.l)
   selected.set(k,{...q,active})
  }else if(old.has(k))selected.set(k,old.get(k))
 }
 if(!selected.size)return
 const m=queue12(event.kind,event.kind==='add'?'클럽 입고':'클럽 이동',[...selected.values()])
 transfers12=transfers12.filter(t=>t.m!==m)
 m.time=Date.now()
 transfers12.push({m,screen:event.screen||Web.title(),hits:0,latest:true,oldReceipt:event.oldReceipt})
}
// When a user opens Player Bio between scans, learn only from a stable,
// unambiguous, already owned card. This observer never navigates.
let bioCandidate40=null,bioSaving40=false
async function observeBio40(section){
 if(section!=='My Club Players'||busy||bioSaving40||!saved.club||Web.clubName()!==saved.club||!hasInventory()||
    !document.querySelector('.ut-player-bio-view')){
  bioCandidate40=null;return
 }
 let b
 try{b=Web.bio(saved.pool)}catch{bioCandidate40=null;return}
 const {q,edition,fp,label,points}=b
 if(!q.special||!edition||edition.kind==='unknown'||q.loan||q.evo||q.incomplete||
   q.bioLabel===label&&q.bioScore===points&&q.edition?.key===edition.key)return
 if(!bioCandidate40||bioCandidate40.q!==q||bioCandidate40.label!==label||bioCandidate40.fp!==fp){
  bioCandidate40=b;return
 }
 bioSaving40=true
 try{
  const check=await readStudio()
  if(busy||syncing||saved.club!==Web.clubName()||!saved.pool.includes(q)||
     canonical41(check)!==canonical41(saved))return
  let confirm
  try{confirm=Web.bio(saved.pool)}catch{return}
  if(confirm.q!==q||confirm.label!==label||confirm.fp!==fp)return
  const next={...saved,pool:saved.pool.map(v=>v!==q?v:{...q,edition,bioLabel:label,bioFingerprint:fp,
    bioScore:points||0,totw:edition.kind==='totw'})}
  inventory40(next)
  saved=next;revision++;invalidate();display();search()
  log(q.a+' '+q.r+' · '+label+(points?' · '+points.toLocaleString()+'점':''))
  await save()
 }finally{bioSaving40=false}
}
function watchClub(){
 let pressed=null
 const captureAction=e=>{
  if(!e.isTrusted||e.target===host||syncing||!saved.pool||saved.club!==Web.clubName())return
  const el=e.target.closest?.('button,[role="button"],a,.ut-tile')||e.target
  if(!el||el.disabled||el.classList?.contains('disabled'))return
  const label=(el.innerText||el.getAttribute?.('aria-label')||'').replace(/[\uE000-\uF8FF]/g,'').trim().split('\n')[0].trim()
  if(e.type==='pointerdown'){
   pressed=null
   if(e.button!==0)return
   const name=Web.title()||''
   if(/^Review Selection\b/i.test(label))startReview41()
   else if(!review14&&el.closest?.('.ut-one-click-sbc-work-area-item-view'))pointPicker41()
   const dialog=/^confirm$/i.test(label)&&document.body.innerText.match(/permanently submit ([\d,]+) Players? for ([\d,]+) Score\b/i)
   if(dialog||/^Confirm Submission$/i.test(label)&&(review14?.name===name||PackPoints.manualReview())){
    // Save club identities before navigation, including the configuration
    // where EA skips the secondary confirmation. Recheck at Confirm.
    const point=pointSnapshot41(name,dialog)
    const sequence=review14?.sequence
    let keys=point?.total&&point.clubCount===point.total?Web.manualScore(saved.pool,point.total):[]
    const prior=pointTicket41
    // Some dialogs cover the entire review. Only reuse the same review's
    // keys if its counts and score still match. An ambiguous row returns []
    // instead of null and must stay unresolved.
    if(dialog&&keys===null&&prior?.provisional&&prior.move&&prior.sequence===sequence&&
       prior.name===name&&prior.club===saved.club&&prior.total===point.total&&
       prior.wanted&&prior.wanted===point.wanted&&prior.points===point.points)keys=prior.move.keys
    if(dialog)review14=null
    pressed={el,label,name,keys:keys||[],manual:true,point,provisional:!dialog,sequence}
   }
   else if(submitLabel.test(label))pressed={el,label,name,keys:Web.submittedKeys(saved.pool),sbc:Web.isSquad12?.(),evidence:evidence12({name})}
   else if(claim12.test(label)){
    if(pointTicket41)checkPoints41(true)
    pressed={el,label,claim:receipt&&evidence12(receipt).named}
   }
   else pressed={el,label,event:Web.transferRows(label,el)}
   return
  }
  const snap=pressed?.el===el&&pressed.label===label?pressed:null
  pressed=null
  observeAction(label,snap,el)
 }
 document.addEventListener('pointerdown',captureAction,true)
 document.addEventListener('click',captureAction,true)
 const tick=()=>{
  if(syncing||!chrome.runtime?.id||!saved.pool)return
  const owner=Web.clubName()
  if(!owner){checkPoints41();return}
  if(saved.club!==owner){
   pointBase41=pointTicket41=review14=null;$('pointStatus41').textContent='';return
  }
  verifyReceipt();checkTransfers12()
  if(!busy){
   checkPoints41()
   if(document.querySelector('.ut-one-click-sbc-header-view--score-value')){
    const p=pointPicker41()
    if(p?.clean)review14=null
   }else if(!pointTicket41&&!document.querySelector('.ut-one-click-sbc-review-view'))pointBase41=review14=null
  }
  const section=Web.title()||''
  observeBio40(section).catch(e=>log(e.message))
  if(section!==lastSection){
   if(!busy&&!demo&&pending12().length)display()
   lastSection=section
   if(/^(?:active squad|evolutions)/i.test(section)&&!busy&&!saved.dirty)dirty('보호 선수 확인 필요')
  }
 }
 if(typeof MutationObserver!=='undefined')new MutationObserver(()=>{
  if(syncing)return
  if(pointTicket41&&pointTicket41.wanted===pointTicket41.target&&!busy&&document.querySelector('.game-rewards-view'))checkPoints41(true)
  if(receipt)verifyReceipt()
 }).observe(document.body,{childList:true,subtree:true,characterData:true})
 setInterval(tick,350)
}


async function refreshClub(resume=false,reason='수동 수집'){
 scanning=true;syncing=true;invalidate();receipt=null
 $('halt13').hidden=false;$('halt13').disabled=false
 const old=saved.pool||[]
 try{
  log(resume?'중단 지점 확인 중':'클럽 최신 목록 확인 중')
  let detail='',report=null
  const history=Array.isArray(saved.scanHistory)&&saved.club===Web.clubName()?saved.scanHistory.slice(-5):[]
  const a=await Web.scan(msg=>{if(msg.startsWith('수집 결과'))detail=msg;log(msg)},$('active').checked,resume,history,r=>{report=r},saved.club===Web.clubName()?old:[])
  if(stop)throw Error('갱신 중지')
  const club=Web.clubName()
  if(!club||report?.club!==club)throw Error('클럽 변경 감지')
  if(club===saved.club){
   // Special editions are checked by Bio40. Never revive a stale TOTW flag.
   const metadata=new Map(old.filter(q=>!q.special&&q.rare!=null).map(q=>[Web.cardKey(q),q]))
   for(const q of a){
    const v=metadata.get(Web.cardKey(q))
    if(v&&!q.special&&v.u===q.u&&q.rare==null)q.rare=v.rare
   }
  }
  const before=new Set(old.map(Web.cardKey)),after=new Set(a.map(Web.cardKey))
  const added=a.filter(q=>!before.has(Web.cardKey(q))).length
  const removed=old.filter(q=>!after.has(Web.cardKey(q))).length
  const change=detail+' · 추가 '+added+'장 · 제외 '+removed+'장 · '+reason
  // Seeing a card (or missing it) cannot confirm a pending SBC submission.
  const moves12=pending12().filter(m=>m.club===club&&m.kind==='sbc'&&m.keys.length).map(m=>({...m,rescanned:true}))
  const next={...saved,moves12,log12:saved.club===club?saved.log12:[],scanHistory:[...history,report].slice(-5),recentSubmit:null,club,pool:a,dirty:'',change,inventoryVersion:4,hasActiveScan:$('active').checked,date:new Date().toLocaleString(language31.locale())}
  let previous=policy40()
  if(club!==saved.club){
   // Keep legacy choices even when replacing the one cached club roster.
   if(saved.club&&previous.known.length)await chrome.storage.local.set({[archiveKey44(saved.club)]:previous})
   const key=archiveKey44(club),archive=(await chrome.storage.local.get(key))[key]
   if(archive?.club===club&&Array.isArray(archive.known)&&Array.isArray(archive.allowed))previous=archive
  }
  inventory40(next,previous)
  await restorePromos44(next)
  if(stop||club!==Web.clubName())throw Error('갱신 중지')
  delete next.delta;delete next.auditedAt;delete next.changes
  await chrome.storage.local.set({studio:next})
  saved=next;transfers12=[];revision++
  if(typeof learn27==='function')await learn27(a).catch(e=>$('db27').textContent=e.message)
  search()
  // Keep a single copy in the club section, below the card count.
  mini?.note(change);$('note').textContent='';$('progress').textContent=change
 }catch(e){
  if(stop){
   const message='수집 중지 · 기존 명단 유지'+(Web.pending()?' · 현재 탭에서 이어서 수집 가능':'')
   $('progress').textContent=message
   throw Error(message)
  }
  log(e.message)
  throw e
 }finally{$('halt13').hidden=true;syncing=false;scanning=false}
}
async function ensureInventory(i){
 verifyReceipt();checkTransfers12()
 const account=Web.clubName()
 if(!account)throw Error('로그인한 클럽을 확인할 수 없습니다.')
 if(saved.club===account&&pending12().some(m=>!m.keys.length))throw Error('제출 선수 미식별 · 취소 여부 확인 또는 전체 갱신이 필요합니다.')
 // Count the saved inventory, including protected and held players. A shortage
 // of eligible cards must never trigger a club rebuild.
 if(hasInventory()){
  const issue=inventoryIssue()
  if(issue)throw Error(issue+' · 전체 갱신을 눌러 명단을 확인하세요.')
  return false
 }
 const restore=!!sets[i]&&Web.ready(sets[i])
 await refreshClub(false,'최초 수집')
 if(account!==saved.club||account!==Web.clubName())throw Error('클럽 변경 감지')
 if(restore&&!sets[i].dynamic)await Web.open(i)
 return true
}

const scanClub=resume=>task(()=>refreshClub(resume))

$('directory').onclick=()=>task(async()=>{
 invalidate()
 const next=db&&Object.keys(db.groups).length<db.total?structuredClone(db):{groups:{}}
 await Web.collectDirectory(next,async data=>{
  await chrome.storage.local.set({clubDirectory24:data})
  db=structuredClone(data);Solver.setDirectory(Object.keys(db.groups).length===db.total?db:null);dbStatus();previousScreen=candidateScreen=''
 },msg=>{$('progress').textContent=msg})
 search();$('progress').textContent='구단 수집 완료 · '+$('dbInfo').textContent
 log('원하는 SBC를 다시 여세요.')
})
$('scan').onclick=()=>scanClub(false)
$('resume').onclick=()=>scanClub(true)
// A single page can confirm new arrivals only. It says nothing about cards
// that are absent or about the outcome of an outgoing transfer or submission.
function mergeArrivals35(page){
 const moves=pending12()
 if(moves.some(m=>m.club!==saved.club||!m.keys.length||m.cards.length!==m.keys.length||
    m.cards.some((q,i)=>Web.cardKey(q)!==m.keys[i])))throw Error('선수 이동 보류 내역을 먼저 확인하세요.')
 const held=moves.flatMap(m=>m.cards.map(q=>({m,q})))
 const added=[],confirmed=new Set(),updates=new Map()
 for(const q of page){
  if(!q.a||!q.r||!q.n||!q.l||!q.c||!q.pos?.length||q.loan||q.evo||q.incomplete||
     typeof q.u!=='boolean'||typeof q.special!=='boolean')continue
  // A partial badge, loan or other edition may share this identity.
  const match=v=>v.a?.normalize('NFC')===q.a.normalize('NFC')&&+v.r===+q.r&&
     ['n','l','c'].every(k=>!v[k]||String(v[k])===String(q[k]))
  if(page.filter(match).length!==1)continue
  const waiting=held.filter(v=>match(v.q)),owned=saved.pool.filter(match)
  if(owned.length){
   if(owned.length===1&&!waiting.length&&q.bioLabel){
    const updated=Protection.bioUpdate(owned[0],q)
    if(updated)updates.set(owned[0],updated)
   }
   continue
  }
  if(waiting.length){
   const {m,q:v}=waiting[0]
   if(waiting.length!==1||m.kind!=='add'||Web.cardKey(v)!==Web.cardKey(q)||v.u!==q.u||
      v.special!==q.special||v.pos?.[0]!==q.pos[0]||v.incomplete||v.active&&!q.active)continue
   confirmed.add(v)
  }
  added.push(q)
 }
 const moves12=moves.flatMap(m=>{
  if(m.kind!=='add'||!m.cards.some(q=>confirmed.has(q)))return [m]
  const cards=m.cards.filter(q=>!confirmed.has(q))
  return cards.length?[{...m,cards,keys:cards.map(Web.cardKey)}]:[]
 })
 return {added,moves12,updates}
}
$('arrivals35').onclick=()=>task(async()=>{
 const club=saved.club,version=revision
 const guard=()=>{
  if(stop||version!==revision)throw Error('갱신 중지')
  if(demo||!hasInventory()||inventoryIssue()||Web.pending())throw Error('먼저 클럽을 갱신하세요.')
  if(!club||Web.clubName()!==club)throw Error('클럽 변경 감지')
 }
 guard()
 syncing=true;scanning=true;invalidate()
 try{
  const page=await Web.recentCards(club,log,$('active').checked||saved.hasActiveScan,saved.pool)
  guard()
  const {added,moves12,updates}=mergeArrivals35(page)
  const change='최근 입고 반영 · 추가 '+added.length+'장'+(updates.size?' · 특수 카드 확인 '+updates.size+'장':'')
  const hint=added.some(q=>!q.u)&&!$('trade').checked?' · 조합에 쓰려면 거래 가능 카드도 허용하세요.':''
  if(added.length||updates.size){
   const current=await readStudio()
   guard()
   if(canonical41(current)!==canonical41(saved))throw Error('다른 탭에서 명단 또는 설정이 바뀌었습니다. 웹앱을 새로고침하세요.')
   const date=new Date().toLocaleString(language31.locale())
   const log12=[{text:change,at:date,names:[...added,...updates.values()].map(q=>q.a+' '+q.r)},...(saved.log12||[])].slice(0,10)
   const next={...saved,pool:[...saved.pool.map(q=>updates.get(q)||q),...added].sort((a,b)=>a.r-b.r),moves12,date,change,log12}
   inventory40(next)
   await chrome.storage.local.set({studio:next})
   saved=next;revision++
   // A receipt for an old batch cannot settle just its remaining rows.
   transfers12=transfers12.filter(t=>moves12.includes(t.m))
   search();$('results25')?.replaceChildren?.()
   $('status25').textContent='선수 변동 · 추천을 다시 계산하세요.'
  }
  log(change+hint)
 }finally{syncing=false}
})
$('solve').onclick=()=>task(()=>calculate25())
// The unfiltered list only identifies specials. A successful filtered search
// records true or false per card. A new arrival has no classification yet.
function needsRarity(kind,mission,options){
 const cards=pool()
 const eligible=Solver.eligible(mission,options)
 const allowed=q=>(q.u||options.trade)&&eligible(q)
 if(kind==='rare'){
  return mission.rules.some(r=>{
   if(r.kind!=='rare'||r.op==='max'||!r.v)return false
   let count=0,unknown=false
   for(const q of cards){
    if(r.values&&(q.r<r.values[0]||q.r>r.values[1])||!allowed(q))continue
    if(q.rare&&++count>=r.v)return false
    if(q.rare==null)unknown=true
   }
   return unknown
  })
 }
 const need=Math.max(...mission.rules.filter(r=>r.kind==='totw'&&r.op!=='max').map(r=>r.v))
 if(cards.filter(q=>q.totw&&allowed(q)).length>=need)return false
 return cards.some(q=>q.special&&q.totw==null&&allowed({...q,totw:true}))
}
async function checkRarity(kind){
 const label=kind==='totw'?'TOTW':'Rare'
 const before=revision
 const progress=msg=>{log(msg);$('progress').textContent=msg}
 progress(label+' 필터만 확인 중')
 try{
  const updated=await Web.filteredRarity(kind,saved.pool,progress)
  if(stop||before!==revision||saved.club!==Web.clubName())throw Error('카드 이동 감지 · 다시 계산하세요.')
  saved.pool=updated;await save();search()
  progress(label+' 확인 '+updated.filter(q=>q[kind]).length+'장')
 }catch(e){progress(e.message);throw e}
}
async function calculate25(route){
 invalidate()
 if(!demo)recognize(true)
 let i=index()
 const mission=sets[i]
 if(mission.score||(!demo&&Web.detect()?.score))throw Error('점수형 SBC는 EA에서 직접 진행하세요.')
 let held=null
 if(mission.dynamic){
  if(needsClub(mission))throw Error(clubPrompt)
  if(mission.errors.length)throw Error('미지원 조건 · '+mission.errors.join(' / '))
  if(!Web.ready(mission))throw Error(mission.name+' 편집 화면에서 다시 시도하세요.')
  held=Web.capture(i)
 }
 const required=k=>mission.rules?.some(r=>r.kind===k&&r.op!=='max'&&r.v>0)
 if(required('totw')&&!$('totw').checked)throw Error('이주의 팀 필수 미션입니다. TOTW 사용 허용을 확인하세요.')
 if(!demo)await ensureInventory(i)
 if(!demo)for(const kind of ['totw','rare']){
  if(!required(kind))continue
  if(needsRarity(kind,mission,opts()))await checkRarity(kind)
  if(!$('market').checked&&!pool().some(q=>q[kind]))throw Error('일치하는 '+kind+' 카드가 없습니다.')
 }
 if(stop||(!demo&&saved.dirty))throw Error('갱신이 완료되지 않았습니다. 다시 시도하세요.')
 if(route){
  if(route.club!==Web.clubName())throw Error('클럽 변경 감지')
  if(!Web.ready(mission))await Web.visit(route)
  if(Web.detect()?.fingerprint!==mission.fingerprint)throw Error('SBC 조건 변경 · 다시 열어 주세요.')
  held=Web.capture(i)
 }
 if(!pool().length&&!$('market').checked)throw Error('클럽에 선수가 없습니다.')
 const current=revision
 const options={...opts(),manualSpecial:!route&&!demo},candidates=options.manualSpecial?manualPool40(mission):pool()
 if(!demo)options.locks=held?Web.resolveLocks(i,candidates,held):Web.locks(i,candidates)
 let result=await solve27(i,options,route,current,candidates)
 if(stop)throw Error('계산 중지')
 if(mission.dynamic&&Web.detect()&&Web.detect().fingerprint!==mission.fingerprint)throw Error('다른 SBC가 열렸습니다. 다시 계산하세요.')
 if(!demo&&(current!==revision||saved.club!==Web.clubName()))throw Error('클럽 변동 감지 · 다시 계산하세요.')
 if(!result&&mission.dynamic){
  const reason=Solver.diagnose(i,candidates,options)
  if(reason)throw Error('보유 목록 · '+reason+(options.market?' · 후보 DB에서도 조합 미발견':''))
  throw Error('조합 탐색 실패 · 카드 부족은 확인되지 않았습니다. 포지션·조직력·일반 카드 등급별 5장 보호 설정을 확인하세요.')
 }
 if(!result&&required('totw'))throw Error('조건에 맞는 TOTW 조합 없음 · OVR 상한, 거래 가능 여부, 보호 조건을 확인하세요.')
 if(!result)throw Error('이 조건에서 조합을 찾지 못했습니다. 보호 목록과 OVR 상한을 확인하거나 구매 후보를 추가하세요.')
 if(!demo&&Solver.reserves(pool(),options)(result.s))throw Error('등급별 5장 보호 · 다시 계산하세요.')
  plan=result
 const shortage=plan.buy&&mission.dynamic?Solver.diagnose(i,candidates,options):''
 log((shortage?shortage+'\n':'')+(mission.free?'조직력 조건 없음':'예상 조직력 '+plan.chem+'/33')+' · 평균 '+plan.avg.toFixed(1)+'\n'+(plan.buy?'구매 후보 '+plan.buy+'장 · '+(plan.s.every(q=>!q.buy||q.quote==='seen')?'조회가 합계 ':'예상 합계 ')+plan.price.toLocaleString()+' 코인':'추가 구매 0코인 · 보유 조합')+(demo?'\n연습용 결과입니다.':''))
 if(plan.buy)$('note').textContent+='\n'+(plan.notice?plan.notice+' · ':'')+'매물은 변동됩니다. 조회가는 검색 첫 페이지 기준입니다.'
 if(mission.dynamic&&!Web.ready(mission))$('note').textContent+='\n'+mission.name+' 화면을 다시 열면 배치할 수 있습니다.'
 plan.s.forEach((q,j)=>row(q,sets[i].pos[j],'plan'))
}
$('place').onclick=()=>{if(!live||demo||!plan||plan.buy)return
 if(inventoryIssue()||saved.club!==Web.clubName()){invalidate();log('전체 갱신을 눌러 명단을 확인하세요.');return}
 if(sets[index()].dynamic&&Web.detect()?.fingerprint!==sets[index()].fingerprint){log('계산한 SBC와 현재 화면이 다릅니다. '+sets[index()].name+' 화면을 다시 열어 주세요.');return}
 if(Web.detect()?.score||Solver.reserves(pool(),opts())(plan.s)){invalidate();log('점수형 화면 또는 등급별 5장 보호 · 배치 중지');return}
 if(plan.s.some(q=>q.totw)&&!$('totw').checked){invalidate();log('TOTW 보호 중');return}
 if(ask31((plan.s.some(q=>q.manualSpecial)?'특수 카드 포함 · ':'')+(plan.s.some(q=>q.totw)?'이주의 팀 포함 · ':'')+sets[index()].name+'에서 기존 카드를 유지하고 빈칸만 채울까요? 자동 조작은 제재 위험이 있습니다. 제출하지 않습니다.'))task(async()=>{
  mini?.start(sets[index()].name,'place')
  mini?.plan(sets[index()],plan)
  log('기존 카드 확인 중…')
  log(await Web.place(index(),plan,log,mini?.progress))
 })}
loadFields();display();search()

// Navigation history is independent of inventory refreshes.
const shelf=(live?(await chrome.storage.local.get('routes25')).routes25:null)||[]
let context25=null,active25='',lastSeen25='',owner25='',session25='',stable25=0,absent25=0
const routeKey=r=>JSON.stringify([r.group,r.name])
const routes=()=>shelf.filter(r=>r.club===owner25&&!['Bronze and Silver Re-roll','Gold Re-Roll','Intro to Player SBCs','Intro to Streamlined SBCs'].includes(r.name))
const chosen=()=>routes().find(r=>routeKey(r)===$('recent25').value)
function draw25(key=$('recent25').value){
 const list=routes(),auto=list.filter(r=>r.auto).sort((a,b)=>a.auto-b.auto)
 $('recent25').replaceChildren(new Option('최근 본 SBC 선택 · 바로 열기 ('+list.length+')',''))
 for(const r of list)$('recent25').add(new Option((r.auto?'★ ':'')+(r.name===r.group?'':r.group+' / ')+r.name,routeKey(r)))
 $('recent25').value=list.some(r=>routeKey(r)===key)?key:''
 $('pin25').textContent=chosen()?.auto?'로그인 추천 해제':'로그인 추천 등록'
 $('order25').textContent=auto.length?'로그인 순서 · '+auto.map(r=>r.name).join(' → '):'등록한 SBC만 로그인 후 조합을 제시합니다.'
}
function store25(key){
 draw25(key)
 chrome.storage.local.set({routes25:shelf}).catch(()=>{$('status25').textContent='SBC 목록 저장 실패'})
}
function remember25(d,explicit){
 if(d.score)return
 if(!owner25||owner25!==Web.clubName())return
 const group=explicit?.group||(context25?.children.includes(d.name)?context25.group:d.name)
 const item={name:d.name,group,club:owner25},key=routeKey(item)
 if(lastSeen25===key&&!explicit)return
 lastSeen25=key
 const old=routes().find(r=>routeKey(r)===key)
 if(old)shelf.splice(shelf.indexOf(old),1)
 shelf.unshift(old||item)
 store25(key)
}
async function go25(r){
 if(stop||!r||r.club!==Web.clubName())throw Error('클럽 또는 SBC 선택을 확인하세요.')
 invalidate()
 $('status25').textContent=r.name+' 여는 중…'
 await Web.visit(r)
 if(stop||r.club!==Web.clubName())throw Error('이동 중단')
 context25=r.group===r.name?null:{group:r.group,children:[r.name]}
 recognize(true)
 if(sets[index()].name!==r.name)throw Error('SBC 이름 불일치')
 remember25(sets[index()],r)
 $('status25').textContent=r.name+' 열림'
}
async function recommendations25(){
 const queue=routes().filter(r=>r.auto).sort((a,b)=>a.auto-b.auto)
 if(!owner25||owner25!==Web.clubName())throw Error('로그인 상태를 확인하세요.')
 session25=owner25
 if(!queue.length){$('status25').textContent='먼저 최근 본 SBC를 등록하세요.';return}
 $('results25').replaceChildren()
 let count=0
 for(const r of queue){
  if(stop||r.club!==Web.clubName())break
  const detail=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('small')
  summary.textContent=r.name+' · 확인 중'
  detail.append(summary,body);$('results25').append(detail)
  try{
   await go25(r)
   await calculate25(r)
   if(!plan)throw Error('조합 없음')
   count++
   summary.textContent=r.name+' · '+(plan.buy?'구매 후보 '+plan.buy+'장':'보유 조합 '+plan.s.length+'장')
   body.textContent=plan.s.map(q=>q.a+' '+q.r).join(' / ')+' · '+$('note').textContent
  }catch(e){
   invalidate()
   summary.textContent=r.name+' · '+e.message
   body.textContent='현재 화면과 카드 사용 기준을 확인하세요.'
   log(e.message)
  }
 }
 $('status25').textContent=(stop?'중지 · ':'')+count+'/'+queue.length+'건 추천 · 각 조합은 독립 계산되어 카드가 겹칠 수 있습니다.'
 $('main').hidden=false;$('chip').hidden=true
 $('tools40').open=true;$('shelf25').open=true
 $('shelf25').scrollIntoView({block:'start'})
}
function tick25(){
 if(!chrome.runtime?.id||busy||demo)return
 const d=Web.detect()
 recognize(false,d)
 const club=Web.clubName()
 scores43?.tick(club)
 price43?.tick()
 if(!club||!document.querySelector('button.ut-tab-bar-item.icon-sbc')?.getClientRects().length){
  stable25=0
  if(++absent25===6){session25='';owner25='';context25=null;lastSeen25='';draw25();protections40();if(dailyOwner30)loadDaily30('')}
  return
 }
 absent25=0
 if(owner25!==club){
  owner25=club;protections40();loadDaily30(club).catch(e=>display30(e.message));stable25=0;lastSeen25='';context25=null
  $('results25').replaceChildren();$('status25').textContent='';draw25()
 }
 const ctx=Web.pathContext()
 if(ctx)context25=ctx
 else if(Web.title()==='SBC'||!document.querySelector('button.icon-sbc.selected'))context25=null
 if(!d||d.score)lastSeen25=''
 else if(d.fingerprint===active25)remember25(d)
 active25=d?.fingerprint||''
 if(session25===club)return
 if(!document.querySelector('button.ut-tab-bar-item.selected')?.getClientRects().length)return
 if(++stable25<3||dailyOwner30!==club)return
 session25=club
 if(!dailyOn30&&!routes().some(r=>r.auto))return
 if(!document.querySelector('button.ut-tab-bar-item.icon-home.selected')?.getClientRects().length){
  if(dailyOn30)display30('열어 둔 화면 유지 · 지금 출석하기로 실행할 수 있습니다.')
  $('status25').textContent='열어 둔 화면 유지 · 등록 목록은 아래에서 실행하세요.'
  return
 }
 if(dailyOn30)daily30(true)
 else task(recommendations25)
}
if(live){
 document.addEventListener('click',e=>{
  if(busy||demo)return
  const ctx=Web.pathContext()
  if(ctx&&e.target.closest?.('.ut-sbc-challenge-details-view,.ut-sbc-challenge-table-row-view'))context25=ctx
  if(e.target.closest?.('.ut-sbc-set-tile-view'))context25=null
 },true)
 $('recent25').onchange=()=>{const r=chosen();draw25();if(r&&!busy)task(async()=>{try{await go25(r)}catch(e){$('status25').textContent=e.message;throw e}})}
 $('again25').onclick=()=>$('recent25').onchange()
 $('pin25').onclick=()=>{
  const r=chosen()
  if(!r||busy||owner25!==Web.clubName()){$('status25').textContent='먼저 SBC를 열거나 선택하세요.';return}
  r.auto=r.auto?0:Math.max(Date.now(),...routes().map(v=>(v.auto||0)+1));store25(routeKey(r))
  $('status25').textContent=r.name+(r.auto?' 등록 완료':' 등록 해제')
 }
 $('remove25').onclick=()=>{
  const r=chosen();if(!r||busy)return
  shelf.splice(shelf.indexOf(r),1);store25('');$('status25').textContent='기록 및 등록 삭제 · '+r.name
 }
 $('run25').onclick=()=>task(recommendations25)

}


const catalog27=live?Market27.create(async data=>{
 const reply=await chrome.runtime.sendMessage({...data,db27:true})
 if(!reply||reply.error)throw Error(reply?.error||'선수 DB 연결 실패')
 return reply
}):null
function info27(msg=''){
 $('db27').textContent='로컬 후보 '+catalog27.size().toLocaleString()+'장 · '+msg
}
async function learn27(rows){
 await catalog27.save(rows,'club')
 info27('보유 목록과 별도 저장')
}
if(live){
 try{
  await catalog27.init()
  const csv=await chrome.runtime.sendMessage({catalog27:true})
  if(!csv||csv.error)throw Error(csv?.error||'catalog.csv 확인 실패')
  const included=csv?.text?.trim().includes('\n')?Market27.parse(csv.text):[]
  await catalog27.save(seeds.flat(),'seed')
  if(included.length)await catalog27.save(included,'file')
  await learn27(saved.pool||[])
 }catch(e){$('db27').textContent='DB 준비 실패 · '+e.message}
 $('preview27').onclick=()=>{
  const img=$('photo27')
  if(!img.hidden){img.hidden=true;img.removeAttribute('src');return}
  const f=document.createElement('input');f.type='file';f.accept='image/png,image/jpeg,image/webp'
  f.onchange=()=>{
   const file=f.files[0]
   if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12000000){$('entryStatus27').textContent='12MB 이하 PNG/JPEG/WebP만 지원합니다.';return}
   const url=URL.createObjectURL(file)
   img.onload=()=>{URL.revokeObjectURL(url);img.hidden=false}
   img.onerror=()=>{URL.revokeObjectURL(url);$('entryStatus27').textContent='이미지를 열 수 없습니다.'}
   img.src=url
  };f.click()
 }
 $('add27').onclick=()=>task(async()=>{
  const status=$('entryStatus27')
  try{
   const rows=Market27.parse($('entry27').innerText)
   if(rows.length!==1)throw Error('한 장씩 입력하세요.')
   const q=rows[0]
   if(q.totw&&!q.price)throw Error('TOTW 가정가를 입력하세요.')
   if(!ask31(q.a+' '+q.r+' '+q.pos.join('/')+' · '+(q.totw?'TOTW':q.rare?'Rare':'기본')+' · 카드 정보와 거래 가능 여부를 확인했나요?'))return
   await catalog27.save(rows,'file');invalidate();info27('카드 등록 완료')
   status.textContent=q.a+' 등록 완료';$('entry27').textContent=''
  }catch(e){status.textContent=e.message}
 })
 $('import27').onclick=()=>{
  if(busy||demo)return
  const input=document.createElement('input')
  input.type='file';input.accept='.csv,.txt'
  input.onchange=()=>task(async()=>{
   const f=input.files[0]
   if(!f)return
   if(f.size>12000000)throw Error('파일이 12MB를 넘습니다.')
   const rows=Market27.parse(await f.text())
   const n=await catalog27.save(rows,'file')
   invalidate();info27(n+'장 추가·갱신');log('선수 파일 반영 완료')
  })
  input.click()
 }
 $('clear27').onclick=()=>{if(!busy&&ask31('추가한 후보와 가격 기록을 지울까요? 클럽 목록과 내장 파일은 유지됩니다.'))task(async()=>{await catalog27.clear();invalidate();info27('다음 실행 시 기본 후보 복원')})}
 $('quotes').onclick=()=>task(async()=>{
  const m=new Map()
  for(const q of Web.quotes()){
   const id=Market27.key(q)
   if(!m.has(id)||m.get(id).price>q.price)m.set(id,q)
  }
  const rows=[...m.values()]
  await catalog27.save(rows,'market',rows.map(q=>({q,price:q.price})),$('platform27').value)
  invalidate();info27(rows.length+'종 가격 반영');log('현재 결과에서 확인한 최저 즉시 구매가 저장 · 30분 유효')
 })
}
async function solve27(i,options,route,current,candidates){
 if(demo||!options.market)return Solver.solve(i,candidates,options,log,()=>stop)
 const owner=Web.clubName(),mission=sets[i]
 const abort=()=>stop||current!==revision||saved.dirty||Web.clubName()!==owner
 let moved=false
 const lookup=$('verify27').checked?async q=>{
  moved=true
  return Web.marketQuote(q,owner)
 }:null
 let result
 try{
  result=await Market27.plan(i,candidates,options,{solver:Solver,sets,db:catalog27,platform:$('platform27').value,abort,log,lookup})
 }finally{
  if(moved&&!abort()&&['Search the Transfer Market','Search Results','Transfers'].includes(Web.title())){
   const back=route||routes().find(r=>r.name===mission.name&&r.club===owner)
   try{
    if(back)await Web.visit(back)
    else if(!mission.dynamic)await Web.open(i)
   }catch(e){if(result)result.notice=(result.notice||'')+' · SBC 복귀 실패'}
  }
 }
 return result
}


const dailyKey30=club=>'studio.daily30.'+club
let dailyOwner30='',dailyOn30=false
async function loadDaily30(club){
 dailyOwner30='';dailyOn30=false
 $('login30').dataset.ready='';$('login30').checked=false;$('login30').disabled=true
 if(!club)return
 const key=dailyKey30(club)
 const value=(await chrome.storage.local.get(key))[key]
 if(club!==owner25||club!==Web.clubName())return
 dailyOwner30=club;dailyOn30=value===true
 $('login30').dataset.ready='1';$('login30').checked=dailyOn30;$('login30').disabled=busy
}
function permission30(){
 const o=opts()
 return '보유 일반 카드만 · OVR '+o.max+' 이하 · 거래 가능 '+(o.trade?'포함':'제외')+'\n등급별 일반 5장 유지 · 구매 없음\n선수는 영구 소모됩니다. 자동 조작은 EA 계정 제재 위험이 있습니다.'
}
function display30(message){$('info30').textContent=message;mini?.note(message)}
function batch30(jobs,daily=false,login=false){
 if(!live||demo||busy)return
 const club=Web.clubName()
 if(!club||daily&&login&&(!dailyOn30||dailyOwner30!==club))return
 return task(async()=>{
  const results=new Map(),seen=new Set()
  const report=daily?display30:log
  const summary=()=>[...results.values()].join('\n')
  const say=(name,num,target,msg)=>{
   const progress=target===0?'잔여 0회':num+(target===Infinity?'회':'/'+target+'회')
   results.set(name,name.replace(/^Daily (\w+) Upgrade$/,(_,x)=>x==='Bronze'?'브론즈':'실버')+' · '+progress+' · '+msg)
   report(summary())
  }
  const guard=()=>{
   if(stop||!chrome.runtime?.id||demo)throw Error('사용자 중지 또는 확장 재시작')
   if(Web.clubName()!==club)throw Error('클럽 변경')
  }
  const interrupt=e=>{
   if(e.isTrusted&&e.target!==host&&!e.composedPath().includes(host)){
    stop=true;Web.stop()
   }
  }
  const run=async lock=>{
   if(!lock)throw Error('다른 탭에서 이미 반복 중입니다.')
   guard()
   const [current,latestFields,latestCap]=await Promise.all([readStudio(),readFields41(),readCap43()])
   if(latestCap!==cap43||canonical41(current)!==canonical41(saved)||canonical41(latestFields)!==canonical41(fields41)){
    saved=current;revision++;fields41=latestFields;cap43=latestCap;invalidate();loadFields();search()
    throw Error('다른 탭의 명단 또는 설정 반영 · 다시 시작하세요.')
   }
   if(pending12().length)throw Error('선수 이동 보류 내역을 먼저 확인하세요.')
   if(!$('active').checked)throw Error('자동 제출 전 활성 스쿼드 보호를 켜세요.')
   const settings={...opts(),totw:false,market:false,onlyCatalog:false,catalog:[]}
   for(const job of jobs){
    const {name}=job
    mini?.plan({name},null)
    if(daily&&!Repeat30.daily.includes(name))throw Error('출석 대상 불일치')
    let left,version
    const read=async()=>{
     guard()
     left=await Web.list30(name)
     if(left===0)return left
     if(left===null)throw Error('반복 가능 횟수 확인 불가')
     if(daily)Repeat30.quota(name,left,3)
     // Re-check visible availability after any navigation for a club scan.
     if(await ensureInventory(liveIndex)){
      guard()
      left=await Web.list30(name)
     }
     guard()
     if(saved.dirty||saved.club!==club||!saved.hasActiveScan||pending12().length)throw Error('카드 보호 또는 명단 확인 필요')
     version=revision
     return left
    }
    const validate=()=>{
     guard()
     if(saved.dirty||saved.club!==club||revision!==version)throw Error('선수 명단 변경')
    }
    const solve=async d=>{
     validate()
     recognize(true)
     if(index()!==liveIndex||sets[liveIndex]?.fingerprint!==d.fingerprint)throw Error('대상 재확인 실패')
     if(Web.capture(liveIndex).some(Boolean))throw Error('기존 배치 보호 · 빈 스쿼드에서 시작하세요.')
     if(d.rules.some(r=>r.kind==='rare'&&r.op!=='max'&&r.v>0)&&needsRarity('rare',d,settings)){
      await checkRarity('rare')
      validate()
      if(await Web.list30(name)!==left)throw Error('횟수 변경')
      const reopened=await Web.enter30(name,left)
      Repeat30.checkMission(reopened,name,d.fingerprint)
      if(Web.capture(liveIndex).some(Boolean))throw Error('기존 배치 보호')
     }
     const available=pool().filter(q=>!seen.has(Web.cardKey(q))&&Repeat30.safePlan(name,{s:[q]}))
     const p=await Solver.solve(liveIndex,available,settings,log,()=>stop)
     validate()
     if(p&&(p.buy||Solver.reserves(pool(),settings)(p.s)))throw Error('보유 선수 보호 기준 불일치')
     return p
    }
    const exchange=async p=>{
     validate()
     const keys=p.s.map(Web.cardKey)
     if(new Set(keys).size!==keys.length||keys.some(k=>seen.has(k))||pending12().length||
        Solver.reserves(saved.pool,settings)(p.s))throw Error('중복 또는 보류 카드 확인 필요')
     Web.submitButton30(liveIndex,p,saved.pool,club)
     // Persist a reservation BEFORE any irreversible input, including across a reload.
     const m={kind:'sbc',name,club,keys,cards:p.s,time:Date.now()}
     saved.moves12=[m]
     saved.change=name+' · 자동 제출 결과 확인 중'
     await save()
     validate()
     await Web.exchange30(liveIndex,p,saved.pool,club,validate,()=>evidence12(m))
     validate()
     settle12(m,true,true)
     await save()
     if(saved.dirty||pending12().length||keys.some(k=>saved.pool.some(q=>Web.cardKey(q)===k)))throw Error('명단 차감 실패')
     keys.forEach(k=>seen.add(k))
    }
    try{
     await Repeat30.run(job,{guard,say,read,open:()=>Web.enter30(name,left),solve,
      place:p=>{validate();mini?.plan(sets[liveIndex],p);return Web.place(liveIndex,p,log,mini?.progress)},exchange,
      size:()=>saved.pool.length,finish:()=>Web.finish30(name,guard)})
    }catch(e){
     if(!daily||stop||pending12().length||saved.dirty||!/(목록에 없음|잔여 횟수 확인 필요|반복 가능 횟수 확인 불가|기존 배치 보호)/.test(e.message))throw e
    }
   }
  }
  mini?.start(jobs[0].name,daily?'daily':'repeat')
  $('abort30').hidden=false;$('abort30').disabled=false
  $('main').hidden=false;$('chip').hidden=true
  $(daily?'batch30':'sbc40').scrollIntoView({block:'start'})
  invalidate();report('반복 실행 준비 중')
  document.addEventListener('pointerdown',interrupt,true)
  document.addEventListener('keydown',interrupt,true)
  try{
   await navigator.locks.request('rrb-sbc-studio-30',{ifAvailable:true},run)
   if(!daily)report(summary())
   if(login&&!stop&&!pending12().length&&routes().some(r=>r.auto))await recommendations25()
   else if(login&&!stop&&!pending12().length&&Web.title()==='SBC'&&Web.clubName()===club)await Web.home30()
  }catch(e){
   const warning=pending12().length?'\n미확정 · 실제 결과를 확인하고 보류 내역을 처리하세요.':''
   const message=[summary(),e.message].filter(Boolean).join('\n')+warning
   if(daily)display30(message)
   throw Error(message)
  }finally{
   document.removeEventListener('pointerdown',interrupt,true)
   document.removeEventListener('keydown',interrupt,true)
   $('abort30').hidden=true;invalidate()
  }
 })
}
function daily30(login){
 return batch30(Repeat30.daily.map(name=>({name,limit:3})),true,login)
}
if(live){
 $('abort30').onclick=()=>{$('stop').click();$('abort30').disabled=true}
 $('platform27').onchange=()=>{invalidate();return remember44('platform27')}
 $('times30').onchange=()=>{$('n30').disabled=$('times30').value==='until';return remember44('times30')}
 $('n30').oninput=()=>remember44('n30')
 $('login30').onchange=async()=>{
  const box=$('login30'),club=Web.clubName()
  if(!club||club!==dailyOwner30||busy||demo){box.checked=dailyOn30;return}
  const enabled=box.checked
  box.disabled=true
  try{
   if(enabled&&!ask31(club+' · 로그인할 때마다 데일리 브론즈와 실버를 각각 남은 최대 3회까지 자동 제출할까요?\n'+permission30()))return
   if(club!==Web.clubName())return
   await chrome.storage.local.set({[dailyKey30(club)]:enabled})
   if(club!==dailyOwner30)return
   dailyOn30=enabled
   display30(enabled?'다음 로그인부터 자동 출석 · 지금은 출석 버튼으로 실행':'로그인 자동 출석 꺼짐')
  }catch(e){display30(e.message)}
  finally{box.checked=dailyOn30;box.disabled=busy||!dailyOwner30}
 }
 $('daily30').onclick=()=>{
  try{if(!busy&&!demo&&ask31('브론즈·실버를 각각 남은 최대 3회까지 자동 제출할까요?\n'+permission30()))daily30(false)}
  catch(e){display30(e.message)}
 }
 $('run30').onclick=()=>{
  if(busy||demo)return
  try{
   const d=Web.detect(),limit=$('times30').value==='until'?Infinity:Number($('n30').value)
   if(!d)throw Error('반복할 SBC의 편집 화면을 먼저 여세요.')
   if(needsClub(d)){recognize(true);throw Error(clubPrompt)}
   Repeat30.checkMission(d,d.name)
   Repeat30.quota(d.name,1,limit)
   recognize(true)
   if(Web.capture(liveIndex).some(Boolean))throw Error('기존 배치 보호 · 빈 스쿼드에서 시작하세요.')
   if(ask31(d.name+'\n'+(limit===Infinity?'보유 조합을 찾지 못할 때까지':limit+'회까지')+' 자동 제출할까요?\n'+permission30()))
    batch30([{name:d.name,fp:d.fingerprint,limit}])
  }catch(e){log(e.message)}
 }
}

// Synthetic pack moves are deliberately excluded from the trusted manual-click
// watcher. Only merge a positively confirmed arrival into a known club.
function mountPacks37(){
 const inClub=()=>!!saved.club&&saved.club===Web.clubName()&&Array.isArray(saved.pool)&&saved.inventoryVersion===4
 async function current(){
  const data=await readStudio()
  if(!inClub()||canonical41(data)!==canonical41(saved))throw Error(language31.translate('다른 탭에서 명단 또는 설정이 바뀌었습니다. 웹앱을 새로고침하세요.'))
 }
 async function arrive(q){
  if(!inClub()||saved.dirty||Web.pending())return
  const {added,moves12}=mergeArrivals35([q])
  if(!added.length)return
  await current()
  const date=new Date().toLocaleString(language31.locale())
  const change='최근 입고 반영 · 추가 1장'
  const log12=[{text:change,at:date,names:[q.a+' '+q.r]},...(saved.log12||[])].slice(0,10)
  const next={...saved,pool:[...saved.pool,q].sort((a,b)=>a.r-b.r),moves12,date,change,log12}
  inventory40(next)
  await chrome.storage.local.set({studio:next})
  saved=next;revision++;invalidate();Web.discard();$('progress').textContent=''
  transfers12=transfers12.filter(t=>moves12.includes(t.m))
  search();$('results25')?.replaceChildren?.()
 }
 function existing(q,duplicate){
  if(!inClub())return !duplicate&&!hasInventory()?q:null
  if(inventoryIssue()||pending12().length||Web.pending())return null
  const matches=saved.pool.filter(p=>Web.cardKey(p)===Web.cardKey(q))
  const p=matches[0]
  if(matches.length!==1||p.special!==q.special||p.pos?.[0]!==q.pos?.[0]||
     (!duplicate&&p.u!==q.u)||typeof p.rare==='boolean'&&p.rare!==q.rare||
     p.faceId&&q.faceId&&String(p.faceId)!==String(q.faceId))return null
  return p
 }
 async function hold(card,name){
  if(!inClub()&&!hasInventory())return null
  await current()
  if(!saved.pool.includes(card)||pending12().length||inventoryIssue()||Web.pending())throw Error(language31.translate('먼저 클럽을 갱신하세요.'))
  const m={kind:'sbc',name,club:saved.club,keys:[Web.cardKey(card)],cards:[card],time:Date.now()}
  saved.moves12=[m]
  saved.change=name+' · 1장 결과 확인 중'
  revision++;invalidate();Web.discard();await save()
  return m
 }
 async function consume(m){
  await current()
  settle12(m,true,true)
  if(saved.dirty||pending12().includes(m))throw Error(language31.translate('먼저 클럽을 갱신하세요.'))
  await save()
 }
 PackPanel.mount({$,host,language31,task,arrive,existing,hold,consume,
  unavailable:()=>busy||demo,stopped:()=>stop||demo,stop:()=>$('stop').click()})
}
function mountScore43(){
 price43=ScorePrice43.mount({$,language31})
 scores43=ScorePanel43.mount({$,language31,revision:()=>revision,stopped:()=>stop||!chrome.runtime?.id,
  cards:owner=>owner&&saved.club===owner&&saved.inventoryVersion===4?usable12():[],
  squadScanned:owner=>!!owner&&saved.club===owner&&saved.hasActiveScan===true,
  scanPending:()=>Web.pending(),
  issue:()=>!!(inventoryIssue()||pending12().length),
  run:fn=>task(async()=>{
   const halt=$('halt13'),label=halt.textContent
   halt.textContent='점수 수집 중지';halt.hidden=false;halt.disabled=false
   try{await fn()}finally{halt.hidden=true;halt.textContent=label}
  })})
}
if(live){mountPacks37();mountScore43();watchClub();setInterval(tick25,650)}else $('solve').click()
})()


