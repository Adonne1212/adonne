// All data are fixed teaching examples, not model outputs or study results.
export function rankCandidates(k,weight){
 if(!Number.isFinite(k)||k<1||k>50||!Number.isFinite(weight)||weight<0||weight>3)throw Error('invalid ranking settings');
 const rows=[['A','累计路程不变',1,3],['B','位置不变',2,1],['C','道路平缓',3,2]];
 return rows.map(([id,title,lexical,dense])=>({id,title,lexical,dense,lexScore:1/(k+lexical),denseScore:weight/(k+dense),score:1/(k+lexical)+weight/(k+dense)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
export function graphReading(t1,t2,d1,d2,line){
 if(![t1,t2,d1,d2].every(Number.isFinite)||[t1,t2,d1,d2].some(x=>x<0||x>10000)||!['straight','unknown'].includes(line))return {kind:'invalid',message:'请填写 0 至 10000 的有限数值。'};
 const dt=t2-t1,dd=d2-d1;
 if(dt<=0)return {kind:'invalid',message:'结束时间必须晚于开始时间。'};
 if(dd<0)return {kind:'conflict',dt,dd,message:'累计路程减少，与题目定义冲突。请检查轴名、数字或记录。'};
 const rate=dd/dt;
 if(line==='unknown')return {kind:'partial',dt,dd,rate,message:dd===0?'两个端点累计路程相同，按累计路程非递减的定义，中间也不增加。连线尚未看清，仍需核对图像。':'两个端点可以计算平均速率。连线未知，不能断定中间每一刻的状态。'};
 return {kind:'ok',dt,dd,rate,message:dd===0?'线段全程水平，累计路程不变；题目没有提供坡度。':'线段表示累计路程均匀增加；不能由此判断道路坡度。'};
}
// The textbook example concerns position; it cannot alone prove this cumulative-distance graph.
export function auditCitations(selected){
 if(!Array.isArray(selected)||selected.length!==3||selected.some(row=>!Array.isArray(row)||row.length!==3||row.some(v=>typeof v!=='boolean')))throw Error('invalid citations');
 const need=[[0],[0,1],[]];
 const checks=selected.map((row,i)=>{
  const complete=need[i].length>0&&need[i].every(j=>row[j]);
  const extra=row.reduce((n,on,j)=>n+(on&&!need[i].includes(j)?1:0),0);
  return {complete,extra,missing:need[i].filter(j=>!row[j]).length,selected:row.filter(Boolean).length};
 });
 return {checks,supported:checks.filter(x=>x.complete).length,unnecessary:checks.reduce((n,x)=>n+x.extra,0)};
}
export const examples=[
 {id:'甲',missing:true,score:.9},{id:'乙',missing:true,score:.7},{id:'丙',missing:true,score:.5},{id:'丁',missing:true,score:.3},
 {id:'戊',missing:false,score:.8},{id:'己',missing:false,score:.6},{id:'庚',missing:false,score:.4},{id:'辛',missing:false,score:.2}
];
export function thresholdResults(threshold){
 if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error('invalid threshold');
 const rows=examples.map(row=>({...row,ask:row.score>=threshold}));
 const tp=rows.filter(x=>x.missing&&x.ask).length,fn=rows.filter(x=>x.missing&&!x.ask).length;
 const fp=rows.filter(x=>!x.missing&&x.ask).length,tn=rows.filter(x=>!x.missing&&!x.ask).length;
 return {rows,tp,fn,fp,tn};
}
