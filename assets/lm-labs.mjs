import {makeCorpus,pairCounts,mergeMostFrequent,tokenCount,attention,sample,trainingStep,hintProbabilities} from './lm-model.mjs?v=0.5.3';
const n=v=>Number(v.toFixed(3)).toString();
const pct=v=>(100*v).toFixed(1)+'%';
const slider=(name,label,min,max,step,value)=>`<label>${label} <output data-lm-value="${name}">${value}</output><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const out=(html)=>`<div class="lm-result" role="status" aria-live="polite">${html}</div>`;
function piecesView(corpus,last){
 const pairs=pairCounts(corpus),next=pairs[0];
 return `<p>${last?`上一步合并 <b>${last.a} · ${last.b}</b>，原相邻频次 ${last.count}。`:'还没有合并。'}${next?` 下一组：<b>${next.a} · ${next.b}</b>，频次 ${next.count}。`:' 已无句内相邻对。'}</p><ul>${corpus.map(r=>`<li>${r.label}（${r.count} 次）：<b>${r.tokens.join(' | ')}</b></li>`).join('')}</ul><p>按出现次数加权，合计 ${tokenCount(corpus)} 个符号。</p>`;
}
function attentionView(q,same){
 const a=attention(q,same);
 return `<p>缩放分数：${n(a.scores[0])}、${n(a.scores[1])}。权重：<b>${pct(a.weights[0])}</b>、<b>${pct(a.weights[1])}</b>。</p><div class="lm-bars" aria-hidden="true"><span style="width:${a.weights[0]*100}%"></span><span style="width:${a.weights[1]*100}%"></span></div><p>值向量：${same?'(1, 0)、(1, 0)':'(1, 0)、(0, 1)'}。加权输出：<b>(${n(a.output[0])}, ${n(a.output[1])})</b>。</p>`;
}
function sampleView(t,k,u){
 const r=sample([2,1,0],t,k,u),labels=['先','答案','结束标记'];let sum=0;
 const rows=r.prob.map((p,i)=>{let interval='已排除';if(p>0){const start=sum;sum+=p;interval=`[${n(start)}, ${n(sum)})`;}return `<li>${labels[i]}：原概率 ${pct(r.raw[i])}，截断后 <b>${pct(p)}</b>，区间 ${interval}</li>`;});
 return `<ul>${rows.join('')}</ul><p>抽样位置 ${u.toFixed(2)} 落在 <b>${labels[r.chosen]}</b> 的区间。</p>`;
}
function trainView(w,b,last){
 const p=hintProbabilities(w,b);
 return `<p>${last?`刚训练“${last.x===1?'只给线索':'直接给答案'}”：更新前目标为线索的概率 ${pct(last.pBefore)}。`:'还没有做训练更新。'}</p><p>参数 w = ${n(w)}，b = ${n(b)}。</p><ul><li>请求线索时，选择线索的概率 <b>${pct(p.hint)}</b></li><li>请求答案时，选择线索的概率 <b>${pct(p.answer)}</b>，选择答案 ${pct(1-p.answer)}</li></ul>`;
}
const pieces=()=>`<div data-lm-lab="lm-pieces"><p>调整两类短句的出现次数，再逐次合并最高频相邻对。改次数会重新开始。</p><div class="lm-controls">${slider('hint','线索短句次数',1,5,1,2)}${slider('answer','答案短句次数',1,5,1,1)}</div><div class="lm-actions"><button type="button" data-lm-action="merge">合并下一对</button><button type="button" data-lm-action="reset">重新开始</button></div>${out(piecesView(makeCorpus(),null))}</div><figcaption>只使用两条虚构短句，句间不合并，同频按符号的 Unicode 顺序选取。不是任何真实分词器。</figcaption>`;
const attentionFigure=()=>`<div data-lm-lab="lm-attention"><p>改变查询的第一个分量，再切换两个值向量，比较权重和最终输出。</p><div class="lm-controls">${slider('query','查询第一个分量',-3,3,.25,1)}<label>值向量<select name="values"><option value="different">两个值不同</option><option value="same">两个值相同</option></select></label></div>${out(attentionView(1,false))}</div><figcaption>二维、单头、固定键与值的手算。它不展示真实模型的注意力，也不能证明某个词造成了回答。</figcaption>`;
const sampling=()=>`<div data-lm-lab="lm-sampling"><p>先调温度与保留的候选个数，再改变抽样位置，看区间与选中结果。</p><div class="lm-controls">${slider('temperature','温度',.2,2,.1,1)}${slider('topk','保留候选数',1,3,1,3)}${slider('draw','抽样位置 u',0,.99,.01,.5)}</div>${out(sampleView(1,3,.5))}</div><figcaption>三个分数是虚构的；抽样位置由读者指定，没有真实模型或随机调用。结束标记表示停止，不是输出文字。</figcaption>`;
const training=()=>`<div data-lm-lab="lm-training"><p>每按一次，按该示范做一步参数更新。两种请求都可重复训练。</p><div class="lm-actions"><button type="button" data-lm-action="hint">教一次只给线索</button><button type="button" data-lm-action="answer">教一次直接给答案</button><button type="button" data-lm-action="reset">重置参数</button></div>${out(trainView(0,0,null))}</div><figcaption>两参数逻辑模型，学习率固定为 0.8。它演算监督梯度，并不调用或训练语言模型。</figcaption>`;
export const lmFigures={'lm-pieces':pieces,'lm-attention':attentionFigure,'lm-sampling':sampling,'lm-training':training};
export function mountLmLab(root){
 if(root.dataset.lmReady==='true')return;
 const id=root.dataset.lmLab,el=name=>root.querySelector(`[name="${name}"]`),result=root.querySelector('.lm-result');
 let corpus=id==='lm-pieces'?makeCorpus():null,last=null,w=0,b=0;
 function value(name){const item=el(name),v=item.valueAsNumber;root.querySelector(`[data-lm-value="${name}"]`).textContent=item.value;return v;}
 function draw(){
  if(id==='lm-pieces'){value('hint');value('answer');result.innerHTML=piecesView(corpus,last);}
  if(id==='lm-attention')result.innerHTML=attentionView(value('query'),el('values').value==='same');
  if(id==='lm-sampling')result.innerHTML=sampleView(value('temperature'),value('topk'),value('draw'));
  if(id==='lm-training')result.innerHTML=trainView(w,b,last);
 }
 root.addEventListener('input',()=>{if(id==='lm-pieces'){corpus=makeCorpus(el('hint').valueAsNumber,el('answer').valueAsNumber);last=null;}draw();});
 root.addEventListener('change',()=>{if(id!=='lm-pieces')draw();});
 root.addEventListener('click',event=>{
  const action=event.target.closest('[data-lm-action]')?.dataset.lmAction;if(!action)return;
  if(id==='lm-pieces'){
   if(action==='reset'){corpus=makeCorpus(el('hint').valueAsNumber,el('answer').valueAsNumber);last=null;}
   if(action==='merge'){const step=mergeMostFrequent(corpus);corpus=step.corpus;last=step.merged;}
  }
  if(id==='lm-training'){
   if(action==='reset'){w=0;b=0;last=null;}
   if(action==='hint'||action==='answer'){last=trainingStep(w,b,action);w=last.w;b=last.b;}
  }
  draw();
 });
 root.dataset.lmReady='true';draw();
}
if(typeof document!=='undefined')for(const root of document.querySelectorAll('[data-lm-lab]'))mountLmLab(root);
