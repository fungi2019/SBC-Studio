// SPDX-License-Identifier: GPL-3.0-only
// The caller supplies the unheld club inventory and scores read for this club.
// Ownership totals are separate from eligibility for automatic submission.
const ScoreSummary43=(()=>{
const row=(key,label)=>({key,label,count:0,known:0,points:0})
const positive=n=>Number.isSafeInteger(n)&&n>0
const evo={key:'evo',label:'Evolutions'}
function edition(q){
 const e=Protection.describe(q)
 return q.evo&&(e.kind==='base'||e.kind==='unknown')?evo:e
}
function bio(q,e){
 // A score on the old card is not evidence for an evolved version.
 if(!q.special||q.evo||!q.bioLabel||!positive(q.bioScore))return
 const named=Protection.describe({special:true,bioLabel:q.bioLabel})
 if(named.kind==='unknown'||named.key!==e.key)return
 if(q.edition?.key&&q.edition.key!==named.key)return
 return q.bioScore
}
function build(cards,scores,{physical=false,inventory=false}={}){
 const total=row('total','Total')
 const outside=inventory?row('outside','Excluding active squad'):null
 const groups=[row('bronze','Bronze'),row('silver','Silver'),row('gold','Gold'),row('special','Special')]
 const entries=new Map(),promos=new Map()
 let excluded=0
 for(const q of cards||[]){
  if(!q||q.loan||q.incomplete&&!inventory||!Number.isInteger(q.r)||q.r<45||q.r>99){
   excluded++
   continue
  }
  const key=physical?entries.size:Web.cardKey(q),e=edition(q),prior=entries.get(key)
  if(!prior){entries.set(key,{q,e,active:!!q.active});continue}
  // The inventory key omits face, edition and position. Never spend a
  // single observed score twice or assign it to an ambiguous variant.
  excluded++
  prior.active ||= !!q.active
  if(prior.e.key!==e.key||prior.q.faceId!==q.faceId||prior.q.pos?.[0]!==q.pos?.[0]||
     prior.q.bioFingerprint!==q.bioFingerprint||prior.q.u!==q.u||prior.q.rare!==q.rare||
     prior.q.bioScore!==q.bioScore||prior.q.bioLabel!==q.bioLabel)prior.ambiguous=true
  if(prior.e.key!==e.key)prior.e=Protection.describe({special:true})
 }
 for(const [key,{q,e,ambiguous,active}] of entries){
  const group=groups[e.kind!=='base'?3:q.r<65?0:q.r<75?1:2]
  const rows=[total,group]
  // Keep a separate denominator. An unread score on a squad member
  // does not make the remaining club score incomplete.
  if(outside&&!active)rows.push(outside)
  if(group===groups[3]){
   if(!promos.has(e.key))promos.set(e.key,row(e.key,e.label))
   rows.push(promos.get(e.key))
  }
  const value=physical?q.points:scores?.has(key)?scores.get(key):bio(q,e)
  const verified=!ambiguous&&positive(value)&&Number.isSafeInteger(total.points+value)
  for(const item of rows){
   item.count++
   if(verified){item.known++;item.points+=value}
  }
 }
 const sorted=[...promos.values()].sort((a,b)=>b.points-a.points||a.key.localeCompare(b.key,'en'))
 return {total,groups,promos:sorted,excluded,...(outside?{outside}:{})}
}
// Club picker rows can lack a name and portrait. Do not infer any value
// from rating. Require the same attributes, multiplicity and a single score.
const signature=q=>JSON.stringify([Web.cardKey(q),q.pos?.[0],q.u,q.faceId||'',q.special,
 edition(q).key,!!q.incomplete,q.bioFingerprint||'',q.rare??null])
function buckets(cards){
 const result=new Map()
 for(const q of cards){
  if(q.loan||q.incomplete||!q.r||!q.n||!q.l||!q.c||!q.pos?.[0]||typeof q.u!=='boolean'||
     typeof q.special!=='boolean'||q.evo==='unknown')continue
  const slot=JSON.stringify([q.r,String(q.n),String(q.l),String(q.c),q.pos[0],q.u,q.evo||'',q.special])
  if(!result.has(slot))result.set(slot,[])
  result.get(slot).push(q)
 }
 return result
}
// A name on one picker row and a face on a different row may both identify
// the same player. Assign each constrained observation to a distinct club
// card. Completely anonymous observations can fill any remaining slots.
function compatible(refs,hits){
 const names=new Set(),faces=new Set(),assigned=new Map()
 function assign(choices,seen){
  for(const q of choices){
   if(seen.has(q))continue
   seen.add(q)
   if(!assigned.has(q)||assign(assigned.get(q),seen)){
    assigned.set(q,choices)
    return true
   }
  }
  return false
 }
 for(const h of hits){
  const a=h.a?.trim().normalize('NFC'),id=String(h.faceId||'')
  if(!a&&!id)continue
  if(a&&names.has(a)||id&&faces.has(id))return false
  if(a)names.add(a)
  if(id)faces.add(id)
  const choices=refs.filter(q=>(!a||q.a?.trim().normalize('NFC')===a)&&(!id||!q.faceId||String(q.faceId)===id))
  if(!assign(choices,new Set()))return false
 }
 return true
}
function link(cards,rows){
 const observed=buckets(rows),out=new Map()
 for(const [slot,refs] of buckets(cards)){
  const hits=observed.get(slot)
  if(hits?.length!==refs.length||new Set(refs.map(Web.cardKey)).size!==refs.length)continue
  const n=hits[0].points
  if(!positive(n)||!hits.every(q=>q.points===n))continue
  if(compatible(refs,hits))for(const q of refs)out.set(Web.cardKey(q),n)
 }
 return out
}
function inventory(cards,entries=[]){
 const saved=new Map(entries),scores=new Map(),missing=new Set()
 for(const q of cards){
  if(q.loan)continue
  const k=Web.cardKey(q),n=saved.get(signature(q))
  if(positive(n))scores.set(k,n)
  else if(!bio(q,edition(q)))missing.add(k)
 }
 return {scores,missing,stats:build(cards,scores,{inventory:true})}
}
function encode(cards,scores){
 return cards.filter(q=>!q.loan&&positive(scores.get(Web.cardKey(q)))).map(q=>[signature(q),scores.get(Web.cardKey(q))])
}
function physical(rows){return build(rows,null,{physical:true})}
function transfers(rows){
 const states=['available','unsold','active']
 const players=rows.filter(q=>states.includes(q.status))
 const stats=physical(players)
 stats.states=states.map(key=>({...physical(players.filter(q=>q.status===key)).total,key})).filter(r=>r.count)
 return stats
}
return {build,link,inventory,encode,physical,transfers}
})()
if(typeof module!=='undefined')module.exports=ScoreSummary43
