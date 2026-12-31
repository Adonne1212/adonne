import {personal} from './personal.mjs?v=0.5.2';
import {emptyReflection,reflectionFields,reflectionId,updateReflection,validReflectionState} from './reflection.mjs?v=0.5.2';
import {fmt,now,status} from './ui.mjs?v=0.5.2';

function loadDraft(key){
  try{return JSON.parse(sessionStorage.getItem(key));}catch{return null;}
}
function storeDraft(key,draft){
  try{sessionStorage.setItem(key,JSON.stringify(draft));return true;}catch{return false;}
}
function removeDraft(key){
  try{sessionStorage.removeItem(key);return true;}catch{return false;}
}

export function mountActivity(root,refreshRecords){
  const identity={articleId:root.dataset.article,sectionId:root.dataset.section,unitId:root.dataset.activity,
    instance:root.dataset.instance,version:root.dataset.version};
  const id=reflectionId(identity);
  const draftKey='adonne.activity-draft:'+id;
  const form=root.querySelector('[data-activity-form]');
  const feedback=root.querySelector('[data-activity-status]');
  const deleteButton=root.querySelector('[data-delete-reflection]');
  const deletePanel=root.querySelector('[data-delete-reflection-panel]');
  const submit=form.querySelector('[type=submit]');
  const staged=[...root.querySelectorAll('[data-min-stage],[data-show-stage]')];
  let stage=1,base=null,savedState=emptyReflection(),dirty=false,failed=false;

  function snapshot(){
    return {stage,...Object.fromEntries(reflectionFields.map(key=>[key,form.elements[key].value]))};
  }
  const same=(a,b)=>a.stage===b.stage&&reflectionFields.every(key=>a[key]===b[key]);
  const beforeUnload=event=>{event.preventDefault();event.returnValue='';};
  function setDirty(next){
    dirty=next;
    window.removeEventListener('beforeunload',beforeUnload);
    const state=snapshot();
    if(next&&reflectionFields.some(key=>state[key]!==savedState[key]))window.addEventListener('beforeunload',beforeUnload);
  }
  function render(){
    root.dataset.stage=stage;
    for(const node of staged){
      node.hidden=node.dataset.minStage?stage<Number(node.dataset.minStage):stage!==Number(node.dataset.showStage);
    }
    deleteButton.hidden=base===null;
  }
  function fill(value){
    stage=value.stage;
    for(const key of reflectionFields){
      if(key.endsWith('Choice')){
        for(const input of form.querySelectorAll('[name='+key+']'))input.checked=input.value===value[key];
      }else form.elements[key].value=value[key];
    }
    render();
  }
  function refresh(){
    if(dirty)return;
    try{
      const saved=personal.read().reflections.find(row=>row.id===id);
      const previous=base;
      base=saved?.updatedAt??null;
      savedState=saved?.state??emptyReflection();
      const captured=loadDraft(draftKey);
      const draft=captured&&validReflectionState(captured.state)?captured:null;
      const usable=draft&&draft.base===base&&!same(draft.state,savedState);
      if(draft&&!usable&&draft.base!==base){
        fill(draft.state);
        setDirty(true);
        status(feedback,'已恢复未保存的草稿。已保存版本在其他页面有改动，草稿可复制保留。',true);
        base=draft.base;
        deleteButton.hidden=true;
        return;
      }
      fill(usable?draft.state:savedState);
      setDirty(Boolean(usable));
      failed=false;submit.disabled=false;
      if(usable)status(feedback,'已恢复未保存的草稿。保存后可在「我的学习」中找回。');
      else if(saved)status(feedback,'已保存 · '+fmt(saved.updatedAt));
      else if(previous!==null)status(feedback,'这条思考已删除。');
      else status(feedback,'填写是可选的。保存后的内容留在这个浏览器。');
    }catch{
      failed=true;submit.disabled=true;
      status(feedback,'暂时无法读取本地记录。可以阅读和填写，原有保存记录没有清除。',true);
    }
  }
  function change(message='尚未保存。草稿保留在此标签页。'){
    const state=snapshot();
    setDirty(!same(state,savedState));
    const checkpoint=dirty?storeDraft(draftKey,{state,base}):removeDraft(draftKey);
    status(feedback,dirty?(checkpoint?message:'草稿暂时无法保留，离开前请复制文字或保存。'):
      (base?'已保存 · '+fmt(base):'填写是可选的。保存后的内容留在这个浏览器。'),!checkpoint&&dirty);
  }
  function reveal(button){
    const next=Number(button.dataset.revealStage);
    if(next!==stage+1)return;
    stage=next;
    render();
    const heading=root.querySelector('[data-stage-target="'+stage+'"]');
    heading.focus({preventScroll:true});
    const bounds=heading.getBoundingClientRect();
    if(bounds.top<0||bounds.bottom>window.innerHeight)heading.scrollIntoView({block:'nearest',behavior:'instant'});
    change(heading.textContent+'已展开。草稿保留在此标签页。');
  }
  refresh();
  form.hidden=false;
  for(const button of root.querySelectorAll('[data-reveal-stage]'))button.addEventListener('click',()=>reveal(button));
  for(const button of form.querySelectorAll('[data-clear-choice]'))button.addEventListener('click',()=>{
    for(const input of form.querySelectorAll('[name='+button.dataset.clearChoice+']'))input.checked=false;
    change();
  });
  form.addEventListener('input',()=>change());
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(failed||submit.disabled)return;
    const submitted=snapshot();
    submit.disabled=true;
    try{
      const saved=await personal.update(data=>{
        const next=updateReflection(data.reflections,identity,submitted,base,now());
        data.reflections=data.reflections.filter(row=>row.id!==id).concat(next);
        return next;
      });
      base=saved.updatedAt;savedState=saved.state;
      if(same(snapshot(),savedState)){
        removeDraft(draftKey);setDirty(false);
        status(feedback,'已保存 · '+fmt(base)+'，可在「我的学习」中找回。');
      }else change('已保存前一次内容。随后输入的修改仍是草稿。');
      render();refreshRecords();
    }catch(error){status(feedback,'保存失败。'+error.message,true);}
    finally{submit.disabled=false;}
  });
  deleteButton.addEventListener('click',()=>{
    deletePanel.hidden=false;
    deletePanel.querySelector('[data-cancel-reflection-delete]').focus();
  });
  deletePanel.querySelector('[data-cancel-reflection-delete]').addEventListener('click',()=>{
    deletePanel.hidden=true;deleteButton.focus();
  });
  const confirm=deletePanel.querySelector('[data-confirm-reflection-delete]');
  confirm.addEventListener('click',async()=>{
    confirm.disabled=true;
    try{
      await personal.update(data=>{
        const current=data.reflections.find(row=>row.id===id);
        if(!current||current.updatedAt!==base)throw Error('记录已在其他页面修改，请重新打开后再试。');
        data.reflections=data.reflections.filter(row=>row.id!==id);
      });
      base=null;savedState=emptyReflection();removeDraft(draftKey);setDirty(false);fill(savedState);
      deletePanel.hidden=true;submit.focus({preventScroll:true});refreshRecords();
      status(feedback,'已删除，可重新开始。');
    }catch(error){status(feedback,'删除失败。'+error.message,true);}
    finally{confirm.disabled=false;}
  });
  window.addEventListener('pageshow',refresh);
  personal.subscribe(refresh);
}
