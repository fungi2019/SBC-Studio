// SPDX-License-Identifier: GPL-3.0-only
// Translate this extension's own presentation only. EA text and stored inventory
// must retain their original strings for matching, retries and reconciliation.
const StudioLanguage=(()=>{
 const key='studio.language'
 const preferred=(stored,browser)=>['en','ko'].includes(stored)?stored:/^ko(?:-|$)/i.test(browser||'')?'ko':'en'
 function english(text){
  if(!/[가-힣]/.test(text))return text
  const source=text.trim().replace(/\s*\u00a0\s*/g,' ')
  const result=runtimeEnglish(source)
  return text.slice(0,text.length-text.trimStart().length)+result+text.slice(text.trimEnd().length)
 }
 async function attach(root,live){
  const field=root.getElementById('language31')
  let stored
  if(live)try{stored=(await chrome.storage.local.get(key))[key]}catch{}
  const browser=typeof navigator!=='undefined'?navigator.language:'en'
  let lang=preferred(stored,browser)
  const translate=text=>lang==='en'?english(String(text)):String(text)
  // Weak references preserve original labels when switching back without
  // rebuilding the form or touching actions, card inputs and selection.
  const originals=new WeakMap()
  function render(node){
   if(!node)return
   if(node.nodeType===3){
    const last=originals.get(node)
    const original=last?.shown===node.data?last.original:node.data
    if(!/[가-힣]/.test(original))return
    const shown=translate(original)
    originals.set(node,{original,shown})
    if(shown!==node.data)node.data=shown
    return
   }
   if(node.nodeType===1){
    if(node.matches('style,script,textarea,[contenteditable],#language31,.result strong'))return
    const attrs=originals.get(node)||{}
    for(const name of ['placeholder','aria-label','title','alt']){
     if(!node.hasAttribute(name))continue
     const value=node.getAttribute(name)
     const original=attrs[name]?.shown===value?attrs[name].original:value
     const shown=translate(original)
     attrs[name]={original,shown}
     if(shown!==value)node.setAttribute(name,shown)
    }
    originals.set(node,attrs)
   }
   for(const child of node.childNodes||[])render(child)
  }
  function refresh(){
   field.value=lang
   root.getElementById('main').lang=lang
   render(root)
  }
  field.onchange=async()=>{
   lang=preferred(field.value,browser)
   refresh()
   if(live)try{await chrome.storage.local.set({[key]:lang})}
   catch{root.getElementById('note').textContent='언어 설정을 저장하지 못했습니다.'}
  }
  refresh()
  if(typeof MutationObserver!=='undefined'){
   const observer=new MutationObserver(records=>{
    for(const r of records){
     if(r.target.parentElement?.closest('[contenteditable],textarea,#language31,.result strong')||
        r.target.nodeType===1&&r.target.closest('[contenteditable],textarea,#language31,.result strong'))continue
     if(r.type==='childList'){for(const n of r.addedNodes)render(n)}
     else render(r.target)
    }
   })
   observer.observe(root,{subtree:true,childList:true,characterData:true})
  }
  return {translate,refresh,locale:()=>lang==='ko'?'ko-KR':'en-US'}
 }
 return {preferred,english,attach}
})()
