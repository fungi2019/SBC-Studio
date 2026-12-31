// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const code=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
const source=code('pack-web.js')+'\n'+code('score-transfer.js')+'\nScoreTransfer43'
const card=(a,score,extra)=>({a,score,r:88,pos:'CB',...extra})
function fixture(data,o={}){
 const taps=[],events=[]
 let current=o.start??0,open=o.bio,owner='FC',title='Transfer List',stop=false,delays=0
 const el=(innerText='',children={},click)=>({
  innerText,children,querySelectorAll(sel){
   const value=children[sel]
   return (typeof value==='function'?value():value)||[]
  },
  querySelector(sel){return this.querySelectorAll(sel)[0]},
  getClientRects(){return this.hidden?[]:[1]},closest(){return null},
  classList:{contains:()=>false},getBoundingClientRect:()=>({left:1,top:1,width:10,height:10}),
  scrollIntoView(){root.scrollTop=200},
  dispatchEvent(e){if(e.type==='click'){assert.ok(click,'unexpected control');click()}}
 })
 const row=(i,pinned=false)=>{
  const q=data[i]
  if(q.other)return el('Consumable')
  const name=el(pinned&&q.wrong?'Someone else':q.a,{},()=>{
   assert.ok(!pinned)
   taps.push('row'+i);current=i
   if(!o.stale)open=false
  })
  const player=Object.assign(el(),{className:'small player item '+(q.special?'specials':'common')+' ut-item-loaded'})
  const r=el(q.a,{'.name':[el(''),name],'.rating':[el(String(q.r))],'.position':[el(q.pos)],
   '.player.item':[player],img:[{src:'/players/p'+(q.face||1)+'.png'}]})
  r.classList.contains=key=>key==='selected'&&current===i
  return r
 }
 const root=el()
 root.scrollTop=37
 const groups=[]
 for(const section of new Set(data.map(q=>q.section||'Available Items'))){
  groups.push(el('',{'h2.title':[el(section)],'.itemList li.listFUTItem':data.flatMap((q,i)=>
   (q.section||'Available Items')===section?[row(i)]:[])}))
 }
 root.children['.ut-sectioned-item-list-view']=groups
 const more=el('Player Bio',{},()=>{taps.push('bio'+current);open=true})
 const other=el('List on Transfer Market',{},()=>assert.fail('listing must not be touched'))
 const back=el('',{},()=>{taps.push('back');open=false})
 const nav=el('Player Bio',{'.ut-navigation-button-control':[back]})
 const bio=()=>{
  const q=data[current]
  const rarity=el('',{h1:[el('Rarity')],'h2.label':[el(q.special?'FC Heritage':'Gold Rare')]})
  return el(q.a+'\nPlayer Details\nScore: '+q.score+'\nRarity\nGold Rare',
   {'li.listFUTItem':[row(current,true)],'.ut-item-bio-row-view':[rarity]})
 }
 const document=el('',{
  '.ut-transfer-list-view':[root],
  '.DetailPanel button.more':()=>open||data[current]?.noBio?[other]:[other,more],
  '.ut-navigation-bar-view.navbar-style-secondary':()=>open?[nav]:[],
  '.ut-player-bio-view':()=>open?[bio()]:[]
 })
 const Web={clubName:()=>owner,title:()=>title}
 const api=vm.runInNewContext(source,{document,Web,window:{},
  getComputedStyle:()=>({visibility:'visible'}),MouseEvent:class{constructor(type){this.type=type}},
  setTimeout:fn=>{if(++delays===o.stopAt)stop=true;queueMicrotask(fn)}})
 const context={taps,events,root,groups,more,back,document,owner:v=>owner=v,title:v=>title=v,
  state:()=>({current,open,delays}),run:fn=>api.read({owner:'FC',lang:'en',
   guard(){if(stop)throw Error('USER STOP')},onPage(i,n){events.push([i,n]);fn?.(i)}})}
 return context
}
test('physical copies count separately with the exact Bio score, selected row, scroll and sections preserved',async()=>{
 const f=fixture([card('Mapi León','14,000'),card('Mapi León','14,000'),{other:true},
  card('Another','2,625',{section:'Unsold Items',special:true}),
  card('Active','8300',{section:'Active Transfers'}),card('Sold','999',{section:'Sold Items'})])
 const {rows}=await f.run()
 assert.deepEqual(Array.from(rows,q=>[q.a,q.points,q.status,q.bioLabel,q.special]),[
  ['Mapi León',14000,'available','Gold Rare',false],['Mapi León',14000,'available','Gold Rare',false],
  ['Another',2625,'unsold','FC Heritage',true],['Active',8300,'active','Gold Rare',false]])
 assert.deepEqual(f.events,[[1,4],[2,4],[3,4],[4,4]])
 assert.deepEqual(f.taps,['bio0','row1','bio1','row3','bio3','row4','bio4','row0'])
 assert.equal(f.root.scrollTop,37)
 assert.equal(f.state().current,0)
 assert.equal(f.state().open,false)
})
test('a previously opened Player Bio is restored, and the last Bio closes only with its own back',async()=>{
 const data=[card('First','123'),card('Second','8,300')]
 const f=fixture(data,{start:1,bio:true})
 const r=await f.run()
 assert.deepEqual(Array.from(r.rows,q=>q.points),[123,8300])
 assert.equal(f.state().current,1)
 assert.equal(f.state().open,true)
 const g=fixture(data.slice(0,1))
 await g.run()
 assert.deepEqual(g.taps,['bio0','back'])
})
test('unknown Bio, mismatched pinned card, bad numbers and ambiguous controls never infer a score',async()=>{
 const f=fixture([card('Unavailable','114',{noBio:true}),card('Mismatch','3000',{wrong:true}),
  card('Malformed','10,00'),card('Ambiguous','100\nScore: 9,000'),card('Normal','950')])
 const r=await f.run()
 assert.deepEqual(Array.from(r.rows,q=>q.points),[null,null,null,null,950])
 assert.deepEqual(Array.from(r.rows,q=>q.bioLabel),['','','Gold Rare','Gold Rare','Gold Rare'])
 assert.ok(!f.taps.includes('bio0'))
 const g=fixture([card('One','345')])
 g.document.children['.DetailPanel button.more']=[g.more,g.more]
 assert.equal((await g.run()).rows[0].points,null)
 assert.deepEqual(g.taps,[])
})
test('a stale Bio is never reused for a second copy',async()=>{
 const f=fixture([card('Same','14000'),card('Same','500')],{stale:true})
 const r=await f.run()
 assert.deepEqual(Array.from(r.rows,q=>q.points),[14000,null])
})
test('stop, changed owner, reordered rows and wrong title prevent subsequent gestures',async()=>{
 const data=[card('First','302'),card('Second','503')]
 const f=fixture(data,{stopAt:1})
 await assert.rejects(f.run(),/USER STOP/)
 assert.deepEqual(f.taps,['bio0'])
 assert.equal(f.state().delays,1)
 const g=fixture(data)
 await assert.rejects(g.run(()=>g.owner('Another')),/signed-in club/)
 assert.deepEqual(g.taps,['bio0'])
 const h=fixture(data)
 await assert.rejects(h.run(()=>h.groups[0].children['.itemList li.listFUTItem'].reverse()),/Transfer List changed/)
 assert.deepEqual(h.taps,['bio0'])
 const j=fixture(data)
 j.title('Transfer Targets')
 await assert.rejects(j.run(),/Open the Transfer List/)
 assert.deepEqual(j.taps,[])
})
