// SPDX-License-Identifier: GPL-3.0-only
chrome.action.onClicked.addListener(tab=>chrome.tabs.sendMessage(tab.id,{toggle:true}).catch(()=>chrome.tabs.create({url:'https://www.ea.com/ea-sports-fc/ultimate-team/web-app/'})))

// Extension-origin IndexedDB. No EA session, cookies, or account identifiers.
let opening
function open27(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  const r=indexedDB.open('studio-fc27',1)
  r.onupgradeneeded=()=>{for(const t of ['cards','prices'])r.result.createObjectStore(t,{keyPath:'id'})}
  r.onerror=()=>reject(r.error)
  r.onsuccess=()=>resolve(r.result)
 }).catch(e=>{opening=null;throw e})
 return opening
}
async function run27({op,cards=[],prices=[]}){
 const db=await open27()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['cards','prices'],op==='read'?'readonly':'readwrite')
  const a=tx.objectStore('cards'),p=tx.objectStore('prices')
  let res={}
  tx.oncomplete=()=>resolve(res)
  tx.onabort=()=>reject(tx.error||Error('저장 실패'))
  if(op==='read'){
   a.getAll().onsuccess=e=>res.cards=e.target.result
   p.getAll().onsuccess=e=>res.prices=e.target.result
  }else if(op==='clear'){a.clear();p.clear()}
  else if(op==='save'){
   for(const q of cards)a.put(q)
   for(const v of prices)p.put(v)
  }else tx.abort()
 })
}
chrome.runtime.onMessage.addListener((m,s,send)=>{
 if(m?.db27!==true||s.id!==chrome.runtime.id)return
 run27(m).then(send,e=>send({error:e.message}))
 return true
})

chrome.runtime.onMessage.addListener((m,s,send)=>{
 if(!m?.catalog27||s.id!==chrome.runtime.id)return
 fetch(chrome.runtime.getURL('catalog.csv')).then(r=>{if(!r.ok)throw Error('catalog.csv 없음');return r.text()}).then(text=>send({text}),e=>send({error:e.message}))
 return true
})
