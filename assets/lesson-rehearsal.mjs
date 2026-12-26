// A deliberately finite case. All utterances are authored, no user data is read.
export const prompts=[
 {line:'能把刚才的想法讲给我听吗？',given:'没有提示计费规则。'},
 {line:'6 元已经含了第一小时。你算出的 5 表示什么？',given:'指出6 元已经含了第一小时。'},
 {line:'多租了 5 小时，加上第一小时，一共 6 小时。你能再讲一遍吗？',given:'直接给出了 5 的含义、加法和最终答案。'}
];
export const continuations=[
 ['请他再解释原题','你能用 6 元、3 元、21 元分别讲清楚哪一段费用吗？'],
 ['换成打印题','5 元含前 10 页，以后每页 1 元。花了 12 元，打印了几页？'],
 ['请教师接手','先停止自动提示，把学生的原话连同已经给过的提示交给老师。']
];
export const learners=[
 {name:'甲',replies:[
  ['我算的是（21 减 6）除以 3。我以为 6 元只是租车要交的入场费。','他说出了自己的收费假设。按这个假设计费，除法是对的。','他能否从题目中找到与自己假设冲突的词？'],
  ['那它就是后面多租的五个小时。我把 6 元看成入场费了。','得到首小时提示后，他修正了对 6 元的理解。','换一个收费条件，他还需要别人提醒吗？'],
  ['我懂了。后面五小时，再加一小时，就是六小时。','他能复述刚刚给出的分段方式。','原先如何理解 6 元，还不清楚。']
 ]},
 {name:'乙',replies:[
  ['5 是另外花钱的时间。我只写到这儿，还要把第一小时补上。','他知道 5 小时只是多租的那一段。他写到一半，后面还有一步。','请他补完算式和单位，再核对题目要求。'],
  ['对，我写的是后面五个小时。还差开头的一个小时。','他说得出 5 的含义，但此前助教已经指出了首小时。','原来的 5 是中间量还是最后答案？可以请他回忆。'],
  ['是六小时。我还没写完，你就把最后一步说出来了。','他说自己还在写。先别把 5 记成错答案。','他点过提交吗？可以跟他一起查一下。']
 ]},
 {name:'丙',replies:[
  ['我记得上一道题算出来就是 5。这里也有 21、6、3，我就填了一样的数。','他提到了上一题。眼前还看不到他如何理解这道题的费用。','能否说出两题里同样的 6 元分别买到了什么？'],
  ['5 是钱吗？我只记得上一道题的答案。','提醒首小时以后，他仍在猜测 5 的单位。','试着在纸上把每小时的费用一格一格排出来。'],
  ['六小时。不过我没弄明白，为什么要先减 6？','他能重复最终数值，也提出了一个明确的困难。','让学生指出哪一笔费用已经付过，必要时请老师示范。']
 ]}
];
export function trace(learner,first,follow){
 if(!Number.isInteger(learner)||!learners[learner]||!Number.isInteger(first)||!prompts[first]||!Number.isInteger(follow)||!continuations[follow])throw RangeError('Unknown rehearsal branch');
 const student=learners[learner], [reply,observed,gap]=student.replies[first];
 const [action,question]=continuations[follow];
 const aim=follow===0
   ? (first===0?'先看他能否把已知条件和算式联系起来。':'助教已给过线索。这次只能记录在帮助下怎样解释。')
   : follow===1?'等他算完，看看他把哪几页算进了总数。这次还没听到学生对新题的回答。'
   :'这份便条只留在本页。上课时可以把学生的原话和你给的提示一起交给老师。';
 return {name:student.name,first:prompts[first].line,given:prompts[first].given,reply,observed,gap,action,question,aim};
}
export function brief(row){
 return ['作业'+row.name+' · 教学推演（虚构案例）','原始作答　5，未写过程','助教问话　'+row.first,'已给线索　'+row.given,'学生原话　'+row.reply,'可以记录　'+row.observed,'尚待核实　'+row.gap,'下一步　'+row.action+'。'+row.question,'观察重点　'+row.aim].join('\n');
}
const buttons=(options,attr,active)=>options.map((line,index)=>`<button type="button" data-${attr}="${index}" aria-pressed="${index===active}">${line}</button>`).join('');
export function rehearsal(){
 return `<div class="lesson-case">
  <div class="lesson-caption"><b>教学推演</b><span>虚构作业 · 预写对话</span></div>
  <div class="lesson-tabs" role="group" aria-label="换一份作业">${buttons(learners.map(l=>'作业'+l.name),'learner',0)}</div>
  <div class="lesson-slip"><span data-task-label>甲的原始作答</span><b>5</b><span>未写算式和单位</span></div>
  <div class="lesson-stage"><b>第一步　你会先说哪一句？</b>
  <div class="lesson-asks" role="group" aria-label="选择第一句话">${buttons(prompts.map(p=>p.line),'first',-1)}</div></div>
  <div data-turn hidden>
    <div class="lesson-reply" aria-live="polite" aria-atomic="true"><b data-speaker></b><p data-line></p></div>
    <div class="lesson-stage"><b>第二步　听过回答，再决定做什么</b>
    <div class="lesson-tabs" role="group" aria-label="选择下一步">${buttons(continuations.map(c=>c[0]),'follow',-1)}</div></div>
  </div>
  <div data-log hidden aria-live="polite">
   <p class="lesson-follow" data-follow-text></p>
   <div class="lesson-summary"><b>给下一位老师的便条</b><dl>${[['given','助教已给'],['observed','可以记录'],['gap','还需核实'],['aim','观察重点']].map(([key,label])=>`<dt>${label}</dt><dd data-field="${key}"></dd>`).join('')}</dl></div>
   <div class="lesson-tabs"><button type="button" data-compare-turn>比较另一种问法</button><button type="button" data-copy-case>复制记录</button></div>
   <p role="status" data-lesson-status></p>
   <textarea aria-label="推演记录" hidden readonly rows="9"></textarea>
  </div>
  <details data-history hidden><summary>对照已试过的问法</summary><div data-rows></div></details>
  <button type="button" data-case-reset hidden>重新推演</button>
  <noscript>甲把 6 元当成入场费，乙还没写完，丙沿用了上题的数字。直接告知答案可能掩盖这些不同的来由。启用脚本可以逐条尝试问法。</noscript>
 </div><figcaption>请任选一份作业，两步后可以切换问法或换一份作业。对话事先写好。刷新页面即清空这次推演。</figcaption>`;
}
export function mountLesson(root) {
 const get=selector=>root.querySelector(selector);
 const all=selector=>Array.from(root.querySelectorAll(selector));
 const history=new Map();
 let learner=0,first=-1,follow=-1,row;
 const show=(attribute,active)=>all('[data-'+attribute+']').forEach((b,i)=>b.setAttribute('aria-pressed',String(active===i)));
 function draw(){
   get('[data-task-label]').textContent=learners[learner].name+'的原始作答';
   show('learner',learner);show('first',first);show('follow',follow);
   get('[data-turn]').hidden=first<0;
   get('[data-log]').hidden=follow<0;
   get('[data-history]').hidden=history.size===0;
   get('[data-case-reset]').hidden=first<0&&!history.size;
   get('[data-lesson-status]').textContent='';get('textarea').hidden=true;
   if(first>=0){
     get('[data-speaker]').textContent='作业'+learners[learner].name+' · 学生的回答';
     get('[data-line]').textContent=learners[learner].replies[first][0];
   }
   if(follow>=0){
     row=trace(learner,first,follow);
     history.set([learner,first,follow].join('/'),row);
     get('[data-follow-text]').textContent=row.question;
     all('[data-field]').forEach(el=>el.textContent=row[el.dataset.field]);
     get('[data-history]').hidden=false;
     get('[data-history] summary').textContent='对照刚才的问法（'+history.size+'）';
     const rows=get('[data-rows]');rows.replaceChildren();
     for(const entry of [...history.values()].reverse()){
       const box=document.createElement('div');
       for(const t of ['作业'+entry.name+' · '+entry.action,entry.first,'学生说　'+entry.reply,entry.observed,'接下来　'+entry.aim]){
        const p=document.createElement(box.childNodes.length?'p':'b');p.textContent=t;box.append(p);
       }
       rows.append(box);
     }
   }
 }
 function begin(){first=-1;follow=-1;draw();}
 all('[data-learner]').forEach((btn,i)=>btn.onclick=()=>{if(i!==learner){learner=i;begin();}});
 all('[data-first]').forEach((btn,i)=>btn.onclick=()=>{first=i;follow=-1;draw();});
 all('[data-follow]').forEach((btn,i)=>btn.onclick=()=>{follow=i;draw();});
 get('[data-compare-turn]').onclick=()=>{begin();get('[data-first]').focus();};
 get('[data-case-reset]').onclick=()=>{history.clear();get('[data-rows]').replaceChildren();get('[data-history]').open=false;learner=0;begin();get('[data-learner]').focus();};
 get('[data-copy-case]').onclick=async()=>{
   const note=brief(row);
   try{await navigator.clipboard.writeText(note);get('[data-lesson-status]').textContent='已复制这一次的记录。';}
   catch{const area=get('textarea');area.value=note;area.hidden=false;area.select();get('[data-lesson-status]').textContent='可选择下方文字手动复制。';}
 };
 draw();
}
