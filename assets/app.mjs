import {mountArchaeology} from './archaeology-ui.mjs?v=0.5.2';
import {searchCatalog,searchSuggestions} from './search.mjs?v=0.5.2';
import {allContent,byId,topics} from './catalog.mjs?v=0.5.2';
import {mountActivity} from './activity-ui.mjs?v=0.5.2';
import {mountReading} from './reader-ui.mjs?v=0.5.2';
import {mountAnnotations} from './annotations-ui.mjs?v=0.5.2';
import {mountNavigationFeedback,mountSourceReturn} from './reading-navigation.mjs?v=0.5.2';
import {personal} from './personal.mjs?v=0.5.2';
import {mountExperiment} from './experiment-ui.mjs?v=0.5.2';
import {notebook,learning,backup} from './records-ui.mjs?v=0.5.2';
import {get,all,now,id,el,status,list,asset,readError,sectionTitle,saveError,resolveAnchor} from './ui.mjs?v=0.5.2';

function search() {
  const root=get('[data-search]');
  if (!root) return;
  const form=get('form',root);
  const filters=['q','topic','type','source'].filter(name=>form.elements[name]);
  function readLocation(){
    const values=new URLSearchParams(location.search);
    for(const name of filters){
      const field=form.elements[name],value=values.get(name)||'';
      field.value=name==='q'||Array.from(field.options).some(option=>option.value===value)?value:'';
    }
  }
  function render(persist=false){
    const values=Object.fromEntries(new FormData(form));
    if(persist){
      const url=new URL(location.href);
      for(const name of filters){
        if(values[name])url.searchParams.set(name,values[name]);
        else url.searchParams.delete(name);
      }
      if(url.href!==location.href)history.replaceState(history.state,'',url);
    }
    if(root.dataset.search==='garden'&&!Object.values(values).some(value=>value.trim())){
      get('[data-matches]',root).textContent='输入关键词或选一个筛选条件，即可查找站内资料。';
      get('[data-results]',root).replaceChildren();
      return;
    }
    const examples=get('[data-search-start]',root);
    if(examples)examples.hidden=Object.values(values).some(v=>v.trim());
    const rows=searchCatalog(allContent,topics,values);
    get('[data-matches]',root).textContent=rows.length?'找到 '+rows.length+' 个条目':'没有匹配结果';
    list(get('[data-results]',root),rows,({entry,reason,passage})=>{
      const title=el('h3');
      const link=asset(entry.id);
      link.textContent=entry.title;
      title.append(link);
      const meta=[entry.kind||entry.displayType,entry.sourceMeta].filter(Boolean).join(' · ');
      const elements=[title,el('p',meta,'listing-meta')];
      if(passage){
        const jump=el('a','读这一段 · '+passage.title+' →','search-passage');
        jump.href=entry.url+'#'+passage.id;
        elements.push(el('p',passage.snippet,'result-summary'),jump);
      } else elements.push(el('p',entry.summary,'result-summary'));
      if(reason)elements.push(el('p',reason,'search-match'));
      return elements;
    },'试试更短的关键词，或清除筛选。');
    if(!rows.length){
      const box=get('[data-results]',root);
      const options=searchSuggestions(values.q).filter(q=>searchCatalog(allContent,topics,{...values,q}).length);
      if(options.length){
        const line=el('p','换个问法　');
        for(const q of options){
          const a=el('a',q),url=new URL(location.href);
          url.searchParams.set('q',q);a.href=url.href;
          line.append(a,'　');
        }
        box.append(line);
      }
    }
  }
  form.addEventListener('input',()=>render(true));
  form.addEventListener('submit',event=>{event.preventDefault();render(true);});
  form.addEventListener('reset',()=>setTimeout(()=>render(true)));
  window.addEventListener('popstate',()=>{readLocation();render();});
  readLocation();
  render();
}

function copyCitation(){
  const button=get('[data-copy-citation]');
  if(!button||!navigator.clipboard?.writeText)return;
  const citation=get('[data-citation-text]');
  const output=get('[data-citation-status]');
  button.hidden=false;
  button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(citation.textContent);status(output,'已复制引用。');}
    catch{citation.closest('details').open=true;status(output,'可在下方选中文字并复制。',true);}
  });
}

function bookmarks() {
  for (const button of all('[data-bookmark]')) {
    const id=button.dataset.bookmark;
    const out=get('[role=status]',button.parentElement);
    const render=()=>{
      const has=personal.read().bookmarks.some(r=>r.targetId===id);
      button.textContent=has?'取消收藏':'收藏';
      button.setAttribute('aria-pressed',String(has));
      return has;
    };
    const refresh=()=>{try{render();}catch{status(out,readError,true);}};
    refresh();
    window.addEventListener('pageshow',refresh);
    personal.subscribe(refresh);
    button.addEventListener('click',async ()=>{
      button.disabled=true;
      try {
        await personal.update(data=>{
          const index=data.bookmarks.findIndex(r=>r.targetId===id);
          if(index===-1) data.bookmarks.push({targetId:id,createdAt:now()});
          else data.bookmarks.splice(index,1);
        });
        status(out,render()?'已加入收藏':'已取消收藏');
      } catch(error) {saveError(out,error);}
      finally {button.disabled=false;}
    });
  }
}

function progress() {
  const form=get('[data-progress]');
  if (!form) return;
  const out=get('[data-progress-status]');
  const fields=form.elements;
  const article=byId[form.dataset.progress];
  const anchors=article.anchors;
  const followAnchor=()=>{const key=resolveAnchor(article.id,location.hash.slice(1));if(anchors.includes(key))fields.sectionId.value=key;};
  try {
    const old=personal.read().progress.find(r=>r.articleId===article.id);
    if(old){fields.status.value=old.status;const anchor=resolveAnchor(article.id,old.sectionId);if(anchors.includes(anchor))fields.sectionId.value=anchor;}
  } catch {status(out,readError,true);}
  followAnchor();
  window.addEventListener('hashchange',followAnchor);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const row={articleId:article.id,sectionId:fields.sectionId.value,status:fields.status.value,updatedAt:now()};
    try {
      await personal.update(data=>{data.progress=data.progress.filter(r=>r.articleId!==article.id).concat(row);});
      status(out,'已保存 · '+sectionTitle(row.articleId,row.sectionId));
      form.dispatchEvent(new Event('adonne-progress'));
      learning();
    } catch(error) {saveError(out,error);}
  });
}


const researchJump=get('[data-research-jump]');
researchJump?.addEventListener('click',event=>{
  if(event.target.closest('a'))researchJump.open=false;
});
search();copyCitation();bookmarks();progress();
for(const root of all('[data-explorer]')){
  mountExperiment(root, state=>personal.update(data=>{data.labs.push({...state,id:id(),createdAt:now()});}),status);
}
notebook();learning();backup();
window.addEventListener('pageshow',learning);
personal.subscribe(learning);

for(const activity of all('[data-activity]'))mountActivity(activity,learning);

const reading=get('[data-reading-id]');
if(reading)mountReading(reading);
for(const block of all('[data-quick-notes]'))mountAnnotations(block,block.dataset.quickNotes);

mountNavigationFeedback();mountSourceReturn();

mountArchaeology();
