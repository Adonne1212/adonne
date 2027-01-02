import {byId,basePath} from './catalog.mjs?v=0.5.3';
import {all,get,resolveAnchor} from './ui.mjs?v=0.5.3';

function hasRoute(entry,query){
  return !!entry&&((entry.firstRead&&query==='?path=first')||
   (entry.pathId&&query==='?path='+entry.pathId)||
   entry.evidencePaths?.some(id=>query==='?path='+id));
}

export function readingReturn(source,allowLab=false){
  if(!source)return null;
  const [path,anchor,extra]=source.split('#');
  if(extra!==undefined||anchor&&!/^[a-z0-9-]+$/.test(anchor))return null;
  if([basePath+'/archaeology/',basePath+'/archaeology/?view=compare'].includes(path)&&anchor?.startsWith('node-')&&Object.hasOwn(byId,anchor.slice(5)))return source;
  const index=path.indexOf('?');
  const url=index<0?path:path.slice(0,index);
  const entry=Object.values(byId).find(item=>item.url===url);
  if(index>=0&&!hasRoute(entry,path.slice(index)))return null;
  if(!entry||!['article','archaeology',...allowLab?['experiment']:[]].includes(entry.type))return null;
  if(!anchor||entry.type==='experiment')return source;
  const target=resolveAnchor(entry.id,anchor);
  if(target)return path+'#'+target;
  return ['reading-start','reading-end','references','personal-notes','content-relations','reading-progress'].includes(anchor)||
    anchor.startsWith('reading-reference-')?source:path+'#reading-start';
}

export function mountSourceReturn(){
  const link=get('[data-source-return]');
  if(!link)return;
  const destination=readingReturn(new URLSearchParams(location.search).get('from'));
  if(destination){link.href=destination;link.hidden=false;}
}

export function mountNavigationFeedback(){
  const controls=all('[data-reading-navigation]');
  if(!controls.length)return;
  let timer,clearTimer;
  const reset=()=>{
    clearTimeout(timer);
    clearTimeout(clearTimer);
    for(const active of controls)active.removeAttribute('data-navigation-pending');
    for(const message of all('[data-navigation-status]'))message.textContent='';
  };
  for(const link of controls)link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    reset();
    link.dataset.navigationPending='';
    const message=get('[data-navigation-status]',link.closest('nav, section'));
    timer=setTimeout(()=>{if(message)message.textContent='正在打开页面…';},260);
    clearTimer=setTimeout(reset,10000);
  });
  window.addEventListener('pagehide',reset);
  window.addEventListener('pageshow',reset);
}

export function preserveEvidence(article){
  // A history entry belongs to one tab and one visit. Personal records are independent.
  const groups=new Map();
  const candidates=all('details,[data-term-toggle]',article);
  const disclosures=candidates.map(element=>{
    const ancestor=element.closest('[id]')||article;
    const group=ancestor.id||'body';
    const index=(groups.get(group)||0)+1;
    groups.set(group,index);
    return {
      element,key:group+':'+index+':'+(element.querySelector('summary')?.textContent||element.textContent).trim().slice(0,48),
      details:element.tagName==='DETAILS'
    };
  });
  const type=performance.getEntriesByType('navigation')[0]?.type;
  if(type==='back_forward'){
    const saved=history.state?.adonneDisclosures;
    if(Array.isArray(saved)){
      const opened=new Set(saved);
      for(const {element,key,details} of disclosures){
        if(details){element.open=opened.has(key);continue;}
        element.nextElementSibling.hidden=!opened.has(key);
        element.setAttribute('aria-expanded',String(opened.has(key)));
      }
    }
  }
  window.addEventListener('pagehide',()=>{
    const open=disclosures.filter(({element,details})=>details?element.open:element.getAttribute('aria-expanded')==='true');
    try{history.replaceState({...history.state,adonneDisclosures:open.map(row=>row.key)},'');}
    catch{/* The browser retains its own scroll restoration when history state cannot be updated. */}
  });
}

export function connectEvidenceReturn(article){
  const urls=new Set(Object.values(byId).filter(item=>item.type==='source').map(item=>item.url));
  const counts=new Map();
  for(const link of all('a[href]',article)){
    const target=new URL(link.href);
    if(target.origin!==location.origin||!urls.has(target.pathname))continue;
    const section=link.closest('section[id]')?.id||'reading-start';
    const index=(counts.get(section)||0)+1;
    counts.set(section,index);
    const anchor='reading-reference-'+section+'-'+index;
    link.id=anchor;
    const path=hasRoute(byId[article.dataset.readingId],location.search)?location.search:'';
    target.searchParams.set('from',location.pathname+path+'#'+anchor);
    link.href=target.pathname+target.search+target.hash;
  }
}
