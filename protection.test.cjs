// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test')
const assert=require('node:assert/strict')
const P=require('./protection')
function row(classes='common',attrs={},name=''){
 const player={className:'small player item '+classes+' ut-item-loaded',getAttribute:k=>attrs[k]}
 return {querySelector:s=>s==='.player.item'?player:s.includes('.rarity')&&name?{innerText:name}:null}
}
const regular={a:'Hero',r:87,special:false,n:'1',l:'2',c:'3'}
const special={...regular,special:true}
const edition=name=>P.read(row('special'),special,name)
test('bio update preserves protections and rejects conflicting identities, statuses and editions',()=>{
 const old={...special,active:true,u:true,pos:['CAM'],faceId:'123',bioFingerprint:'abc'}
 const fresh={...old,...edition('FUT Champions'),active:false,bioLabel:'FUT Champions',bioScore:2625,manualSpecial:true}
 const updated=P.bioUpdate(old,fresh)
 assert.equal(updated.bioLabel,'FUT Champions')
 assert.equal(updated.bioScore,2625)
 assert.equal(updated.active,true)
 assert.equal(updated.totw,false)
 assert.equal(updated.manualSpecial,undefined)
 assert.equal(old.bioLabel,undefined)
 assert.equal(P.bioUpdate(updated,fresh),null)
 assert.equal(P.bioUpdate({...old,active:false},{...fresh,active:true}).active,true)
 for(const diff of [{a:'Other'},{r:84},{n:'3'},{l:'4'},{c:'9'},{u:false},{pos:['ST']},{loan:true},
   {evo:'progress'},{incomplete:true},{special:false},{faceId:'456'},{bioFingerprint:'other'},{totw:true}]){
  assert.equal(P.bioUpdate({...old,...diff},fresh),null,JSON.stringify(diff))
  assert.equal(P.bioUpdate(old,{...fresh,...diff}),null,JSON.stringify(diff))
 }
 assert.equal(P.bioUpdate(old,{...fresh,bioLabel:'Team of the Week'}),null)
 assert.equal(P.bioUpdate({...old,edition:edition('Winter Wildcards').edition},fresh),null)
 assert.equal(P.bioUpdate(old,{...fresh,faceId:undefined}),null)
})
test('protected metadata is independent of player names, OVR, and collection order',()=>{
 const plain=P.read(row(),regular)
 assert.equal(plain.special,false)
 assert.equal(P.describe(plain).kind,'base')
 assert.equal(P.blocked(plain),false)
 assert.equal(P.blocked({...plain,active:true}),true)
 assert.equal(P.blocked({...plain,active:true},{active:false}),false)
 assert.equal(P.groups([plain]).length,0)
 assert.equal(regular.edition,undefined)
})
test('icon and hero groups require a distinct visible marker, not guessed from missing badges',()=>{
 const i=P.read(row('special icon'),special)
 const h=P.read(row('specials'),special,'Base Hero')
 assert.equal(P.describe(i).key,'icon')
 assert.equal(P.describe(h).key,'hero')
 assert(P.blocked(i)&&P.blocked(h))
 assert(!P.blocked(h,{heroes:false}))
 assert(P.blocked(i,{heroes:false}))
 assert.equal(P.describe(P.read(row('special'),{...special,c:undefined,l:undefined,incomplete:true})).kind,'unknown')
 assert.equal(P.describe(P.read(row('special hero icon'),special)).kind,'unknown')
})
test('EA specials rows stay protected before bio and use the matching Rarity label when supplied',()=>{
 const q={a:'Fujino',r:85,pos:['CAM'],n:'163',l:'2216',c:'116017',special:false}
 const raw=P.read(row('specials'),q)
 assert.equal(raw.edition.kind,'unknown')
 assert(raw.special&&P.blocked(raw))
 const bio=P.read(row('specials'),raw,'Rarity\nFUT Champions')
 assert.deepEqual(bio.edition,{kind:'promo',key:'promo:fut-champions',label:'FUT Champions'})
 assert.equal(P.describe({...raw,bioLabel:'FUT Champions'}).key,bio.edition.key)
 assert.equal(P.describe(P.read(row('specials'),raw,'Base Icon')).kind,'icon')
 assert.equal(P.describe(P.read(row('specials'),raw,'Team of the Week')).kind,'totw')
})
test('live Hero, Icon and tournament variants stay distinct and respect both family and group rules',()=>{
 const variants=['Debut International Icon','PL Barclaysmen Hero','UEFA Champions League RTTK',
  "UEFA Women's Champions League RTTK",'Ultimate Scream Hero','Winter Wildcards','Winter Wildcards Evolution',
  'Winter Wildcards Hero','Winter Wildcards Hero Red','Winter Wildcards ICON','Winter Wildcards ICON Red']
 const cards=variants.map(edition),groups=P.groups(cards)
 const known=groups.map(g=>g.key)
 assert.equal(groups.length,variants.length)
 assert(groups.every(g=>g.fresh&&g.kind==='promo'&&g.count===1))
 const icons=groups.filter(g=>g.family==='icon'),heroes=groups.filter(g=>g.family==='hero')
 assert.equal(icons.length,3)
 assert.equal(heroes.length,4)
 const opt={known,promos:[]}
 for(const c of cards){
  const e=P.describe(c)
  assert.equal(P.blocked(c,opt),!!e.family)
  assert(!P.blocked(c,{...opt,icons:false,heroes:false}))
  assert(P.blocked(c,{...opt,icons:false,heroes:false,promos:[e.key]}))
 }
 assert.equal(P.describe(cards.at(-1)).key,'promo:winter-wildcards-icon-red')
})
test('an unseen rarity name creates a protected group with a stable per-club key',()=>{
 const p=edition('Winter Wildcards'),same=edition(' Rarity \n winter   wildcards '),newer=edition('Example Campaign 29')
 const known=[p.edition.key]
 const groups=P.groups([p,same,newer,regular],known)
 assert.deepEqual(groups.map(v=>[v.key,v.count,v.fresh]),[
  ['promo:example-campaign-29',1,true],['promo:winter-wildcards',2,false]
 ])
 assert(P.groups([p],[])[0].fresh)
 assert(P.blocked(p))
 assert(!P.blocked(p,{known,promos:[]}))
 assert(P.blocked(newer,{known,promos:[]}))
 assert(P.blocked(p,{known,promos:known}))
 assert.deepEqual(known,['promo:winter-wildcards'])
})
test('old special and incomplete cards are excluded even with no group settings',()=>{
 const options={icons:false,heroes:false,active:false,promos:[],newPromos:false}
 for(const card of [special,{...regular,incomplete:true},{...regular,protected:true},{...regular,loan:true},{...regular,evo:'progress'},
  {...regular,special:undefined},null,{...special,edition:{kind:'base'}},{...special,edition:{kind:'promo',key:'no',label:'Fake'}}]){
  assert.equal(P.blocked(card,options),true)
 }
 assert.equal(P.describe({...special,bioLabel:'New Rarity'}).kind,'promo')
 assert.equal(P.blocked(regular,options),false)
 assert.equal(P.read(row('common'),special).special,true)
})
test('visible ID separates unknown designs without guessing official promotion names',()=>{
 const p=P.read(row('special',{'data-rarity-id':'701'}),special)
 const duplicate=P.read(row('special rarity-701'),special)
 const other=P.read(row('special rarity-702'),special)
 const list=P.groups([p,duplicate,other])
 assert.deepEqual(list.map(g=>[g.key,g.label,g.count]),[
  ['promo:id-701','Rarity #701',2],['promo:id-702','Rarity #702',1]
 ])
 assert(P.blocked(p))
 assert.equal(P.describe(P.read(row('special'),special,'<script>Bad</script>')).kind,'unknown')
 assert.equal(P.describe(P.read(row('special'),special,'n/a')).kind,'unknown')
})
test('a special class cannot be downgraded by a base label; an observed TOTW style cannot enable it',()=>{
 const q=P.read(row('special'),regular,'Gold Common')
 assert(q.special&&P.blocked(q))
 const t=P.read(row('special totw'),special)
 assert.equal(t.totw,undefined)
 assert.equal(P.describe(t).kind,'totw')
 assert(P.blocked(t))
 assert(!P.blocked({...t,totw:true}))
 assert(P.blocked({...t,totw:true,active:true}))
 assert.equal(P.describe({...special,totw:true}).kind,'totw')
})
