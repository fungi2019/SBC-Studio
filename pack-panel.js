// SPDX-License-Identifier: GPL-3.0-only
const PackPanel=(()=>{
const labels={
 club:['클럽','Club'],storage:['SBC 스토리지','SBC Storage'],transfer:['이적 대상','Transfer List'],
 quick:['퀵셀','Quick sell'],ask:['매번 묻기','Ask each time'],points:['점수형 SBC','Point SBC'],
 transferFull:['이적 대상에 자리가 없습니다.','Your Transfer List is full.'],
 storageFull:['스토리지에 넣을 수 없습니다. 같은 선수가 이미 있는지, 자리가 남았는지 확인하세요.','Cannot store this duplicate. Check for an existing copy and free space.'],
 unknown:['거래 여부를 확인할 수 없습니다.','Trade status is unclear.'],
 where:['스토어에서 내 팩 또는 미배정 아이템을 여세요.','Open My Packs or Unassigned Items in Store.'],
 manual:['자동 처리할 수 없는 아이템입니다. 직접 확인하세요.','Handle this item in the Web App.'],
 changed:['선수 또는 화면이 바뀌었습니다.','The item or screen changed.'],
 stopped:['작업을 중지했습니다.','Stopped.'],
 unclear:['결과가 불확실합니다. 재실행 전에 실제 내역을 확인하세요.','Unknown result. Check the account before continuing.'],
 back:['보관할 카드가 달라졌습니다. 미배정 목록에서 확인하세요.','Check the remaining card in Unassigned.'],
 open:['팩 개봉','Open pack'],done:['완료','Done'],exhausted:['개봉할 수 있는 선택 팩이 더 없습니다.','No more eligible packs for this selection.'],
 opening:['개봉 중','Opening'], lock:['다른 탭에서 작업 중입니다.','Another tab is busy.'],
 identity:['해당 클럽 카드와 보호 여부를 확인할 수 없습니다. 클럽을 갱신하세요.','Cannot verify the club copy or its protection. Refresh the club.'],
 pending:['이전 동작의 실제 결과부터 확인하세요.','Check the outcome of the previous action first.'],
 suggest:['자동 개봉 일시 정지','Pack opening paused']
}
function mount(env){
 const {$,host,language31}=env
 const box=$('packs37'),lang=()=>language31.locale()==='en-US'?'en':'ko'
 const t=(ko,en)=>lang()==='en'?en:ko
 const word=k=>labels[k]?t(...labels[k]):k
 const error=k=>Error(word(k)),kv=chrome.storage.local
 const nameOf=i=>i?.q?[i.q.a,i.q.r].filter(Boolean).join(' '):i?.name||''
 let cancelWait,active=false,owner='',held=null,loaded=0,lastStats=''
 const msg=(s,bad=false)=>{const el=$('status37');el.textContent=s;el.style.color=bad?'#ffcd91':'#90eaca'}
 const stats=s=>[s.opened+' '+t('팩','packs'),...['club','storage','transfer','quick','points'].filter(k=>s[k]).map(k=>word(k)+' '+s[k]),s.coins?'+'+s.coins.toLocaleString()+' '+t('코인','coins'):''].filter(Boolean).join(' · ')
 const fields=()=>({cut:Number($('cut37').value),high:$('high37').value,low:$('low37').value})
 const id=(type,c=owner)=>'studio.packs37.'+type+'.'+c
 const defaults={cut:84,high:'club',low:'club',pack:'',caption:'',limit:1,all:false}
 const rule=v=>['club','transfer','quick','ask'].includes(v)
 const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
 // Never persist a per-run consent or a partial numeric edit. Older releases
 // saved only the routing policy, so default missing controls independently.
 function preferences(o={},prior=defaults){
  const pack=typeof o.pack==='string'?o.pack:prior.pack
  return {cut:valid(o.cut,45,99)?o.cut:prior.cut,
   high:rule(o.high)?o.high:prior.high,low:rule(o.low)?o.low:prior.low,
   pack,caption:pack&&typeof o.caption==='string'?o.caption:'',
   limit:valid(o.limit,1,999)?o.limit:prior.limit,all:o.all===true}
 }
 let prefs=defaults
 const selection=()=>({pack:$('pick37').value,caption:$('pick37').selectedOptions?.[0]?.textContent,
  limit:$('limit37').value,all:$('all37').checked})
 function changed(){
  if(active||env.unavailable())return
  if(!owner||owner!==Web.clubName())return reload()
  summarize()
  const c=owner,next=preferences({...fields(),...selection(),limit:Number($('limit37').value)},prefs)
  if(JSON.stringify(next)===JSON.stringify(prefs))return
  const before=prefs
  prefs=next
  return kv.set({[id('prefs',c)]:next}).catch(()=>{
   if(owner!==c||prefs!==next)return
   prefs=before
   msg(t('팩 설정을 저장하지 못했습니다.','Could not save pack settings.'),true)
  })
 }
 const describe=o=>o.high===o.low?t('모든 거래 가능 선수','All tradeable players')+' → '+word(o.high):
  'OVR '+o.cut+t(' 이상',' and above')+' → '+word(o.high)+'\n'+t('미만','Below')+' '+o.cut+' → '+word(o.low)
 function summarize(){
  const o=fields(),warn=[o.high,o.low].includes('quick')
  $('legend37').textContent=describe(o)
  $('risk37').hidden=!warn
  $('limit37').disabled=$('all37').checked
  $('release37').hidden=!held
  $('sort37').disabled=$('run37').disabled=!!held
  if(held)msg(word('pending')+'\n'+word(held.action)+' · '+held.name,true)
 }
 const selected=()=>({pack:$('pick37').value||'',count:$('all37').checked?999:Number($('limit37').value)})
 const restore=o=>{for(const k of ['cut','high','low'])if(o?.[k]!=null)$(k+'37').value=String(o[k])}
 async function load(){
  const c=Web.clubName()
  if(!c||active||env.unavailable())return
  const ticket=++loaded
  const key=id('prefs',c),pendingKey=id('pending',c)
  const [data,pending]=await Promise.all([owner===c?null:kv.get(key),kv.get(pendingKey)])
  if(ticket!==loaded||active||c!==Web.clubName())return
  let {pack:chosen,caption}=selection()
  if(owner!==c){
   owner=c
   prefs=preferences(data?.[key]||{})
   restore(prefs)
   $('limit37').value=String(prefs.limit);$('all37').checked=prefs.all
   chosen=prefs.pack;caption=prefs.caption
  }
  held=pending[pendingKey]
  const view=PackWeb.create({owner:c,guard:()=>{},lang:lang()}).state()
  const menu=$('pick37')
  const options=new Map()
  for(const pack of view.packs)if(!options.has(pack.key))options.set(pack.key,pack.name)
  menu.replaceChildren(new Option(t('내 팩 · 전체 종류','My Packs · All types'),''))
  for(const [key,text] of options)menu.append(new Option(text,key))
  // A vanished selection must not silently broaden the run to all pack types.
  const missing=chosen&&!options.has(chosen)
  if(missing)menu.append(new Option(caption||chosen,chosen))
  menu.value=chosen
  if(view.screen==='items')msg(t('미배정 아이템 ','Unassigned items · ')+view.items.length+t('개 · 먼저 정리합니다.',' · Sort these first.'))
  else if(view.screen==='packs'&&missing)msg(word('exhausted'),true)
  else if(view.screen==='packs')msg(t('개봉 가능한 팩 종류 ','Eligible pack types · ')+options.size)
  else msg(word('where'))
  summarize()
 }
 function render(){
  const old=owner?{...fields(),cut:$('cut37').value,...selection()}:null
  box.innerHTML=`<style>
  #packs37 summary {color:#91eed1;font-size:14px}#packs37 small{display:block;line-height:1.5;margin-top:5px}
  #packs37 select{font-size:13px;margin:4px 0}
  #packs37 #limits37{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
  #packs37 input[type=number]{padding:6px;width:60px}
  #packs37 #status37,#packs37 #legend37{white-space:pre-line}
  #packs37 #prompt37:not(:empty){background:#16293a;border:1px solid #7699af;padding:10px;margin:8px 0;border-radius:10px}
  #packs37 #prompt37 button{margin:4px 3px 0 0;font-size:13px}
  #packs37 #prompt37 b{white-space:pre-line;color:#ffe2a9}
  #packs37 #legend37{background:#0b1421;padding:9px;margin:4px 0 8px;border-radius:7px}
  #packs37 #stop37{background:#863737}#packs37 #risk37{color:#ffcb95}
  </style>
  <summary>${t('팩 개봉 · 자동 분류','Open packs & sort items')}</summary>
  <small>${t('스토어 → 팩 → My Packs에서 시작하세요. 미배정 화면에서도 정리할 수 있습니다.','Start in Store → Packs → My Packs, or sort items on Unassigned.')}</small>
  <label>${t('개봉할 팩','Pack type')}<select id="pick37"></select></label>
  <div id="limits37"><button id="read37">${t('목록 읽기','Read packs')}</button>
  <label><input data-pack type="number" min="1" max="999" step="1" value="1" id="limit37"> ${t('팩','packs')}</label>
  <label><input data-pack type="checkbox" id="all37"> ${t('전부 (최대 999팩)','All (max 999)')}</label></div>
  <div class="flex"><b>${t('거래 가능 선수','Tradeable players')}</b><label>OVR <input id="cut37" data-pack type="number" min="45" max="99" step="1" value="84"></label></div>
  <div class="flex"><label>${t('기준 이상','At or above')}<select id="high37"></select></label><label>${t('기준 미만','Below')}<select id="low37"></select></label></div>
  <small id="legend37"></small>
  <small>${t('클럽 우선은 중복만 이적 대상으로 보냅니다. 거래 불가는 클럽 → SBC 스토리지 순으로 저장합니다.','Club first sends duplicates to the Transfer List. Untradeable players go to the club, then SBC Storage.')}</small>
  <small id="risk37">${t('퀵셀 규칙은 중복이 아닌 거래 가능 선수도 포함합니다. 보호 선수·특수 카드 등은 자동 퀵셀을 막습니다.','Quick sell applies even to non-duplicates. Protected and special cards are never auto-sold.')}</small>
  <small>${t('구매·판매 등록 없음 · 자동 조작 시 EA 제재 위험','No purchases or market listings. EA may penalize automation.')}</small>
  <div id="prompt37"></div><small id="status37" role="status" aria-live="polite"></small>
  <button hidden class="wide" id="release37">${t('이전 결과 직접 확인 후 보류 해제','Clear hold after checking the result')}</button>
  <div class="flex" style="margin-top:10px"><button id="sort37">${t('현재 팩만 정리','Sort current items')}</button>
  <button class="primary" id="run37">${t('개봉 및 정리','Open & sort')}</button></div>
  <button id="stop37" class="wide" hidden>${t('팩 작업 중지','Stop pack run')}</button>`
  for(const key of ['low37','high37']){
   for(const k of ['club','transfer','quick','ask'])$(key).append(new Option(k==='club'?t('클럽 우선','Club first'):word(k),k))
   $(key).onchange=changed
  }
  restore(old)
  if(old){
   $('limit37').value=old.limit;$('all37').checked=old.all
   if(old.pack){
    $('pick37').append(new Option(old.caption||old.pack,old.pack))
    $('pick37').value=old.pack
   }
  }
  $('pick37').onchange=$('all37').onchange=changed
  for(const k of ['cut37','limit37'])$(k).onchange=$(k).oninput=changed
  $('read37').onclick=reload
  $('release37').onclick=async()=>{
   if(!held||env.unavailable()||owner!==Web.clubName())return
   if(!confirm(t('EA에서 이전 동작의 결과를 확인했나요? 기록만 해제합니다.','Checked the result in EA? This only clears the hold.')+'\n'+held.name))return
   const key=id('pending')
   if((await kv.get(key))[key]?.time!==held.time)return reload()
   await kv.set({[key]:null});held=null
   reload()
  }
  $('stop37').onclick=()=>{env.stop();cancelWait?.()}
  $('run37').onclick=()=>start(false)
  $('sort37').onclick=()=>start(true)
  summarize()
 }
 const reload=()=>load().catch(e=>msg(e.message,true))
 function choose(prompt,options,buttons=false){
  return new Promise(resolve=>{
   const panel=$('prompt37'),header=document.createElement('b')
   const done=value=>{panel.replaceChildren();cancelWait=null;resolve(value)}
   cancelWait=()=>done(null)
   header.textContent=prompt
   panel.replaceChildren(header)
   if(buttons){
    panel.append(document.createElement('br'))
    for(const [key,label] of options){
     const button=document.createElement('button')
     button.textContent=label;button.onclick=()=>done(key);panel.append(button)
    }
   }else{
    const menu=document.createElement('select'),pick=document.createElement('button')
    menu.append(new Option(t('점수형 SBC 선택','Choose a point SBC'),''))
    menu.setAttribute('aria-label',t('소모할 SBC 선택','Choose a point SBC'))
    options.forEach(([,text],n)=>menu.append(new Option(text,String(n))))
    pick.textContent=t('선수 한 장 검토','Review one card');pick.disabled=true
    menu.onchange=()=>{pick.disabled=menu.value===''}
    pick.onclick=()=>{if(menu.value!=='')done(options[+menu.value][0])}
    panel.append(menu,pick)
   }
   box.open=true;$('main').hidden=false;$('chip').hidden=true
   panel.scrollIntoView({block:'nearest'})
  })
 }

 async function start(sortOnly){
  if(active||env.unavailable())return
  try{
   if(!owner||owner!==Web.clubName()){await load();return msg(word('where'),true)}
   if(held)throw error('pending')
   const c=owner,opts={...fields(),...selected(),protect:$('protect').value}
   if(sortOnly)opts.count=0
   if(!sortOnly&&opts.count<1)throw error('where')
   const quick=[opts.high,opts.low].includes('quick')
   const policy=PackRun.validate({...opts,quickConsent:quick})
   const guard=()=>{
    if(!chrome.runtime?.id||env.stopped()||Web.clubName()!==c)throw error('stopped')
   }
   const ctx={owner:c,lang:lang(),guard},web=PackWeb.create(ctx),screen=web.state()
   if(sortOnly?screen.screen!=='items':!['items','packs'].includes(screen.screen))throw error('where')
   if(!sortOnly&&screen.screen==='packs'&&!screen.packs.some(p=>!opts.pack||p.key===opts.pack))throw error('exhausted')
   const caption=sortOnly?t('현재 미배정 아이템만 정리','Only sort current unassigned items'):
    ($('pick37').selectedOptions?.[0]?.textContent||t('모든 종류','All types'))+' · '+t('최대 ','Up to ')+opts.count+t('팩',' packs')
   if(!confirm([c,caption,screen.screen==='items'?t('현재 미배정 아이템부터 처리합니다.','Current unassigned items will be processed first.'):'',
    describe(opts),quick?t('위 규칙에 해당하는 일반 거래 가능 선수를 중복 여부와 관계없이 자동 퀵셀합니다. 되돌리기 어려운 처분에 이번 실행 동안 동의하시겠습니까?','This run automatically quick sells eligible tradeable players in the selected range, including non-duplicates. This may be irreversible. Authorize it for this run?'):'',
    t('구매 및 판매 등록 없음. EA 제재 위험을 이해하고 시작하시겠습니까?','No purchases or market listings. Start despite the risk of EA penalties?')].filter(Boolean).join('\n')))return
   active=true;loaded++;lastStats=''
   const cancel=e=>{if(e.isTrusted&&e.target!==host&&!e.composedPath().includes(host)){env.stop();cancelWait?.()}}
   const mark=async(action,i)=>{
    guard()
    if(held)throw error('pending')
    held={action,name:nameOf(i),time:Date.now()}
    await kv.set({[id('pending')]:held})
   }
   const clear=async()=>{
    await kv.set({[id('pending')]:null})
    held=null
   }
   async function points(i,source,unassigned){
    guard()
    const fromStore=source==='storage',src=word(source)
    const card=fromStore?{...i.q,u:true}:env.existing(i.q,unassigned)
    if(!PackRun.safePlayer(card,policy)||typeof card.u!=='boolean')throw error('identity')
    msg(nameOf(i)+' · '+t('점수형 SBC 목록 확인 중','Reading point SBCs'))
    const routes=await PackPoints.list(ctx)
    guard()
    if(!routes.length)throw Error(t('선택 가능한 점수형 SBC가 없습니다.','No eligible point SBCs available.'))
    const route=await choose(src+' · '+nameOf(i)+'\n'+t('이 카드 한 장을 사용할 SBC를 고르세요.','Choose the SBC for this one card.'),
     routes.map(r=>[r,r.name+' · '+r.score]))
    guard()
    if(!route)throw error('stopped')
    let move
    const result=await PackPoints.submit({...ctx,card,route,source,
     confirm:async info=>{
      guard()
      const attrs=info.identity==='attributes'
      const review=[c+' · '+info.name+' · '+info.score,src+' · '+card.a+' '+card.r+' '+info.position+' · +'+info.points,
       card.u?t('거래 불가','Untradeable'):t('거래 가능','Tradeable'),
       attrs?t('이름이 표시되지 않아 능력치와 소속으로 대조했습니다. 검토 화면의 선수를 직접 확인하세요.','Matched by attributes without a visible name. Check the card in Review Selection.'):'',
       t('국적 / 리그 / 구단 ID ','Nation / league / club ID ')+[card.n,card.l,card.c].join(' / '),
       t('이 한 장을 영구 소모하여 제출할까요?','Permanently submit this one card?')]
      return confirm(review.filter(Boolean).join('\n'))
     },
     beforeSubmit:async()=>{
      guard()
      if(!fromStore&&env.existing(i.q,unassigned)!==card)throw error('identity')
      await mark('points',i)
      if(!fromStore)move=await env.hold(card,route.name)
      guard()
     }
    })
    if(result?.confirmed===true){
     if(move)await env.consume(move)
     await clear()
    }
    return result
   }
   const io={web,guard,mark,points,error,rejected:clear,
    received:async(action,i)=>{
     if(action==='club'&&i.kind==='player')await env.arrive(i.q)
     await clear()
    },
    report:(key,s,i)=>{
     lastStats=stats(s)
     msg([word(key),nameOf(i),lastStats].filter(Boolean).join(' · '))
    },
    choose:async(reason,i,actions,s)=>{
     guard()
     msg(word('suggest')+' · '+stats(s))
     const value=i.coins>0?' +'+i.coins+t('코인',' coins'):''
     const description=[nameOf(i)+(i.duplicate?t(' · 중복',' · Duplicate'):''),
      reason==='ask'?t('처리 방법을 선택하세요.','Choose how to handle this player.'):word(reason)]
     if(actions.includes('points'))description.push(i.q.u?
       t('점수형 SBC를 고르면 스토리지의 같은 선수 한 장을 먼저 사용하고 새 카드를 보관합니다.','A point SBC uses the matching stored copy first, then stores the new card.'):
       i.duplicate?t('점수형 SBC는 클럽의 기존 카드를 사용하고 새 카드를 클럽에 보관합니다.','A point SBC uses the existing club copy, then stores the new one.'):
       t('점수형 SBC를 고르면 이 선수를 먼저 클럽에 저장합니다.','A point SBC stores this player in the club first.'))
     const choice=await choose(description.join('\n'),actions.map(k=>[k,word(k)+(k==='quick'?value:'')]),true)
     guard()
     if(choice==='quick'&&!confirm(nameOf(i)+' · '+word('quick')+value+'\n'+t('이 한 장을 퀵셀할까요?','Quick sell just this player?')))return null
     return choice
    }
   }
   const locked=async lock=>{
    if(!lock)throw error('lock')
    guard()
    const key=id('pending')
    held=(await kv.get(key))[key]
    if(held)throw error('pending')
    guard()
    if(web.state().screen!==screen.screen)throw error('changed')
    await PackRun.run({...opts,quickConsent:quick},io)
   }
   try{
    await env.task(async()=>{
     const stop=$('stop37')
     stop.hidden=false;stop.disabled=false
     document.addEventListener('pointerdown',cancel,true)
     document.addEventListener('keydown',cancel,true)
     const watch=setInterval(()=>{if(cancelWait)try{guard()}catch{cancelWait()}},400)
     try{
      if(!navigator.locks?.request)throw error('lock')
      await navigator.locks.request('rrb-sbc-studio-30',{ifAvailable:true},locked)
     }catch(e){msg([e.message,lastStats].filter(Boolean).join('\n'),true);throw e}
     finally{
      clearInterval(watch);cancelWait?.()
      document.removeEventListener('pointerdown',cancel,true)
      document.removeEventListener('keydown',cancel,true)
      stop.hidden=true
     }
    })
   }finally{
    active=false
    const detail=$('status37').textContent
    summarize()
    if(held)msg(detail+'\n'+word('pending')+' · '+held.name,true)
   }
  }catch(e){msg(e.message,true)}
 }
 render()
 box.ontoggle=()=>{if(box.open&&!active)reload()}
 const old=$('language31').onchange
 $('language31').onchange=async function(e){
  await old?.call(this,e)
  if(!active){render();if(box.open)await reload()}
 }
}
return {mount}
})()

