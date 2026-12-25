import {searchCatalog} from './search.mjs';
import {allContent,topics,basePath} from './catalog.mjs';
const dialog=document.querySelector('#finder'), field=dialog.querySelector('input');
const results=dialog.querySelector('[data-quick-hits]');
const openSearch=()=>{dialog.showModal();field.focus();field.select()};
const nav=document.querySelector('.top-inner .nav');
const menu=document.querySelector('[data-menu]');
function toggleNav(value){
 menu.setAttribute('aria-expanded',String(value)); nav.classList.toggle('visible',value);
}
menu.addEventListener('click',ev=>{
 const open=!nav.classList.contains('visible');
 toggleNav(open);
 if(open&&!ev.detail)nav.querySelector('a').focus();
});
nav.addEventListener('focusout',ev=>{
 if(ev.relatedTarget&&!nav.contains(ev.relatedTarget)&&!menu.contains(ev.relatedTarget))toggleNav(false);
});
document.addEventListener('click',ev=>{
 if(!menu.contains(ev.target)&&!nav.contains(ev.target))toggleNav(false);
});
document.querySelector('.utility a[href$="/search/"]').addEventListener('click',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||!dialog.showModal)return;
 ev.preventDefault();openSearch();
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&nav.classList.contains('visible')){toggleNav(false);menu.focus()}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'&&dialog.showModal){
  ev.preventDefault();if(dialog.open)dialog.close();else openSearch();
 }
});
dialog.addEventListener('click',ev=>{
 const r=dialog.getBoundingClientRect();
 if(ev.target.closest('[data-exit]')||ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('keydown',ev=>{
 if(!['ArrowDown','ArrowUp'].includes(ev.key))return;
 const list=[field,...dialog.querySelectorAll('a')].filter(i=>i.getClientRects().length);
 ev.preventDefault();list[(list.indexOf(document.activeElement)+list.length+(ev.key==='ArrowDown'?1:-1))%list.length].focus();
});
field.addEventListener('input',()=>{
 const q=field.value.trim();
 const hits=q?searchCatalog(allContent,topics,{q}):[];
 results.replaceChildren();
 dialog.querySelector('[data-recommend]').hidden=!!q;
 for(const {entry} of hits.slice(0,6)){
  const row=document.createElement('a'),kind=document.createElement('span');
  kind.textContent=entry.kind||entry.displayType;row.href=entry.url;
  row.append(kind,entry.directoryTitle||entry.formalTitle||entry.title);results.append(row);
 }
 if(q&&!hits.length)results.textContent='没有匹配项。换个术语或试试简称。';
 const more=dialog.querySelector('.find-full');
 more.href=basePath+'/search/'+(q?'?'+new URLSearchParams({q}):'');
 more.textContent=hits.length?'查看全部 '+hits.length+' 项结果':'打开完整搜索';
});
const groups=document.querySelectorAll('[data-collection]');
for(const anchor of document.querySelectorAll('a[href="#article-directory"]'))anchor.addEventListener('click',()=>document.querySelector('#article-directory').parentElement.open=true);
if(location.hash==='#article-directory'&&document.querySelector('#article-directory')){
 const el=document.querySelector('#article-directory');el.parentElement.open=true;el.scrollIntoView();
}
if(groups.length){
 function choose(id){
   const matched=Array.from(groups).find(g=>g.dataset.collection===id)||groups[0];
   for(const group of groups)group.hidden=group!==matched;
   for(const tab of document.querySelectorAll('[data-collection-link]'))tab.setAttribute('aria-current',String(tab.dataset.collectionLink===matched.dataset.collection));
 }
 choose(location.hash.slice(1));
 window.addEventListener('popstate',()=>choose(location.hash.slice(1)));
 for(const tab of document.querySelectorAll('[data-collection-link]'))tab.onclick=ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey)return;
  ev.preventDefault();choose(tab.dataset.collectionLink);history.pushState(null,'',tab.hash);
 };
}
const article=document.querySelector('[data-reading-id]');
if(article){
 const links=[...document.querySelectorAll('.toc ol a')];
 const measured=links.map(el=>document.getElementById(el.hash.slice(1)));
 const side=document.querySelector('.margin-notes');
 const sources=new Map(allContent.filter(x=>x.type==='source').map(x=>[x.url,x]));
 let lastSection=null;
 function showSources(section){
  if(!side||section===lastSection||side.contains(document.activeElement))return;
  lastSection=section;
  const list=side.querySelector('div'),seen=new Set(),groups=new Map();list.replaceChildren();
  for(const ref of section?.querySelectorAll('a[data-ref-title]')||[]){
   const u=new URL(ref.href),s=sources.get(u.pathname);
   if(!s||seen.has(u.pathname+u.hash))continue;
   seen.add(u.pathname+u.hash);
   let item=groups.get(u.pathname);
   if(!item){
    item=document.createElement('section');
    const label=document.createElement('p');
    label.textContent=s.title;
    item.append(label);list.append(item);groups.set(u.pathname,item);
   }
   const anchor=document.createElement('a');
   anchor.href=ref.href;
   anchor.textContent=ref.dataset.refTitle+' ↗';
   anchor.onfocus=anchor.onpointerenter=()=>{anchor.href=ref.href};
   item.append(anchor);
   if(ref.dataset.refCue){
    const loc=document.createElement('span');
    loc.textContent=ref.dataset.refCue;item.append(loc);
   }
  }
  side.hidden=!seen.size;
  side.scrollTop=0;
 }
 let pending=false;
 const draw=()=>{
  let index=0;
  measured.forEach((el,i)=>{if(el&&el.getBoundingClientRect().top<innerHeight*.28)index=i;});
  links.forEach((el,i)=>{if(i===index)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
  const current=measured[index];
  showSources(current?.getBoundingClientRect().bottom>=30?current:null);
  const start=article.getBoundingClientRect().top,end=article.querySelector('#reading-end')||article.querySelector('#reading-progress')||article;
  const length=Math.max(end.getBoundingClientRect().bottom-start-innerHeight,1);
  document.documentElement.style.setProperty('--page-read',Math.min(1,Math.max(0,-start/length)));
  pending=false;
 };
 window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(draw)}},{passive:true});window.addEventListener('resize',draw);window.addEventListener('pageshow',()=>{lastSection=null;draw()});draw();
}
