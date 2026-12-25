export const outcomes={incorrect:'答错',hint:'求助',correct:'答对'};
export const pairs={
  order:{title:'同样的汇总',a:['incorrect','hint','incorrect','correct'],b:['incorrect','incorrect','hint','correct']},
  first:{title:'第一次就答对？',a:['correct'],b:['hint','correct']}
};

export function frame(pair,step){
  const {a,b}=pairs[pair];
  const visible=[a.slice(0,step),b.slice(0,step)];
  const totals=visible.map(events=>({
    first:events[0]??null,
    incorrect:events.filter(v=>v==='incorrect').length,
    hint:events.filter(v=>v==='hint').length,
    correct:events.filter(v=>v==='correct').length
  }));
  return {visible,totals,length:Math.max(a.length,b.length)};
}

export function snapshot(pair,step){
  const {totals}=frame(pair,step);
  const describe=({first,incorrect,hint,correct})=>first
    ? '首次'+outcomes[first]+'，答错 '+incorrect+' 次、求助 '+hint+' 次、答对 '+correct+' 次'
    : '尚无记录';
  return {scenarioId:pair,step,input:{pair},prediction:null,
    result:'A：'+describe(totals[0])+'。B：'+describe(totals[1])+'。'};
}

export const stepReplay={
  id:'step-replay',version:'1.0.0',mode:'合成回放',renderer:'stepReplay',
  summary:'两份教学用合成记录。每前进一步，就把新出现的动作计入同一步骤的汇总。',
  fallback:'A 先答错、求助、再答错、最后答对。B 先错两次、再求助、最后答对。两份记录的首次尝试和三项计数完全相同。',
  validate(record){
    const {scenarioId,step,input}=record;
    if(!Object.hasOwn(pairs,scenarioId)||!Number.isInteger(step)||step<0||
      !input||Object.keys(input).length!==1||input.pair!==scenarioId||record.prediction!==null)return false;
    return step<=frame(scenarioId,0).length&&snapshot(scenarioId,step).result===record.result;
  }
};
