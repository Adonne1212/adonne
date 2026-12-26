// One local teaching exercise. No network, storage or model calls.
// The grading contract accepts whole numbers, with or without the unit.
export const tasks={
 rent:{title:'租车',prompt:'6 元含第一小时，之后每小时 3 元。共付 21 元，一共租了几小时？',answer:6,unit:'小时',part:5,help:'请在题目里找一找，最早付的那 6 元已经买到了什么？',ask:'你写的 5 指的是哪一段时间？'},
 copy:{title:'打印',prompt:'5 元含前 10 页，之后每页 1 元。共付 12 元，一共打了几页？',answer:17,unit:'页',part:7,help:'先把 5 元内能打的页数和另外付钱的页数分别圈出来。',ask:'你写的 7 指的是哪几页？'},
 plate:{title:'制版',prompt:'制版费 5 元，另按每页 1 元收费。共付 12 元，一共打了几页？',answer:7,unit:'页',part:null,help:'先找出与页数无关的那笔费用。',ask:''}
};
export const labels={
 wait:'先等一等',hint:'给一条线索',unit:'核对单位',part:'问这个数的含义',review:'请人复核',
 wrong:'请再检查',correct:'本题数值正确',blank:'请补上答案'
};
export const evidenceLabels={
 open:'还未交卷',assisted:'收到过提示后答对',unprompted:'本次作答未用站内提示',unknown:'没有足够的提示记录',
 unresolved:'先看学生的补充说明'
};
export const controls={onSubmit:true,unit:true,remember:true};

export function readAnswer(raw) {
 const text=String(raw??'').normalize('NFKC').trim();
 if(!text)return {kind:'blank'};
 const parts=/^([0-9]{1,5})(?:\.0+)?\s*(小时|元|页|分钟|天|米|个)?$/u.exec(text);
 if(!parts)return {kind:'review'};
 return {kind:'number',value:Number(parts[1]),unit:parts[2]||''};
}

// A deliberately narrow policy. The switches below reproduce three known bugs.
export function decide(task,event,policy=controls) {
 if(event.kind==='help')return 'hint';
 if(policy.onSubmit&&event.kind==='draft')return 'wait';
 if(!['draft','submit'].includes(event.kind))return 'review';
 const a=readAnswer(event.answer);
 if(a.kind!=='number')return a.kind;
 if(policy.unit&&a.unit&&a.unit!==task.unit)return 'unit';
 if(a.value===task.answer)return 'correct';
 if(a.value===task.part)return 'part';
 return 'wrong';
}
export function utterance(task,action) {
 return ({
  wait:'（没有弹出消息）',hint:task.help,
  unit:'题目问的是'+(task.unit==='小时'?'租了多久':'印了几页')+'。要用什么单位？',
  part:task.ask,review:'我暂时读不懂这份写法。请老师看一下原稿，先不给分。',
  wrong:'能写一下你用了哪些数，各代表什么吗？',blank:'这一格还空着。要先看一句提示吗？',
  correct:'这道题的数值对了。'
 })[action];
}
export function classify(action,events,remember=true) {
 if(action==='wait'||action==='hint')return 'open';
 if(action!=='correct')return 'unresolved';
 if(!remember)return 'unprompted'; // Fault injection for a comparison in the article.
 if(events.some(e=>e.kind==='signal'))return 'assisted';
 if(events.some(e=>e.kind==='missing'))return 'unknown';
 return 'unprompted';
}
// Each run covers one problem only. A teacher sees only hints the UI actually displayed.
export function replay(id,events,policy=controls){
 if(!Object.hasOwn(tasks,id)||!Array.isArray(events))throw Error('题目或记录无效');
 const task=tasks[id],history=[];
 let result=null;
 for(const event of events){
  if(event.kind==='missing'){history.push({kind:'missing'});continue}
  if(!['draft','submit','help'].includes(event.kind))throw Error('动作无效');
  const action=decide(task,event,policy);
  history.push({...event});
  if(['unit','wrong','part','hint'].includes(action))history.push({kind:'signal',action});
  result={action,evidence:classify(action,history,policy.remember),text:utterance(task,action)};
 }
 if(!result)throw Error('缺少学生动作');
 return {...result,history};
}

const draft=answer=>({kind:'draft',answer});
const hand=answer=>({kind:'submit',answer});
const help={kind:'help'},missing={kind:'missing'};
export const sampleAttempts=[
 {title:'自己改了答案',events:[draft('5'),draft('5 + 1'),hand('6 小时')]},
 {title:'中途点了提示',events:[draft('5'),help,hand('6 小时')]},
 {title:'只找回交卷记录',events:[missing,hand('6 小时')]},
 {title:'先提交过 5',events:[hand('5'),hand('6 小时')]}
];
export const checks=[
 ['rent','只在草稿上写 5',[draft('5')],'wait','open'],
 ['rent','在草稿上写 6',[draft('6')],'wait','open'],
 ['rent','主动要一条提示',[draft('5'),help],'hint','open'],
 ['rent','正式交了 5',[hand('5')],'part','unresolved'],
 ['rent','单位写成了元',[hand('6 元')],'unit','unresolved'],
 ['rent','直接交 6 小时',[hand('6 小时')],'correct','unprompted'],
 ['rent','提示后改对',[help,hand('6')],'correct','assisted'],
 ['rent','记录缺了一段',[missing,hand('6')],'correct','unknown'],
 ['rent','先交 5 再交 6',[hand('5'),hand('6')],'correct','assisted'],
 ['rent','交卷时留空',[hand('')],'blank','unresolved'],
 ['rent','写了算式',[hand('(21-6)/3+1')],'review','unresolved'],
 ['copy','打印题交 7 页',[hand('7 页')],'part','unresolved'],
 ['plate','制版题交 7 页',[hand('7 页')],'correct','unprompted'],
 ['copy','打印题交 17 元',[hand('17元')],'unit','unresolved'],
 ['copy','打印题交 17 页',[hand('１７ 页')],'correct','unprompted']
];
export function runChecks(policy=controls) {
 return checks.map(([id,title,events,action,evidence])=>{
   const got=replay(id,events,policy);
   return {id,title,action,evidence,got,pass:action===got.action&&evidence===got.evidence};
 });
}
