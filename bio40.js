// SPDX-License-Identifier: GPL-3.0-only
// Visible Club list → Player Bio → same Club page. Never infer an edition
// from an overall rating, name, or the generic "specials" style.
const Bio40=(()=>{
const clean=s=>String(s??'').normalize('NFC').replace(/[\s\uE000-\uF8FF]+/gu,' ').trim()
const one=a=>a.length===1?a[0]:null
const selected=e=>e?.classList?.contains('selected')
const usable=e=>e&&!e.disabled&&!e.closest?.('[disabled],.disabled,.actionTab')
const fail=()=>{throw Error('선수 상세 복귀 실패 · 클럽 목록을 확인하세요.')}
const face=e=>one([...new Set([...e.querySelectorAll('img')].map(x=>
 x.src?.match(/\/players\/(?:[^/]+\/)*p?(\d+)\./i)?.[1]).filter(Boolean))])||''
function stats(row){
 const s=clean(row.innerText).toUpperCase()
 for(const names of ['PAC SHO PAS DRI DEF PHY','DIV HAN KIC REF SPD POS']){
  const keys=names.split(' '),number='([1-9][0-9]?)'
  const patterns=[
   keys.map(k=>k+'\\s*:?\\s*'+number).join('\\s*'),
   keys.map(k=>number+'\\s*'+k).join('\\s*'),
   keys.join('\\s*')+'\\s*'+keys.map(()=>number).join('\\s+')
  ]
  for(const pattern of patterns){
   const hits=[...s.matchAll(new RegExp('\\b'+pattern+'\\b','g'))]
   if(hits.length===1)return hits[0].slice(1).join('-')
  }
 }
 return ''
}
// Different variants can share name, rating and badges. Don't cache rows
// without six visible face stats and the complete player identity.
function fingerprint(row,q){
 if(!q?.special||q.incomplete||q.loan||q.evo||!q.a||!q.r||!q.n||!q.l||!q.c||!q.pos?.[0])return ''
 const ratings=stats(row)
 return ratings?JSON.stringify([clean(q.a),q.r,q.n,q.l,q.c,q.pos[0],q.u,face(row),ratings]):''
}
function matches(pinned,row,q,read){
 const p=pinned&&read(pinned)
 if(!p||p.loan||p.evo||p.special!==q.special||clean(p.a)!==clean(q.a)||p.r!==q.r||
  q.pos?.[0]&&p.pos?.[0]!==q.pos[0]||['n','l','c'].some(k=>q[k]&&q[k]!==p[k]))return false
 const photo=face(row),ratings=stats(row)
 return !(photo&&face(pinned)&&photo!==face(pinned)||ratings&&stats(pinned)&&ratings!==stats(pinned))
}
function detail(article,row,q,{list,read}){
 const pinned=one(list('li.listFUTItem',article))
 if(!matches(pinned,row,q,read))return null
 const rarity=one(list('.ut-item-bio-row-view',article).filter(e=>/^rarity$/i.test(clean(e.querySelector('h1')?.innerText))))
 const label=clean(rarity?.querySelector('h2.label')?.innerText)
 if(!label||label.length>88||/[<>\u0000-\u001F\u202A-\u202E\u2066-\u2069]/u.test(label))return null
 const points=Number(clean(article.innerText).match(/\bScore:\s*([\d,]+)\b/i)?.[1].replaceAll(',',''))||0
 const rare=/^(?:(?:Gold|Silver|Bronze) )?Rare$/i.test(label)
 const totw=/^(?:(?:Gold|Silver|Bronze) )?(?:Team of the Week|TOTW|In[- ]?Form)$/i.test(label)
 return {label,points,rare,totw}
}
// Score-only reads never apply rarity, cached data, or OVR-derived values.
// Compare the list card, the pinned Bio card and the card after navigating back.
const scoreStamp43=(row,q)=>JSON.stringify([q.special,q.u,q.pos?.[0],face(row),stats(row)])
function scoreDetail43(article,row,q,{list,read,key},reference){
 const pinned=one(list('li.listFUTItem',article)),p=pinned&&read(pinned)
 if(!p||p.loan||key(p)!==key(q)||p.special!==q.special||p.pos?.[0]!==q.pos?.[0]||p.u!==q.u)return null
 const cls=pinned.querySelector('.player.item')?.className||''
 if(!cls||/\b(?:loan|ut-item-loading)\b/i.test(cls))return null
 const photo=face(row),ratings=stats(row),shown=stats(pinned)
 if(photo&&face(pinned)!==photo||ratings&&shown&&shown!==ratings)return null
 if(q.incomplete&&(!photo||!q.n||!(q.l||q.c)))return null
 const labels=list('.ut-item-bio-row-view',article).filter(e=>/^rarity$/i.test(clean(e.querySelector('h1')?.innerText)))
 const rarity=clean(one(labels)?.querySelector('h2.label')?.innerText)
 if(labels.length>1||reference?.bioLabel&&clean(reference.bioLabel)!==rarity)return null
 const text=clean(article.innerText)
 const raw=one([...text.matchAll(/\bScore:\s*(\S+)/gi)])?.[1]
 if(!raw||!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)||/\bScore:\s*[\d,]+\s+\d/i.test(text))return null
 const points=Number(raw.replaceAll(',',''))
 return Number.isSafeInteger(points)&&points>0?{points,rarity}:null
}
function cacheFor(owner,key){
 if(owner.bio40)return owner.bio40
 const map=new Map()
 for(const q of owner.reference||[]){
  if(!q.special||q.loan||q.evo||q.incomplete)continue
  const k=key(q)
  map.set(k,map.has(k)||!q.bioFingerprint||!q.bioLabel?null:
   {fp:q.bioFingerprint,label:q.bioLabel,points:q.bioScore})
 }
 return owner.bio40=map
}
function apply(row,q,info,fp,protection){
 if(!info)return false
 const named=protection.describe({special:true,bioLabel:info.label})
 if(named.kind==='unknown')return false
 const edition=protection.read(row,q,info.label).edition
 const previous=protection.describe(q)
 // An explicit visible edition conflicting with a bio invalidates the
 // association. A numeric-only marker can be resolved by a full label.
 if(edition.key!==named.key||
    previous.kind!=='unknown'&&previous.key!==edition.key&&
    !/^promo:id-\d+$/.test(previous.key)&&previous.kind!==edition.family)return false
 Object.assign(q,{edition,bioLabel:info.label,bioScore:info.points||0,bioFingerprint:fp,
  totw:edition.kind==='totw'})
 return true
}
async function enrich(data,owner,api){
 const {rows,key,check,guard,tap,sleep,list,log,read,protection}=api
 const articles=()=>list('.ut-player-bio-view')
 const bars=()=>list('.ut-navigation-bar-view.navbar-style-secondary').filter(
  e=>/^player bio$/i.test(clean(e.innerText)))
 const back=()=>{
  const nav=one(bars())
  const button=nav&&one(list('.ut-navigation-button-control',nav))
  return usable(button)?button:null
 }
 const button=()=>{
  const el=one(list('.DetailPanel button.more').filter(e=>/^player bio$/i.test(clean(e.innerText))))
  return usable(el)?el:null
 }
 const pause=async(fn,count=18)=>{
  for(let i=0;i<count;i++){
   guard()
   const value=fn()
   if(value)return value
   await sleep(100)
  }
  guard()
  return null
 }
 const same=(row,q)=>{
  const p=row&&read(row)
  return p&&key(p)===key(q)&&p.special===q.special&&p.u===q.u&&p.pos?.[0]===q.pos?.[0]
 }
 const current=()=>{
  const page=rows()
  return page.length===data.length&&data.every((q,i)=>same(page[i],q))?page:null
 }
 const verify=()=>{
  check()
  if(articles().length||bars().length)return fail()
  return current()||fail()
 }
 verify()
 const probe=owner.scoreProbe,cache=probe?null:cacheFor(owner,key)
 const stamp=probe?scoreStamp43:fingerprint
 const keys=data.map(key)
 for(const [i,q] of data.entries()){
  const k=keys[i]
  if(q.loan||(probe?!probe.targets.has(k):!q.special||q.evo))continue
  if(keys.indexOf(k)!==keys.lastIndexOf(k)){
   if(probe){probe.found.delete(k);probe.seen.set(k,null)}
   else cache.set(k,null)
   continue
  }
  // Closing Player Bio can recreate the list. Never fingerprint a detached row.
  const row=rows()[i]
  if(!same(row,q))return fail()
  const cls=row.querySelector('.player.item')?.className||''
  if(/\b(?:loan|ut-item-loading)\b/i.test(cls))continue
  if(!probe&&!/\b(?:specials?|promo|icon|hero|totw|inform)\b/i.test(cls))continue
  const fp=stamp(row,q),id=face(row)
  if(probe){
   const ref=probe.targets.get(k)
   if(!cls||q.evo==='unknown'||q.incomplete&&(!id||!q.n||!(q.l||q.c))||
      probe.seen.has(k)&&probe.seen.get(k)!==fp||
      ref&&(ref.special!==q.special||ref.u!==q.u||ref.pos?.[0]!==q.pos?.[0]||
       ref.faceId&&String(ref.faceId)!==id||ref.bioFingerprint&&ref.bioFingerprint!==fingerprint(row,q))){
    probe.found.delete(k);probe.seen.set(k,null);continue
   }
   probe.seen.set(k,fp)
   if(probe.found.has(k))continue
  }else{
   const saved=cache.get(k)
   // Keep identity evidence even if Bio is unavailable on this pass.
   if(id)q.faceId=id
   if(fp)q.bioFingerprint=fp
   if(fp&&saved?.fp===fp&&apply(row,q,saved,fp,protection))continue
  }
  const pick=()=>{
   check()
   const live=rows()[i]
   if(!same(live,q)||stamp(live,q)!==fp||articles().length||bars().length)return fail()
   return live
  }
  const chosen=()=>{
   const live=pick()
   return selected(live)&&rows().filter(selected).length===1?live:null
  }
  const anchor=()=>{
   const live=pick()
   const el=one(list('.rowContent.has-tap-callback',live))||
    list('.name',live).find(x=>clean(x.innerText)===clean(q.a))||live
   return usable(el)&&!el.closest('button,[role=button]')?el:null
  }
  const open=()=>chosen()&&button()
  log((probe?'선수 점수 확인 · ':'특수 카드 확인 · ')+q.a+' '+q.r)
  if(!chosen()){
   const el=anchor()
   if(!el)continue
   await tap(el,{},anchor)
  }
  const action=await pause(open,10)
  if(!action){verify();continue}
  const target=chosen()
  await tap(action,{},open)
  let last='',info=null
  await pause(()=>{
   const article=one(articles())
   if(!article||!back())return false
   const marked=rows().filter(selected)
   if(marked.length&&!same(one(marked),q))return false
   const value=probe?scoreDetail43(article,target,q,api,probe.targets.get(k)):detail(article,target,q,api)
   if(!value){if(probe)last='';return false}
   const token=JSON.stringify(value)
   if(last===token){info=value;return true}
   last=token
  },24)
  if(articles().length||bars().length){
   const exit=back()
   if(!exit)return fail()
   await tap(exit,{},back)
  }
  // A missed click can leave the original listing intact. A different
  // page, an unresolved overlay or a changed club must stop the scan.
  const restored=await pause(()=>!articles().length&&!bars().length&&current(),25)
  if(!restored)return fail()
  check()
  const live=restored[i]
  if(!selected(live)||restored.filter(selected).length!==1||stamp(live,q)!==fp)continue
  if(probe){
   if(info)probe.found.set(k,info.points)
   continue
  }
  if(apply(live,q,info,fp,protection)&&fp)cache.set(k,{fp,label:q.bioLabel,points:q.bioScore})
 }
 verify()
}
return {fingerprint,detail,enrich}
})()
if(typeof module!=='undefined')module.exports=Bio40
