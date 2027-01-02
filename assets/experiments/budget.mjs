import {canonical} from '../json-data.mjs?v=0.5.3';

export const budget = {
  id:'context-budget-lab',
  version:'1.0.0',
  mode:'模拟',
  renderer:'budget',
  summary:'调整预算和片段，检查哪些内容被保留。使用合成长度，不预测模型输出。',
  fallback:'先从容量中扣除输出预留，再按原顺序逐个检查片段。放得下就保留；放不下就跳过，继续检查下一块。输入可用量不会低于零。',
  initial:{capacity:150,reserve:30,includeNotes:true,referenceSize:80},
  validate(record) {
    const input=record.input;
    return record.scenarioId==='custom' && (record.step===null||Number.isInteger(record.step)&&record.step>=0&&record.step<=4) && record.prediction===null &&
      validBudget(input) && canonical(evaluateBudget(input))===canonical(record.result);
  }
};

function inRange(value,min,max) {return Number.isInteger(value)&&value>=min&&value<=max;}

export function validBudget(input) {
  return input && Object.keys(input).length===4 && inRange(input.capacity,20,300) &&
    inRange(input.reserve,0,150) && typeof input.includeNotes==='boolean' && inRange(input.referenceSize,1,200);
}

export function evaluateBudget(input) {
  if(!validBudget(input)) throw Error('预算参数超出范围');
  const room=Math.max(0,input.capacity-input.reserve);
  let remaining=room;
  const fragments=[['用户问题',32],['检索片段',input.referenceSize],['工具结果',26],['历史笔记',18]];
  const rows=fragments.map(([name,size],i)=>{
    if(i===3&&!input.includeNotes) return {name,size,status:'关闭'};
    if(size>remaining) return {name,size,status:'跳过'};
    remaining-=size;
    return {name,size,status:'保留'};
  });
  return {room,used:room-remaining,remaining,rows};
}
