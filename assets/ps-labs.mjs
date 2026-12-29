// Four fictional pairs. No real student records are used or fetched.
const ai=[2,3,4,5],classroom=[1,2,3,4],names=['甲','乙','丙','丁'];
const mean=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null;
export function pairScenario(order='same',missing='none'){
 if(!['same','reverse'].includes(order)||!['none','low','high'].includes(missing))throw new RangeError('无效的演示条件');
 const assigned=order==='same'?classroom:[...classroom].reverse();
 const rows=ai.map((score,i)=>({name:names[i],ai:missing==='low'&&score===2||missing==='high'&&score===5?null:score,classroom:assigned[i]}));
 const a=rows.flatMap(r=>r.ai===null?[]:[r.ai]),b=rows.map(r=>r.classroom),pairs=rows.filter(r=>r.ai!==null),diff=pairs.map(r=>r.ai-r.classroom);
 return {rows,aiCount:a.length,classCount:b.length,pairCount:pairs.length,aiMean:mean(a),classMean:mean(b),marginalDifference:mean(a)-mean(b),pairMean:mean(diff),higher:diff.filter(x=>x>0).length,equal:diff.filter(x=>x===0).length,lower:diff.filter(x=>x<0).length};
}
const num=x=>Number.isInteger(x)?String(x):x.toFixed(2);
function view(s){
 const rows=s.rows.map(r=>`<tr><th scope="row">${r.name}</th><td>${r.ai===null?'未记录':r.ai}</td><td>${r.classroom}</td><td>${r.ai===null?'无法计算':r.ai-r.classroom}</td></tr>`).join('');
 return `<table><caption>四人虚构记录：两列分数及逐人差值</caption><thead><tr><th scope="col">学生</th><th scope="col">AI 后测</th><th scope="col">课堂后测</th><th scope="col">AI − 课堂</th></tr></thead><tbody>${rows}</tbody></table><p>AI 有 ${s.aiCount} 条，课堂有 ${s.classCount} 条，能配成 ${s.pairCount} 对。AI 现有记录均值 <b>${num(s.aiMean)}</b>，课堂现有记录均值 <b>${num(s.classMean)}</b>，两列均值之差 <b>${num(s.marginalDifference)}</b>。</p><p>只算完整配对，平均差 <b>${num(s.pairMean)}</b>；AI 分数较高 ${s.higher} 人、相同 ${s.equal} 人、较低 ${s.lower} 人。</p>`;
}
export const psFigures={'ps-pairing':()=>`<div data-ps-lab="pairing"><p>先保持两列成绩完整，切换连接顺序；再选“藏起”一个 AI 分数，比较两列均值差和完整配对的平均差。</p><div class="ps-controls"><label>课堂成绩的连接方式<select data-pair><option value="same">按顺序相连</option><option value="reverse">按相反顺序相连</option></select></label><label>模拟缺失<select data-missing><option value="none">四人的 AI 分数均可见</option><option value="low">藏起原本为 2 的 AI 分数</option><option value="high">藏起原本为 5 的 AI 分数</option></select></label><button type="button" data-reset>恢复完整记录</button></div><div data-result role="status" aria-live="polite">${view(pairScenario())}</div></div><figcaption>四个人和分数均为本站虚构。这里先知道完整数据、再人为遮住一项；这不是 Kestin 研究的数据或缺失机制。</figcaption>`};
export function mountPsLabs(container){
 for(const root of container.querySelectorAll('[data-ps-lab]')){
  if(root.dataset.psReady==='true')continue;
  const order=root.querySelector('[data-pair]'),missing=root.querySelector('[data-missing]'),result=root.querySelector('[data-result]');
  const draw=()=>{result.innerHTML=view(pairScenario(order.value,missing.value));};
  order.addEventListener('change',draw);missing.addEventListener('change',draw);
  root.querySelector('[data-reset]').addEventListener('click',()=>{order.value='same';missing.value='none';draw();});root.dataset.psReady='true';draw();
 }
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountPsLabs(document),{once:true});else mountPsLabs(document);
}
