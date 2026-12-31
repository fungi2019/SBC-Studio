// SPDX-License-Identifier: GPL-3.0-only
// Read only the card being evaluated. A visible rarity name or distinct
// card design identifies a group. Neither a rating nor a player's name does.
const Protection=(()=>{
const clean=value=>String(value??'').normalize('NFKC').replace(/[\s\uE000-\uF8FF]+/gu,' ').trim()
const safe=value=>{
 const s=clean(value)
 return s.length<=88&&!/[<>\u0000-\u001F\u202A-\u202E\u2066-\u2069]/u.test(s)?s:''
}
const base=()=>({kind:'base',key:'base',label:'Base'})
const unknown=()=>({kind:'unknown',key:'unknown',label:'Unknown special'})
const icon=()=>({kind:'icon',key:'icon',label:'ICON'})
const hero=()=>({kind:'hero',key:'hero',label:'Hero'})
const totw=()=>({kind:'totw',key:'totw',label:'TOTW'})
const slug=v=>clean(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')
const promo=(label,code,family)=>({kind:'promo',key:'promo:'+(code||slug(label)),label,
 ...(family?{family}:{})})
const familyOf=s=>/\bicons?\b/i.test(s)?'icon':/\bhero(?:es)?\b/i.test(s)?'hero':null
function rarity(text){
 const label=safe(text).replace(/^rarity\s*[:\-]?\s+/i,'')
 if(!label||!slug(label)||/^(?:specials?(?: item)?|rarity|other|unknown(?: special)?|unavailable|any|n\/a|none|loading|\d+)$/i.test(label))return unknown()
 if(/^(?:base )?icons?$/i.test(label))return icon()
 if(/^(?:base )?(?:FUT )?hero(?:es)?$/i.test(label))return hero()
 if(/^(?:(?:gold|silver|bronze) )?(?:team of the week|totw|in[- ]?form)$/i.test(label))return totw()
 if(/^(?:(?:gold|silver|bronze) )?(?:common|rare|base|normal)$/i.test(label))return base()
 // Campaign variants remain separate groups even when they are also Icons
 // or Heroes. Both the family rule and the individual group rule apply.
 return promo(label,null,familyOf(label))
}
function read(row,q,rarityLabel){
 const card=row?.matches?.('.player.item')?row:row?.querySelector?.('.player.item')
 const css=String(card?.className||'')
 const attr=k=>card?.getAttribute?.(k)||row?.getAttribute?.(k)||''
 const label=rarityLabel||attr('data-rarity-name')||attr('data-rarity')||
  row?.querySelector?.('.ut-item-rarity,.itemRarity,.rarity')?.innerText
 const named=rarity(label)
 const id=attr('data-rarity-id')||css.match(/(?:^|\s)(?:rarity|rareflag)[-_]?(\d{1,8})(?=$|\s)/i)?.[1]
 const iconMarker=/(?:^|[\s_-])icons?(?=$|[\s_-])/i.test(css)
 const heroMarker=/(?:^|[\s_-])hero(?:es)?(?=$|[\s_-])/i.test(css)
 const special=q.special||q.incomplete||/(?:^|[\s_-])(?:specials?|promo|ut-item-loading)(?=$|[\s_-])/i.test(css)
 let edition
 if((iconMarker||named.kind==='icon'||named.family==='icon')&&(heroMarker||named.kind==='hero'||named.family==='hero'))edition=unknown()
 else if(named.kind==='promo')edition=promo(named.label,null,named.family||(iconMarker?'icon':heroMarker?'hero':null))
 else if(iconMarker||named.kind==='icon')edition=icon()
 else if(heroMarker||named.kind==='hero')edition=hero()
 else if(q.totw||named.kind==='totw'||/(?:^|[\s_-])(?:totw|inform)(?=$|[\s_-])/i.test(css))edition=totw()
 else if(special&&/^\d{1,8}$/.test(id))edition=promo('Rarity #'+id,'id-'+id)
 else if(!special&&q.special===false)edition=base()
 else edition=unknown()
 return {...q,special:edition.kind!=='base',edition}
}

// Filtering a rarity in the Web App can confirm TOTW after an otherwise
// anonymous special was scanned. A style alone never sets q.totw.
function describe(q){
 if(!q||typeof q!=='object')return unknown()
 const e=q.edition
 if(e?.kind==='promo'&&/^promo:[\p{L}\p{N}_:-]{1,98}$/u.test(e.key)&&safe(e.label)&&!/^promo:id-\d+$/.test(e.key)){
  const family=['icon','hero'].includes(e.family)?e.family:familyOf(e.label)
  return promo(safe(e.label),e.key.slice(6),family)
 }
 if(q.bioLabel){
  const fromBio=rarity(q.bioLabel)
  if(fromBio.kind!=='base'&&fromBio.kind!=='unknown')return fromBio
 }
 if(e?.kind==='icon')return icon()
 if(e?.kind==='hero')return hero()
 if(q.totw===true||e?.kind==='totw')return totw()
 if(e?.kind==='promo'&&/^promo:id-\d{1,8}$/.test(e.key)&&safe(e.label))return promo(safe(e.label),e.key.slice(6))
 if(!q.incomplete&&q.special===false&&(!e||e.kind==='base'))return base()
 return unknown()
}
// Caller checks uniqueness and club ownership. Only fill a missing Bio, never
// replace a different edition or copy card eligibility from another observation.
function bioUpdate(old,fresh){
 if(!old||!fresh||old.bioLabel||!fresh.bioLabel||!fresh.edition)return null
 if([old,fresh].some(q=>q.special!==true||q.loan||q.evo||q.incomplete||!safe(q.a)||
    !Number.isInteger(q.r)||q.r<45||q.r>99||!q.pos?.[0]||typeof q.u!=='boolean'||
    !q.n||!q.c||!q.l))return null
 if(clean(old.a)!==clean(fresh.a)||old.r!==fresh.r||old.u!==fresh.u||old.pos[0]!==fresh.pos[0]||
    ['n','l','c'].some(k=>String(old[k])!==String(fresh[k]))||
    old.faceId&&String(old.faceId)!==String(fresh.faceId)||
    old.bioFingerprint&&old.bioFingerprint!==fresh.bioFingerprint)return null
 const named=rarity(fresh.bioLabel),prior=describe(old),edition=describe(fresh)
 if(!['promo','hero','icon','totw'].includes(named.kind)||named.key!==fresh.edition.key||
    named.key!==edition.key||named.kind!==fresh.edition.kind||
    prior.kind!=='unknown'&&prior.key!==edition.key||
    (named.kind==='totw')!==(fresh.totw===true))return null
 const updated={...old,edition,bioLabel:safe(fresh.bioLabel),bioScore:fresh.bioScore||0,
  bioFingerprint:fresh.bioFingerprint||'',totw:named.kind==='totw'}
 if(fresh.faceId)updated.faceId=fresh.faceId
 if(fresh.active)updated.active=true
 return updated
}
// Pass the last *confirmed* keys for this club. Do not use a global catalogue:
// first seen means new in this inventory, not newly released by EA.
function groups(cards,previousKeys=[]){
 const seen=new Set(previousKeys),map=new Map()
 for(const card of cards||[]){
  const e=describe(card)
  if(e.kind==='base')continue
  const row=map.get(e.key)
  if(row)row.count++
  else map.set(e.key,{...e,count:1,fresh:e.kind==='promo'&&!seen.has(e.key)})
 }
 return [...map.values()].sort((a,b)=>a.key.localeCompare(b.key,'en'))
}
const has=(list,value)=>Array.isArray(list)?list.includes(value):list instanceof Set&&list.has(value)
// Additions to existing protections only. A false result does not grant
// permission to place, submit or sell an otherwise unsupported card.
function blocked(q,policy={}){
 if(!q||q.protected||q.loan||q.evo||q.incomplete||q.active&&policy.active!==false)return true
 const e=describe(q)
 if(e.kind==='base')return false
 if(e.kind==='icon')return policy.icons!==false
 if(e.kind==='hero')return policy.heroes!==false
 if(e.kind==='totw')return q.totw!==true
 if(e.kind==='promo'){
  if(e.family==='icon'&&policy.icons!==false||e.family==='hero'&&policy.heroes!==false)return true
  const chosen=policy.promos
  return !Array.isArray(chosen)&&!(chosen instanceof Set)||has(chosen,e.key)||
   (policy.newPromos!==false&&!has(policy.known,e.key))
 }
 return true
}
return {read,describe,groups,blocked,bioUpdate}
})()
if(typeof module!=='undefined')module.exports=Protection
