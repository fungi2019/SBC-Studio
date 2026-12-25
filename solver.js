// SPDX-License-Identifier: GPL-3.0-only
const Solver=(()=>{
const {sets,seeds}=typeof module==='undefined'?SBCData:require('./data')
const key=q=>[q.a,q.r,q.n,q.l,q.c].join('|'),norm=s=>s.trim().normalize('NFC').toLowerCase()
const clubs=[['22','112172'],['241','457'],['131681','1745'],['1','11']]
const P=x=>Math.max(x,0),cost=q=>q.r<65?1:q.r<75?6:q.r<80?14+(q.r-75)*2:28*(1.6**(q.r-80))

let directory=new Map()
function setDirectory(data){
 const index=new Map()
 for(const group of Object.values(data?.groups||{})){
  for(const [name,id] of group.teams||[]){
   if(!name||!/^\d+$/.test(id))continue
   const k=norm(name.normalize('NFKC').replace(/['‘]/g,'’').replace(/\s+/g,' '))
   if(!index.has(k))index.set(k,new Set())
   index.get(k).add(String(id))
  }
 }
 directory=index
}
function parseChallenge(name,pos,lines){
 const d={name,group:'현재 화면',dynamic:true,pos,lines,min:45,max:99,chem:0,rating:0,rules:[],errors:[],rule:lines.join(' · ')}
 const quality={bronze:[45,64],silver:[65,74],gold:[75,99]}
 const fields={'league':'l','leagues':'l','clubs':'c','club':'c','nationality':'n','nationalities':'n','nation':'n','nations':'n','countries/regions':'n','country/region':'n','countries':'n'}
 const clubs={'rb leipzig':'22','borussia dortmund':'112172','fc barcelona':'241','real sociedad':'457','milano fc':'131681','como 1907':'1745','arsenal':'1','manchester united':'11','man utd':'11','man united':'11','arsenal fc':'1','barcelona':'241','dortmund':'112172'}
 const nations={england:'14',france:'18',spain:'45',germany:'21',italy:'27',netherlands:'34',portugal:'38',brazil:'54',argentina:'52'}
 const leagues={'premier league':'13','laliga ea sports':'53','bundesliga':'19','serie a enilive':'31','ligue 1 mcdonald’s':'16'}
 let count=null
 for(const raw of lines){
  const line=raw.normalize('NFKC').toLowerCase().replace(/['‘]/g,'’').replace(/\s+:/g,':').replace(/\s+/g,' ').trim()
  let m=line.match(/^number of players in the squad:\s*(\d+)$/)
  if(m){if(count!==null&&count!==+m[1])d.errors.push(raw);count=+m[1];continue}
  m=line.match(/^player quality:\s*(min|max|exactly|exact)?\.?\s*(bronze|silver|gold)$/)
  if(m){
   const [lo,hi]=quality[m[2]]
   if(m[1]!=='max')d.min=Math.max(d.min,lo)
   if(m[1]!=='min')d.max=Math.min(d.max,hi)
   continue
  }
  m=line.match(/^(.+?):\s*(min|max|exactly|exact)?\.?\s*(\d+)(?: players?)?$/)
  if(!m){d.errors.push(raw);continue}
  const [,label,mode]=m,v=+m[3],op=mode==='min'||mode==='max'?mode:'eq'
  if(op==='min'&&['team rating','squad rating','total chemistry','total chemistry points'].includes(label)){
   const field=label.includes('rating')?'rating':'chem'
   d[field]=Math.max(d[field],v);continue
  }
  if(op==='max'&&['team rating','squad rating'].includes(label)){
   d.ratingMax=Math.min(d.ratingMax??99,v)
   continue
  }
  const add=(kind,field,values)=>d.rules.push({kind,field,values,op,v,label:raw.split(':')[0].trim()})
  const same=label.match(/^players? from (?:the )?same (.+)$/)
  const distinct=label.replace(/^(?:number of |# of )/,'').replace(/ in (?:the )?squad$/,'')
  const tier=label.replace(/ players?$/,'')
  if(/^(?:team of the week|totw|in form|in-form)(?: players?| items?)?$/.test(label))add('totw')
  else if(/^rare(?: players?| items?)?$/.test(label))add('rare')
  else if(/^(gold|silver|bronze) rare(?: players?)?$/.test(label))add('rare', 'r', quality[label.split(' ')[0]])
  else if(same&&fields[same[1]])add('same',fields[same[1]])
  else if(fields[distinct])add('distinct',fields[distinct])
  else if(Object.hasOwn(quality,tier))add('tier','r',quality[tier])
  else if(/^players? (?:with (?:a )?(?:minimum|min\.?) (?:ovr|rating) (?:of )?|rated )\d{2}(?: or higher|\+)?$/.test(label)&&/minimum|min\.|higher|\+/.test(label))add('above','r',+label.match(/\d+/)[0])
  else if(/^(?:players? (?:with |rated )?)?(?:ovr |ovr min\.? )?\d{2}\+?(?: ovr)?(?: or higher)?(?: rated)?$/.test(label)&&/\+|or higher|min/.test(label))add('above','r',+label.match(/\d+/)[0])
  else{
   const names=label.replace(/^players? from /,'').replace(/ players?$/,'').split(/ or | \/ /)
   const mapped=Object.create(null)
   for(const x of names){
    const ids=directory.get(x)
    if(ids?.size===1&&(!Object.hasOwn(clubs,x)||ids.has(clubs[x])))mapped[x]=[...ids][0]
    else if(ids?.size){
     if(['Arsenal - Manchester United','FC Barcelona - Real Sociedad','Milano FC v Como 1907','RB Leipzig - Borussia Dortmund'].includes(name)&&ids.has(clubs[x]))mapped[x]=clubs[x]
    }else if(Object.hasOwn(clubs,x))mapped[x]=clubs[x]
   }
   const match=[['c',mapped],['n',nations],['l',leagues]].find(([,map])=>names.every(x=>Object.hasOwn(map,x)))
   if(match)add('ids',match[0],names.map(x=>match[1][x]))
   else d.errors.push(raw)
  }
 }
 if(count!==pos.length||!count||count>11||pos.some(p=>!/^([A-Z]{2,4})$/.test(p)))d.errors.push('선수 수와 사용 가능한 칸을 확인하세요')
 if(d.ratingMax!=null&&Math.max(d.rating,d.min)>d.ratingMax)d.errors.push('팀 평점 범위 충돌')
 if(d.min>d.max)d.errors.push('선수 등급 범위 충돌')
 d.free=d.chem===0
 return d
}
function penalty(d,s,groups){
 let loss=0
 for(const r of d.rules){
  let x
  switch(r.kind){
   case 'totw': x=s.filter(q=>q.totw).length;break
   case 'rare': x=s.filter(q=>q.rare&&(!r.values||q.r>=r.values[0]&&q.r<=r.values[1])).length;break
   case 'same': x=Math.max(...Object.values(groups[r.field]));break
   case 'distinct': x=Object.keys(groups[r.field]).length;break
   case 'tier': x=s.filter(q=>q.r>=r.values[0]&&q.r<=r.values[1]).length;break
   case 'ids': x=s.filter(q=>r.values.includes(q[r.field])).length;break
   case 'above': x=s.filter(q=>q.r>=r.values).length;break
   default:return Infinity
  }
  loss+=r.op==='min'?P(r.v-x):r.op==='max'?P(x-r.v):Math.abs(x-r.v)
 }
 return loss
}

function check(i,s){
 const d=sets[i],L={},N={},D={};let sum=0,g=0,h=0,price=0,buy=0,chem=0,value=0
 if(d.errors?.length||s.length!==d.pos.length||new Set(s.map(x=>norm(x.a))).size!==s.length||s.some((x,j)=>x.r<d.min||x.r>d.max||x.r>d.ratingMax||!d.free&&!x.pos.includes(d.pos[j])))return {valid:false,score:1e8}
 for(const q of s){
 L[q.l]=(L[q.l]||0)+1;N[q.n]=(N[q.n]||0)+1;D[q.c]=(D[q.c]||0)+1
 sum+=q.r;g+=+(q.r>=75);h+=+(clubs[i]?.includes(q.c)||false)
 value+=(q.totw?10000:0)+cost(q)*(q.u?1:2.5)
 if(q.buy){buy++;price+=q.price||0}
 }
 const l=Object.keys(L).length,n=Object.keys(N).length,m=Math.max(...Object.values(L)),o=Math.max(...Object.values(N)),c=Math.max(...Object.values(D))
 for(const q of s){const a=L[q.l],b=N[q.n],t=D[q.c]
 chem+=Math.min(3,(a>=3)+(a>=5)+(a>=8)+(b>=2)+(b>=5)+(b>=8)+(t>=2)+(t>=4)+(t>=7))}
 const pen=d.dynamic?penalty(d,s,{l:L,n:N,c:D}):[P(n-6)+!g+!h,P(c-3)+P(3-l)+!g+!h,P(2-h)+(c<2)+P(m-4)+P(n-5),P(2-h)+P(3-(N[14]||0))+P(c-4)+P(2-l),Math.abs(l-3)+Math.abs(n-2)+P(m-6)+P(o-6),Math.abs(l-4)+Math.abs(n-5)+P(m-4)+P(o-3),Math.abs(l-5)+Math.abs(n-6)+P(c-2),P(m-3)+P(5-o)+P(c-3)][i]
 const gap=P(s.length*d.rating-sum),loss=pen*18+P(d.chem-chem)*4+gap*2
 return {valid:loss===0,chem,avg:sum/s.length,buy,price,value,score:loss+buy*.15+Math.min(8,value/120)+Math.min(10,price/400)}
}
function eligible(d,options){
 const protectedNames=new Set(options.protect.split(/[,;\n]/).map(norm))
 if(d.errors?.length)throw Error(d.errors.join(" · "))
 const required=kind=>d.rules?.some(r=>r.kind===kind&&r.op!=='max'&&r.v>0)
 return q=>q.r<=Math.min(d.max||99,d.ratingMax??99)&&q.r>=d.min&&q.r<=options.max&&!q.loan&&!q.evo&&!q.incomplete&&(!q.special&&!q.totw||q.totw&&options.totw&&required("totw"))&&!q.active&&!protectedNames.has(norm(q.a))
}
// Report only necessary conditions. A failed heuristic search cannot prove infeasibility.
function diagnose(i,pool,options){
 const d=sets[i],ok=eligible(d,options)
 const owned=pool.filter(q=>ok(q)&&(q.u||options.trade))
 const problems=[]
 for(const r of d.rules||[]){
  if(!r.v||r.op==='max')continue
  const match={
   ids:q=>r.values.includes(q[r.field]),
   tier:q=>q.r>=r.values[0]&&q.r<=r.values[1],
   above:q=>q.r>=r.values,
   totw:q=>q.totw,
   rare:q=>q.rare&&(!r.values||q.r>=r.values[0]&&q.r<=r.values[1])
  }[r.kind]
  if(!match)continue
  const n=owned.filter(match).length
  if(n<r.v)problems.push(r.label+' 사용 가능 '+n+'/'+r.v+'장 · '+(r.v-n)+'장 부족 (등록 '+pool.filter(match).length+'장)')
 }
 if(!problems.length&&owned.length<d.pos.length)problems.push('사용 가능 '+owned.length+'/'+d.pos.length+'장')
 return problems.join(' / ')
}
// Reserve only club cards eligible under the user's settings. Ignore purchases and specials.
function reserves(pool,o){
 const tier=q=>q.r<65?0:q.r<75?1:2
 const excluded=new Set(o.protect.split(/[,;\n]/).map(norm))
 const available=[0,0,0]
 for(const q of pool)if(!q.buy&&!q.active&&!q.loan&&!q.evo&&!q.incomplete&&!q.special&&!q.totw&&!q.rare&&q.r<=o.max&&(q.u||o.trade)&&!excluded.has(norm(q.a)))available[tier(q)]++
 const limit=available.map(x=>Math.max(0,x-(o.reserve??0)))
 return s=>{
  const remaining=limit.slice()
  for(const q of s)if(!q.buy&&!q.special&&!q.totw&&!q.rare)remaining[tier(q)]--
  return remaining.reduce((sum,n)=>sum+Math.max(0,-n),0)
 }
}
async function solve(i,pool,options,progress=()=>{},abort=()=>false){
 const excess=reserves(pool,options)
 const d=sets[i],ok=eligible(d,options)
 const owned=pool.filter(q=>ok(q)&&(q.u||options.trade)),have=new Set(pool.map(key)),catalog=new Map()
 for(const q of [...(options.onlyCatalog?[]:seeds.flat()),...(options.catalog||[])])if(ok(q)&&!have.has(key(q)))catalog.set(key(q),{...q,buy:true,price:q.price||options.prices[q.r<65?0:q.r<75?1:2]})
 let best=null
 function visit(s){
 const over=excess(s);if(over)return 1e6+over*10000+check(i,s).score
 const v=check(i,s)
 if(v.valid&&(!best||v.price<best.price||v.price===best.price&&(v.value<best.value||v.value===best.value&&v.buy<best.buy)))best={...v,s:s.slice()}
 return v.score
 }
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 for(const market of (options.onlyCatalog?[true]:[false,true])){
 if(market&&(!options.market||best))break
 const all=market?[...owned,...catalog.values()]:owned
 const lists=d.pos.map((pos,j)=>all.filter(q=>(d.free||q.pos.includes(pos))&&(!options.locks?.[j]||(!q.buy&&key(q)===options.locks[j]))).sort((a,b)=>cost(a)-cost(b)))
 if(lists.some(a=>!a.length)||new Set(all.map(q=>q.a)).size<d.pos.length)continue
 const seedIndex=d.dynamic?sets.findIndex((v,k)=>seeds[k]&&v.name===d.name&&v.pos.join(' ')===d.pos.join(' ')):i
 const seed=(seeds[seedIndex]||[]).map((q,j)=>lists[j].find(y=>key(q)===key(y)))
 if(seed.length===d.pos.length&&seed.every(Boolean))visit(seed)
 for(let run=0;run<(options.runs||9);run++){
 if(abort())throw Error('계산 중지')
 progress((market?'구매 후보 포함':'보유 카드')+' 탐색 '+(run+1)+' / '+(options.runs||9))
 await new Promise(r=>setTimeout(r,0))
 const s=best&&run%2===0?best.s.slice():lists.map((a,j)=>run%3===0&&seed[j]||pick(a))
 const used=new Set()
 for(const j of lists.map((_,j)=>j).sort((a,b)=>lists[a].length-lists[b].length)){
  if(used.has(norm(s[j].a))||d.dynamic&&run===0)s[j]=lists[j].find(q=>!used.has(norm(q.a)))||s[j]
  used.add(norm(s[j].a))
 }
 let prev=visit(s)
 const steps=options.steps||11000
 for(let z=0;z<steps;z++){
 let j=Math.floor(Math.random()*s.length),a=lists[j],q=pick(a)
 if(Math.random()<.22)q=a[Math.floor(Math.random()**3*a.length)]
 if(s.some(x=>x.a===q.a))continue
 let old=s[j];s[j]=q;let u=visit(s)
 if(u<=prev||Math.random()<Math.exp((prev-u)/(6*(1-z/steps)**4+.012)))prev=u
 else s[j]=old
 }
 }
 }
 return best
}
function pointChallenge(name,score,lines){
 const d={name,score,dynamic:true,group:'현재 화면',rule:lines.join(' · '),lines,pos:[],errors:[],min:45,max:99,fingerprint:JSON.stringify([name,score,lines])}
 const m=score.replaceAll(',','').match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/)
 if(!m||!Number.isSafeInteger(+m[2])||+m[2]<1)d.errors.push('점수 표시 확인 필요')
 else{d.current=+m[1];d.target=+m[2]}
 for(const line of lines){
  const r=line.match(/^OVR\s+(Min|Max)\.?\s*:\s*(\d{1,2})$/i)
  if(!r)d.errors.push(line)
  else d[r[1].toLowerCase()]=+r[2]
 }
 if(!lines.length)d.errors.push('조건 확인 필요')
 return d
}
return {eligible,setDirectory,solve,diagnose,check,key,parseChallenge,pointChallenge,reserves}
})()
if(typeof module!=='undefined')module.exports=Solver
