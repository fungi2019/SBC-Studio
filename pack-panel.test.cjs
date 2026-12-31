// SPDX-License-Identifier: GPL-3.0-only
// Exercise the real panel, event listeners and pack policy. EA and Chrome are simulated.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const src=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const code=src('pack-run.js')+'\n'+src('pack-panel.js')+'\nPackPanel'
const pending='studio.packs37.pending.First',prefs='studio.packs37.prefs.First'
const player=(a,r=80,u=false,extra={})=>({
 key:a,kind:'player',q:{a,r,u,pos:['GK'],n:'14',l:'13',c:'10',special:false},
 actions:['club','transfer','quick'],duplicate:false,coins:275,...extra
})
const third=()=>player('Third',78,true,{duplicate:true,storageFull:true,actions:[],coins:0})
const overflow=()=>player('Full',85,false,{duplicate:true,transferFull:true,actions:['quick']})
const desired={cut:84,low:'quick',high:'transfer'}
class El{
 constructor(tag='div'){this.tag=tag;this.value='';this.children=[];this.style={};this.checked=this.disabled=this.hidden=false;this.textContent=''}
 append(...els){this.children.push(...els);if(this.tag==='select'&&this.children.length===els.length)this.value=this.children[0]?.value??''}
 replaceChildren(...els){this.children=[];this.append(...els)}
 setAttribute(k,v){this[k]=v}
 get selectedOptions(){return this.children.filter(e=>e.value===this.value)}
 click(){if(!this.disabled)return this.onclick?.()}
 scrollIntoView(){}
}
class Option extends El{constructor(label,value){super('option');this.value=value;this.textContent=label}}
const turn=()=>new Promise(resolve=>setImmediate(resolve))
async function panel({initial=[],packs=[],store={},answers=[],locked=false,fail='',locale='en-US',otherCopy=null}={}){
 const elements={},events=[],listeners={},prompts=[],host=new El(),errors=[]
 const $=key=>elements[key]??=new El()
 const state={owner:'First',busy:false,stopped:false,items:initial,screen:initial.length?'items':'packs',packs,locale}
 // Re-create the controls that the panel installs by assigning innerHTML.
 Object.defineProperty($('packs37'),'innerHTML',{set(html){
  for(const [,tag,attrs,id] of html.matchAll(/<(\w+)([^>]*\bid="([^"]+)"[^>]*)>/g)){
   const el=elements[id]=new El(tag)
   el.value=attrs.match(/\bvalue="([^"]*)"/)?.[1]||''
   el.hidden=/\bhidden\b/.test(attrs)
  }
 }})
 const document={createElement:tag=>new El(tag),addEventListener:(type,fn)=>listeners[type]=fn,
  removeEventListener:(type,fn)=>{if(listeners[type]===fn)delete listeners[type]}}
 const kv={
  get:async k=>({[k]:structuredClone(store[k])}),
  set:async values=>{Object.assign(store,structuredClone(values))}
 }
 const insist=(ok,msg)=>{if(!ok){errors.push(msg);throw Error(msg)}}
 const seen=op=>insist(store[pending]?.action===op,'missing durable hold for '+op)
 const web={
  state:()=>state,inspect:async i=>i,
  open:async p=>{
   seen('open')
   events.push('open:'+p.key)
   state.packs=state.packs.filter(x=>x!==p)
   state.screen='items';state.items=[player('Inside',81,true)]
  },
  move:async(i,a,opts)=>{
   seen(a)
   insist(opts.allowQuick===(a==='quick'),'quick authorization leaked')
   events.push(a+':'+i.key)
   if(fail===a)return false
   state.items=state.items.filter(v=>v!==i)
   if(!state.items.length)state.screen='empty'
   return true
  },
  resume:async opts=>{
   state.screen=opts?.items?'items':'packs'
   events.push('resume:'+state.screen)
  }
 }
 const PackPoints={
  list:async()=>{events.push('list');state.screen='other'
   return [{name:'One',score:'0/300'},{name:'Two',score:'10/500'}]},
  submit:async opt=>{
   const {source,route,card}=opt
   events.push('review:'+source+':'+route.name)
   const approved=await opt.confirm({...route,points:20,position:'GK',identity:'attributes'})
   if(!approved)throw Error('Cancelled')
   await opt.beforeSubmit()
   opt.guard()
   seen('points')
   events.push('submit:'+card.a)
   if(fail==='points')throw Error('Missing point receipt')
   if(state.items.length)Object.assign(state.items[0],{actions:[source],storageFull:false,duplicate:source==='storage'})
   return {confirmed:true}
  }
 }
 const env={$,host,language31:{locale:()=>state.locale},
  unavailable:()=>state.busy,stop:()=>{state.stopped=true},stopped:()=>state.stopped,
  task:async fn=>{
   if(state.busy)return
   state.busy=true;state.stopped=false
   const locks=Object.values(elements).filter(el=>['button','input','select'].includes(el.tag)&&!el.disabled)
   locks.forEach(el=>el.disabled=true)
   try{await fn()}catch{/* ui.js reports failures in the common status area */}
   finally{state.busy=false;locks.forEach(el=>el.disabled=false)}
  },
  arrive:async q=>events.push('arrive:'+q.a),existing:q=>otherCopy||q,
  hold:async q=>{events.push('hold:'+q.a);return q},
  consume:async q=>events.push('consume:'+q.a)
 }
 const api=vm.runInNewContext(code,{
  document,Option,Web:{clubName:()=>state.owner},PackWeb:{create:()=>web},PackPoints,
  chrome:{runtime:{id:'unit-test'},storage:{local:kv}},
  navigator:{locks:{request:async(name,opt,fn)=>fn(locked?null:{name})}},
  confirm:text=>{prompts.push(text);return answers.shift()===true},
  setInterval:fn=>{state.watch=fn;return 1},clearInterval:()=>{state.watch=null}
 })
 api.mount(env)
 $('packs37').open=true
 await $('read37').click()
 function configure(o=desired){
  for(const [k,v] of Object.entries(o))$(k+'37').value=String(v)
  $('high37').onchange()
 }
 const prompt=()=> $('prompt37').children
 const action=text=>{
  const button=prompt().find(el=>el.tag==='button'&&el.textContent===text)
  assert(button,'Expected '+text+', saw '+prompt().map(el=>el.textContent).join('|'))
  button.click()
 }
 const choosePoint=async()=>{
  await turn()
  action('Point SBC');await turn()
  const [header,menu,pick]=prompt()
  assert.match(header.textContent,/SBC/)
  assert.equal(pick.disabled,true)
  assert.deepEqual(menu.children.map(el=>el.textContent),['Choose a point SBC','One · 0/300','Two · 10/500'])
  menu.value='1';menu.onchange();assert.equal(pick.disabled,false);pick.click()
 }
 return {$,state,events,prompts,store,configure,prompt,action,choosePoint,listeners,host,errors}
}
test('pack choices deduplicate types, opening only the requested pack, with no sale by default',async()=>{
 const p=await panel({packs:[{key:'a',name:'A'},{key:'a',name:'A'},{key:'b',name:'B'}],answers:[true]})
 assert.deepEqual(p.$('pick37').children.map(v=>v.value),['','a','b'])
 p.$('pick37').value='b'
 await p.$('run37').click()
 assert.deepEqual(p.events,['open:b','club:Inside','arrive:Inside'])
 assert.match(p.prompts[0],/B · Up to 1 packs/)
 assert.equal(p.$('risk37').hidden,true)
 assert.equal(p.store[pending],null)
 assert.deepEqual(p.errors,[])
})
test('language changes preserve the selected pack, limits and rules in open and closed panels',async()=>{
 for(const open of [true,false])for(const all of [true,false]){
  const p=await panel({packs:[{key:'a',name:'A'},{key:'b',name:'B'}]})
  p.$('pick37').value='b';p.$('limit37').value='4';p.$('all37').checked=all
  p.configure({...desired,cut:86})
  p.$('packs37').open=open
  p.state.locale='ko-KR'
  await p.$('language31').onchange()
  if(!open){
   p.$('packs37').open=true
   p.$('packs37').ontoggle()
   await turn()
  }
  assert.equal(p.$('pick37').value,'b')
  assert.equal(p.$('limit37').value,'4')
  assert.equal(p.$('all37').checked,all)
  assert.equal(p.$('limit37').disabled,all)
  assert.equal(p.$('cut37').value,'86')
  assert.equal(p.$('high37').value,'transfer')
  assert.equal(p.$('low37').value,'quick')
  await p.$('run37').click()
  assert.ok(p.prompts[0].includes('B · 최대 '+(all?999:4)+'팩'))
  assert.deepEqual(p.events,[])
 }
})
test('refresh or language switch never broadens a missing type to all packs',async()=>{
 const p=await panel({packs:[{key:'a',name:'A'},{key:'b',name:'B'}],answers:[true]})
 p.$('pick37').value='b'
 p.state.packs=[{key:'a',name:'A'}]
 await p.$('read37').click()
 assert.match(p.$('status37').textContent,/No more eligible packs/)
 p.state.locale='ko-KR'
 await p.$('language31').onchange()
 assert.equal(p.$('pick37').value,'b')
 await p.$('run37').click()
 assert.equal(p.prompts.length,0)
 assert.deepEqual(p.events,[])
 p.state.packs.push({key:'b',name:'B'})
 await p.$('read37').click()
 await p.$('run37').click()
 assert.equal(p.events[0],'open:b')
})
test('pack selection, limits and all checkbox are reset when the club changes',async()=>{
 const p=await panel({packs:[{key:'b',name:'B'}]})
 p.$('pick37').value='b';p.$('limit37').value='9';p.$('all37').checked=true
 p.state.owner='Another'
 await p.$('read37').click()
 assert.equal(p.$('pick37').value,'')
 assert.equal(p.$('limit37').value,'1')
 assert.equal(p.$('all37').checked,false)
 assert.equal(p.$('limit37').disabled,false)
})
test('every pack option persists before any run, including a finite limit hidden by All',async()=>{
 const packs=[{key:'a',name:'Bronze'},{key:'b',name:'Silver'}]
 const p=await panel({packs})
 for(const [k,v] of [['cut',87],['high','transfer'],['low','quick'],['pick','b'],['limit',7],['all',true]]){
  const el=p.$(k+'37')
  if(k==='all')el.checked=v
  else el.value=String(v)
  await (el.oninput||el.onchange)()
  assert.equal(p.store[prefs][k==='pick'?'pack':k],v)
 }
 assert.equal(p.prompts.length,0)
 assert.deepEqual(p.events,[])
 assert.deepEqual(p.store[prefs],{...desired,cut:87,pack:'b',caption:'Silver',limit:7,all:true})
 const next=await panel({packs,store:p.store,locale:'ko-KR',answers:[false]})
 for(const [key,value] of [['cut',87],['high','transfer'],['low','quick'],['pick','b'],['limit',7]])
  assert.equal(next.$(key+'37').value,String(value))
 assert.equal(next.$('all37').checked,true)
 assert.equal(next.$('limit37').disabled,true)
 assert.equal(next.$('risk37').hidden,false)
 assert.equal(next.prompts.length,0)
 next.$('all37').checked=false
 await next.$('all37').onchange()
 assert.equal(next.$('limit37').disabled,false)
 await next.$('run37').click()
 assert.match(next.prompts[0],/Silver · 최대 7팩/)
 assert.equal(next.store[prefs].all,false)
 assert.deepEqual(next.events,[])
})
test('remember an unavailable pack type after restart and never open another type in its place',async()=>{
 const p=await panel({packs:[{key:'b',name:'Silver'}]})
 p.$('pick37').value='b'
 await p.$('pick37').onchange()
 const next=await panel({packs:[{key:'a',name:'Bronze'}],store:p.store,answers:[true]})
 assert.equal(next.$('pick37').value,'b')
 assert.equal(next.$('pick37').selectedOptions[0].textContent,'Silver')
 await next.$('run37').click()
 assert.equal(next.prompts.length,0)
 assert.deepEqual(next.events,[])
 next.state.packs.push({key:'b',name:'Silver'})
 await next.$('read37').click()
 await next.$('run37').click()
 assert.equal(next.events[0],'open:b')
 assert.equal(next.store[prefs].pack,'b')
 next.$('pick37').value=''
 await next.$('pick37').onchange()
 assert.equal(next.store[prefs].pack,'')
})
test('partial numeric edits keep valid preferences, legacy routing restores, and club changes cannot leak choices',async()=>{
 const p=await panel({store:{[prefs]:desired}})
 assert.equal(p.$('cut37').value,'84')
 assert.equal(p.$('low37').value,'quick')
 assert.equal(p.$('limit37').value,'1')
 assert.equal(p.$('all37').checked,false)
 p.$('limit37').value='33'
 await p.$('limit37').oninput()
 for(const [id,value] of [['cut37','8'],['limit37',''],['limit37','1.5'],['limit37','1000']]){
  p.$(id).value=value
  await p.$(id).oninput()
 }
 p.$('high37').value='ask'
 await p.$('high37').onchange()
 assert.equal(p.store[prefs].cut,84)
 assert.equal(p.store[prefs].limit,33)
 p.state.owner='Other'
 p.$('cut37').value='90';await p.$('cut37').oninput()
 assert.equal(p.$('limit37').value,'1')
 assert.equal(p.$('low37').value,'club')
 assert.equal(p.store['studio.packs37.prefs.Other'],undefined)
 p.$('limit37').value='5';await p.$('limit37').oninput()
 assert.equal(p.store['studio.packs37.prefs.Other'].limit,5)
 p.state.owner='First'
 await p.$('read37').click()
 assert.equal(p.$('limit37').value,'33')
 assert.equal(p.$('high37').value,'ask')
 assert.equal(p.$('cut37').value,'84')
})
test('84 threshold persists by club, including the boundary, but quick consent is per run',async()=>{
 const p=await panel({initial:[player('Low',83),player('At',84),player('Free',89,true)],answers:[false,true]})
 p.configure()
 assert.equal(p.$('risk37').hidden,false)
 assert.match(p.$('legend37').textContent,/OVR 84 and above → Transfer List\nBelow 84 → Quick sell/)
 await p.$('sort37').click()
 assert.match(p.prompts[0],/including non-duplicates/)
 const saved={...desired,pack:'',caption:'',limit:1,all:false}
 assert.deepEqual(p.store,{[prefs]:saved})
 assert.deepEqual(p.events,[])
 await p.$('sort37').click()
 assert.deepEqual(p.events,['quick:Low','transfer:At','club:Free','arrive:Free'])
 assert.deepEqual(p.store[prefs],saved)
 assert.equal(p.store[pending],null)
 assert.match(p.$('status37').textContent,/275 coins/)
 const next=await panel({initial:[player('Next')],store:p.store,answers:[false]})
 assert.equal(next.$('low37').value,'quick')
 await next.$('sort37').click()
 assert.equal(next.prompts.length,1)
 assert.deepEqual(next.events,[])
 next.state.owner='Second'
 await next.$('read37').click()
 assert.equal(next.$('low37').value,'club')
 assert.equal(next.$('high37').value,'club')
 next.state.owner='First'
 await next.$('read37').click()
 assert.equal(next.$('high37').value,'transfer')
})
test('unknown sale blocks retry across reloads; explicit hold release never repeats it',async()=>{
 const p=await panel({initial:[player('Held')],answers:[true],fail:'quick'})
 p.configure();await p.$('sort37').click()
 assert.deepEqual(p.events,['quick:Held'])
 assert.equal(p.store[pending].action,'quick')
 assert.equal(p.$('sort37').disabled,true)
 assert.equal(p.$('run37').disabled,true)
 const next=await panel({initial:[player('Held')],store:p.store,answers:[false,true]})
 assert.equal(next.$('release37').hidden,false)
 await next.$('sort37').click()
 await next.$('release37').click()
 assert.equal(next.store[pending].action,'quick')
 await next.$('release37').click();await turn()
 assert.equal(next.store[pending],null)
 assert.equal(next.$('sort37').disabled,false)
 assert.deepEqual(next.events,[])
})
test('another tab or an intervening durable hold blocks the entire run',async()=>{
 for(const locked of [true,false]){
  const p=await panel({initial:[player('Skipped')],locked,answers:[true]})
  if(!locked)p.store[pending]={action:'open',name:'Busy',time:321}
  await p.$('sort37').click()
  assert.deepEqual(p.events,[])
  assert.equal(p.store[prefs],undefined)
  assert.match(p.$('status37').textContent,/previous action|Another tab/)
 }
})
test('stopping at the duplicate prompt, outside click, and club switch cancel without any submission',async()=>{
 for(const mode of ['stop','outside','account']){
  const p=await panel({initial:[third()],answers:[true]})
  const run=p.$('sort37').click();await turn()
  assert.equal(p.$('stop37').disabled,false)
  assert.equal(p.$('stop37').hidden,false)
  assert.match(p.prompt()[0].textContent,/Third 78/)
  assert.equal(p.prompt().some(e=>/quick sell/i.test(e.textContent)),false)
  if(mode==='stop')p.$('stop37').click()
  else if(mode==='outside')p.listeners.pointerdown({isTrusted:true,target:{},composedPath:()=>[]})
  else {p.state.owner='Other';p.state.watch()}
  await run
  assert.deepEqual(p.events,[])
  assert.deepEqual(p.listeners,{})
  assert.equal(p.prompt().length,0)
  assert.equal(p.state.watch,null)
  assert.equal(p.store[pending],undefined)
  assert.equal(p.$('stop37').hidden,true)
 }
})
test('third untradeable uses only a user-chosen storage copy and returns to store the unassigned copy',async()=>{
 const p=await panel({initial:[third()],answers:[true,true]})
 const run=p.$('sort37').click()
 await p.choosePoint();await run
 assert.match(p.prompts[1],/Two · 10\/500\nSBC Storage · Third 78 GK · \+20/)
 assert.match(p.prompts[1],/without a visible name/)
 assert.match(p.prompts[1],/14 \/ 13 \/ 10/)
 assert.deepEqual(p.events,['list','review:storage:Two','submit:Third','resume:items','storage:Third'])
 assert.equal(p.store[pending],null)
 assert.deepEqual(p.errors,[])
})
test('manual quick sell on a full transfer list requires a separate exact amount confirmation',async()=>{
 for(const agreed of [false,true]){
  const p=await panel({initial:[overflow()],answers:[true,agreed]})
  const run=p.$('sort37').click();await turn()
  p.action('Quick sell +275 coins');await run
  assert.match(p.prompts[1],/Full 85 · Quick sell \+275 coins/)
  assert.deepEqual(p.events,agreed?['quick:Full']:[])
 }
})
test('Club duplicate consumes existing copy only after receipt and adds the tradeable replacement',async()=>{
 const p=await panel({initial:[overflow()],otherCopy:player('Full',85,true).q,answers:[true,true]})
 const run=p.$('sort37').click()
 await p.choosePoint();await run
 assert.match(p.prompts[1],/Club · Full 85 GK.*\nUntradeable/)
 assert.deepEqual(p.events,['list','review:club:Two','hold:Full','submit:Full','consume:Full','resume:items','club:Full','arrive:Full'])
 assert.equal(p.store[pending],null)
})
test('cancelled or unverified point submissions never consume locally or resume the pack',async()=>{
 for(const consent of [false,true]){
  const p=await panel({initial:[overflow()],answers:[true,consent],fail:'points'})
  const run=p.$('sort37').click();await p.choosePoint();await run
  const expected=['list','review:club:Two']
  if(consent)expected.push('hold:Full','submit:Full')
  assert.deepEqual(p.events,expected)
  assert.equal(p.store[pending]?.action,consent?'points':undefined)
  assert.equal(p.$('sort37').disabled,consent)
 }
})
