import {tasks,labels,evidenceLabels,controls,replay,sampleAttempts,runChecks} from './tutor-policy.mjs?v=0.5.2';
const modeButtons=(options,selected,label,hook)=>`<div class="fn-options" role="group" aria-label="${label}">${options.map((value,i)=>`<button type="button" data-${hook}="${i}" aria-pressed="${selected===i}">${value}</button>`).join('')}</div>`;
const note=description=>`<figcaption>${description} 本页执行的是几条写明的规则，未连接在线模型。</figcaption>`;
const answerBox=()=>`<div class="assistant-says" aria-live="polite" aria-atomic="true"><span data-tutor-label></span><p data-tutor-message></p><small data-tutor-note></small></div>`;
const slideRow=(key,name)=>`<label><input type="checkbox" name="${key}">${name}</label>`;
export const policyFigures={
 'small-tutor':()=>`<div class="tutor-paper">
  ${modeButtons(['见到数字就批','等学生交卷'],1,'批改时机','trigger')}
  <div class="tutor-task">${tasks.rent.prompt}</div>
  <label class="tutor-edit">学生的草稿<input aria-label="学生的草稿" data-student maxlength="32" value="5" autocomplete="off" spellcheck="false"></label>
  <div class="tutor-actions"><button data-request-help type="button">要一句提示</button><button data-hand-in class="primary" type="button">我写完了</button><button data-start-over type="button">重来</button></div>
  ${answerBox()}
  <details><summary>看程序收到了什么</summary><ol data-action-log></ol></details>
  </div>${note('在输入框里写数字，试试“5”“6 小时”或“6 元”。切换规则会按当前草稿重新开始。仅在本页演示，最多回看最近十条动作。')}`,
 'hint-replay':()=>`<div class="tutor-paper">
  ${modeButtons(sampleAttempts.map(a=>a.title),0,'选择一份作业记录','attempt')}
  <ol data-attempt-rows class="attempt-lines"></ol>
  <label class="tutor-cut"><input type="checkbox" data-trim>只让接班的助教读最后一行</label>
  ${answerBox()}</div>${note('四段记录都是虚构的。折起早先几行时，程序仍会注明交卷前的记录不完整。')}`,
 'assistant-checks':()=>`<div class="tutor-paper">
  <p class="test-label">修一处，跑一遍</p>
  <div class="tutor-choices">${slideRow('onSubmit','等到提交再批改')}${slideRow('unit','检查写出来的单位')}${slideRow('remember','保留提示和记录缺口')}</div>
  <div class="test-meter"><b role="status" data-audit-score></b><div data-audit-strip aria-hidden="true"></div></div>
  <div class="tutor-actions"><label><input type="checkbox" data-only-failed checked>只看未通过的</label><button data-fix-all type="button">全部修好</button><button data-break-all type="button">还原</button></div>
  <div data-audit-list></div></div>${note('这些用例是为这段程序写的。通过率只表示它是否照约定行事。')}`
};
const make=(tag,value)=>{const element=document.createElement(tag);element.textContent=value;return element};
function eventText(event) {
  if(event.kind==='signal')return '助教　'+labels[event.action]+'。';
  if(event.kind==='help')return '学生　请给我一个提示。';
  if(event.kind==='missing')return '这里缺少早先的记录。';
  return (event.kind==='draft'?'草稿　':'提交　')+(event.answer||'（空白）');
}
function buttons(root,hook,change){
 const buttonList=Array.from(root.querySelectorAll('[data-'+hook+']'));
 buttonList.forEach((b,i)=>b.addEventListener('click',()=>{
  buttonList.forEach((current,k)=>current.setAttribute('aria-pressed',String(k===i)));
  change(i);
 }));
}
function show(root,label,text,note) {
 root.querySelector('[data-tutor-label]').textContent=label;
 root.querySelector('[data-tutor-message]').textContent=text;
 root.querySelector('[data-tutor-note]').textContent=note;
}
function interactive(root) {
 const field=root.querySelector('[data-student]'),policy={...controls};
 let events=[];
 function act(kind) {
   if(events.length>=120)events=[{kind:'missing'},...events.slice(-60)];
   if(kind==='draft'&&events.at(-1)?.kind==='draft') {
     if(events.at(-1).answer===field.value.trim())return;
     if(policy.onSubmit)events.pop();
   }
   events.push(kind==='help'?{kind}:{kind,answer:field.value.trim()});
   const result=replay('rent',events,policy);
   const logNote=kind==='draft'&&!policy.onSubmit?'这是草稿。程序已经把它当成了交卷。':evidenceLabels[result.evidence];
   show(root,'助教 · '+labels[result.action],result.text,logNote);
   const shown=result.history.slice(-10);
   const log=root.querySelector('[data-action-log]');
   log.replaceChildren(...shown.map(event=>make('li',eventText(event))));
   log.start=result.history.length-shown.length+1;
   root.querySelector('details summary').textContent=result.history.length>10?'看最近十条记录':'看程序收到了什么';
 }
 function start(){events=[];act('draft')}
 buttons(root,'trigger',n=>{policy.onSubmit=n===1;start()});
 field.oninput=event=>{if(!event.isComposing)act('draft')};
 field.addEventListener('compositionend',()=>{if(events.at(-1)?.answer!==field.value.trim())act('draft')});
 root.querySelector('[data-request-help]').onclick=()=>act('help');
 root.querySelector('[data-hand-in]').onclick=()=>act('submit');
 root.querySelector('[data-start-over]').onclick=()=>{field.value='5';start();field.focus()};
 start();
}
function play(root) {
 const cut=root.querySelector('[data-trim]');
 let selected=0;
 function draw(){
   const {events}=sampleAttempts[selected];
   const full=replay('rent',events);
   const r=cut.checked?replay('rent',[{kind:'missing'},events.at(-1)]):full;
   root.querySelector('[data-attempt-rows]').replaceChildren(...full.history.map((event,i)=>{
    const item=make('li',eventText(event));if(cut.checked&&i!==full.history.length-1)item.classList.add('past-event');
    return item;
   }));
   show(root,'交卷 · 6 小时',evidenceLabels[r.evidence],({
    assisted:'下一题不提示，看看他会怎样读价目表。',
    unprompted:'在这次完整记录里，助教等到他写完才开口。课外有没有人帮忙，从这儿看不出来。',
    unknown:'可以核对数值。要知道中途有没有人提醒，还得找回缺失的那几行。'
   })[r.evidence]);
 }
 buttons(root,'attempt',i=>{selected=i;draw()});
 cut.onchange=draw;
 draw();
}
function audit(root) {
 const switches=[...root.querySelectorAll('input[name]')],only=root.querySelector('[data-only-failed]');
 function draw(){
  const policy=Object.fromEntries(switches.map(el=>[el.name,el.checked]));
  const rows=runChecks(policy),hits=rows.filter(r=>r.pass).length;
  root.querySelector('[data-audit-score]').textContent=hits+' / '+rows.length+' 条通过';
  root.querySelector('[data-audit-strip]').replaceChildren(...rows.map(row=>{
   const mark=make('i','');mark.className=row.pass?'ok':'fail';return mark;
  }));
  const list=root.querySelector('[data-audit-list]');
  list.replaceChildren();
  if(hits===rows.length&&only.checked)list.append(make('p','这批用例都通过了。取消“只看未通过的”，还能查看每条规则具体保住了什么。'));
  for(const {title,action,evidence,got,pass,id} of rows){
   if(only.checked&&pass)continue;
   const box=document.createElement('details');
   box.append(make('summary',(pass?'已通过':'未通过')+'　'+title),make('p',tasks[id].prompt));
   const desc=(a,b)=>labels[a]+' · '+evidenceLabels[b];
   box.append(make('p','约定　'+desc(action,evidence)),make('p','实际　'+desc(got.action,got.evidence)));
   list.append(box);
  }
 }
 root.addEventListener('change',draw);
 function apply(value){switches.forEach(f=>{f.checked=value});only.checked=true;draw()}
 root.querySelector('[data-fix-all]').onclick=()=>apply(true);
 root.querySelector('[data-break-all]').onclick=()=>apply(false);
 draw();
}
export function mountPolicy(root){
 const mode=root.dataset.studyFigure;
 if(mode==='small-tutor')interactive(root);
 if(mode==='hint-replay')play(root);
 if(mode==='assistant-checks')audit(root);
}
