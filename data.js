// SPDX-License-Identifier: GPL-3.0-only
const SBCData=(()=>{
const groups=['Marquee Matchups','League & Nation Advanced','Winter Wildcards Challenge 2']
const names=['RB Leipzig - Borussia Dortmund','FC Barcelona - Real Sociedad','Milano FC v Como 1907','Arsenal - Manchester United','3 Leagues & 2 Nations','4 Leagues & 5 Nations','5 Leagues & 6 Nations',groups[2]]
const positions=['GK RB CB CB LB CM CM CM RW ST LW','GK CB CB CB CDM CDM RM LM CAM ST ST','GK RB CB CB LB CDM RM CM CM LM ST','GK CB CB CB RM CM CM LM RW ST LW','','','GK CB CB CB CDM RM CM CM LM ST ST','GK RB CB CB LB RM CM LM CAM CAM ST']
positions[4]=positions[3];positions[5]=positions[2]
const raw=[
'Pauels:73:21:2228:131358|Martínez:69:52:353:113044|Hughes:70:50:14:1801|Dulić:66:21:19:10029|Taylor:70:14:14:91|Grønbæk:73:13:19:28|Scott:70:21:4:230|Reitz:77:21:19:112172|Picard:69:18:16:294|Ibáñez:71:52:341:1878|Ramsey:69:14:14:1796',
'Montipò:76:27:31:205|Gatti:79:27:31:45|Aliti:68:219:68:113142|Rodríguez:72:60:31:1842|Eva Dios:69:45:2222:131720|Etebo:66:133:68:101025|Pedro Santos:68:38:308:112809|Rafael Obrador:69:45:31:111974|Koopmeiners:78:34:31:45|Hekimoğlu:67:48:68:327|Óskarsson:74:24:53:457',
'Batalla:79:52:53:480|Bonet:71:18:2218:131724|Medina:79:52:19:32|Obaze:73:13:2221:116302|Héctor Fort:72:45:53:457|Caqueret:78:18:31:1745|Pablo García:70:45:53:456|María Llompart:76:45:2222:131125|Da Cunha:78:18:31:1745|Víctor Muñoz:79:45:13:9|Lorena Navarro:70:45:2222:131125',
'Scherpen:76:34:13:94|Elvedi:78:47:13:8|Maguire:82:14:13:11|Diaz:74:108:16:294|Bobb:76:36:13:144|Mainoo:81:14:13:11|Cairney:74:42:13:144|Brown:73:14:68:326|Hlongwane:68:140:39:111138|Rodrigo Muniz:76:54:13:144|Touré:78:108:13:13',
'Agirrezabala:76:45:53:456|De Almeida:80:18:2216:116009|Bartra:79:45:53:449|Sombath:80:18:2216:116011|Hein:76:18:16:72|Javi Guerra:77:45:53:461|Lemar:77:18:53:468|Valera:76:45:53:468|Bakwa:76:18:16:65|Carlos Espí:77:45:53:243|Asseyi:80:18:2216:116014',
'Adriana Nanclares:80:45:2222:116328|Wieffer:79:34:13:1808|Beukema:78:34:31:48|Maddi Torre:79:45:2222:116328|Udogie:79:27:13:18|Lauri:76:45:2222:131125|Dodô:78:54:31:110374|Schöppner:72:21:20:111235|Douglas Luiz:78:54:31:45|Spinazzola:80:27:31:48|Schade:79:21:13:1925',
'Verbruggen:81:34:13:1808|Alderete:81:58:13:106|Tarkowski:80:14:13:7|Pubill:81:45:53:240|Koke:81:45:53:240|Álex Sola:81:45:54:1861|Joelinton:80:54:13:13|Luis Milla:81:45:31:1745|Bonansea:82:27:2221:116312|Gerard Moreno:81:45:53:483|Gakpo:82:34:13:9',
'Saïd Mchindra:59:214:16:1809|Brandon:62:42:50:82|Love:61:42:61:110313|Donaldson:63:42:50:79|Brownlie:64:42:2233:131363|Raimund:64:21:20:487|Craig:64:42:61:1928|Vásquez:63:57:1003:112908|Hensel:61:21:20:175|Smith:60:50:61:112254|Gullan:63:42:50:100804']
const sets=names.map((name,i)=>({name,group:groups[i<4?0:i<7?1:2],pos:positions[i].split(' '),chem:[14,18,22,26,30,25,25,16][i],rating:[0,0,75,76,0,78,81,0][i],min:[65,65,45,45,75,45,45,45][i],rule:['라이프치히 또는 도르트문트 1+ · 국적 6 이하 · 골드 1+','바르사 또는 소시에다드 1+ · 클럽당 3 이하 · 리그 3+ · 골드 1+','밀라노 또는 코모 2+ · 같은 팀 2+ · 리그당 4 이하 · 국적 5 이하','아스널 또는 맨유 2+ · 잉글랜드 3+ · 클럽당 4 이하 · 리그 2+','3리그 · 2국가 · 각 6 이하 · 전원 골드','4리그 · 5국가 · 리그당 4 이하 · 국가당 3 이하','5리그 · 6국가 · 클럽당 2 이하','리그당 3 이하 · 같은 국적 5+ · 클럽당 3 이하'][i]}))
const seeds=raw.map((line,i)=>line.split('|').map((str,j)=>{const [a,r,n,l,c]=str.split(':');return {a,r:+r,n,l,c,pos:[sets[i].pos[j]],u:true}}))
return {sets,seeds,groups}
})()
if(typeof module!=='undefined')module.exports=SBCData
