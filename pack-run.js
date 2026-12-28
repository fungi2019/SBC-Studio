// SPDX-License-Identifier: GPL-3.0-only
// Policy does not click. Every irreversible operation is delegated through a checked adapter.
const PackRun=(()=>{
const rules=['club','transfer','quick','ask']
const validRating=x=>Number.isInteger(x)&&x>=45&&x<=99
const norm=x=>String(x||'').normalize('NFC').toLowerCase().trim()
const validCoins=x=>Number.isSafeInteger(x)&&x>0
function validate(o){
 if(!rules.includes(o.high)||!rules.includes(o.low)||!validRating(o.cut)||
    !Number.isSafeInteger(o.count)||o.count<0||o.count>999||typeof o.pack!=='string')
  throw Error('Invalid pack options / 팩 설정 확인 필요')
 if([o.high,o.low].includes('quick')&&o.quickConsent!==true)throw Error('Confirm quick sell / 퀵셀 동의 필요')
 return Object.freeze({...o,protectedNames:new Set(String(o.protect||'').split(/[,;\n]/).map(norm).filter(Boolean))})
}
function safePlayer(q,o){
 return !!q?.a&&validRating(q.r)&&!!q.n&&!!q.c&&!!q.l&&!!q.pos?.length&&
   q.special===false&&!q.evo&&!q.incomplete&&!q.active&&!q.protected&&!q.loan&&!q.totw&&
   !o.protectedNames.has(norm(q.a))
}
const can=(i,a)=>i.actions?.includes(a)===true
function decide(i,o){
 const {q,kind,duplicate:dup}=i
 if(kind==='other')return can(i,'club')&&!dup?'club':'manual'
 if(kind!=='player'||!q||!validRating(q.r)||!q.a)return 'manual'
 if(q.u===true){
  if(!dup&&can(i,'club'))return 'club'
  if(dup&&can(i,'storage')&&!i.storageFull)return 'storage'
  return dup?'storageFull':'manual'
 }
 if(q.u!==false)return can(i,'club')&&!dup?'unknown':'manual'
 const a=q.r>=o.cut?o.high:o.low
 if(a==='club'&&!dup)return can(i,'club')?'club':'manual'
 if(a==='transfer'||a==='club'){
  if(i.transferFull)return 'transferFull'
  return can(i,'transfer')?'transfer':'manual'
 }
 if(a==='quick'&&o.quickConsent===true&&can(i,'quick')&&validCoins(i.coins)&&safePlayer(q,o))return 'quick'
 return 'ask'
}
function choices(i,o){
 const choices=[]
 if(i.duplicate!==true&&can(i,'club'))choices.push('club')
 if(i.kind!=='player')return choices
 const trade=i.q.u===false
 if(trade&&!i.transferFull&&can(i,'transfer'))choices.push('transfer')
 if(trade&&can(i,'quick')&&validCoins(i.coins)&&safePlayer(i.q,o))choices.push('quick')
 if(i.q.u===true&&i.duplicate&&!i.storageFull&&can(i,'storage'))choices.push('storage')
 if(safePlayer(i.q,o)&&(trade&&(i.duplicate===true||can(i,'club'))||i.q.u===true&&i.duplicate===true))choices.push('points')
 return choices
}
const start=()=>({opened:0,club:0,transfer:0,storage:0,quick:0,points:0,coins:0})
async function run(config,io){
 const o=validate(config),{web}=io,stats=start()
 const guard=()=>{if(io.guard()===false)throw io.error('stopped')}
 const notify=(key,i)=>io.report(key,{...stats},i)
 const fail=key=>{throw io.error(key)}
 const move=async(i,action)=>{
  guard()
  if(!can(i,action)||action==='quick'&&!(i.q.u===false&&safePlayer(i.q,o)&&validCoins(i.coins))||
    action==='storage'&&i.q.u!==true||action==='transfer'&&i.q.u!==false)fail('changed')
  await io.mark(action,i)
  guard()
  const ok=await web.move(i,action,{allowQuick:action==='quick'})
  if(ok!==true)fail('unclear')
  await io.received(action,i)
  stats[action]++
  if(action==='quick')stats.coins+=i.coins
  notify(action,i)
 }
 const point=async i=>{
  // The new item may still be unassigned. A third untradeable uses *only* its storage copy.
  const source=i.q.u?'storage':'club',unassigned=i.duplicate===true
  if(source==='storage'&&!unassigned)fail('changed')
  const more=web.state().items.length>1
  if(!unassigned)await move(i,'club')
  guard()
  const chosen=await io.points(i,source,unassigned)
  if(chosen?.confirmed!==true)fail('unclear')
  stats.points++
  notify('points',i)
  guard()
  if(!unassigned){
   if(more)await web.resume({items:true})
   return
  }
  guard()
  await web.resume({items:true})
  guard()
  const matches=web.state().items.filter(t=>t.key===i.key)
  if(matches.length!==1)fail('back')
  const again=await web.inspect(matches[0])
  if(again.key!==i.key||again.q.u!==i.q.u)fail('back')
  const destination=source==='storage'?'storage':'club'
  if(!can(again,destination))fail('back')
  await move(again,destination)
 }
 async function handle(i){
  let action=decide(i,o)
  for(let turn=0;turn<2;turn++){
   guard()
   if(!['club','storage','transfer','quick'].includes(action)){
    const options=choices(i,o)
    if(!options.length)fail(action)
    const pick=await io.choose(action,i,options,{...stats})
    guard()
    if(!options.includes(pick))fail('stopped')
    if(pick==='points')return point(i)
    action=pick
   }
   try{return await move(i,action)}
   catch(e){
    if(!['transfer','storage'].includes(action)||e.code!==action+'Full'||e.uncertain)throw e
    await io.rejected()
    const fresh=await web.inspect(i)
    if(fresh.key!==i.key||fresh.q.u!==i.q.u)fail('changed')
    action=e.code
    i={...fresh,[action]:true}
   }
  }
  fail('manual')
 }
 // No further pack until all items are confirmed. Bound the session even on a stale UI.
 let needsReturn=false,last
 for(let tick=0;tick<10000;tick++){
  guard()
  const view=web.state()
  if(view.screen==='items'){
   if(!view.items.length)fail('manual')
   const item=view.items[0],fingerprint=JSON.stringify(view.items.map(x=>x.key))
   if(last===fingerprint)fail('unclear')
   last=fingerprint
   const current=await web.inspect(item)
   guard()
   if(current.key!==item.key)fail('changed')
   await handle(current)
   needsReturn=true
   continue
  }
  if(view.screen==='empty'||view.screen==='packs'&&needsReturn||needsReturn&&view.screen==='other'){
   if(stats.opened>=o.count)return notify('done'),stats
   if(view.screen!=='packs'){
    await web.resume()
    guard()
    if(web.state().screen==='empty')return notify('done'),stats
   }
   needsReturn=false
   continue
  }
  if(view.screen!=='packs')fail('where')
  if(stats.opened>=o.count)return notify('done'),stats
  const pack=view.packs.find(p=>!o.pack||p.key===o.pack)
  if(!pack)return notify('exhausted'),stats
  notify('opening',pack)
  await io.mark('open',pack)
  guard()
  await web.open(pack)
  guard()
  if(web.state().screen!=='items')fail('unclear')
  await io.received('open',pack)
  stats.opened++
  needsReturn=true
  last=null
 }
 fail('manual')
}
return {validate,decide,choices,run,safePlayer,start}
})()
if(typeof module!=='undefined')module.exports=PackRun
