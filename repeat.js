// SPDX-License-Identifier: GPL-3.0-only
// One sequencer for requested batches and the two daily upgrades. No timers submit cards.
const Repeat30=(()=>{
const daily=['Daily Bronze Upgrade','Daily Silver Upgrade']
function remaining(text,closed){
 if(closed)return 0
 const m=/^Repeatable(?:\s*:\s*(\d+))?$/i.exec(text.trim())
 if(!m)return null
 return m[1]===undefined?Infinity:Number(m[1])
}
function quota(name,left,limit){
 if(left===null||left!==Infinity&&(!Number.isSafeInteger(left)||left<0))throw Error('반복 가능 횟수 확인 불가')
 if(limit!==Infinity&&(!Number.isSafeInteger(limit)||limit<1))throw Error('반복 횟수는 양의 정수로 입력하세요.')
 if(daily.includes(name)&&left>3)throw Error('데일리 잔여 횟수 확인 필요')
 return Math.min(limit,left)
}
function checkMission(d,name,fp){
 if(!d||d.name!==name||d.score||d.errors?.length||!d.dynamic||!d.pos.length||!d.fingerprint||fp&&d.fingerprint!==fp)
  throw Error('SBC 이름·조건·포메이션 불일치 또는 미지원 조건')
 if(d.rules.some(r=>r.kind==='totw'&&r.op!=='max'&&r.v>0))throw Error('특수 카드 필수 미션은 직접 진행하세요.')
}
function safePlan(name,plan){
 if(!plan||plan.buy||!plan.s.length||plan.s.some(q=>q.buy||q.protected||q.active||q.evo||q.loan||q.special||q.totw||q.incomplete))return false
 return !daily.includes(name)||plan.s.every(q=>!q.rare&&(name===daily[0]?q.r>=45&&q.r<=64:q.r>=65&&q.r<=74))
}
// Each successful exchange must change the local inventory before the next solve.
async function run(job,io){
 const {name,limit}=job
 let completed=0,fp=job.fp,target=limit,previous
 const status=msg=>io.say(name,completed,target,msg)
 try{
  while(completed<target){
   io.guard()
   status('EA 잔여 횟수 확인')
   const left=await io.read(name)
   if(completed===0)target=quota(name,left,limit)
   else if(left!==0&&left!==(previous-1))throw Error('EA 잔여 횟수 변경 확인 필요')
   previous=left
   if(!left)return status(completed?'EA 반복 한도 도달':'이미 완료 또는 잠김')
   io.guard()
   status('조건 확인')
   const d=await io.open(name)
   checkMission(d,name,fp)
   fp=d.fingerprint
   const p=await io.solve(d)
   io.guard()
   if(!p)return status('보호 기준 내 보유 조합 없음')
   if(!safePlan(name,p))throw Error('구매 또는 보호 카드 포함')
   status('선수 '+p.s.length+'장 배치')
   await io.place(p)
   io.guard()
   status('선수와 제출 결과 확인')
   const before=io.size()
   await io.exchange(p)
   if(before-io.size()!==p.s.length)throw Error('선수 차감 확인 필요')
   completed++
   status('제출 완료')
   await io.finish()
  }
 }catch(error){status('중지 · '+error.message);throw error}
}
return {daily,remaining,quota,run,safePlan,checkMission}
})()
if(typeof module!=='undefined')module.exports=Repeat30
