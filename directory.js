// SPDX-License-Identifier: GPL-3.0-only
// Build the lookup once, not on every poll of the SBC editor.
const SBCDirectory=(()=>{
const base=typeof module==='undefined'?SBCReference:require('./reference')
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/['‘]/g,'’').replace(/[‐‑–]/g,'-').replace(/\s+/g,' ').trim()
const short=s=>s.replace(/ \([^)]+\)$/,'')
const aliases={
 n:{
  149:['Afghanistan'],63:['Antigua and Barbuda'],8:['Bosnia and Herzegovina','Bosnia-Herzegovina'],101:['Burkina Faso'],
  105:['Central African Republic'],155:['China'],12:['Czech Republic','Czechia'],207:['Dominican Republic'],
  110:['Congo DR','Democratic Republic of the Congo'],112:['Equatorial Guinea'],76:['El Salvador'],16:['Faroe Islands'],
  119:['Guinea-Bissau'],108:['Côte d’Ivoire'],166:['North Korea'],167:['Korea Republic','South Korea','Republic of Korea'],
  29:['Liechtenstein'],31:['Luxembourg'],19:['North Macedonia'],35:['Northern Ireland'],85:['Netherlands Antilles'],
  215:['New Caledonia'],25:['Ireland','Rep. of Ireland'],140:['South Africa'],183:['Saudi Arabia'],138:['Sierra Leone'],
  89:['Saint Kitts and Nevis'],90:['Saint Lucia'],47:['Switzerland'],94:['Turks and Caicos Islands'],
  93:['Trinidad and Tobago'],48:['Turkey'],190:['UAE'],95:['United States','United States of America']
 },
 l:{50:['Scottish Premiership','SPFL'],16:['Ligue 1'],31:['Serie A'],53:['LaLiga'],39:['Major League Soccer']},
 c:{11:['Manchester United','Man United'],1:['Arsenal FC'],241:['Barcelona'],22:['Dortmund']}
}
// Only these specific fixtures previously verified the intended side.
const fixtures=new Map([
 ['RB Leipzig - Borussia Dortmund',['112172','22']],['FC Barcelona - Real Sociedad',['241','457']],
 ['Arsenal - Manchester United',['1','11']],['Milano FC v Como 1907',['131681','1745']]
])
const fields=['n','l','c']
const indexes=()=>({n:new Map(),l:new Map(),c:new Map()})
function build(extra){
 const byName=indexes(),byId=indexes(),parent=new Map()
 function add(field,label,id,league){
  if(typeof label!=='string'||!label.trim()||!/^[1-9]\d*$/.test(id))return
  const key=normalize(label),map=byName[field],value=String(id)
  if(!map.has(key))map.set(key,new Set())
  map.get(key).add(value)
  if(!byId[field].has(value))byId[field].set(value,label)
  if(field==='c'&&!parent.has(value))parent.set(value,league)
 }
 function group(name,l,teams){
  if(typeof name==='string'){add('l',name,l);add('l',short(name),l)}
  for(const [nm,id] of teams||[])add('c',nm,id,String(l))
 }
 for(const [nm,id] of base.nations)add('n',nm,id)
 for(const row of base.leagues)group(...row)
 for(const f of fields)for(const [id,list] of Object.entries(aliases[f])){
  if(byId[f].has(id))for(const alias of list)add(f,alias,id,parent.get(id))
 }
 // Accept additional labels and teams from a completed local refresh. Retain
 // all candidates on conflicting labels so old data cannot silently remap a team.
 if(extra?.groups&&(extra.total==null||extra.total===Object.keys(extra.groups).length)){
  for(const [nm,id] of extra.nations||[])add('n',nm,id)
  for(const [id,g] of Object.entries(extra.groups))group(g.name,id,g.teams)
 }
 return {byName,byId,parent}
}
let index=build()
function setDirectory(data){index=build(data)}
const counts=()=>fields.map(f=>index.byId[f].size)
const labels=q=>fields.map(f=>index.byId[f].get(String(q[f]))||'')
function playerFilter(query){
 const text=normalize(query)
 if(!text)return ()=>true
 if(/^\d+$/.test(text))return q=>String(q.r)===text||normalize(q.a).includes(text)
 const field=fields.find(f=>index.byName[f].has(text))
 const ids=field&&index.byName[field].get(text)
 return q=>normalize(q.a).includes(text)||(field?ids.has(String(q[field])):labels(q).some(label=>normalize(label).includes(text)))
}
function resolve(label,challenge,images={}){
 const {byName,byId,parent}=index
 let raw=normalize(label).replace(/^players? from (?:the )?/,'').replace(/ players?$/,'')
 const prefix=raw.match(/^(club|team|league|nation|nationality|country\/region|country):\s*(.+)$/)
 const iconFields=fields.filter(f=>images[f]?.length)
 const explicit=prefix?({club:'c',team:'c',league:'l'})[prefix[1]]||'n':iconFields[0]
 if(iconFields.length>1||iconFields.length&&iconFields[0]!==explicit)return {error:'ID 확인 필요'}
 if(prefix)raw=prefix[2]
 const names=raw.split(/ or | \/ /)
 // In the team picker, national sides also have badges. A bare country
 // requirement refers to the flag, never to a national team badge.
 const candidates=(field,x)=>{
  const direct=byName[field].get(x)
  if(field!=='c')return [...(direct||[])]
  if(direct){
   if(explicit||images.c?.length)return [...direct]
   if(byName.n.has(x)||byName.l.has(x))return []
   return [...direct].filter(id=>!['78','2136'].includes(parent.get(id)))
  }
  const qualified=x.match(/^(.+?) \((.+)\)$/)
  if(!qualified)return []
  const [,team,competition]=qualified
  const leagues=byName.l.get(competition)
  if(leagues?.size!==1)return []
  return [...(byName.c.get(team)||[])].filter(id=>leagues.has(parent.get(id)))
 }
 for(const f of explicit?[explicit]:fields){
  const icons=images[f]||[]
  const options=names.map(x=>candidates(f,x))
  if(options.some(a=>!a.length))continue
  const result=[]
  for(const choices of options){
   let ids=choices
   if(icons.length&&ids.length>1)ids=ids.filter(id=>icons.includes(id))
   if(ids.length>1&&f==='c'&&fixtures.has(challenge))ids=ids.filter(id=>fixtures.get(challenge).includes(id))
   if(ids.length!==1){
    const alternatives=choices.map(id=>byId.l.get(parent.get(id))||id)
    return {error:f==='c'&&ids.length>1?'동명 구단 · '+alternatives.join(' / '):'ID 확인 필요'}
   }
   result.push(ids[0])
  }
  if(icons.some(id=>!result.includes(id)))return {error:'ID 확인 필요'}
  return {field:f,values:[...new Set(result)]}
 }
 return null
}
return {setDirectory,counts,resolve,labels,playerFilter}
})()
if(typeof module!=='undefined')module.exports=SBCDirectory
