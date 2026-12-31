// SPDX-License-Identifier: GPL-3.0-only
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const src=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const language=globals=>vm.runInNewContext(src('runtime-en.js')+'\n'+src('language.js')+'\nStudioLanguage',globals)
const {english,preferred}=language({})
test('English default, invalid preference and saved choice',()=>{
 assert.equal(preferred(null),'en')
 assert.equal(preferred('invalid'),'en')
 assert.equal(preferred(undefined),'en')
 assert.equal(preferred('ko'),'ko')
 assert.equal(preferred('en'),'en')
})
test('visible panel labels, hints and aria descriptions have English equivalents',()=>{
 const html=src('ui.js').split('</style>')[1].split('</main>')[0]
 const labels=Array.from(html.matchAll(/>([^<>]+)<|(?:alt|placeholder|aria-label)="([^"]+)"/g),m=>(m[1]??m[2]).trim().replaceAll('&nbsp;','\u00a0')).filter(s=>/[가-힣]/.test(s))
 assert(labels.length>70)
 for(const label of labels){
  if(['한국어','Language / 언어'].includes(label))continue
  assert.doesNotMatch(english(label),/[가-힣]/,label)
 }
})
test('English confirmation preserves count, protection, trade status and risk',()=>{
 const a=english('Winter Wildcards Crafting Upgrade\n4회까지 자동 제출할까요?\n보유 일반 카드만 · OVR 83 이하 · 거래 가능 제외\n등급별 일반 5장 유지 · 구매 없음\n선수는 영구 소모됩니다. 자동 조작은 EA 계정 제재 위험이 있습니다.')
 for(const s of ['Winter Wildcards Crafting Upgrade','4 times','83','excluded','permanently lost','EA','No purchases'])assert(a.includes(s),a)
 assert.doesNotMatch(a,/[가-힣]/)
 assert.match(english('보유 일반 카드만 · OVR 81 이하 · 거래 가능 포함'),/allowed/)
 assert.match(english('SBC\n보유 조합을 찾지 못할 때까지 자동 제출할까요?'),/until no eligible squad/)
 assert.match(english('RRB · 로그인할 때마다 데일리 브론즈와 실버를 각각 남은 최대 3회까지 자동 제출할까요?'),/at login, up to 3 each/)
})
test('dynamic progress and failure messages preserve card numbers',()=>{
 const cases=['Jude Bellingham · SBC Storage · 2장 제출 확인 · 2,050 / 10,000',
 '스토리지 제출 점수 미확인 · 클럽 명단 유지','최근 입고 반영 · 추가 0장 · 특수 카드 확인 1장',
 '고유 카드 510 / 759장 · 26쪽 신규 20장 · 누적 부족 10장',
 '동명 구단 선택에서 해당 팀을 지정하세요.','팀 선택',
 '남자팀 · Premier League (ENG 1) · ID 10','여자팀 · Liga Portugal Feminino (POR 1) · ID 131358',
 '카드 기준 통과 / 등록 수 · Manchester City 3/11 · Newcastle Utd 4/6',
 '고유 카드 510장 · 26쪽 신규 20장 · 누적 부족 10장',
 '수집 결과 · 웹앱 표시 759장 · 수집 749장 · 미확인 카드 제외 · 추가 23장 · 제외 2장 · 수동 수집',
 '수집 결과 · 웹앱 수량 미표시 · 수집 1장 · 미확인 카드 제외',
 '수집 결과 · 웹앱 수량 미표시 · 수집 803장',
 '수집 결과 · 웹앱 표시 803장 · 수집 802장 · 미확인 카드 있음',
 '카드 이름과 OVR 확인 대기 중 · 20장 유지',
 '미확인 입고 제외 · 저장된 명단 사용 중','조합을 찾을 때 클럽을 자동 수집합니다.',
 '클럽에서 나간 카드 확인 필요 · 전체 갱신을 눌러 명단을 확인하세요.',
 '이전 버전 명단 · 전체 갱신을 눌러 명단을 확인하세요.',
 'TOTW 필터만 확인 중','TOTW 확인 2장',
 '국적 166 · 리그 68 · 구단 839','Arsenal · 동명 구단 · Premier League (ENG 1) / Barclays WSL (ENG 1)',
 'Scotland · ID 확인 필요','최근 입고 반영 · 추가 2장',
 'SBC 제출 · 제외 7장 · 현재 731장','Nelson 75 · 이름 검색',
 'Winter Wildcards Crafting Upgrade · 4/4회 · 제출 완료',
 '브론즈 · 잔여 0회 · 이미 완료 또는 잠김','실버 · 1/3회 · 선수 1장 배치',
 '구매 후보 2장 · 예상 합계 1,800 코인','사용 가능 2/3장 · 1장 부족 (등록 4장)',
 '최종 반영 2026. 12. 26. 오전 1:37:38 · 임대 36장 · 진화 10장 보호 (진행 2, 완료 8)',
 '제출 결과 미확정 · 다시 제출하지 않고 보류합니다','미확정 · 실제 결과를 확인하고 보류 내역을 처리하세요.']
 for(const original of cases){
  const en=english(original)
  assert.doesNotMatch(en,/[가-힣]/,original)
  assert.deepEqual(en.match(/\d+/g),original.match(/\d+/g))
  assert.equal(english(en),en)
 }
})
test('switch both ways without altering form values, translated status updates, or storage for the club',async()=>{
 const makeText=data=>({nodeType:3,data})
 const btn=makeText('열린 SBC 반복 제출'),status=makeText('내 클럽 · 731장')
 const main={nodeType:1,matches:()=>false,hasAttribute:()=>false,childNodes:[btn,status]}
 const field={value:''},n={value:'4'},protectedNames={value:'김민재, Nelson'},settings={studio:{pool:[1,2]}}
 const root={getElementById:id=>({language31:field,main,n30:n,protect:protectedNames})[id],childNodes:[main]}
 let onChange
 class MutationObserver{constructor(callback){onChange=callback}observe(){}}
 const api=language({MutationObserver,navigator:{language:'ko-KR'},chrome:{storage:{local:{get:async()=>settings,set:async v=>Object.assign(settings,v)}}}})
 const session=await api.attach(root,true)
 assert.equal(field.value,'en')
 assert.equal(btn.data,'Repeat and submit this SBC')
 assert.equal(settings['studio.language'],undefined)
 field.value='ko';await field.onchange()
 assert.equal(settings['studio.language'],'ko')
 assert.equal(btn.data,'열린 SBC 반복 제출')
 field.value='en';await field.onchange()
 assert.equal(btn.data,'Repeat and submit this SBC')
 assert.equal(status.data,'My club · 731 cards')
 assert.equal(session.locale(),'en-US')
 assert.equal(settings['studio.language'],'en')
 const next=makeText('내 클럽 · 724장')
 main.childNodes[1]=next;onChange([{target:root,type:'childList',addedNodes:[next]}])
 assert.equal(next.data,'My club · 724 cards')
 field.value='ko';await field.onchange()
 assert.equal(btn.data,'열린 SBC 반복 제출')
 assert.equal(next.data,'내 클럽 · 724장')
 assert.equal(n.value,'4')
 assert.equal(protectedNames.value,'김민재, Nelson')
 assert.deepEqual(settings.studio,{pool:[1,2]})
})
test('first launch in any browser and subsequent launch after an explicit choice',async()=>{
 for(const browser of ['ko-KR','en-US','fr-FR']){
  const store={}
  const api=language({navigator:{language:browser},chrome:{storage:{local:{get:async()=>store,set:async v=>Object.assign(store,v)}}}})
  async function launch(){
   const field={},main={},label={nodeType:3,data:'조합 찾기'}
   await api.attach({getElementById:id=>id==='language31'?field:main,childNodes:[label]},true)
   return {field,lang:main.lang,text:label.data}
  }
  const first=await launch()
  assert.equal(first.lang,'en');assert.equal(first.text,'Find squad')
  first.field.value='ko';await first.field.onchange()
  const second=await launch()
  assert.equal(second.lang,'ko');assert.equal(second.text,'조합 찾기')
  second.field.value='en';await second.field.onchange()
  assert.equal((await launch()).lang,'en')
 }
})
test('manifest permission scope and source order',()=>{
 const m=JSON.parse(src('manifest.json'))
 assert.deepEqual(m.permissions,['storage'])
 assert.deepEqual(m.content_scripts[0].matches,['https://www.ea.com/ea-sports-fc/ultimate-team/web-app/*'])
 assert.equal(m.content_scripts.length,1)
 assert.deepEqual(m.content_scripts[0].js.slice(-3),['runtime-en.js','language.js','ui.js'])
 assert.equal(m.host_permissions,undefined)
})
