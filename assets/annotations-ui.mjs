import {personal,reviseNote} from './personal.mjs?v=0.5.2';
import {all,el,get,id,now,params,readError,resolveNoteAnchor,saveError,status} from './ui.mjs?v=0.5.2';

export function mountAnnotations(root,targetId){
  const template=get('[data-annotation-template]',root);
  const points=new Map();
  const panels=new Map();
  const requested=params.get('annotation');
  const draftPrefix='adonne.annotation.draft:'+targetId+':';
  const drafts=new Set();
  try{
    for(let i=0;i<sessionStorage.length;i++){
      const key=sessionStorage.key(i);
      if(key?.startsWith(draftPrefix))drafts.add(key.slice(draftPrefix.length));
    }
  }catch{/* Private-mode sessions can still read and write saved notes. */}

  function keyFor(saved){
    const anchor=resolveNoteAnchor(targetId,saved||'');
    if(!anchor)return '';
    if(points.has(anchor)||panels.has(anchor))return anchor;
    return document.getElementById(anchor)?.closest('[data-reading-section]')?.id||'';
  }

  for(const panel of all('[data-annotation]',root)){
    const key=panel.dataset.annotation;
    const trigger=get('summary',panel);
    const close=()=>{panel.open=false;trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'nearest'});};
    panels.set(key,{editor:mountEditor(panel,key,targetId,draftPrefix,refresh,close),trigger,label:trigger.textContent,
      open(){panel.open=true;}});
    if(drafts.has(key))panel.open=true;
  }

  let activePoint;
  let grouped=new Map();
  const mode=get('[data-toggle-annotations]',root);
  if(mode){
    mode.hidden=false;
    mode.onclick=()=>{
      const enabled=root.toggleAttribute('data-annotation-mode');
      mode.setAttribute('aria-pressed',String(enabled));
      mode.textContent=enabled?'隐藏批注入口':'段落批注';
    };
  }
  for(const paragraph of all('[data-note-anchor]',root)){
    const key=paragraph.dataset.noteAnchor;
    const trigger=el('button','批注','paragraph-note');
    trigger.type='button';trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label','批注这段：'+paragraph.textContent.trim().slice(0,38));
    paragraph.append(trigger);
    points.set(key,{paragraph,trigger});
    trigger.onclick=()=>{
      const point=points.get(key);
      if(point.panel&&!point.panel.hidden){closePoint(point);return;}
      const editor=openPoint(key);
      const target=grouped.get(key)?.length?editor.list:editor.body;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    };
    paragraph.addEventListener('click',event=>{
      if(event.target.closest('a,button'))return;
      activePoint?.removeAttribute('data-note-active');
      activePoint=paragraph;
      paragraph.dataset.noteActive='';
    });
  }
  function closePoint(point){
    point.panel.hidden=true;
    point.trigger.setAttribute('aria-expanded','false');
    point.trigger.focus({preventScroll:true});
    point.trigger.scrollIntoView({block:'nearest'});
  }
  function openPoint(key){
    const point=points.get(key);
    if(!point.panel){
      point.panel=template.content.firstElementChild.cloneNode(true);
      point.panel.id='annotation-editor-'+key;
      point.trigger.setAttribute('aria-controls',point.panel.id);
      point.paragraph.after(point.panel);
      const editor=mountEditor(point.panel,key,targetId,draftPrefix,refresh,()=>closePoint(point));
      panels.set(key,{editor});
    }
    point.panel.hidden=false;
    point.trigger.setAttribute('aria-expanded','true');
    const {editor}=panels.get(key);
    editor.render(grouped.get(key)||[]);
    return editor;
  }
  function refresh(){
    try{
      grouped=new Map();
      for(const note of personal.read().notes){
        if(!note.targetIds.includes(targetId))continue;
        const key=keyFor(note.anchors?.[targetId]);
        if(!grouped.has(key))grouped.set(key,[]);
        grouped.get(key).push(note);
      }
      for(const [key,point] of points){
        const count=grouped.get(key)?.length||0;
        point.paragraph.toggleAttribute('data-has-notes',count>0);
        point.trigger.textContent=count?'批注 '+count:'批注';
      }
      for(const [key,{editor,trigger,label}] of panels){
        const notes=grouped.get(key)||[];
        if(trigger)trigger.textContent=label+(notes.length?' · '+notes.length:'');
        editor.render(notes);
      }
    }catch{for(const {editor} of panels.values())status(editor.output,readError,true);}
  }
  refresh();
  for(const key of drafts)if(points.has(key))openPoint(key);
  const navigationType=performance.getEntriesByType('navigation')[0]?.type;
  if(navigationType==='back_forward'){
    const opened=history.state?.adonneOpenParagraphs;
    if(Array.isArray(opened))for(const key of opened)if(points.has(key))openPoint(key);
  }
  if(requested){
    for(const [key,notes] of grouped){
      if(!notes.some(row=>row.id===requested))continue;
      if(points.has(key))openPoint(key);
      else panels.get(key)?.open();
      const entry=panels.get(key)?.editor.list.querySelector('[data-note-id="'+CSS.escape(requested)+'"]');
      if(navigationType!=='back_forward'&&navigationType!=='reload')entry?.scrollIntoView({block:'nearest'});
      break;
    }
  }
  window.addEventListener('pagehide',()=>{
    if(!points.size)return;
    const opened=[...points].filter(([,point])=>point.panel&&!point.panel.hidden).map(([key])=>key);
    try{history.replaceState({...history.state,adonneOpenParagraphs:opened},'');}catch{/* Native history still works. */}
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  personal.subscribe(refresh);
}

function mountEditor(panel,anchor,targetId,draftPrefix,refresh,close){
  const list=get('[data-comments]',panel);
  list.tabIndex=-1;
  const form=get('form',panel);
  const body=form.elements.body;
  const submit=get('[type=submit]',form);
  const cancel=get('[data-cancel-edit]',form);
  const output=get('[role=status]',form);
  let editing=null;
  let working=false;
  const draftKey=draftPrefix+anchor;
  function checkpoint(){
    try{
      if(body.value||editing)sessionStorage.setItem(draftKey,JSON.stringify({body:body.value,editing}));
      else sessionStorage.removeItem(draftKey);
    }catch{status(output,'草稿暂时无法保留，请在离开前保存。',true);return;}
    status(output,body.value||editing?'草稿保留在当前标签页':'');
  }
  function showEditing(){
    cancel.hidden=!editing;
    submit.textContent=editing?'保存修改':'保存批注';
  }
  try{
    const draft=JSON.parse(sessionStorage.getItem(draftKey));
    if(typeof draft?.body==='string'){
      body.value=draft.body;
      editing=draft.editing||null;
      showEditing();
      status(output,'已恢复草稿');
    }
  }catch{/* Saved notes remain available. */}
  function reset(){
    editing=null;body.value='';
    showEditing();checkpoint();
  }
  body.addEventListener('input',checkpoint);
  cancel.onclick=()=>{if(!working){reset();body.focus();}};
  get('[data-annotation-close]',form).onclick=close;
  function action(label,handler){
    const button=el('button',label);
    button.type='button';button.onclick=handler;
    return button;
  }
  function indexOf(data,key){
    const index=data.notes.findIndex(row=>row.id===key.id);
    if(index<0||data.notes[index].updatedAt!==key.updatedAt)throw Error('这条批注已在其他页面修改，请保留当前文字后再打开。');
    return index;
  }
  function render(notes){
    list.replaceChildren(...notes.map(note=>{
      const item=el('div',undefined,'saved-annotation');
      item.dataset.noteId=note.id;
      if(note.title!==note.body.slice(0,60))item.append(el('strong',note.title));
      const text=el('p',note.body);
      const tools=el('div',undefined,'row annotation-actions');
      const confirm=el('div',undefined,'row');
      confirm.hidden=true;
      const edit=action('编辑',()=>{
        if(working)return;
        if(body.value.trim()&&(editing?.id!==note.id||body.value!==note.body)&&!window.confirm('用这条批注替换当前草稿？'))return;
        editing={id:note.id,updatedAt:note.updatedAt};
        body.value=note.body;showEditing();checkpoint();body.focus();
      });
      const remove=action('删除',()=>{
        if(working)return;
        tools.hidden=true;confirm.hidden=false;keep.focus();
      });
      const keep=action('取消',()=>{confirm.hidden=true;tools.hidden=false;remove.focus();});
      const confirmRemove=action('确认删除',async()=>{
        if(working)return;
        working=true;confirmRemove.disabled=true;
        try{
          await personal.update(data=>{data.notes.splice(indexOf(data,note),1);});
          if(editing?.id===note.id)reset();
          refresh();body.focus({preventScroll:true});status(output,'已删除批注');
        }catch(error){saveError(output,error);}
        finally{working=false;confirmRemove.disabled=false;}
      });
      tools.append(edit,remove);
      confirm.append(el('span','删除这条批注？'),keep,confirmRemove);
      item.append(text,tools,confirm);
      return item;
    }));
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const text=body.value.trim();
    if(!text||working)return;
    working=true;submit.disabled=true;body.readOnly=true;
    try{
      await personal.update(data=>{
        const timestamp=now();
        if(editing){
          const index=indexOf(data,editing);
          const old=data.notes[index];
          const title=old.title===old.body.slice(0,60)?text.slice(0,60):old.title;
          data.notes[index]=reviseNote(old,{...old,title,body:text,updatedAt:timestamp});
        }else data.notes.push({id:id(),title:text.slice(0,60),body:text,kind:'note',status:null,targetIds:[targetId],
          ...(anchor&&{anchors:{[targetId]:anchor}}),createdAt:timestamp,updatedAt:timestamp});
      });
      reset();refresh();status(output,'已保存批注');
    }catch(error){saveError(output,error);}
    finally{working=false;submit.disabled=false;body.readOnly=false;}
  };
  return {list,body,output,render};
}
