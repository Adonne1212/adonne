const compare=(a,b)=>a<b?-1:a>b?1:0;
export function makeCorpus(hintCount=2,answerCount=1){
 if(![hintCount,answerCount].every(n=>Number.isInteger(n)&&n>=1&&n<=5))throw Error('invalid counts');
 return [{label:'线索请求',tokens:[...'请只给线索'],count:hintCount},{label:'答案请求',tokens:[...'请只给答案'],count:answerCount}];
}
export function pairCounts(corpus){
 const pairs=new Map();
 for(const row of corpus)for(let i=0;i<row.tokens.length-1;i++){
  const a=row.tokens[i],b=row.tokens[i+1],key=JSON.stringify([a,b]);
  const old=pairs.get(key)||{a,b,count:0};old.count+=row.count;pairs.set(key,old);
 }
 return [...pairs.values()].sort((x,y)=>y.count-x.count||compare(x.a,y.a)||compare(x.b,y.b));
}
export function mergeMostFrequent(corpus){
 const best=pairCounts(corpus)[0];if(!best)return {corpus,merged:null};
 const next=corpus.map(row=>{const tokens=[];for(let i=0;i<row.tokens.length;i++){
  if(row.tokens[i]===best.a&&row.tokens[i+1]===best.b){tokens.push(best.a+best.b);i++;}else tokens.push(row.tokens[i]);
 }return {...row,tokens};});
 return {corpus:next,merged:best};
}
export function tokenCount(corpus){return corpus.reduce((n,row)=>n+row.tokens.length*row.count,0);}
const sigmoid=x=>1/(1+Math.exp(-x));
export function attention(q,sameValues){
 if(!Number.isFinite(q)||q< -3||q>3||typeof sameValues!=='boolean')throw Error('invalid attention input');
 const s=q/Math.sqrt(2),w=sigmoid(s);
 return {scores:[s,0],weights:[w,1-w],output:sameValues?[1,0]:[w,1-w]};
}
export function sample(logits,temperature,k,u){
 if(!Array.isArray(logits)||logits.length!==3||!logits.every(Number.isFinite)||!Number.isFinite(temperature)||temperature<.2||temperature>2||!Number.isInteger(k)||k<1||k>3||!Number.isFinite(u)||u<0||u>=1)throw Error('invalid sampling settings');
 const max=Math.max(...logits),scaled=logits.map(x=>Math.exp((x-max)/temperature));
 const total=scaled.reduce((a,b)=>a+b,0),raw=scaled.map(x=>x/total);
 const order=[0,1,2].sort((a,b)=>logits[b]-logits[a]||a-b),kept=order.slice(0,k);
 const keptTotal=kept.reduce((sum,i)=>sum+raw[i],0),prob=raw.map((p,i)=>kept.includes(i)?p/keptTotal:0);
 let cumulative=0,chosen=kept[kept.length-1];
 for(const i of kept){cumulative+=prob[i];if(u<cumulative){chosen=i;break;}}
 return {raw,prob,chosen};
}
export function trainingStep(w,b,kind,rate=.8){
 if(![w,b,rate].every(Number.isFinite)||rate<=0||rate>1||!['hint','answer'].includes(kind))throw Error('invalid training input');
 const x=kind==='hint'?1:-1,y=kind==='hint'?1:0,p=sigmoid(w*x+b),delta=rate*(y-p);
 return {w:w+delta*x,b:b+delta,pBefore:p,x,y};
}
export function hintProbabilities(w,b){
 if(![w,b].every(Number.isFinite))throw Error('invalid parameters');
 return {hint:sigmoid(w+b),answer:sigmoid(-w+b)};
}
