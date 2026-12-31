// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const test=require('node:test'),vm=require('node:vm'),fs=require('node:fs')
const source=fs.readFileSync(__dirname+'/pack-web.js','utf8')+'\nPackWeb'

// Small DOM for replaying EA's visible controls. No developer API, EA session
// or network access is used. Unmatched selectors return no results.
class Node {
 constructor(tag,cls='',text='',...children){
  Object.assign(this,{tag,className:cls,text,dataset:{},children:[]})
  this.put(...children)
 }
 put(...children){for(const n of children){n.parentElement=this;this.children.push(n)}return this}
 get innerText(){return [this.text,...this.children.map(n=>n.innerText)].filter(Boolean).join('\n')}
 getAttribute(k){return k==='class'?this.className:this[k]??null}
 getClientRects(){return this.hidden?[]:[1]}
 get descendants(){return this.children.flatMap(n=>[n,...n.descendants])}
 get root(){return this.parentElement?.root||this}
 contains(n){return n===this||this.descendants.includes(n)}
 compareDocumentPosition(n){const a=this.root.descendants;return a.indexOf(n)>a.indexOf(this)?4:2}
 matches(s){
  return s.split(',').some(part=>{
   const plain=part.replace(/\[([\w-]+)(\*?=)?["']?([^\]"']*)["']?\]/g,(_,key,op,val)=>{
    const got=this.getAttribute(key)
    return (op==='*='?got?.includes(val):op==='='?got===val:got!=null&&got!==false)?'':'#never'
   })
   const [tag,...classes]=plain.split('.')
   return (!tag||tag===this.tag)&&classes.every(c=>this.className.split(' ').includes(c))
  })
 }
 closest(s){return this.matches(s)?this:this.parentElement?.closest(s)}
 querySelectorAll(s){return this.descendants.filter(n=>n.matches(s))}
 querySelector(s){return this.querySelectorAll(s)[0]}
 remove(){this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}
 scrollIntoView(){this.scrolled=true}
 getBoundingClientRect(){return {left:480,top:426,width:512,height:48}}
 dispatchEvent(e){
  ;(this.events??=[]).push(e)
  if(e.type==='click')this.onClick?.()
 }
}
const el=(...args)=>new Node(...args)
const button=(text,fn)=>Object.assign(el('button','',text),{onClick:fn})
const image=path=>Object.assign(el('img'),{src:'https://static.invalid/'+path+'.png'})
function player(name='Jordan',rating='73',type='common',state='tradeable'){
 return el('li','listFUTItem selected','',el('div','player item '+type,'',
  el('span','name '+state,name),el('span','rating',rating),el('span','position','GK'),
  image('flags/32'),image('clubs/443'),image('leagues/11'),image('players/p103')))
}
function fixture(onDelay=()=>{}){
 const body=el('body'),document=el('html','','',body);document.body=body
 let club='RRB',active=true
 const calls=[]
 const Web={clubName:()=>club}
 const ctx={document,Web,window:{},MouseEvent:class{constructor(type,opts){Object.assign(this,{type},opts)}},
  setTimeout:(fn,delay)=>setImmediate(()=>{onDelay(delay);fn()}),getComputedStyle:()=>({visibility:'visible'})}
 const api=vm.runInNewContext(source,ctx).create({owner:club,guard:()=>active,lang:'en'})
 const view=(name,...children)=>{body.children=[];body.put(el('h1','title',name),...children)}
 const done=()=>view('Unassigned',el('h2','','You have no unassigned items.'))
 function panel(...labels){return el('div','ut-item-details-view','',...labels.map(text=>button(text,()=>{calls.push(text);done()})))}
 const inspect=()=>api.inspect(api.state().items[0])
 const store=(price=false,name='Silver Players Pack',tab='My Packs')=>{
  const open=button('Open Pack',()=>{calls.push(name);view('Unassigned',player(),panel('Send to My Club'))})
  const card=el('div','ut-store-pack-details-view is-tradeable','',
   el('h2','ut-store-pack-details-view--title','',el('span','',name)),
   el('div','ut-store-pack-details-view--footer','',open))
  if(price)card.put(el('div','currency-coins','400'))
  view('Packs',el('button','ea-filter-bar-item-view selected',tab),card)
  return open
 }
 return {api,body,view,calls,done,store,panel,inspect,stop:()=>active=false,change:()=>club='Another'}
}

test('Large Bronze Players Pack needs one real press sequence and a single opening',async()=>{
 const {api,store,calls}=fixture()
 const b=store(false,'Large Bronze Players Pack'),open=b.onClick
 b.text='Open';b.className='currency primary'
 b.onClick=()=>{}
 const dispatch=b.dispatchEvent.bind(b)
 b.dispatchEvent=e=>{
  dispatch(e)
  if(e.type==='mouseup'&&b.events[0].type==='mousedown'&&b.events[0].buttons===1){
   open();b.isConnected=false
  }
 }
 const result=await api.open(api.state().packs[0])
 assert.equal(result.screen,'items')
 assert(b.scrolled)
 assert.deepEqual(b.events.map(e=>[e.type,e.buttons,e.clientX,e.clientY]),[['mousedown',1,736,450],['mouseup',0,736,450]])
 assert.deepEqual(calls,['Large Bronze Players Pack'])
})
test('the same My Packs after a timeout is reported without issuing a second press',async()=>{
 const {api,store}=fixture()
 const b=store(false,'Large Bronze Players Pack')
 b.onClick=()=>{}
 await assert.rejects(api.open(api.state().packs[0]),{code:'unchanged'})
 assert.deepEqual(b.events.map(e=>e.type),['mousedown','mouseup','click'])
})

test('only open owned packs, never store offers, player picks, previews or priced buttons',async()=>{
 const {api,calls,store}=fixture()
 store()
 const [pack]=api.state().packs
 assert.equal(pack.name,'Silver Players Pack')
 for(const args of [[true],[false,'Player Pick'],[false,'Preview Pack'],[false,'Mixed Pack','Store Packs']]){
  store(...args)
  assert.equal(api.state().packs.length,0)
  await assert.rejects(api.open(pack),{code:'packs'})
 }
 assert.equal(calls.length,0)
 store()
 const result=await api.open(pack)
 assert.equal(result.screen,'items')
 assert.equal(result.items[0].q.faceId,'103')
 assert.equal(calls.length,1)
})

test('selected duplicate goes to SBC Storage, with no quick sell or bulk action',async()=>{
 const {api,calls,panel,view,inspect}=fixture()
 view('Unassigned',el('h2','','Untradeable Duplicates'),player('Logan','83','common','untradeable'),
  panel('Send to SBC Storage','Quick Sell 0','Quick Sell All','Send All to Club'))
 const item=await inspect()
 assert.equal(item.duplicate,true)
 assert.equal(item.q.u,true)
 assert.deepEqual([...item.actions],['storage'])
 await api.move(item,'storage')
 assert.deepEqual(calls,['Send to SBC Storage'])
 assert.equal(api.state().screen,'empty')
})

test('transfer list capacity and storage capacity do not trigger a fallback sale',async()=>{
 const {api,view,calls,panel,inspect}=fixture()
 view('New Items',player(),panel('Transfer List 100/100','Send to Transfer List','Quick Sell 94'))
 const item=await inspect()
 assert.equal(item.transferFull,true)
 assert.equal(item.actions.includes('transfer'),false)
 await assert.rejects(api.move(item,'quick'),{code:'quick'})
 view('New Items',player('Logan','83','common','untradeable'),panel('SBC Storage is full','Send to SBC Storage'))
 assert.equal((await inspect()).storageFull,true)
 assert.equal(calls.length,0)
})

test('an explicit quick sell rule still requires one identity and stable value',async()=>{
 const {api,view,calls,panel,inspect}=fixture()
 const menu=panel('Send to Transfer List','Quick Sell 96')
 view('Unassigned',player(),menu)
 const item=await inspect()
 assert.equal(item.coins,96)
 assert.equal(item.q.u,false)
 await assert.rejects(api.move(item,'quick'),{code:'quick'})
 menu.children[1].text='Quick Sell 92'
 await assert.rejects(api.move(item,'quick',{allowQuick:true}),{code:'quick'})
 view('Unassigned',player('Jordan','74'),menu)
 await assert.rejects(api.move(item,'quick',{allowQuick:true}),{code:'busy'})
 assert.equal(calls.length,0)
})

test('confirm only a matching one-player quick sell, never bulk or changed offers',async()=>{
 for(const [msg,ok] of [['Quick Sell this Item for 96 Coins?',true],['Quick Sell all 2 Items for 96 Coins?',false],['Quick Sell this Item for 99 Coins?',false],['Buy Now for 96 Coins?',false]]){
  const {api,view,calls,panel,inspect,body,done}=fixture()
  const menu=panel('Send to Transfer List','Quick Sell 96')
  menu.children[1].onClick=()=>body.put(el('div','ut-dialog-view',msg,button('Cancel'),button('Yes',()=>{calls.push('Yes');done()})))
  view('Pack Results',player(),menu)
  const action=api.move(await inspect(),'quick',{allowQuick:true})
  if(ok)await action;else await assert.rejects(action,{code:'dialog'})
  assert.equal(calls.length,Number(ok))
 }
})

test('unrecognized players, special, loan, and untradeable cards never expose quick sell',async()=>{
 for(const row of [player('Jordan','73','special'),player('Jordan','73','loan'),player('Jordan','73','common','untradeable'),player('','74')]){
  const {view,panel,inspect}=fixture()
  view('New Items',row,panel('Send to My Club','Quick Sell 90'))
  assert.equal((await inspect()).actions.includes('quick'),false)
 }
})

test('inactive or changed account blocks calls, ambiguous rows or unrelated dialogs require review',async()=>{
 const {api,calls,panel,view,inspect,stop,change}=fixture()
 view('Unassigned',player(),player(),panel('Send to My Club'))
 await assert.rejects(inspect(),{code:'ambiguous'})
 view('Unassigned',player(),panel('Send to My Club'),el('div','ut-dialog-view','Warning'))
 await assert.rejects(inspect(),{code:'dialog'})
 view('Unassigned',player(),panel('Send to My Club'))
 const item=await inspect()
 change()
 await assert.rejects(api.move(item,'club'),{code:'account'})
 stop()
 await assert.rejects(inspect(),{code:'account'})
 assert.equal(calls.length,0)
})

test('unknown receipts stop after one attempt even if stale success text is visible',async()=>{
 const {api,view,calls,panel,inspect}=fixture()
 const menu=panel('Send to Transfer List')
 menu.children[0].onClick=()=>calls.push('send')
 view('Unassigned',player(),menu,el('div','','Item sent to Transfer List'))
 await assert.rejects(api.move(await inspect(),'transfer'),{code:'uncertain'})
 assert.deepEqual(calls,['send'])
})

test('return from SBC to unassigned and resume owned packs after the last item',async()=>{
 const {api,view,store,panel}=fixture()
 const back=button('Store',()=>view('Store',unassigned,packs))
 back.className='ut-tab-bar-item'
 const unassigned=el('h1','','Unassigned')
 unassigned.onClick=()=>view('Unassigned',player(),panel('Send to Club'),back)
 const packs=el('h1','','Packs')
 packs.onClick=()=>store()
 view('SBC',back)
 assert.equal((await api.resume({items:true})).screen,'items')
 view('Unassigned',el('h2','','You have no unassigned items.'),back)
 assert.equal((await api.resume()).screen,'packs')
})

test('refresh a selection before moving one item; a different player or bulk panel cannot authorize quick sell',async()=>{
 const {view,body,inspect,api,calls,panel,done}=fixture()
 const old=player('Alex'),next=player('Taylor')
 old.className='listFUTItem'
 const side=panel('Send to Transfer List','Quick Sell 154')
 const fullName=el('div','name','Alex')
 side.put(fullName)
 side.children[0].onClick=()=>{calls.push('move');old.remove()}
 const footer=el('footer','','',button('Quick Sell All',done))
 old.querySelector('.name').onClick=()=>{old.className='listFUTItem selected';next.className='listFUTItem'}
 view('Unassigned',old,next,side,footer)
 const target=await inspect()
 assert.equal(target.q.a,'Alex')
 fullName.text='Taylor'
 await assert.rejects(api.move(target,'quick',{allowQuick:true}),{code:'quick'})
 fullName.text='Alex'
 body.put(el('footer','','',button('Quick Sell 154',done)))
 assert.ok(!(await inspect()).actions.includes('quick'))
 await api.move(target,'transfer')
 assert.equal(api.state().items[0].q.a,'Taylor')
 assert.deepEqual(calls,['move'])
})

test('a full transfer list is visible when the capacity is on a separate line, or reported only after a move',async()=>{
 const {view,body,inspect,api,panel}=fixture()
 const menu=panel('Send to Transfer List','Quick Sell 150')
 view('Unassigned',player(),menu,el('div','','Transfer List\n100 / 100'))
 assert.equal((await inspect()).transferFull,true)
 menu.children[0].onClick=()=>body.put(el('div','','Your transfer list is full.'))
 view('Unassigned',player(),menu)
 await assert.rejects(api.move(await inspect(),'transfer'),{code:'transferFull'})
})

test('non-player items may only be sent to the club',async()=>{
 const {view,inspect,api,panel,calls}=fixture()
 const row=el('li','listFUTItem selected','',el('div','item consumable','',el('span','name','Contract')))
 view('Unassigned',row,panel('Send to Club','Quick Sell 223','Send to Transfer List'))
 const current=await inspect()
 assert.equal(current.kind,'other')
 await assert.rejects(api.move(current,'transfer'),{code:'selected'})
 await api.move(current,'club')
 assert.deepEqual(calls,['Send to Club'])
})

test('acknowledge a single OK on capacity rejection only, then offer alternatives without retry',async()=>{
 const {view,body,inspect,api,panel,calls}=fixture()
 const menu=panel('Send to SBC Storage','Quick Sell 0')
 menu.children[0].onClick=()=>{
  calls.push('storage')
  const box=el('section','ut-dialog-view','You already have this player in SBC Storage.',
   button('OK',()=>{calls.push('OK');box.remove()}))
  body.put(box)
 }
 view('Unassigned',el('h2','','Untradeable Duplicates'),player('Lee','82','common','untradeable'),menu)
 await assert.rejects(api.move(await inspect(),'storage'),{code:'storageFull'})
 assert.equal((await inspect()).q.a,'Lee')
 assert.deepEqual(calls,['storage','OK'])
})

// Replay of the English FC 27 Unassigned list: there is a blank .name on
// the compact card and a second, populated .name beside the card.
function themedCard(name,rating,small=false){
 return el('div',(small?'small ':'')+'player item common ut-item-loaded','',
  el('div','main-view name',small?'':name),el('div','rating',rating),el('div','position','LM'),
  image('flags/dark/48'),image('leagues/light/68'),image('clubs/light/748'),image('players/p103'))
}
function themedRow(name,rating,untradeable=true,selected=true){
 return el('li','listFUTItem'+(selected?' selected':''),'',el('div','rowContent has-tap-callback','',
  themedCard(name,rating,true),el('div',untradeable?'name untradeable':'name',name)))
}
function themedButton(label,amount='',fn){
 const b=button('',fn)
 return b.put(el('span','btn-text',label),el('span','btn-subtext'+(amount?' currency-coins':''),amount))
}
function details(slides,...buttons){
 return el('div','DetailView','',el('div','slider','',...slides),el('div','DetailPanel','',el('div','ut-button-group','',...buttons)))
}
function group(label,subtitle,...rows){
 return el('section','ut-sectioned-item-list-view','',
  el('header','ut-section-header-view','',el('h2','title',label),el('div','subtitle',subtitle)),
  el('ul','itemList','',...rows))
}
test('EA English DOM: animated Open → Unassigned → My Club → SBC Storage → stale cache → exhausted',async()=>{
 let elapsed=0,afterBack=0,animated=false,back=false
 const {api,view,calls,body,inspect}=fixture(ms=>{
  if(animated&&(elapsed+=ms)>=7000){animated=false;unassigned(false)}
  if(back&&(afterBack+=ms)>=1000){back=false;store('Global Limits')}
 })
 const open=button('',()=>{calls.push('Open');view('Unassigned');animated=true})
 open.className='currency primary'
 open.put(el('span','text','Open'))
 function store(tab='My Packs'){
  const card=el('div','ut-store-pack-details-view is-untradeable','',
   el('div','ut-store-pack-details-view--title','',el('span','','x2 Silver Players Pack')),
   el('div','ut-store-pack-details-view--footer','',open))
  view('Packs',el('div','ut-store-hub-view','',el('button','ea-filter-bar-item-view selected',tab),card))
 }
 function finish(){
  calls.push('storage')
  const b=button('',()=>{back=true;store()})
  b.className='ut-navigation-button-control'
  view('Unassigned',el('div','ut-navigation-bar-view','',b),el('h2','','You have no unassigned items.'),
   el('div','','Item moved to SBC Storage'))
 }
 function unassigned(duplicateOnly){
  const a=themedCard('Kılınç','73'),b=themedCard('Nielsen','72')
  const slides=duplicateOnly?[b]:[el('div','tns-slide-active','',a),el('div','tns-item','',b)]
  const block=el('div','ut-unassigned-view')
  if(!duplicateOnly)block.put(group('Items','',themedRow('Kılınç','73')))
  block.put(group('Untradeable Duplicates','SBC Storage 51/100',themedRow('Nielsen','72',true,duplicateOnly)))
  const action=duplicateOnly?themedButton('Send to SBC Storage','',finish):themedButton('Send to My Club','',()=>{
   calls.push('club');unassigned(true);body.put(el('div','','Item Sent to My Club'))
  })
  const disabled=themedButton('This item cannot be traded')
  disabled.disabled=true
  const swap=button('Swap Duplicate Item from Club',()=>calls.push('swap'))
  block.put(details(slides,action,disabled,themedButton('Quick Sell','0',()=>calls.push('wrong')),swap))
  view('Unassigned',block)
 }
 store()
 const [pack]=api.state().packs
 assert.equal(pack.name,'x2 Silver Players Pack')
 assert.equal(pack.u,true)
 const result=await api.open(pack)
 assert.equal(result.items.length,2)
 const first=await inspect()
 assert.equal(first.duplicate,false)
 assert.deepEqual([first.q.a,first.q.n,first.q.l,first.q.c,first.q.u,first.q.incomplete],['Kılınç','48','68','748',true,false])
 assert.deepEqual([...first.actions],['club'])
 await api.move(first,'club')
 const second=await inspect()
 assert.equal(second.duplicate,true)
 assert.equal(second.storageFull,false)
 assert.deepEqual([...second.actions],['storage'])
 await api.move(second,'storage')
 assert.equal(api.state().screen,'empty')
 const finishView=await api.resume()
 assert.ok(afterBack>=1300)
 assert.equal(finishView.screen,'packs')
 assert.equal(finishView.packs.length,0)
 assert.equal(api.state().packs.length,0)
 await assert.rejects(api.open(pack),{code:'packs'})
 assert.deepEqual(calls,['Open','club','storage'])
})

test('EA DetailView: verify active preview before quick sell, ignoring inactive slides',async()=>{
 const {api,view,inspect,calls}=fixture()
 const row=themedRow('Kılınç','73',false)
 const active=el('div','tns-slide-active','',themedCard('Kılınç','73'))
 const inactive=el('div','tns-item','',themedCard('Other','85'))
 const panel=details([active,inactive],themedButton('Send to Transfer List'),themedButton('Quick Sell','91',()=>calls.push('quick')))
 view('Unassigned',group('Items','',row),panel)
 const card=await inspect()
 assert.equal(card.coins,91)
 assert.deepEqual([...card.actions],['transfer','quick'])
 active.className='tns-item'
 inactive.className='tns-slide-active'
 await assert.rejects(api.move(card,'quick',{allowQuick:true}),{code:'busy'})
 assert.equal(calls.length,0)
})

test('tradeable gold pack: a duplicate goes to Transfer List, never to the market or swap controls',async()=>{
 const {api,view,inspect,calls,done}=fixture()
 const preview=el('div','tns-slide-active','',themedCard('Zieliński','82'))
 const transfer=themedButton('Send to Transfer List','',()=>{calls.push('transfer');done()})
 const list=themedButton('List on Transfer Market','',()=>calls.push('wrong'))
 list.className='accordian'
 const menu=details([preview],list,button('Player Bio'),button('Swap Duplicate Item from Club',()=>calls.push('wrong')),
  transfer,button('Compare Price'),themedButton('Quick Sell','582',()=>calls.push('wrong')))
 view('Unassigned',group('Duplicates','',themedRow('Zieliński','82',false)),menu)
 const card=await inspect()
 assert.equal(card.q.u,false)
 assert.equal(card.duplicate,true)
 assert.equal(card.coins,582)
 assert.deepEqual([...card.actions],['transfer','quick'])
 await api.move(card,'transfer')
 assert.deepEqual(calls,['transfer'])
})

test('missing untradeable class does not infer a tradeable player without positive evidence',async()=>{
 const {view,inspect,calls}=fixture()
 const preview=themedCard('Chevalier','80')
 const list=themedButton('List on Transfer Market')
 const transfer=themedButton('Send to Transfer List')
 transfer.disabled=true
 const price=themedButton('Quick Sell','582',()=>calls.push('wrong'))
 const menu=details([preview],button('Send to My Club'),price,transfer)
 view('Unassigned',group('Items','',themedRow('Chevalier','80',false)),menu)
 const unknown=await inspect()
 assert.equal(unknown.q.u,null)
 assert.deepEqual([...unknown.actions],['club'])
 menu.querySelector('.ut-button-group').put(list)
 const blocked=await inspect()
 assert.equal(blocked.q.u,false)
 assert.equal(blocked.transferFull,true)
 assert.deepEqual([...blocked.actions],['club','quick'])
 assert.equal(calls.length,0)
})

test('vanity, consumable and badge item previews can only be kept, including when a coin value appears',async()=>{
 for(const type of ['vanity','consumable','badge']){
  const {api,view,inspect,calls,done}=fixture()
  const v=el('div','item large '+type,'',el('div','name','Club crest'))
  const row=el('li','listFUTItem selected','',el('div','small '+type+' item common'),el('div','name','Club crest'))
  const side=details([el('div','tns-slide-active','',v)],
   button('Send to My Club',()=>{calls.push('club');done()}),button('Send to Transfer List',()=>calls.push('wrong')),
   themedButton('Quick Sell','20',()=>calls.push('wrong')))
  view('Unassigned',group('Items','',row),side)
  const item=await inspect()
  assert.equal(item.kind,'other')
  assert.deepEqual([...item.actions],['club'])
  await api.move(item,'club')
  assert.deepEqual(calls,['club'])
 }
})

test('after a point SBC, reopen Store → Unassigned Items and wait for the list before resuming',async()=>{
 let waiting=false,elapsed=0
 const {api,view,panel,calls,body}=fixture(ms=>{
  if(waiting&&(elapsed+=ms)>=1100){
   waiting=false
   body.put(group('Items','',themedRow('Jauregizar','79',false)),panel('Send to My Club','Send to Transfer List'))
  }
 })
 const itemLink=el('h1','tileHeader','Unassigned Items')
 itemLink.onClick=()=>{calls.push('items');view('Unassigned');waiting=true}
 const tile=el('div','ut-unassigned-tile-view tile','',itemLink,el('div','','1'),el('div','','Items Remaining'))
 const store=button('Store',()=>{calls.push('store');view('Store',tile,button('Packs',()=>calls.push('wrong')))})
 store.className='ut-tab-bar-item icon-store'
 view('SBC',store)
 assert.equal((await api.resume({items:true})).items[0].q.a,'Jauregizar')
 assert.deepEqual(calls,['store','items'])
 assert.ok(elapsed>=1100)
 view('Home',tile)
 assert.equal((await api.resume()).screen,'items')
 assert.deepEqual(calls,['store','items','items'])
})

test('identical non-player consumables can be stored one by one without selling or losing the second',async()=>{
 const {api,view,panel,inspect,calls,done}=fixture()
 const copy=()=>el('li','listFUTItem','',el('div','small item consumable'),el('div','name','Training'))
 const a=copy(),b=copy(),side=panel('Send to My Club','Quick Sell 20')
 a.className+=' selected'
 side.children[0].onClick=()=>{
  calls.push('club')
  if(calls.length===1){a.remove();b.className+=' selected'}else done()
 }
 view('Unassigned',group('Items','',a,b),side)
 await api.move(await inspect(),'club')
 assert.equal(api.state().items.length,1)
 await api.move(await inspect(),'club')
 assert.equal(api.state().screen,'empty')
 assert.deepEqual(calls,['club','club'])
})
