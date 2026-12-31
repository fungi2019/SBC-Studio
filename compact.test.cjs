// SPDX-License-Identifier: GPL-3.0-only
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const Compact40=require('./compact.js')
const pitch={left:96,top:176,right:851,bottom:766,width:755,height:590}
const rail={left:851,top:112,right:1201,bottom:766,width:350,height:654}
test('panel stays centered on the observed 1201x766 EA pitch and away from search',()=>{
 const f=Compact40.frame(1201,766,pitch,rail,false)
 assert.equal(f.width,400)
 assert(Math.abs(f.left+f.width/2-473.5)<6)
 assert.equal(f.top,471)
 assert(f.left>=pitch.left&&f.left+f.width<rail.left)
 assert(f.top-f.height/2>=pitch.top&&f.top+f.height/2<=pitch.bottom)
 assert(!f.single&&!f.folded)
 const collapsed=Compact40.frame(1201,766,pitch,rail,true)
 assert(collapsed.folded&&collapsed.width<f.width)
 assert.equal(collapsed.top,f.top)
})
test('an expanding search rail takes precedence over pitch geometry',()=>{
 for(const left of [96,216,372,533,851]){
  const f=Compact40.frame(1201,766,pitch,{...rail,left},false)
  assert(f.left+f.width<=left)
  assert(f.width>50)
  if(left<400)assert(f.single)
  if(left<180)assert(f.folded&&f.dock)
 }
 const fallback=Compact40.frame(1201,766,null,null,false)
 assert(fallback.left+fallback.width<851)
})
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.dataset={};this.scrollTop=0}
 setAttribute(k,v){this.attrs[k]=v}
 append(...children){for(const child of children){child.parent=this;this.children.push(child)}}
 replaceChildren(...children){this.children=[];this.append(...children)}
 remove(){this.parent.children=this.parent.children.filter(e=>e!==this)}
 getBoundingClientRect(){return this.rect||{top:0,bottom:80}}
 find(cls){
  if(this.className?.split(' ').includes(cls))return this
  for(const child of this.children){const result=child.find(cls);if(result)return result}
 }
}
function fixture(ko=false){
 const root=new El('root'),listeners=new Map(),timers=new Set()
 let stops=0
 const sidebar={...rail}
 const document={
  createElement:t=>new El(t),
  querySelectorAll:sel=>{
   const bounds={'.ut-squad-pitch-view.sbc':pitch,'.ut-navigation-container-view.ui-layout-right':sidebar}[sel]
   return bounds?[{getBoundingClientRect:()=>bounds}]:[]
  }
 }
 const window={innerWidth:1201,innerHeight:766,
  setInterval:f=>{timers.add(f);return f},clearInterval:f=>timers.delete(f),
  addEventListener:(type,f)=>listeners.set(type,f),removeEventListener:type=>listeners.delete(type)}
 const api=vm.runInNewContext(fs.readFileSync(__dirname+'/compact.js','utf8')+'\nCompact40',{window,document})
 const monitor=api.mount({root,language31:{locale:()=>ko?'ko-KR':'en-US',translate:text=>text},stop:()=>stops++})
 return {monitor,root,listeners,timers,sidebar,stops:()=>stops}
}
const mission={name:'Silver Upgrade',pos:['GK','CB','ST']}
const plan={s:[{a:'First',r:64},{a:'<b>Second</b>',r:73},{a:'Third',r:84}]}
test('slot list uses verified locations, displays OVR and player as text, and scrolls locally',()=>{
 const {monitor,root}=fixture()
 monitor.start('Start')
 monitor.plan(mission,plan)
 const {children:rows}=root.find('list40')
 assert.equal(root.find('count40').textContent,'0/3')
 assert.equal(rows[1].find('player40').textContent,'<b>Second</b>')
 assert.equal(rows[1].find('role40').textContent,'CB')
 assert.equal(rows[1].find('silver40').textContent,73)
 assert.match(rows[1].attrs['aria-label'],/OVR 73 · Silver/)
 rows[1].rect={top:74,bottom:104}
 monitor.progress({active:1,done:[true,false,false]})
 assert.equal(rows[0].dataset.state,'placed')
 assert.equal(rows[1].dataset.state,'active')
 assert.equal(rows[2].dataset.state,'pending')
 assert.equal(root.find('count40').textContent,'1/3')
 assert.equal(root.find('list40').scrollTop,24)
 monitor.note('3/3 · Third 84')
 assert.equal(root.find('count40').textContent,'1/3')
 monitor.progress({active:-1,done:[true,true,true]})
 assert.equal(root.find('count40').textContent,'3/3')
 assert.equal(root.find('fill40').style.width,'100%')
 monitor.plan({name:'Other'},null)
 assert.equal(root.find('count40').textContent,'')
 assert.equal(root.find('list40').children.length,0)
})
test('special cards use their edition in the slot tooltip, while TOTW and base stay distinct',()=>{
 const {monitor,root}=fixture()
 monitor.start('Manual')
 monitor.plan(mission,{s:[{a:'Fujino',r:85,special:true,manualSpecial:true,bioLabel:'FUT Champions'},
  {a:'Other',r:85,special:true,totw:true},{a:'Base',r:85}]})
 const {children:rows}=root.find('list40')
 assert.match(rows[0].title,/OVR 85 · FUT Champions · Fujino/)
 assert.equal(rows[0].attrs['aria-label'],rows[0].title)
 assert.equal(rows[0].find('special40').textContent,85)
 assert.match(rows[1].title,/OVR 85 · TOTW/)
 assert.match(rows[2].title,/OVR 85 · Gold/)
})
test('folding preserves stop, resizes use the new rail, ending removes overlay and timers',()=>{
 const {monitor,root,listeners,timers,stops,sidebar}=fixture(true)
 monitor.start('출석','daily')
 monitor.plan(mission,plan)
 const box=root.children[0]
 assert.match(root.find('mode40').textContent,/자동 제출/)
 assert.equal(root.find('stop40').textContent,'중지')
 root.find('fold40').onclick()
 assert.equal(box.dataset.folded,'true')
 monitor.toggle()
 assert.equal(box.dataset.folded,'false')
 sidebar.left=330
 listeners.get('resize')()
 assert.equal(box.dataset.single,'true')
 monitor.toggle()
 root.find('stop40').onclick()
 root.find('stop40').onclick()
 assert.equal(stops(),1)
 monitor.end()
 monitor.note('Late log')
 monitor.end()
 assert(!monitor.active())
 assert.equal(root.children.length,0)
 assert.equal(listeners.size+timers.size,0)
})
