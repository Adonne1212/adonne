import {unfold, tile, tally, turns, response, words, scripts, deliver, compareSets} from './question-model.mjs?v=0.5.2';

// Models accept only bounded indices. All labels, alternatives and samples are local constants.
const formats = {
  'paper-fold': {
    options: [['把纸展开到哪一步？', ['折好打孔','打开一折','全部展开']]],
    ranges: [['离竖折痕', 7, 5, '格'], ['离横折痕', 4, 3, '格']],
    note:'每小格的边长相等。朱红色是打孔的位置，绿色是展开后露出的孔。试着让四个孔围成正方形。',
    view([step, x, y]) {
      const pts=unfold(step,x,y);
      const paper=['M0 0H144V90H0Z','M0 -90H144V90H0Z','M-144 -90H144V90H-144Z'][step];
      const dots=pts.map(([a,b],i)=>`<circle cx="${a*18}" cy="${b*18}" r="6.2" fill="${i?'#105646':'#ba3d1a'}" stroke="#fffcf1" stroke-width="1.5"/>`).join('');
      const report=step===0?'纸有四层，先猜猜离你最近的那一折打开后，第二个孔在哪里。':
        step===1?'两个孔在同一列，隔了 '+(2*y)+' 格。还有一折。':
        '左右相隔 '+(2*x)+' 格，上下相隔 '+(2*y)+' 格。'+(x===y?'正好是个正方形。':'现在是一个'+(x>y?'横':'竖')+'着的长方形。');
      return `<svg viewBox="-160 -102 320 204" aria-hidden="true" class="q-drawing">
        <defs><pattern id="fold-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" fill="none" stroke="#c9d2c0" stroke-width="1"/></pattern></defs>
        <rect x="-144" y="-90" width="288" height="180" fill="#e8e6da" stroke="#a4aa99" stroke-dasharray="3 4"/>
        <path d="${paper}" fill="#fffcf1"/><path d="${paper}" fill="url(#fold-grid)" stroke="#275646" stroke-width="1.5"/>
        <path d="M-144 0H144M0 -90V90" stroke="#687762" stroke-dasharray="4 3" fill="none"/>
        <polyline points="${pts.map(([a,b])=>[a*18,b*18].join(',')).join(' ')} ${x*18},${y*18}" fill="none" stroke="#a64829" stroke-dasharray="3 3"/>
        ${dots}</svg><p>${report}</p>`;
    }
  },
  'meno-tile': {
    options: [['试一种边长',['原来的砖','边长四尺','边长三尺','连对角线']]],
    note:'依《美诺》的问答重绘。浅色小方格的面积各是一平方尺，四幅图的比例尺相同。',
    view([step]) {
      const {area,side}=tile(step);
      const path=step===3?'M100 0L200 100L100 200L0 100Z':`M0 0h${side*50}v${side*50}H0Z`;
      const lead=['边长两尺','边长四尺','边长三尺','四个半块'][step];
      const explanation=['目标是八平方尺。','边长加倍，面积乘了四。','只多了一平方尺。','每个半块占两格。'][step];
      return `<div class="q-tile">
        <svg viewBox="-5 -5 210 210" aria-hidden="true" class="q-drawing">
        <rect width="200" height="200" fill="#fffdf6"/>
        <path d="${path}" fill="${step===3?'#f7bf8c':'#c6dfcd'}"/>
        <path d="M50 0V200M150 0V200M0 50H200M0 150H200" fill="none" stroke="#a9b1a1" stroke-width=".95"/>
        <path d="M100 0V200M0 100H200M0 0H200V200H0Z" fill="none" stroke="#335c50" stroke-width="1.6"/>
        <path d="${path}" stroke="#ad3e1c" stroke-width="3" fill="none"/>
        ${step===3?[[70,70],[130,70],[130,130],[70,130]].map(([x,y])=>`<text x="${x}" y="${y+7}" fill="#582419" text-anchor="middle" font-size="21">2</text>`).join(''):''}
        </svg><div><b>${lead}</b><strong>${area} 平方尺</strong>${explanation}</div></div>`;
    }
  },
  'class-pause': {
    options:[['选择发言次序',['学生接着说','老师接话','老师问，学生答','老师接着说']]],
    ranges:[['中间停了多久',6,3,'秒']],
    note:'台词为本站编写。停顿按 Ingram 和 Elliott（2014）表中的前后发言人分类，竖线一格为一秒。',
    view([turn,t]){
      const [before,line,after,next,type,why]=turns[turn];
      return `<div class="q-words"><span>${before}</span><b>${line}</b></div>
        <div class="q-words"><span>${t} 秒</span><div class="q-silence" aria-hidden="true">${'<i></i>'.repeat(t)}</div></div>
        <div class="q-words"><span>${after}</span><b>${next}</b></div>
        <p><b>${type}</b>　${why}</p>`;
    }
  },
  'time-mix': {
    options:[['查看哪些题的记录？',['所有题','只看易题','只看难题']]],
    note:'200 条虚构作答，两组各 100 条。横条从零画到 100%。这里演示题目构成的影响，数字与论文无关。',
    view([group]){
      const rows=tally(group), diff=rows[1].percent-rows[0].percent;
      return rows.map(({percent,hits,n},i)=>`<div class="q-rate"><b>${i?'用时较长':'用时较短'}</b><span>${hits} / ${n}　${percent}%</span></div>
        <div class="q-bar"><i style="width:${percent}%"></i></div>`).join('')+
        `<p>${['合起来看','在易题里','在难题里'][group]}，用时较长的一组答对的比例<b>${diff>0?'高':'低'} ${Math.abs(diff)} 个百分点</b>。</p>`;
    }
  },
  'set-score': {
    options:[['选择模型交出的两个位置',['仍报 A、B','改报 A、C','改报 B、D']],['照哪张清单批？',['新棋盘','旧棋盘']]],
    note:'用字母演示集合计分。每次选两个位置，每多报或漏报一个计一次。下文的平均错误数来自论文。',
    view([pair,key]){
      const picks=['AB','AC','BD'][pair], target=key===0?'AC':'AB';
      const {extra,missed,errors}=compareSets(picks,target);
      const line=(name,row)=>`<div class="q-set"><b>${name}</b>${[...'ABCD'].map(x=>`<span class="${row.includes(x)?'on':''}">${row.includes(x)?x:'·'}</span>`).join('')}</div>`;
      return line('允许',target)+line('预测',picks)+`<p>多报 ${extra.join('、')||'0'}，漏报 ${missed.join('、')||'0'}。<b>共 ${errors} 个错误。</b></p>`;
    }
  },
  'hand-choice': {
    options:[['选一张图片的名称',words.map(w=>w.cn)],['换一套按键规则',['类别决定左右手','尾音决定左右手']]],
    note:'借用论文里的四个荷兰语词。第一套规则沿用图 2 的示例分工，第二套为本站指定的反向练习。这里只演示按键规则，不记录反应时间或脑电。',
    view([word,rule]){
      const {name,cn,animal,last}=words[word], {hand,go}=response(word,rule);
      const why=rule===0?'动物用左手，物品用右手。尾音是 /r/ 就按，是 /n/ 就不按。':'尾音 /r/ 用左手，/n/ 用右手。动物要按，物品不按。';
      return `<p>${why}</p><div class="q-specimen"><b><span lang="nl">${name}</span> · ${cn}</b>${animal?'动物':'物品'}　尾音 /${last}/</div>
       <div class="q-keys"><span>指定哪只手<b>${hand}</b></span><span>实际动作<b>${go?'按下'+hand+'键':'不按键'}</b></span></div>`;
    }
  },
  'stale-message': {
    options:[['学生后来做了什么？',['改完交卷','改回四尺','重新求助','重做一遍']],['收到提示后',['收到就显示','先核对再显示']]],
    ranges:[['第一条提示到达',7,3,'秒']],
    note:'本地模拟。左侧为经过的秒数。同一秒先处理学生动作，再接收提示。每次换一个时刻，重新演算这一次请求。',
    view([scene,rule,t]){
      const {desk,show,reason,current}=deliver(scene,t,Boolean(rule));
      const rows=[[0,'写下四尺，求助'],...scripts[scene],[t,'第一条提示到达',null,true]];
      const timeline=rows.sort((a,b)=>a[0]-b[0]).map(([at,label,,mark])=>
        `<li class="${mark?'arrived':at>t?'later':''}"><span>${at} 秒</span>${label}${at>t?'（稍后）':''}</li>`).join('');
      return `<ol class="q-track">${timeline}</ol>
       <p>第 ${desk.attempt} 次作答 · 第 ${desk.revision} 稿 · ${desk.text}${desk.open?'':'（已交）'}</p>
       <p class="q-note ${show&&!current?'mismatch':''}"><b>${show?'显示':'拦下'} · ${reason}</b>${show?'“边长四尺的正方形，面积是多少？”':'草稿旁不再出现第一条提示。'}</p>`;
    }
  }
};
function panel(key,{options,ranges=[],view,note}){
  const choices = options.map(([title,labels])=>`<div class="fn-options" role="group" aria-label="${title}">${labels.map((text,i)=>`<button type="button" data-q-pick="${i}" aria-pressed="${i===0}">${text}</button>`).join('')}</div>`).join('');
  const scales = ranges.map(([label,max,v,unit])=>`<label class="fn-scale"><span>${label}<b><span data-q-num>${v}</span> ${unit}</b></span><input type="range" aria-label="${label}（${unit}）" min="1" step="1" max="${max}" value="${v}"></label>`).join('');
  const init=[...options.map(()=>0),...ranges.map(r=>r[2])];
  return `<div data-dialogue-lab="${key}">${choices}${scales}<div class="q-view" role="status" aria-atomic="true">${view(init)}</div></div><figcaption>${note}</figcaption>`;
}
export const questionFigures=Object.fromEntries(Object.entries(formats).map(([key,config])=>[key,()=>panel(key,config)]));

function connect(root){
  const format=formats[root.dataset.dialogueLab];
  const groups=[...root.querySelectorAll('.fn-options')];
  const sliders=[...root.querySelectorAll('input[type="range"]')];
  function draw(){
    const selected=groups.map(g=>[...g.children].findIndex(b=>b.getAttribute('aria-pressed')==='true'));
    const numbers=sliders.map(input=>{
      input.closest('label').querySelector('[data-q-num]').textContent=input.value;
      return input.valueAsNumber;
    });
    root.querySelector('.q-view').innerHTML=format.view([...selected,...numbers]);
  }
  for (const group of groups) for (const button of group.children){
    button.addEventListener('click',()=>{
      for (const sibling of group.children) sibling.setAttribute('aria-pressed',String(sibling===button));
      draw();
    });
  }
  for (const input of sliders) input.addEventListener('input',draw);
  draw();
  root.dataset.ready='true';
}
if(typeof document!=='undefined'){
  for(const lab of document.querySelectorAll('[data-dialogue-lab]')) connect(lab);
}

