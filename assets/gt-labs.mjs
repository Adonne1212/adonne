import {rankCandidates,graphReading,auditCitations,thresholdResults} from './gt-model.mjs?v=0.5.3';

const fmt=n=>Number(n.toFixed(3)).toString();
const number=(name,label,value)=>`<label>${label}<input name="${name}" type="number" min="0" max="10000" step="any" value="${value}"></label>`;
const viewRank=(k,w)=>{
 const rows=rankCandidates(k,w);
 return `<p>合并后顺序：<strong>${rows.map(r=>r.id).join(' → ')}</strong></p><ol class="gt-ranks">${rows.map(r=>`<li><b>${r.id} · ${r.title}</b><span>${fmt(r.lexScore)} + ${fmt(r.denseScore)} = <strong>${fmt(r.score)}</strong></span></li>`).join('')}</ol><p>这只是排名，不代表材料适用于累计路程图。</p>`;
};
const viewGraph=(v)=>{
 const r=graphReading(v.t1,v.t2,v.d1,v.d2,v.line);
 return `<p>${r.kind==='invalid'?'<strong>暂不计算。</strong>':`时间差 ${fmt(r.dt)} 分钟，路程差 ${fmt(r.dd)} 米。${r.kind==='conflict'?'':`平均速率 <strong>${fmt(r.rate)} 米/分钟</strong>。`}`}</p><p>${r.message}</p>`;
};
const claims=['三到五分钟累计路程保持 300 米','这段时间持续两分钟','这段路没有坡度'];
const evidences=['核对过的图线','端点时间差计算','位置—时间图教材'];
const explanations=['第一句需要已核对的图线。','第二句需要图上两端的时间与计算记录。','这三项都没有提供道路坡度。'];
const defaults=[[false,false,true],[false,false,true],[false,false,true]];
const viewAudit=selected=>{
 const a=auditCitations(selected);
 return `<p>有完整依据 ${a.supported} / 3 句；选入了 ${a.unnecessary} 项不能支持该句的材料。</p><ol class="gt-audit-result">${a.checks.map((r,i)=>`<li><strong>${r.complete?'依据齐全':i===2?'缺少坡度资料':'依据未齐'}</strong>。${explanations[i]}${r.extra?' 其中 '+r.extra+' 项所选材料不足以支持这句话。':''}</li>`).join('')}</ol>`;
};
const viewThreshold=t=>{
 const r=thresholdResults(t);
 return `<p>缺条件的 4 道：<strong>${r.tp} 道追问</strong>，${r.fn} 道仍直接答。条件充分的 4 道：${r.fp} 道被追问，${r.tn} 道直接答。</p><ul class="gt-cases">${r.rows.map(x=>`<li>${x.id} <span>${x.missing?'缺条件':'条件充分'} · ${x.score.toFixed(1)}</span><b>${x.ask?'追问':'直接答'}</b></li>`).join('')}</ul><p>分数相等时按追问处理。这些分数和题目均由本站构造。</p>`;
};
const rank=()=>`<div data-gt-lab="gt-ranking"><p>每一路按 1/(常数 + 名次) 算分，再把向量分乘以权重。改变权重，观察候选次序和各路贡献。</p><div class="gt-controls"><label>排名常数 <output data-gt-value="k">10</output><input type="range" name="k" min="1" max="50" value="10" step="1"></label><label>向量权重 <output data-gt-value="weight">1.0</output><input type="range" name="weight" min="0" max="3" value="1" step="0.1"></label></div><div class="gt-result" role="status" aria-live="polite">${viewRank(10,1)}</div></div><figcaption>本站固定的三条候选和名次，只演算合并规则。并未调用检索模型。</figcaption>`;
const graph=()=>`<div data-gt-lab="gt-graph"><p>输入已核对的端点。把结束路程改成 500 米，再试试时间倒序或尚未看清连线的情况。</p><div class="gt-controls">${number('t1','开始时间（分钟）',3)}${number('t2','结束时间（分钟）',5)}${number('d1','开始累计路程（米）',300)}${number('d2','结束累计路程（米）',300)}<label>两个端点之间<select name="line"><option value="straight">确认是一条直线</option><option value="unknown">连线没有看清</option></select></label></div><div class="gt-result" role="status" aria-live="polite">${viewGraph({t1:3,t2:5,d1:300,d2:300,line:'straight'})}</div></div><figcaption>本地计算。端点和连线由读者填写，程序不会识别图片或检验这些输入是否真实。</figcaption>`;
const audit=()=>`<div data-gt-lab="gt-attribution"><p>为每句话勾选依据，再检查支持情况。初始状态模拟三句话都只引用了位置图教材。</p>${claims.map((claim,i)=>`<fieldset><legend>${i+1}. ${claim}</legend><div class="gt-checks">${evidences.map((s,j)=>`<label><input type="checkbox" name="c${i}-${j}" ${defaults[i][j]?'checked':''}>${s}</label>`).join('')}</div></fieldset>`).join('')}<div class="gt-result" role="status" aria-live="polite">${viewAudit(defaults)}</div></div><figcaption>支持关系由本站为这三个陈述预先设定，位置图教材只作相关背景。此练习不是自动文献核验。</figcaption>`;
const threshold=()=>`<div data-gt-lab="gt-threshold"><p>假设分数表示系统认为图中缺少关键条件的程度。达到阈值就追问，否则直接回答。移动阈值，看两类错误怎样变化。</p><div class="gt-controls"><label>追问阈值 <output data-gt-value="threshold">0.5</output><input type="range" name="threshold" min="0.1" max="0.9" step="0.1" value="0.5"></label></div><div class="gt-result" role="status" aria-live="polite">${viewThreshold(.5)}</div></div><figcaption>八道虚构题、固定分数和标签，只演示阈值取舍，不表示真实模型的置信度或课堂效果。</figcaption>`;
export const gtFigures={'gt-ranking':rank,'gt-graph':graph,'gt-attribution':audit,'gt-threshold':threshold};

export function mountGtLab(root){
 if(root.dataset.gtReady==='true')return;
 const name=root.dataset.gtLab;
 const draw=()=>{
  const el=n=>root.querySelector(`[name="${n}"]`);
  const result=root.querySelector('.gt-result');
  if(name==='gt-ranking'){
   const k=el('k').valueAsNumber,w=el('weight').valueAsNumber;
   root.querySelector('[data-gt-value="k"]').textContent=String(k);
   root.querySelector('[data-gt-value="weight"]').textContent=w.toFixed(1);
   result.innerHTML=viewRank(k,w);
  } else if(name==='gt-graph'){
   result.innerHTML=viewGraph({t1:el('t1').valueAsNumber,t2:el('t2').valueAsNumber,d1:el('d1').valueAsNumber,d2:el('d2').valueAsNumber,line:el('line').value});
  } else if(name==='gt-attribution'){
   result.innerHTML=viewAudit(claims.map((_,i)=>evidences.map((_,j)=>el(`c${i}-${j}`).checked)));
  } else if(name==='gt-threshold'){
   const t=el('threshold').valueAsNumber;
   root.querySelector('[data-gt-value="threshold"]').textContent=t.toFixed(1);
   result.innerHTML=viewThreshold(t);
  }
 };
 root.addEventListener('input',draw);
 root.addEventListener('change',draw);
 root.dataset.gtReady='true';
 draw();
}
if(typeof document!=='undefined'){
 for(const root of document.querySelectorAll('[data-gt-lab]'))mountGtLab(root);
}
