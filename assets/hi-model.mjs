const distance = new Map([[0,0],[2,100],[4,100],[6,200]]);
export function interval(start,end){
  start=Number(start); end=Number(end);
  if(!distance.has(start)||!distance.has(end)||start>=end) return {valid:false,text:'请选两个不同的时刻，并让起点早于终点。'};
  const first=distance.get(start),last=distance.get(end),difference=last-first;
  return {valid:true,start,end,first,last,difference,text:`${start} 到 ${end} 分钟：累计路程从 ${first} 米变到 ${last} 米，增加 ${difference} 米。${difference===0?'这段累计路程没有增加；图中没有道路坡度的信息。':'这段累计路程增加了。'}`};
}
export function repair(state,field,value){
 const allowed={segment:['0–2 分钟','2–4 分钟','4–6 分钟'],meaning:['停着','慢走','走平路']};
 if(!allowed[field]?.includes(value)) return {...state};
 return {...state,[field]:value};
}
export function repairSummary(state){
 return `原记录：4–6 分钟，慢走。当前记录：${state.segment}，${state.meaning}。${state.segment==='2–4 分钟'&&state.meaning==='停着'?'区间和学生的意思都改过来了。':'还有一处或两处与学生想表达的不同。'}`;
}
export function dataLayer(layer,time){
 if(layer==='axes')return '横轴：时间，单位是分钟。纵轴：从出发以来的累计路程，单位是米。';
 if(layer==='point'){
  const t=Number(time);return distance.has(t)?`${t} 分钟时，累计路程是 ${distance.get(t)} 米。`:'请选择表中列出的时刻。';
 }
 if(layer==='trend')return '趋势说明：累计路程先增加，2 到 4 分钟保持 100 米，随后继续增加。';
 return '请选择要读取的内容。';
}
export function automaticNotice(enabled,seconds){
 const n=Number(seconds);
 if(!Number.isFinite(n)||n<0||n>30)return '请选择 0 到 30 秒。';
 if(!enabled)return '自动提醒已关闭。你仍可主动请求读数或问题。';
 return n<10?'自动提醒已打开。还没有到示例的 10 秒提醒点。':'自动提醒已打开。示例在 10 秒时显示：“需要我读出数据吗？”';
}
export function requestedHelp(kind){
 return ({values:'2 分钟为 100 米，4 分钟为 100 米。',question:'这两个时刻的累计路程有什么变化？'})[kind]||'请选择要请求的帮助。';
}
