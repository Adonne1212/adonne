import {byId,basePath} from './catalog.mjs?v=0.5.2';
export const get=(selector,root=document)=>root.querySelector(selector);
export const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
export const now=()=>new Date().toISOString();
export const fmt=value=>new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
export const id=()=>crypto.randomUUID();
export const params=new URLSearchParams(location.search);

export function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
export function a(url,title){const node=el('a',title);node.href=url;return node;}
export function status(node,message,error=false){
  node.textContent=message;node.toggleAttribute('data-error',error);
}
export function list(node,rows,render,empty){
  if(!rows.length){node.replaceChildren(el('p',empty,'muted'));return;}
  const items=el('ul',undefined,'listing');
  for(const row of rows){const li=el('li');li.append(...render(row));items.append(li);}
  node.replaceChildren(items);
}
export const owned=id=>Object.hasOwn(byId,id);
export const asset=id=>owned(id)?a(byId[id].url,byId[id].title):el('span','历史条目 · '+id);
export const recent=(rows,field)=>rows.toSorted((a,b)=>Date.parse(b[field])-Date.parse(a[field]));
export function resolveAnchor(target,key){
  const entry=byId[target];
  if(entry?.anchors?.includes(key))return key;
  return entry?.anchorAliases&&Object.hasOwn(entry.anchorAliases,key)?entry.anchorAliases[key]:null;
}
export function sectionTitle(articleId,id){
  const entry=byId[articleId];
  const anchor=resolveAnchor(articleId,id)||id;
  return entry?.anchorLabels?.[anchor]||entry?.sections?.find(section=>section.id===anchor)?.title||'历史阅读位置';
}
export function resolveNoteAnchor(target,key){
  const entry=byId[target];
  if(entry?.paragraphAnchors?.includes(key))return key;
  const section=resolveAnchor(target,key);
  if(section)return section;
  const changed=/^rp-(.+)--[0-9a-f]{16}(?:-\d+)?$/.exec(key);
  if(!changed||!entry?.sections)return null;
  const names=[...entry.sections.map(({id})=>id),...Object.keys(entry.anchorAliases||{})];
  const matches=names.filter(id=>id.slice(0,72)===changed[1]);
  const fallback=matches.length===1?resolveAnchor(target,matches[0]):null;
  return entry.sections.some(({id})=>id===fallback)?fallback:null;
}
export function anchorLink(target,key){
  const result=resolveNoteAnchor(target,key);
  if(!result)return el('span','历史位置 · '+key);
  const label=byId[target].paragraphAnchors?.includes(result)?'回到批注段落':sectionTitle(target,result);
  return a(byId[target].url+'#'+result,label);
}
export const progressLink=row=>{
  const article=byId[row.articleId];
  if(!article?.sections?.length)return asset(row.articleId);
  const anchor=resolveAnchor(row.articleId,row.sectionId);
  const section=anchor?'#'+anchor:'';
  return a(article.url+section,article.title);
};
export function noteLink(note,from='',inContext=false){
  const target=inContext&&note.targetIds.find(id=>owned(id)&&byId[id].type!=='study');
  if(target){
    const saved=note.anchors?.[target];
    const anchor=resolveNoteAnchor(target,saved||'');
    const entry=byId[target];
    const hash=anchor||(['article','archaeology'].includes(entry.type)?'personal-notes':'');
    return a(entry.url+'?'+new URLSearchParams({annotation:note.id})+(hash?'#'+hash:''),note.title);
  }
  return a(basePath+'/notebook/?'+new URLSearchParams({id:note.id,...from&&{from}})+'#editor',note.title);
}
export function saveError(node,error){
  status(node,'保存失败。'+(error?.name==='QuotaExceededError'?'浏览器存储空间不足，原记录仍在。':error?.message||'请检查浏览器存储权限。'),true);
}
export const readError='暂时无法读取本地记录。原有数据未被清除。';
