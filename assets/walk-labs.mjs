// Standalone deterministic activities. The classroom answers are authored cases.
const select=(label,name,items,initial=0)=>`<label>${label}<select name="${name}">${items.map((x,i)=>`<option value="${i}"${i===initial?' selected':''}>${x}</option>`).join('')}</select></label>`;
const two=x=>Number(x).toFixed(2);
const labels=['里程增量','计时时长','平均速率','没有错误'];
export function offset(start){
  if(!Number.isInteger(start)||start<0||start>200)throw RangeError('读数超出本题范围');
  const end=start+300;
  return {start,end,speed:(end-start)/4,guess:end/4};
}
const plot=(s,t)=>`<svg viewBox="0 0 338 206" role="img" aria-label="四分钟内从 ${s} 米增到 ${t} 米。虚线从零开始，终点 300 米。">
<g fill="none" stroke="#b2bdaf">${[0,100,200,300,400,500].map(v=>`<path d="M43 ${163-v*.28}h264"/>`).join('')}</g>
<g font-size="12.5" fill="#28463e" text-anchor="end">${[0,100,200,300,400,500].map(v=>`<text x="36" y="${167-v*.28}">${v}</text>`).join('')}</g>
<path d="M43 15V163H316" stroke="#214237" fill="none"/><g font-size="13" fill="#28463e"><text x="43" y="13">读数（米）</text><text x="42" y="183">0</text><text x="302" y="183">4</text><text x="126" y="194">计时（分钟）</text></g>
<path d="M43 163L307 79" stroke="#12634f" stroke-width="4" fill="none" stroke-dasharray="5 5"/>
<path d="M43 ${163-s*.28}L307 ${163-t*.28}" stroke="#b33a14" stroke-width="2.8" fill="none"/>
<g fill="#b33a14"><circle cx="43" cy="${163-s*.28}" r="4"/><circle cx="307" cy="${163-t*.28}" r="4"/></g></svg>`;

const drafts=[
 ['开始时 100 米，4 分钟后 400 米。','走了 400 米','经过 4 分钟','400 ÷ 4 = 100 米/分',0,'400 是终点读数。先让他读出起点处的 100，第三行暂时不必动。'],
 ['开始时清了零，4 分钟后 400 米。','走了 400 米','经过 4 分钟','400 ÷ 4 = 100 米/分',3,'这一次 400 米就是走过的路程。提醒他减 100，倒会把对的答案改错。'],
 ['第 2 分钟 100 米，第 6 分钟 400 米。','走了 300 米','经过 6 分钟','300 ÷ 6 = 50 米/分',1,'第一行已经扣除了原读数。请他把同一段时间的两个刻度也圈起来。'],
 ['第 2 分钟 100 米，第 6 分钟 400 米。','走了 300 米','经过 4 分钟','300 ÷ 4 = 75 米/秒',2,'头两行和除法都对。拿米除以分钟，结果里的时间单位该是什么？']
];
export function markDraft(n,answer){
 const d=drafts[n];
 return {prompt:d[0],lines:d.slice(1,4),message:answer===undefined?'先只选最早需要修改的一行。':answer===d[4]?d[5]:'再试一次。把草稿里每个数和单位放回题干，对着它从第一行往下读。'};
}
const record=[
 ['100 米 + 300 米 = 400 米','答对','对'],
 ['400 − 100 = 300 米','答对','对'],
 ['走了 400 米','漏扣初始路程','错'],
 ['经历了 6 分钟','把时刻当时长','错']
];
export function agreement(picks){
 if(picks.length!==4||picks.some(i=>![0,1,2].includes(i)))throw RangeError('每轮需选择一种回答');
 const same=picks.filter((p,i)=>(p===0)===(record[i][2]==='对')).length;
 return {same,errors:picks.filter((p,i)=>i>=2&&p===1).length};
}
export function gains(week,delta){
 const raw=week?[3570,3446]:[3361,3320],pre=[2835,2939];
 const [a,b]=raw.map((v,i)=>v-(delta?pre[i]:0));
 return [a/100,b/100,(a-b)/100];
}

const labs={
 offset:{
  controls:'<label>刚吹哨时的读数（米）<input name="start" type="range" min="0" max="200" step="20" value="100"></label>',
  note:'虚线是从 0 起步的同学。两人四分钟都走了 300 米，图上假定速度恒定。把滑块拉到最左边，两条线会重合。',
  draw({start='100'}){
   const {end,speed,guess}=offset(+start);
   return plot(+start,end)+`<p>${start} 米 → ${end} 米，经过 4 分钟。</p>
   <p>只用终点读数算，${end} ÷ 4 = <b>${guess}</b> 米/分。</p>
   <p>先减起点读数，（${end} − ${start}）÷ 4 = <b>${speed}</b> 米/分。</p>`;
  }
 },
 draft:{
  controls:select('换一份草稿','draft',['最初的作业','开始时清了零','只截取一段','再看看单位']),
  note:'四份自编草稿。选“没有错误”也可能是正确判断。',
  draw({draft=0,line}){
    const {prompt,lines,message}=markDraft(+draft,line===undefined?undefined:+line);
    return `<p>${prompt}</p><ol>${lines.map(x=>'<li>'+x+'</li>').join('')}</ol>
    <div class="walk-buttons">${labels.map((x,i)=>`<button type="button" data-mark="${i}" aria-pressed="${String(i)===line}">${i===3?x:'第'+(i+1)+'行'}</button>`).join('')}</div><p role="status">${message}</p>`;
  }
 },
 double:{
  controls:record.map(([x],i)=>select('原回答 '+(i+1)+' · '+x,'q'+i,i<2?['也答对','答错']:['改成答对','犯同样的错','错在别处'])).join(''),
  note:'四轮都按可判断对错处理。前两轮是正确读数和差值，后两轮各有一种错误。真实对话中还会有提问或寒暄。',
  draw(v){
   const {same,errors}=agreement(record.map((_,i)=>+(v['q'+i]||0)));
   return `<p>对错相同 <b>${same} / 4</b>　错法相同 <b>${errors} / 2</b></p>
     <p>${errors===2?'两种错法都复现了。单凭这四次选择，还不清楚给过提示后他会怎样答。':same===4?'每一轮都猜对了学生会不会做，还有错法没猜中。':'只改第三、四轮试试。猜中“他会答错”，还可以细分。'}</p>`;
  }
 },
 gains:{
  controls:select('收卷时间','week',['即时后测','一周之后'])+select('比较办法','change',['原始均分','减去各组前测均分']),
  note:'McLaren 等人，2015 年，表 2。展示均分与简单差值，不复算论文的协方差模型。',
  draw({week=0,change=0}){
   const [a,b,d]=gains(+week,+change);
   return ['错误样例组（188 人）','解题组（202 人）'].map((title,i)=>`<p>${title} <b>${two([a,b][i])} 分</b></p><div class="walk-rule"><i style="width:${[a,b][i]/(+change?8:40)*100}%"></i></div>`).join('')+`<p>前者高 ${two(d)} 分。${+change?'前测均分分别为 28.35、29.39。':'保留两组原来的起点差异。'}图中满幅 ${+change?8:40} 分。</p>`;
  }
 }
};
const render=(id,lab)=>`<div data-walk-lab="${id}"><div class="walk-settings">${lab.controls}</div><div class="walk-result" ${id==='draft'?'':'role="status"'}>${lab.draw({})}</div><button type="button" data-walk-reset>恢复原例</button></div><figcaption>${lab.note}</figcaption>`;
export const walkFigures=Object.fromEntries(Object.entries(labs).map(([id,lab])=>['walk-'+id,()=>render(id,lab)]));
if(typeof document!=='undefined')for(const root of document.querySelectorAll('[data-walk-lab]')){
 const lab=labs[root.dataset.walkLab],controls=[...root.querySelectorAll('select,input')];
 const output=root.querySelector('.walk-result');
 function draw(line){
  const params=Object.fromEntries(controls.map(c=>[c.name,c.value]));
  output.innerHTML=lab.draw({...params,line});
  if(line!==undefined)output.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 root.addEventListener('input',()=>draw());
 root.addEventListener('click',ev=>{
  const mark=ev.target.closest('[data-mark]');
  if(mark)draw(mark.dataset.mark);
  if(ev.target.closest('[data-walk-reset]')){
   for(const c of controls){if(c.tagName==='SELECT')c.selectedIndex=0;else c.value=c.defaultValue;}
   draw();
  }
 });
 draw();
}
