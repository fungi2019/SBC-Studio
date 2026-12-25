// SPDX-License-Identifier: GPL-3.0-only
const Market27=(()=>{
const key=q=>[q.a.normalize('NFC').trim().toLowerCase(),q.r,q.n,q.l,q.c,q.totw?'totw':'base'].join('|')
const normalize=(q,source='club')=>{
 const {a,r,n,l,c,pos}=q
 if(!a||typeof a!=='string'||a.length>90||!a.trim()||/[|\n\r]/.test(a)||!Number.isInteger(r)||r<45||r>99||
 ![n,l,c].every(x=>/^[1-9]\d{0,8}$/.test(x))||!Array.isArray(pos)||!pos.length||!pos.every(x=>/^(GK|RB|LB|CB|CDM|CM|CAM|LM|RM|LW|RW|ST|CF|RWB|LWB)$/.test(x))||
 q.loan||q.evo||q.incomplete||q.special&&!q.totw||q.tradeable===false||q.pending)return null
 const v={a:a.trim().normalize('NFC'),r,n:String(n),l:String(l),c:String(c),pos:[...new Set(pos)],rare:q.rare===true,totw:q.totw===true,special:q.totw===true,source}
 return {...v,id:key(v)}
}
function parse(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(l=>l.trim())
 if(/^name,ovr,/i.test(lines[0]))lines.shift()
 if(!lines.length||lines.length>50000)throw Error('1~50,000행을 넣으세요.')
 return lines.map((line,i)=>{
  const [a,r,n,l,c,pos,tag='base',price='',...rest]=line.split(',').map(x=>x.trim())
  const q=normalize({a,r:+r,n,l,c,pos:pos?.toUpperCase().split('/'),rare:tag==='rare',totw:tag==='totw'},'file')
  if(!q||price&&(!/^\d{1,9}$/.test(price)||+price<=0)||rest.length||!['base','rare','totw'].includes(tag))throw Error('목록 '+(i+1)+'행 확인 · 이번 파일은 저장하지 않았습니다.')
  if(price)q.price=+price
  return q
 })
}
const ttl=1800000
function create(rpc){
 let cards=new Map(),prices=new Map(),ready=false
 async function init(){
  if(ready)return
  const data=await rpc({op:'read'})
  cards=new Map(data.cards.map(q=>[q.id,q]));prices=new Map(data.prices.map(q=>[q.id,q]));ready=true
 }
 async function save(rows,source,obs=[],platform='pc'){
  await init()
  const updates=new Map()
  for(const raw of rows){
   const q=normalize(raw,source)
   if(!q)continue
   if(source==='file'&&Number.isInteger(raw.price)&&raw.price>0)q.price=raw.price
   const old=updates.get(q.id)||cards.get(q.id)
   if(old){
    if(old.price&&!q.price)q.price=old.price
    q.rare||=old.rare
    q.pos=[...new Set([...old.pos,...q.pos])]
    if(old.source==='market')q.source='market'
    if(q.price===old.price&&q.source===old.source&&q.rare===old.rare&&q.pos.length===old.pos.length)continue
   }
   updates.set(q.id,q)
  }
  const samples=obs.map(({q,price})=>({id:platform+'|'+key(q),price,at:Date.now(),r:q.r,platform,totw:!!q.totw}))
  if(updates.size||samples.length)await rpc({op:'save',cards:[...updates.values()],prices:samples})
  for(const [k,v] of updates)cards.set(k,v)
  for(const v of samples)prices.set(v.id,v)
  return updates.size
 }
 function list(options,platform,now=Date.now()){
  const med=new Map(),all=new Map(cards)
  const fresh=p=>p&&p.platform===platform&&now>=p.at&&now-p.at<ttl
  for(const p of prices.values())if(fresh(p)&&p.price>0&&!p.totw){
   if(!med.has(p.r))med.set(p.r,[])
   med.get(p.r).push(p.price)
  }
  for(const [r,a] of med)med.set(r,a.length>=3?a.sort((a,b)=>a-b)[Math.floor(a.length/2)]:0)
  for(const q of options.catalog){
   const id=key(q)
   all.set(id,{...all.get(id),...q,id})
  }
  const result=[]
  for(const q of all.values()){
   const p=prices.get(platform+'|'+key(q)),seen=fresh(p)
   if(seen&&p.price===0)continue
   const estimate=(!q.totw&&med.get(q.r))||options.prices[q.r<65?0:q.r<75?1:2]
   if(q.totw&&!seen&&!q.price)continue
   result.push({...q,u:true,price:seen?p.price:q.price||estimate,quote:seen?'seen':q.price?'manual':'estimate',at:seen?p.at:0})
  }
  return result
 }
 return {init,save,list,size:()=>cards.size,clear:async()=>{await rpc({op:'clear'});cards.clear();prices.clear();ready=true}}
}
function rank(d,owned,items,ok){
 const counts=new Map(),seen=new Set(owned.map(key))
 for(const q of owned)if(ok(q))for(const k of ['n','l','c'])counts.set(k+q[k],1+(counts.get(k+q[k])||0))
 const score=q=>{
  let bonus=0
  for(const r of d.rules||[])if(r.op!=='max'&&r.v){
   if(r.kind==='ids'&&r.values.includes(q[r.field]))bonus+=100
   if(r.kind==='tier'&&q.r>=r.values[0]&&q.r<=r.values[1]||r.kind==='above'&&q.r>=r.values||r.kind==='rare'&&q.rare||r.kind==='totw'&&q.totw)bonus+=30
  }
  if(d.rating)bonus+=Math.min(5,q.r-d.rating)
  if(d.chem)for(const k of ['c','n','l'])bonus+=Math.min(4,counts.get(k+q[k])||0)
  return bonus-2*Math.log2(1+q.price)+(q.quote==='seen'?1:0)
 }
 const must=(d.rules||[]).filter(r=>r.kind==='ids'&&r.op!=='max'&&r.v===d.pos.length)
 const sorted=items.filter(q=>must.every(r=>r.values.includes(q[r.field]))&&ok(q)&&!seen.has(key(q))&&(d.free||q.pos.some(p=>d.pos.includes(p)))).map(q=>[score(q),q]).sort((a,b)=>b[0]-a[0]||a[1].price-b[1].price).map(x=>x[1])
 const head=new Set()
 for(const r of d.rules||[])if(r.kind==='ids'&&r.v&&r.op!=='max'){
  const a=sorted.filter(q=>r.values.includes(q[r.field]))
  if(a.length)head.add(a[0])
  if(a.length)head.add(a.reduce((x,y)=>y.price<x.price?y:x))
 }
 if(!d.free)for(const p of new Set(d.pos)){
  if(!owned.some(q=>ok(q)&&q.pos.includes(p))){
   const item=sorted.find(q=>q.pos.includes(p));if(item)head.add(item)
  }
 }
 return [...new Set([...head,...sorted])]
}

// Only expand the purchase search after the owned-only pass.
async function plan(i,pool,options,tools){
 const {solver,sets,db,platform,abort,log,lookup}=tools
 const owned=await solver.solve(i,pool,{...options,market:false},log,abort)
 if(owned||!options.market)return owned
 await db.init()
 const d=sets[i],ok=solver.eligible(d,options)
 const tried=new Set(),eligiblePool=pool.filter(q=>q.u||options.trade)
 const have=new Set(pool.map(solver.key))
 const candidates=()=>rank(d,eligiblePool,db.list(options,platform),ok).filter(q=>!have.has(solver.key(q)))
 let best=null,verified=null,notice='',lookups=0
 const better=(a,b)=>a&&(!b||a.price<b.price||a.price===b.price&&a.value<b.value)
 const search=async list=>{
  if(!list.length)return null
  const res=await solver.solve(i,pool,{...options,catalog:list,onlyCatalog:true,runs:3,steps:4200},()=>{},abort)
  return res
 }
 for(const limit of [5,10,20]){
  if(abort())throw Error('계산 중지')
  const list=candidates()
  const group=list.slice(0,limit)
  log('구매 조합 탐색 · '+group.length+' / '+list.length+'명')
  const guess=await search(group)
  if(better(guess,best))best=guess
  if(lookup&&!notice){
   if(best?.s.every(q=>!q.buy||q.quote==='seen')){verified=best;break}
   const ordered=[...new Map([...(best?.s.filter(q=>q.buy)||[]),...group].map(q=>[key(q),q])).values()]
   for(const q of ordered){
    if(abort())throw Error('계산 중지')
    if(tried.has(key(q))||q.quote==='seen'||q.special||q.totw)continue
    if(lookups>=limit)break
    tried.add(key(q));lookups++
    log('매물 조회 '+lookups+' / '+limit+' · '+q.a)
    let result
    try{result=await lookup(q)}catch(e){if(abort())throw e;notice=e.message;break}
    if(result.state==='seen'||result.state==='empty')await db.save([], 'market',[{q,price:result.state==='seen'?result.price:0}],platform)
   }
   const refreshed=candidates(),byId=new Map(refreshed.map(q=>[key(q),q]))
   if(best){
    const s=best.s.map(q=>q.buy?(byId.has(key(q))?{...byId.get(key(q)),buy:true}:null):q)
    best=s.every(Boolean)?{...solver.check(i,s),s}:null
   }
   const sampled=refreshed.filter(q=>q.quote==='seen'&&(tried.has(key(q))||group.some(x=>key(x)===key(q)))).slice(0,20)
   const checked=await search(sampled)
   if(better(checked,verified))verified=checked
   if(best?.s.every(q=>!q.buy||q.quote==='seen')&&better(best,verified))verified=best
   if(verified)break
  }
  if(list.length<=limit||(!lookup&&best&&limit>=10)||notice)break
 }
 if(abort())throw Error('계산 중지')
 const result=verified||best
 if(result)return {...result,notice,lookups}
 if(notice)throw Error(notice+' · 매물 확인 미완료')
 return null
}
return {plan,create,parse,key,normalize,rank,ttl}
})()
if(typeof module!=='undefined')module.exports=Market27

