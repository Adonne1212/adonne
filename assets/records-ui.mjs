import {personal,kinds,states,merge,prepareImport,compatibleV2,reviseNote,schemaVersion} from './personal.mjs?v=0.5.3';
import {activityAnchor} from './reflection.mjs?v=0.5.3';
import {backupLimit} from './json-data.mjs?v=0.5.3';
import {experiments,replayable} from './experiments/registry.mjs?v=0.5.3';
import {byId} from './catalog.mjs?v=0.5.3';
import {readingReturn as validateReadingReturn} from './reading-navigation.mjs?v=0.5.3';
import {get,all,now,fmt,id,params,el,a,status,list,owned,asset,recent,sectionTitle,progressLink,noteLink,saveError,readError,resolveAnchor,anchorLink} from './ui.mjs?v=0.5.3';

const describe=note=>kinds[note.kind]+(note.status?' · '+states[note.status]:'');

export function notebook(){
  const form=get('[data-note-form]');
  if(!form)return;
  const fields=form.elements;
  const remove=get('[data-delete]');
  const confirm=get('[data-confirm]');
  const output=get('[data-note-status]');
  const filter=get('[data-note-search]');
  const submit=get('[type=submit]',form);
  const picker=get('[data-targets]',form);
  const backlink=get('[data-return-reading]');
  const anchorBox=get('[data-note-anchors]');
  const versions=get('[data-note-revisions]');
  let anchors={};
  function captureAnchors(){
    for(const select of all('select',anchorBox)){
      if(select.value)anchors[select.dataset.noteTarget]=select.value;
      else delete anchors[select.dataset.noteTarget];
    }
  }
  function showAnchors(){
    anchorBox.replaceChildren(...picked().filter(target=>byId[target]?.anchors?.length||anchors[target]).map(target=>{
      const entry=byId[target];
      const label=el('label', (entry?.title||target)+' · 具体位置');
      const select=el('select');select.dataset.noteTarget=target;
      const option=(key,title)=>{const node=el('option',title);node.value=key;return node;};
      select.append(option('','整篇或整个条目'),...(entry?.anchors||[]).map(key=>option(key,sectionTitle(target,key))));
      const old=anchors[target];
      if(old){
        const anchor=resolveAnchor(target,old);
        if(!anchor)select.append(option(old,entry?.paragraphAnchors?.includes(old)?'正文段落批注':'历史位置 · '+old));
        select.value=anchor||old;
      }
      label.append(select);
      return label;
    }));
  }
  function showRevisions(note){
    versions.replaceChildren(...[...note.revisions||[]].reverse().map(row=>{
      const detail=el('details',undefined,'aside');
      detail.append(el('summary','旧版 · '+fmt(row.updatedAt)+' · '+row.title),el('p',describe(row)),el('p',row.body,'note-body'));
      for(const [target,anchor] of Object.entries(row.anchors||{})){
        const location=el('div');
        location.append(anchorLink(target,anchor));
        detail.append(location);
      }
      return detail;
    }));
  }
  const from=validateReadingReturn(params.get('from'),true);
  const knownReturn=Boolean(from);
  if(knownReturn){backlink.href=from;backlink.hidden=false;}
  let key=params.get('id');
  let baseVersion=null;
  const showType=()=>{get('[data-question]').hidden=fields.kind.value!=='question';};
  const picked=()=>all('input:checked',picker).map(input=>input.value);
  const updateTargetCount=()=>{
    const ids=picked();
    get('[data-target-count]').textContent=ids.length?' · '+ids.map(key=>byId[key]?.title||key).join('、'):' · 未选择';
  };
  function renderTargets(ids){
    for(const orphan of all('[data-orphan]',picker))orphan.remove();
    for(const target of ids.filter(key=>!owned(key))){
      const label=el('label',undefined,'radio');label.dataset.orphan='';
      const input=el('input');input.type='checkbox';input.name='target';input.value=target;
      label.append(input,'历史条目 · '+target);picker.append(label);
    }
    for(const input of all('input',picker))input.checked=ids.includes(input.value);
    updateTargetCount();
  }
  const showList=()=>{
    try{
      const term=filter.value.trim().toLowerCase();
      const rows=recent(personal.read().notes,'updatedAt').filter(n=>(n.title+' '+n.body).toLowerCase().includes(term));
      list(get('[data-notes]'),rows,n=>[
        noteLink(n,knownReturn?from:''),el('p',describe(n)+' · '+fmt(n.updatedAt),'muted'),
        el('div',undefined,'row')
      ].map(node=>{if(node.className==='row')node.append(...n.targetIds.map(asset));return node;}),
        term?'没有匹配记录。':'暂无个人记录。');
    }catch{status(get('[data-notes]'),readError,true);}
  };
  const fill=note=>{
    key=note.id;
    baseVersion=note.updatedAt;
    anchors={...note.anchors};renderTargets(note.targetIds);showAnchors();showRevisions(note);
    fields.title.value=note.title;fields.body.value=note.body;fields.kind.value=note.kind;
    fields.status.value=note.status||'open';
    get('[data-editor-title]').textContent='编辑记录';remove.hidden=false;
    showType();status(output,'已保存 · '+fmt(note.updatedAt));
  };
  try{
    const note=key&&personal.read().notes.find(row=>row.id===key);
    if(note)fill(note);
    else if(key){key=null;status(output,'当前浏览器中没有这条记录，可以新建。',true);}
    else if(owned(params.get('target'))){
      const target=params.get('target');
      const anchor=resolveAnchor(target,params.get('anchor'));
      if(anchor)anchors[target]=anchor;
      renderTargets([target]);showAnchors();
    }
  }catch{status(output,readError,true);}
  updateTargetCount();
  filter.addEventListener('input',showList);
  personal.subscribe(showList);
  showList();
  form.addEventListener('input',event=>{
    captureAnchors();
    if(event.target.name==='target')showAnchors();
    showType();updateTargetCount();status(output,'尚未保存');
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const values=new FormData(form);
    const title=values.get('title').trim(), body=values.get('body').trim(), kind=values.get('kind');
    const targetIds=values.getAll('target');
    captureAnchors();
    const selectedAnchors=Object.fromEntries(Object.entries(anchors).filter(([target])=>targetIds.includes(target)));
    if(!title||!body){status(output,'请填写标题和正文。',true);return;}
    if(targetIds.length>20){status(output,'最多关联 20 条内容。',true);return;}
    submit.disabled=true;
    try{
      const row=await personal.update(data=>{
        const old=data.notes.find(n=>n.id===key);
        if(key&&(!old||old.updatedAt!==baseVersion))throw Error('此记录已在另一标签页更新或删除。请先复制尚未保存的正文，再刷新。');
        const updatedAt=old?new Date(Math.max(Date.now(),Date.parse(old.updatedAt)+1)).toISOString():now();
        const value=reviseNote(old,{id:old?.id||id(),title,body,kind,status:kind==='question'?values.get('status'):null,
          targetIds,createdAt:old?.createdAt||updatedAt,updatedAt,
          ...Object.keys(selectedAnchors).length&&{anchors:selectedAnchors}});
        data.notes=data.notes.filter(row=>row.id!==value.id).concat(value);
        return value;
      });
      const query=new URLSearchParams({id:row.id,...knownReturn&&{from}});
      history.replaceState(history.state,'',location.pathname+'?'+query+'#editor');fill(row);showList();
    }catch(error){saveError(output,error);}
    finally{submit.disabled=false;}
  });
  remove.addEventListener('click',()=>{confirm.hidden=false;get('[data-delete-no]').focus();});
  get('[data-delete-no]').addEventListener('click',()=>{confirm.hidden=true;remove.focus();});
  get('[data-delete-yes]').addEventListener('click',async event=>{
    const button=event.currentTarget;button.disabled=true;
    try{
      await personal.update(data=>{
        if(data.notes.find(n=>n.id===key)?.updatedAt!==baseVersion)throw Error('此记录已在另一标签页更改，请刷新。');
        data.notes=data.notes.filter(n=>n.id!==key);
      });
      key=null;baseVersion=null;anchors={};form.reset();renderTargets([]);showAnchors();versions.replaceChildren();showType();confirm.hidden=true;remove.hidden=true;
      get('[data-editor-title]').textContent='新建记录';
      history.replaceState(history.state,'',location.pathname+'#editor');status(output,'已删除记录');showList();fields.title.focus();
    }catch(error){saveError(output,error);}
    finally{button.disabled=false;}
  });
}

function readingReturn(){
  const article=get('[data-reading-id]');
  return article?location.pathname+(location.hash||'#personal-notes'):'';
}

export function learning(){
  const areas=all('[data-learning]');
  const reading=get('[data-reading-notes]');
  const resume=get('#resume');
  const compare=get('[data-lab-compare]');
  if(!areas.length&&!resume&&!reading)return;
  try{
    const data=personal.read();
    const progress=recent(data.progress,'updatedAt');
    if(resume&&progress[0]){
      const title=el('h3');title.append(progressLink(progress[0]));
      resume.replaceChildren(title,el('p','继续阅读 · '+sectionTitle(progress[0].articleId,progress[0].sectionId),'muted'));
    }
    const noteRow=note=>[noteLink(note,readingReturn(),true),el('p',describe(note),'muted')];
    if(reading){
      const key=get('[data-reading-id]').dataset.readingId;
      const rows=recent(data.notes.filter(note=>note.targetIds.includes(key)),'updatedAt');
      list(reading,rows,n=>noteRow(n).concat(n.anchors?.[key]?[anchorLink(key,n.anchors[key])]:[],el('p',n.body,'note-body')),'暂无与本文关联的个人记录。');
    }
    const reflectionRow=row=>{
      const article=byId[row.articleId];
      const current=article?.activities?.find(unit=>unit.id===row.unitId&&unit.instance===row.instance&&unit.version===row.version);
      const link=current?a(article.url+'#'+activityAnchor(row.instance),current.title):el('strong','旧版学习活动 · '+row.unitId);
      const detail=el('p',(article?.title||row.articleId)+' · '+fmt(row.updatedAt),'muted');
      if(current)return [link,detail,el('p','打开活动可查看、修改或删除。')];
      const history=el('details');
      history.append(el('summary','查看已保存的原始记录'),el('pre',JSON.stringify(row.state,null,2)));
      return [link,detail,history];
    };
    const views={
      progress:[progress,r=>[progressLink(r),el('p',sectionTitle(r.articleId,r.sectionId)+' · '+(r.status==='complete'?'已读完':'阅读中'),'muted')]],
      bookmarks:[recent(data.bookmarks,'createdAt'),r=>[asset(r.targetId)]],
      labs:[recent(data.labs,'createdAt'),r=>{
        const linked=replayable(r)&&owned(r.labId);
        const {input,result,prediction,scenarioId,step,completed}=r;
        const payload={input,result,prediction,scenarioId,step,...completed&&{completed}};
        const path=linked?byId[r.labId].url+'?'+new URLSearchParams({lab:r.labId,v:r.labVersion,state:JSON.stringify(payload)}):null;
        const name=owned(r.labId)?byId[r.labId].title:r.labId;
        const title=path?a(path,name):el('strong',name);
        const details=el('details');
        details.append(el('summary','查看已存参数与结果'),el('pre',JSON.stringify(payload,null,2)));
        return [title,el('p','v'+r.labVersion+(step===null?'':' · 第 '+(step+1)+' 步')+' · '+fmt(r.createdAt)+(completed?' · 已完成':'')+(linked?'':' · 历史记录，当前版本不可复现'),'muted'),details,...data.notes.filter(note=>note.targetIds.includes(r.labId)).slice(0,3).map(note=>noteLink(note))];
      }]
    };
    const lookup=get('[data-learning-kind]');
    if(lookup){
      lookup.onchange=learning;
      const combined=recent([...data.notes,...data.reflections.map(row=>({...row,kind:'reflection'}))],'updatedAt');
      const results=lookup.value==='all'?combined:combined.filter(row=>row.kind===lookup.value);
      const notes=get('[data-learning="notes"]');
      notes.closest('[data-learning-section]').hidden=!combined.length;
      list(notes,results.slice(0,12),row=>row.kind==='reflection'?reflectionRow(row):noteRow(row),'此类型下没有记录。');
      const exportButton=get('[data-export-notes]');
      exportButton.disabled=!data.notes.length;
      exportButton.onclick=()=>{
        const output=get('[data-notes-export-status]');
        try{
          const records=recent(personal.read().notes,'updatedAt');
          const text='# Adonné 研究笔记\n\n'+records.map(note=>{
            const targets=note.targetIds.map(key=>{
              const entry=byId[key],anchor=note.anchors?.[key];
              return entry?(entry.title+' <'+location.origin+entry.url+(anchor?'#'+anchor:'')+'>'):key;
            });
            return '## '+note.title.replace(/[\r\n]+/g,' ')+'\n\n'+describe(note)+' · '+note.updatedAt.slice(0,10)+
              (targets.length?'\n\n'+targets.map(target=>'- '+target).join('\n'):'')+'\n\n'+note.body;
          }).join('\n\n---\n\n')+'\n';
          downloadFile(text,'text/markdown;charset=utf-8','adonne-notes-'+now().slice(0,10)+'.md');
          status(output,'已生成 Markdown。');
        }catch{status(output,'无法读取当前笔记。',true);}
      };
      const hasRecords=combined.length||progress.length||data.bookmarks.length||data.labs.length;
      get('[data-learning-empty]').hidden=Boolean(hasRecords);
    }
    for(const area of areas){
      const view=views[area.dataset.learning];
      if(!view)continue;
      area.closest('[data-learning-section]').hidden=!view[0].length;
      list(area,...view,'');
    }
    if(compare)renderComparison(compare,data.labs);
  }catch{
    const out=get('[data-learning-empty]');
    if(out){out.hidden=false;status(out,readError,true);}
    if(reading)status(reading,readError,true);
  }
}

function renderComparison(root,history){
  const selected=all('select',root).map(select=>select.value);
  const records=recent(history,'createdAt');
  const groups=new Map();
  for(const row of records){
    const key=row.labId+'/'+row.labVersion;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  const options=[...groups.values()].filter(rows=>rows.length>1).flat();
  root.closest('[data-learning-compare]').hidden=!options.length;
  if(!options.length){root.replaceChildren();return;}
  const makeSelect=(name,picked,rows)=>{
    const label=el('label',name);
    const select=el('select');
    select.append(...rows.map(row=>{
      const title=byId[row.labId]?.title||row.labId;
      const option=el('option',title+' · '+fmt(row.createdAt)+' · '+(row.step===null?row.scenarioId:'步骤 '+(row.step+1))+' · '+row.id.slice(0,5));
      option.value=row.id;
      return option;
    }));
    if(rows.some(row=>row.id===picked))select.value=picked;
    label.append(select);
    return [label,select];
  };
  const [labelA,first]=makeSelect('记录 A',selected[0],options);
  const chosen=options.find(row=>row.id===first.value);
  const [labelB,second]=makeSelect('记录 B',selected[1],groups.get(chosen.labId+'/'+chosen.labVersion).filter(r=>r.id!==chosen.id));
  const chooser=el('div',undefined,'columns');
  chooser.append(labelA,labelB);
  const display=el('div',undefined,'columns');
  const show=()=>{
    const right=options.find(row=>row.id===second.value);
    if(!right)return;
    display.replaceChildren(...[[chosen,'记录 A'],[right,'记录 B']].map(([row,label])=>{
      const section=el('section',undefined,'panel');
      const result=row.result;
      section.append(el('h3',label),el('p','场景 · '+row.scenarioId+(row.step===null?'':' · 步骤 '+(row.step+1))));
      const checked=row.labId==='context-budget-lab'&&Array.isArray(result.rows)?result.rows.slice(0,row.step??result.rows.length):null;
      const summary=typeof result==='string'?result:checked?'已用 '+checked.reduce((sum,item)=>sum+(item.status==='保留'?item.size:0),0)+
        ' / '+result.room+' · '+checked.map(item=>item.name+' '+item.status).join('，'):'查看保存的结果';
      section.append(el('p',summary));
      const params=el('details');
      params.append(el('summary','参数与完整结果'),el('pre',JSON.stringify({input:row.input,result},null,2)));
      section.append(params);
      return section;
    }));
  };
  first.addEventListener('change',()=>{
    renderComparison(root,history);
    get('select',root)?.focus();
  });
  second.addEventListener('change',show);
  root.replaceChildren(chooser,display);
  show();
}

function downloadFile(text,type,name){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=a(url,'下载');link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}

function download(state,name){
  downloadFile(JSON.stringify({...state,exportedAt:now()},null,2),'application/json',name);
}

const summary=(plan)=>'可加入 '+plan.added+' 条；完全相同 '+plan.identical.length+' 条；同 ID 内容不同 '+plan.conflicts.length+' 条。已有记录保留。';
const group={notes:'笔记',progress:'阅读进度',labs:'实验记录',bookmarks:'收藏',reflections:'学习思考'};

export function backup(){
  const button=get('[data-export]');
  if(!button)return;
  const upload=get('[data-import]'),panel=get('[data-restore]'),output=get('[data-backup-status]');
  const apply=get('[data-apply]'),legacyPanel=get('[data-legacy]'),migrate=get('[data-migrate]');
  let candidate=null,generation=0;
  const invalidate=()=>{generation++;candidate=null;panel.hidden=true;return generation;};
  const clear=()=>{invalidate();upload.value='';};
  function showLegacy(){
    try{
      const old=personal.legacy();
      legacyPanel.hidden=!old;
      if(old)status(get('[data-legacy-preview]'),'V0.1 数据已验证。'+summary(merge(personal.read(),old.data)));
    }catch(error){
      legacyPanel.hidden=true;status(output,'旧数据读取失败，未写入。'+error.message,true);
    }
  }
  showLegacy();
  personal.subscribe(showLegacy);
  button.addEventListener('click',()=>{
    try{download(personal.read(),'adonne-v'+schemaVersion+'-'+now().slice(0,10)+'.json');status(output,'已生成 JSON 备份。');}
    catch{status(output,'导出失败，无法读取当前记录。',true);}
  });
  get('[data-export-v2]').addEventListener('click',()=>{
    try{
      download(compatibleV2(personal.read()),'adonne-compat-v2-'+now().slice(0,10)+'.json');
      status(output,'已生成 V0.2 兼容备份。学习思考、段落定位和修订历史请使用完整备份。');
    }catch(error){status(output,'导出失败。'+error.message,true);}
  });
  get('[data-export-legacy]').addEventListener('click',()=>{
    try{
      const old=personal.legacy();
      if(old){download(old.before,'adonne-v1-original-'+now().slice(0,10)+'.json');status(output,'已生成原始 V0.1 备份。');}
    }catch(error){status(output,'导出失败。'+error.message,true);}
  });
  migrate.addEventListener('click',async()=>{
    migrate.disabled=true;
    try{
      const result=await personal.migrate();
      status(output,result?'V0.1 已迁移。'+summary(result):'无需再次迁移。');
      showLegacy();learning();
    }catch(error){saveError(output,error);}
    finally{migrate.disabled=false;}
  });
  function preview(text,request){
    if(generation!==request)return;
    try{
      const parsed=prepareImport(text);
      const plan=merge(personal.read(),parsed.data);
      candidate=parsed.data;
      get('[data-plan]').textContent='备份版本 '+parsed.version+'。'+summary(plan);
      get('[data-conflicts]').replaceChildren(...plan.conflicts.slice(0,20).map(entry=>el('li',group[entry.kind]+' · '+entry.label+'（'+entry.id+'）')),
        ...plan.conflicts.length>20?[el('li','其余 '+(plan.conflicts.length-20)+' 条冲突将一并跳过。')]:[]);
      panel.hidden=false;
    }catch(error){
      status(output,'校验失败，未导入任何记录。'+(error instanceof SyntaxError?'文件不是有效 JSON。':error.message),true);
    }
  }
  upload.addEventListener('change',async()=>{
    const request=invalidate();status(output,'');
    const selected=upload.files[0];
    if(!selected)return;
    try{
      if(selected.size>backupLimit)throw Error('文件超过 5 MB。');
      preview(await selected.text(),request);
    }catch(error){if(generation===request)status(output,'不能读取备份。'+error.message,true);}
  });
  get('[data-paste-restore]').addEventListener('submit',event=>{
    event.preventDefault();status(output,'');
    preview(new FormData(event.currentTarget).get('json'),invalidate());
  });
  get('[data-cancel]').addEventListener('click',()=>{clear();status(output,'已取消恢复。');upload.focus();});
  apply.addEventListener('click',async()=>{
    if(!candidate||apply.disabled)return;
    const data=candidate;
    apply.disabled=true;upload.disabled=true;
    try{
      const result=await personal.update(current=>{const plan=merge(current,data);Object.assign(current,plan.state);return plan;});
      clear();status(output,'已加入 '+result.added+' 条，保留 '+result.identical.length+' 条相同记录，跳过 '+result.conflicts.length+' 条冲突。');
      learning();showLegacy();
    }catch(error){saveError(output,error);}
    finally{apply.disabled=false;upload.disabled=false;}
  });
}
