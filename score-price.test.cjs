// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
function element(innerText='',children={}){
 return {innerText,children,getClientRects(){return this.hidden?[]:[1]},
  closest:()=>null,querySelectorAll:s=>children[s]||[],querySelector:s=>children[s]?.[0],
  dispatchEvent(){assert.fail('Unexpected EA interaction')}}
}
function player(a,r,cls='common'){
 return element(a,{'.name':[element(''),element(a)],'.rating':[element(String(r))],
  '.position':[element('CM')],'.player.item':[Object.assign(element(),{className:'small player item '+cls})]})
}
function fixture(){
 const box={hidden:true,children:[],replaceChildren(...items){this.children=items}}
 const root=element(),dom={'.ut-transfer-list-view':[root]}
 const document=element('',dom)
 document.createElement=tag=>({tag})
 const state={title:'Transfer List',locale:'ko-KR'}
 const api=vm.runInNewContext(source('score-transfer.js')+'\n'+source('score-price.js')+'\nScorePrice43',
  {document,Web:{title:()=>state.title},getComputedStyle:()=>({visibility:'visible'})})
 const {tick}=api.mount({$:id=>id==='price43'&&box,language31:{locale:()=>state.locale}})
 function select(...rows){root.children['.ut-sectioned-item-list-view .itemList li.listFUTItem.selected']=rows}
 const bio=row=>dom['.ut-player-bio-view']=[element('',{'li.listFUTItem':[row]})]
 return {state,box,select,bio,tick,link:()=>box.children.find(x=>x.tag==='a')}
}
test('one user-opened FUTBIN link carries only the exact OVR and stays put across idle polls',()=>{
 const f=fixture()
 f.select(player('Mapi León',90));f.tick()
 const link=f.link()
 assert.equal(f.box.hidden,false)
 assert.equal(link.href,'https://www.futbin.com/27/players?player_rating=90-90')
 assert.equal(link.target,'_blank')
 assert.equal(link.rel,'noopener noreferrer')
 assert.equal(link.textContent,'Mapi León · 90 OVR 시세 ↗')
 assert.match(f.box.children[0].textContent,/FUTBIN/)
 f.tick();assert.equal(f.link(),link)
 link.onclick({preventDefault(){assert.fail('current link should open')}})
 f.state.locale='en-US';f.tick()
 assert.equal(f.link().textContent,'Mapi León · 90 OVR prices ↗')
 for(const [r,cls] of [[45,'common'],[74,'rare'],[99,'specials']]){
  f.select(player('A & B',r,cls));f.tick()
  assert.equal(f.link().href,'https://www.futbin.com/27/players?player_rating='+r+'-'+r)
 }
})
test('hide on other screens, missing or ambiguous selections, nonplayers and stale details',()=>{
 const f=fixture(),q=player('A',82)
 f.select(q);f.tick();assert.ok(f.link())
 for(const choices of [[],[q,q],[element('Badge')],[player('A',44)],[player('A',100)],
  [player('A',82.5)],[player('',90)],[player('A',82,'common ut-item-loading')]]){
  f.select(...choices);f.tick()
  assert.ok(f.box.hidden)
  assert.equal(f.link(),undefined)
 }
 f.select(q);f.bio(player('Other',82));f.tick();assert.ok(f.box.hidden)
 f.bio(player('A',77));f.tick();assert.ok(f.box.hidden)
 f.bio(q);f.tick();assert.ok(f.link())
 f.state.title='Transfer Targets';f.tick()
 assert.ok(f.box.hidden)
 assert.equal(f.link(),undefined)
})
test('a new selection between polls cancels navigation before a click or middle click',()=>{
 const f=fixture()
 let prevented=0
 const event={preventDefault:()=>prevented++}
 f.select(player('A',83));f.tick()
 f.select(player('B',88));f.link().onclick(event)
 assert.equal(prevented,1)
 assert.match(f.link().href,/88-88$/)
 f.state.title='Club';f.link().onauxclick(event)
 assert.equal(prevented,2)
 assert.ok(f.box.hidden)
})
