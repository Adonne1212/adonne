export const guessRates=[0.2,0.5];
export const prior=0.2,slip=0.1,transition=0.1;
export const percent=n=>(n*100).toFixed(1)+'%';

// Each cell represents one percentage point of joint probability before the answer.
export function groups(guess){
  const learned=100*prior,unlearned=100-learned;
  return [
    {learned:true,answer:'correct',count:learned*(1-slip)},
    {learned:true,answer:'incorrect',count:learned*slip},
    {learned:false,answer:'correct',count:unlearned*guess},
    {learned:false,answer:'incorrect',count:unlearned*(1-guess)}
  ];
}

export function observe(guess,answer,learning){
  const selected=groups(guess).filter(row=>row.answer===answer);
  const known=selected[0].count,total=known+selected[1].count;
  const posterior=known/total;
  const after=posterior+(1-posterior)*(learning?transition:0);
  const next=after*(1-slip)+(1-after)*guess;
  return {known,total,posterior,after,next};
}

export function bktSnapshot(answer,learning){
  const outcomes=guessRates.map(g=>{
    const r=observe(g,answer,learning);
    return '猜对率 '+(100*g)+'%：原已掌握 '+percent(r.posterior)+'，练习后掌握 '+percent(r.after)+'，下次答对 '+percent(r.next);
  });
  return {scenarioId:'one-observation',step:null,input:{answer,learning},prediction:null,
    result:(answer==='correct'?'观察到答对':'观察到答错')+'，'+(learning?'计入本次学习':'关闭本次学习转变')+'。'+outcomes.join('。')+'。'};
}

export const bkt={
  id:'bkt-evidence',version:'1.0.0',mode:'合成参数演算',renderer:'bkt',
  summary:'两图都设作答前有 20% 的概率已掌握，掌握后有 10% 的概率失手。每格表示 1% 的可能性。圆格表示已掌握，方格表示尚未掌握；实心格与选定的答案相符。',
  fallback:'观察到答对时，左图保留 34 格，其中 18 格原本已掌握；右图保留 58 格，其中同样有 18 格原本已掌握。对应的后验估计是 52.9% 和 31.0%。',
  validate(r){
    const v=r.input;
    return Boolean(v&&Object.keys(v).length===2&&['correct','incorrect'].includes(v.answer)&&typeof v.learning==='boolean'&&
      r.scenarioId==='one-observation'&&r.step===null&&r.prediction===null&&bktSnapshot(v.answer,v.learning).result===r.result);
  }
};
