import {basePath} from './catalog.mjs?v=0.5.3';
import {bookmarkView} from './experiments/bookmark-review-view.mjs?v=0.5.3';
import {model,trace} from './runtime.mjs?v=0.5.3';
import {bktView} from './experiments/bkt-view.mjs?v=0.5.3';
import {budget,evaluateBudget,validBudget} from './experiments/budget.mjs?v=0.5.3';
import {frame,pairs,outcomes,snapshot as stepSnapshot} from './experiments/step-replay.mjs?v=0.5.3';
import {graphs,hintLevels,denominators,branchResponse,branchSnapshot,hintBranches} from './experiments/hint-branches.mjs?v=0.5.3';
import {cases,strategies,intervention,interventionSnapshot} from './experiments/intervention.mjs?v=0.5.3';
import {experiments,replayable} from './experiments/registry.mjs?v=0.5.3';

function stepper(ui,move){
  const previous=ui.get('[data-prev]'),next=ui.get('[data-next]');
  previous.addEventListener('click',()=>{move(-1);if(previous.disabled&&!next.disabled)next.focus();});
  next.addEventListener('click',()=>{move(1);if(next.disabled&&!previous.disabled)previous.focus();});
  return (step,last,available=true)=>{
    previous.disabled=!available||step<=0;
    next.disabled=!available||step>=last;
    ui.get('[data-step-count]').textContent=available?'步骤 '+(step+1)+' / '+(last+1):'';
  };
}
function highlight(root,position,kind='step'){
  Array.from(root.children).forEach((node,index)=>{
    if(index===position)node.setAttribute('aria-current',kind);
    else node.removeAttribute('aria-current');
  });
}
function traceView(ui,state,changed) {
  const select=ui.get('[data-scenario]');
  const form=ui.get('[data-prediction]');
  const feedback=ui.get('[data-prediction-status]');
  let prediction=state?.prediction||null;
  let scenario=select.value,step=0;
  if(state && Object.hasOwn(model.scenarios,state.scenarioId)){
    scenario=state.scenarioId;
    step=Math.min(trace(scenario).length-1, Math.max(0,Number.isInteger(state.step)?state.step:0));
  }
  if(prediction)form.elements.answer.value=prediction;
  const updateStepper=stepper(ui,delta=>{step+=delta;render();});
  const render=()=>{
    select.value=scenario;
    const frames=trace(scenario);
    const frame=frames[step];
    ui.get('[data-steps]').replaceChildren(...frames.map((row,index)=>{
      const node=document.createElement('li');
      node.textContent=row.title;
      if(index===step)node.setAttribute('aria-current','step');
      return node;
    }));
    for(const key of ['actor','title','change','context','action','evidence']) ui.get('[data-frame='+key+']').textContent=frame[key];
    ui.get('[data-frame=detail]').textContent=JSON.stringify(frame.detail,null,2);
    updateStepper(step,frames.length-1);
    highlight(ui.get('.lab-mechanism'),[0,0,1,2,3,4,4][step]);
    highlight(ui.get('[data-execution-code]'),step,'true');
    changed();
  };
  const reset=()=>{
    step=0;prediction=null;form.reset();feedback.textContent='';render();
  };
  select.addEventListener('change',()=>{scenario=select.value;reset();});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    prediction=new FormData(form).get('answer');
    feedback.textContent=prediction==='build'?'正确。工具先返回，Harness 在组装下一轮输入时才将它送给模型。':'此时读数在应用记录里。再观察组装下一轮输入的那一步。';
    changed();
  });
  return {
    render,reset,
    snapshot() {
      const frame=trace(scenario)[step];
      return {scenarioId:scenario,step,input:{tankId:model.scenarios[scenario].tankId},result:frame.title+' · '+frame.change,prediction};
    }
  };
}

function budgetView(ui,state,changed) {
  const form=ui.get('[data-budget]');
  const output=ui.get('[data-budget-status]');
  const rows=ui.get('[data-budget-rows]');
  let input=null, result=null,step=Number.isInteger(state?.step)?state.step:4;
  const updateStepper=stepper(ui,delta=>{step+=delta;render();});
  const start=ui.get('[data-budget-start]'),end=ui.get('[data-budget-end]');
  start.addEventListener('click',()=>{step=0;render();});
  end.addEventListener('click',()=>{step=4;render();});
  const populate=values=>{
    for(const [key,value] of Object.entries(values)){
      if(typeof value==='boolean')form.elements[key].checked=value;
      else form.elements[key].value=value;
    }
  };
  const render=()=>{
    const values=form.elements;
    input={capacity:values.capacity.valueAsNumber,reserve:values.reserve.valueAsNumber,
      includeNotes:values.includeNotes.checked,referenceSize:values.referenceSize.valueAsNumber};
    result=form.checkValidity()&&validBudget(input)?evaluateBudget(input):null;
    const seen=result?.rows.slice(0,step)||[];
    const used=seen.reduce((total,row)=>total+(row.status==='保留'?row.size:0),0);
    const left=(result?.room||0)-used;
    output.textContent=result?'输入可用 '+result.room+' · 已用 '+used+' · 剩余 '+left:'请填写范围内的整数。';
    output.toggleAttribute('data-error',result===null);
    start.disabled=end.disabled=!result;
    updateStepper(step,4,Boolean(result));
    const meter=ui.get('[data-budget-meter]');
    meter.max=Math.max(1,result?.room||0);meter.value=used;
    const row=seen.at(-1);
    const event=row?row.name+' · '+row.status+' · '+row.size+' token':result?'先预留输出，再检查第一个片段。':'';
    ui.get('[data-budget-event]').textContent=event;
    highlight(ui.get('.lab-mechanism'),result?step-1:-1);
    highlight(ui.get('[data-execution-code]'),!result?-1:!row?0:{'关闭':2,'跳过':3,'保留':4}[row.status],'true');
    rows.replaceChildren(...(result?.rows||[]).map(({name,size,status},index)=>{
      const line=document.createElement('tr');
      if(index===step-1)line.setAttribute('aria-current','step');
      for(const value of [name,size,index<step?status:'待检查']){
        const cell=document.createElement('td');cell.textContent=value;line.append(cell);
      }
      return line;
    }));
    changed();
  };
  populate(validBudget(state?.input)?state.input:budget.initial);
  form.addEventListener('input',render);
  form.addEventListener('submit',event=>event.preventDefault());
  return {
    render,
    reset(){step=4;populate(budget.initial);render();},
    snapshot(){return result?{scenarioId:'custom',step:step===4?null:step,input,result,prediction:null}:null;}
  };
}

function stepReplayView(ui,state,changed){
  const select=ui.get('[data-replay-pair]');
  let pair=Object.hasOwn(pairs,state?.scenarioId)?state.scenarioId:'order';
  let step=Math.min(frame(pair,0).length,Math.max(0,Number.isInteger(state?.step)?state.step:0));
  const updateStepper=stepper(ui,delta=>{step+=delta;render();});
  function row(label,values){
    const tr=document.createElement('tr');
    const th=document.createElement('th');
    th.scope='row';th.textContent=label;tr.append(th);
    for(const value of values){
      const td=document.createElement('td');
      td.textContent=value;tr.append(td);
    }
    return tr;
  }
  function render(){
    select.value=pair;
    const {visible,totals,length}=frame(pair,step);
    const events=Array.from({length},(_,index)=>{
      const values=visible.map(trace=>index>=step?'待回放':outcomes[trace[index]]??'无新动作');
      const tr=row('动作 '+(index+1),values);
      if(index===step-1)tr.setAttribute('aria-current','step');
      return tr;
    });
    ui.get('[data-replay-events]').replaceChildren(...events);
    ui.get('[data-replay-totals]').replaceChildren(
      row('首次尝试',totals.map(total=>outcomes[total.first]??'尚无记录')),
      row('答错次数',totals.map(total=>total.incorrect)),
      row('提示请求',totals.map(total=>total.hint)),
      row('答对次数',totals.map(total=>total.correct))
    );
    updateStepper(step,length);
    ui.get('[data-step-count]').textContent='已回放 '+step+' / '+length;
    changed();
  }
  select.addEventListener('change',()=>{pair=select.value;step=0;render();});
  return {render,reset(){pair='order';step=0;render();},snapshot:()=>stepSnapshot(pair,step)};
}

function hintBranchesView(ui,state,changed){
  const saved=state&&hintBranches.validate(state);
  let denominator=saved?state.input.denominator:null,level=saved?state.step:0;
  const next=ui.get('[data-request-hint]'),previous=ui.get('[data-previous-hint]');
  const choices=denominators.map(n=>ui.get('[data-denominator="'+n+'"]'));
  function render(){
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(denominator===denominators[i])));
    next.disabled=level===hintLevels;
    previous.disabled=level===0;
    ui.get('[data-branch-status]').textContent=level?'第 '+level+' / '+hintLevels+' 层提示':'尚未请求提示';
    graphs.forEach((graph,index)=>{
      const response=branchResponse(graph.paths,denominator,level);
      const column=ui.get('[data-branch="'+index+'"]');
      for(const path of column.querySelectorAll('[data-path]')){
        if(Number(path.dataset.path)===denominator)path.setAttribute('aria-current','step');
        else path.removeAttribute('aria-current');
      }
      column.querySelector('[data-branch-feedback]').textContent=response.feedback;
      column.querySelector('[data-branch-next]').textContent='下一步：'+response.next;
      const hint=column.querySelector('[data-branch-hint]');
      hint.textContent=response.hint??'';hint.hidden=!response.hint;
    });
    changed();
  }
  choices.forEach((button,i)=>button.addEventListener('click',()=>{
    if(denominator===denominators[i])return;
    denominator=denominators[i];level=0;render();
  }));
  next.addEventListener('click',()=>{level++;render();if(next.disabled)previous.focus();});
  previous.addEventListener('click',()=>{level--;render();if(previous.disabled)next.focus();});
  return {render,reset(){denominator=null;level=0;render();},snapshot:()=>branchSnapshot(denominator,level)};
}

function interventionView(ui,state,changed){
  const form=ui.get('[data-intervention-form]');
  const comparison=ui.get('[data-intervention-comparison]');
  const pin=ui.get('[data-pin-intervention]');
  const clear=ui.get('[data-clear-intervention]');
  const status=ui.get('[data-intervention-status]');
  let snapshot=state&&intervention.validate(state)?interventionSnapshot(state.scenarioId,state.input.action):null;
  let reference=null;
  if(snapshot){
    form.elements.record.value=snapshot.scenarioId;
    form.elements.strategy.value=snapshot.input.action;
  }
  function write(run,side){
    for(const cell of comparison.querySelectorAll('[data-'+side+']')){
      const key=cell.dataset[side];
      cell.hidden=!run;
      cell.textContent=!run?'':key==='title'?cases[run.scenarioId].title+' · '+strategies[run.input.action]:run.result[key];
    }
  }
  const comparing=()=>reference&&snapshot&&(reference.scenarioId!==snapshot.scenarioId||reference.input.action!==snapshot.input.action);
  function render(){
    const same=reference&&snapshot&&!comparing();
    write(same?null:snapshot,'current');
    write(reference,'pinned');
    comparison.hidden=!snapshot&&!reference;
    comparison.classList.toggle('has-comparison',Boolean(comparing()));
    pin.hidden=!snapshot||Boolean(same);
    pin.textContent=reference?'以本次替换保留结果':'保留结果并比较';
    clear.hidden=!reference;
    changed();
  }
  pin.addEventListener('click',()=>{
    if(!snapshot)return;
    reference=snapshot;
    render();
    status.textContent='已保留'+cases[reference.scenarioId].title+'。试另一份记录或同一记录的另一种动作。';
    form.elements.record.focus();
  });
  clear.addEventListener('click',()=>{
    reference=null;
    render();
    status.textContent='已清除保留结果。';
    (pin.hidden?form.elements.record:pin).focus();
  });
  form.onchange=()=>{
    snapshot=null;
    ui.get('[data-lab-completed]').checked=false;
    status.textContent='';
    render();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    snapshot=interventionSnapshot(form.elements.record.value,form.elements.strategy.value);
    render();
    status.textContent=comparing()?'已显示两次结果。':'已显示'+cases[snapshot.scenarioId].title+'的后续。';
  };
  return {render,reset(){snapshot=reference=null;status.textContent='';form.reset();render();},snapshot:()=>snapshot};
}

const views={bookmarkReview:bookmarkView,trace:traceView,budget:budgetView,stepReplay:stepReplayView,hintBranches:hintBranchesView,bkt:bktView,intervention:interventionView};

export function mountExperiment(root,saveRecord,status) {
  const get=selector=>root.querySelector(selector);
  const definition=experiments[root.dataset.labId];
  const message=get('[data-lab-status]');
  const save=get('[data-save-lab]');
  const completion=get('[data-lab-completed]');
  const link=get('.lab-route');
  const params=new URLSearchParams(location.search);
  const requestedLab=params.get('lab');
  const instance=params.get('instance');
  const embedded=root.dataset.embedded==='true';
  const section=root.dataset.section;
  // A saved Workshop run has no article instance ID. Restore one matching embed at the return anchor.
  let targetInstance=instance;
  if(embedded && !instance && params.has('state') && requestedLab===definition.id){
    const matches=Array.from(document.querySelectorAll('[data-explorer][data-embedded="true"]'))
      .filter(node=>node.dataset.labId===requestedLab);
    const destination=matches.find(node=>node.dataset.section===location.hash.slice(1))||matches[0];
    targetInstance=destination?.id;
  }
  const applicable=(!requestedLab||requestedLab===definition.id) && (!embedded||targetInstance===root.id||!instance&&!params.has('state'));
  const version=applicable?params.get('v'):null;
  let initial=null,error='';
  if(version&&version!==definition.version)error='此链接使用其他实验版本。已显示当前版初始状态。';
  else if(applicable&&params.has('state')){
    try{
      const saved=JSON.parse(params.get('state'));
      if(replayable({labId:definition.id,labVersion:definition.version,...saved}))initial=saved;
      else error='链接中的实验参数无效，已显示初始状态。';
    }catch{error='链接中的实验参数无效，已显示初始状态。';}
  }else if(applicable&&params.has('scenario')){
    initial={scenarioId:params.get('scenario'),step:Number(params.get('step')||0)};
  }

  const currentRoute=link.getAttribute('href').split('#')[0];
  const ownReturn=basePath+(root.dataset.article==='workshop'?'/workshop/#'+section:'/read/'+root.dataset.article+'/#'+section);
  const safeReturn=value=>value?.startsWith(basePath+'/')&&(
    value===basePath+'/workshop/#bench-'+definition.id||
    /^\/(?:__qa\/[a-z0-9-]+\/)?read\/[a-z0-9-]+\/#[a-z0-9-]+$/u.test(value.slice(basePath.length))
  );
  const returnPath=embedded?ownReturn:(safeReturn(params.get('from'))?params.get('from'):link.getAttribute('href'));
  completion.checked=initial?.completed===true;
  const snapshot=()=>{
    const state=renderer.snapshot();
    return state?{...state,...completion.checked&&{completed:true}}:null;
  };
  const updateLinks=()=>{
    const state=snapshot();
    save.disabled=!state;
    completion.disabled=!state;
    if(!state){
      link.href=embedded?currentRoute:returnPath;
      return;
    }
    const stateParams=new URLSearchParams({
      lab:definition.id,v:definition.version,state:JSON.stringify(state)
    });
    if(embedded) {
      stateParams.set('from',ownReturn);
      stateParams.set('instance',root.id);
    } else if(instance)stateParams.set('instance',instance);
    const anchor=returnPath.split('#')[1];
    link.href=embedded?currentRoute+'?'+stateParams:returnPath.split('#')[0]+'?'+stateParams+(anchor?'#'+anchor:'');
    if(!embedded){
      const self=new URLSearchParams(stateParams);
      if(safeReturn(returnPath))self.set('from',returnPath);
      history.replaceState(history.state,'',location.pathname+'?'+self+location.hash);
    }
  };
  const renderer=views[definition.renderer]({get},initial,updateLinks);
  completion.addEventListener('change',updateLinks);
  get('[data-reset]').addEventListener('click',()=>{
    completion.checked=false;renderer.reset();status(message,'已恢复初始状态。');
  });
  save.addEventListener('click',async ()=>{
    const state=snapshot();
    if(!state)return;
    save.disabled=true;
    try{
      await saveRecord({...state,labId:definition.id,labVersion:definition.version});
      status(message,'已保存，可在我的学习中恢复。');
    }catch(error){status(message,'保存失败。'+error.message,true);}
    finally{save.disabled=!renderer.snapshot();}
  });
  renderer.render();
  get('[data-lab-ui]').hidden=false;
  get('[data-static-summary]').hidden=true;
  if(error)status(message,error,true);
}
