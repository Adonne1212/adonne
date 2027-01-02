import {personal} from './personal.mjs?v=0.5.3';
import {allContent,topics} from './catalog.mjs?v=0.5.3';
import {searchCatalog} from './search.mjs?v=0.5.3';

const hall=document.querySelector('.reading-hall');
const sections=Array.from(hall.querySelectorAll('[data-collection]'));
const links=Array.from(hall.querySelectorAll('[data-collection-link]'));
const change=hall.querySelector('[data-shelf-select]');
const index=hall.querySelector('[data-desk]');
const pick=index.querySelector('form');
const status=index.querySelector('[data-total]');
const entries=Array.from(index.querySelectorAll('[data-entry]'));
const marks=hall.querySelectorAll('[data-read-mark]');
let progress=new Map(),bookmarks=new Set(),available=true;
function choose(id){
  const shown=sections.find(s=>s.id===id)||sections[0];
  for(const section of sections)section.hidden=section!==shown;
  for(const a of links){
    if(a.dataset.collectionLink===shown.id)a.setAttribute('aria-current','true');
    else a.removeAttribute('aria-current');
  }
  change.value=shown.id;
}
function setVolume(id){
  choose(id);
  if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
}
const modes=hall.querySelectorAll('[data-mode]');
const stages=[...hall.querySelectorAll('[data-stage]')];
const questionShelf=hall.querySelector('#questions');
const volumes=hall.querySelector('#volumes');
function highlight(elements,attr,value){
  for(const a of elements){
    if(a.dataset[attr]===value)a.setAttribute('aria-current','true');
    else a.removeAttribute('aria-current');
  }
}
function entered(){
  const anchor=location.hash.slice(1);
  const target=document.getElementById(anchor);
  const mode=anchor==='article-directory'?anchor:anchor==='volumes'||sections.includes(target)?'volumes':'questions';
  const selected=target?.closest('[data-stage]')||stages[0];
  questionShelf.hidden=mode!=='questions';
  volumes.hidden=mode!=='volumes';
  index.hidden=mode!=='article-directory';
  index.open=!index.hidden;
  highlight(modes,'mode',mode);
  for(const stage of stages)stage.hidden=stage!==selected;
  highlight(hall.querySelectorAll('[data-stage-link]'),'stageLink',selected.dataset.stage);
  if(sections.includes(target))choose(anchor);
  if(anchor.startsWith('path-'))target?.scrollIntoView({block:'start'});
  else if(anchor && target && (mode!=='questions'||target===questionShelf||target===selected))
    hall.querySelector('.room-modes').scrollIntoView({block:'start'});
}
function applyFilters(){
  const {find,volume,format}=Object.fromEntries(new FormData(pick));
  const query=find.trim();
  const hits=query?new Map(searchCatalog(allContent,topics,{q:query}).map(row=>[row.entry.id,row])):null;
  let count=0;
  for(const li of entries){
    const {entry,owner,minutes,actionable}=li.dataset;
    const hit=hits?.get(entry);
    li.hidden=Boolean((hits&&!hit)||(volume&&volume!=='volume-'+owner)||
      format==='active'&&actionable!=='true'||format==='short'&&Number(minutes)>3||
      format==='saved'&&!bookmarks.has(entry)||
      (format==='reading'||format==='complete')&&progress.get(entry)!==format);
    if(li.hidden)continue;
    count++;
    const found=li.querySelector('[data-found]');
    found.hidden=!hit?.passage;
    if(hit?.passage){
      found.textContent='读这一段 · '+hit.passage.title+' →';
      found.href=hit.entry.url+'#'+hit.passage.id;
    }
  }
  const state=['saved','reading','complete'].includes(format);
  status.textContent=state&&!available?'浏览器暂时无法读取本地学习记录。':
   count?'共 '+count+' 篇'+(state?' · 仅本浏览器的记录':''):state?'这个浏览器里还没有符合条件的阅读记录。':'没找到合适的文章。试试更短的关键词，或重置筛选。';
}
function update(){
  try{
    const data=personal.read();
    progress=new Map(data.progress.map(row=>[row.articleId,row.status]));
    bookmarks=new Set(data.bookmarks.map(mark=>mark.targetId));
    available=true;
  }catch{
    progress.clear();bookmarks.clear();available=false;
  }
  for(const mark of marks){
    const current=progress.get(mark.dataset.readMark);
    mark.hidden=!current;
    mark.textContent=current==='complete'?'已读完':current?'阅读中':'';
  }
  applyFilters();
}
for(const link of links)link.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  const id=link.dataset.collectionLink;
  setVolume(id);
  if(!event.detail)document.getElementById(id).querySelector('h3 a').focus();
  else if(change.getClientRects().length===0&&hall.querySelector('.volumes').getBoundingClientRect().top < -50)
    hall.querySelector('.volumes').scrollIntoView({block:'start'});
});
change.addEventListener('change',()=>setVolume(change.value));
for(const a of hall.querySelectorAll('.room-modes a, .stage-links a, .after-stage a[href^="#"]')){
  a.addEventListener('click',event=>{
    if(event.altKey||event.ctrlKey||event.shiftKey||event.metaKey)return;
    event.preventDefault();
    if(a.hash!==location.hash)history.pushState(null,'',a.hash);
    entered();
    if(!event.detail&&a.closest('.after-stage'))hall.querySelector('[data-stage-link][aria-current]').focus();
  });
}
pick.addEventListener('input',applyFilters);
pick.addEventListener('submit',ev=>{ev.preventDefault();applyFilters()});
pick.addEventListener('reset',()=>setTimeout(applyFilters));
window.addEventListener('hashchange',entered);
window.addEventListener('pageshow',update);
personal.subscribe(update);
pick.hidden=false;
hall.classList.add('desk-ready');
choose(location.hash.slice(1));
update();
entered();
