// Pure local models. No result infers a learner's motivation or competence.
export function summarizePlan(minutes, checked) {
  if(!Array.isArray(minutes)||minutes.length!==3||minutes.some(n=>!Number.isInteger(n)||n<0||n>20)) return '请输入 0 到 20 之间的整分钟数。';
  const total=minutes.reduce((a,b)=>a+b,0), count=checked.filter(Boolean).length;
  const time=total>20?`安排了 ${total} 分钟，比示例可用的 20 分钟多 ${total-20} 分钟。`: `安排了 ${total} 分钟，还余 ${20-total} 分钟。`;
  return `${time}已手动标记 ${count} 项；这只记录选择，不代表任务真的完成。`;
}
export function checkEvidence(values){
 const expected=['observed','interpretation','observed','interpretation'];
 if(values.length!==4||values.some(x=>!['observed','interpretation'].includes(x)))return '请为四句话都选择“已看到或听到”或“有待核对”。';
 const wrong=values.map((x,i)=>x===expected[i]?-1:i).filter(i=>i>=0);
 if(!wrong.length)return '四句均已分开。原话可以记录，动机与原因仍需向当事人核对。';
 return `第 ${wrong.map(i=>i+1).join('、')} 句值得再看。记录原话和动作，猜测原因则要保留为待核对。`;
}
export function choiceSummary(value,minutes){
 const labels={evidence:'先查依据',request:'先调整请求',other:'写自己的起点',pause:'暂时不选'};
 if(!Object.hasOwn(labels,value))return '请先选择一个起点。';
 if(!Number.isInteger(minutes)||minutes<5||minutes>20)return '时间应在 5 到 20 分钟之间。';
 return `已选“${labels[value]}”，本次预留 ${minutes} 分钟。可以改选、写自己的方案，或暂停；这不是对学生动机的评分。`;
}
export function helpReply(value){
 return ({question:'你希望管理老师核实哪一项资料？',example:'示例：“请问能否提供周三晚间的借阅量统计？”这句话可以修改，也可以不用。',independent:'先继续自己的草稿；需要时仍可回来求助。'})[value] ?? '';
}
export function handoffText(shown, draft, seen=[]){
 if(!['question','example','independent'].includes(shown))return '请先选择并显示一种安排。';
 const all = new Set([...seen, shown]);
 const visible = [];
 if(all.has('question')) visible.push('一个问题');
 if(all.has('example')) visible.push('一条例句');
 const record = visible.length ? `本轮显示过${visible.join('和')}` : '本轮没有显示提示';
 return `${record}。学生写下：${draft.trim() || '（尚未填写）'}。是否阅读、是否有其他帮助不能由此判断。`;
}
