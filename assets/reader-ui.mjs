import {personal} from './personal.mjs?v=0.5.3';
import {byId} from './catalog.mjs?v=0.5.3';
import {get,all,status,resolveAnchor,anchorLink} from './ui.mjs?v=0.5.3';
import {connectEvidenceReturn,preserveEvidence} from './reading-navigation.mjs?v=0.5.3';
import {mountAnnotations} from './annotations-ui.mjs?v=0.5.3';

const hash=()=>location.hash.slice(1);
export function mountReading(article) {
  const articleId=article.dataset.readingId;
  const first=location.search==='?path=first'&&article.querySelector('template[data-first-end]');
  const template=first||article.querySelector('template[data-path-end]');
  const evidence=[...article.querySelectorAll('template[data-evidence-route]')]
    .find(t=>location.search==='?path='+t.dataset.evidenceRoute);
  if(evidence){
    const section=document.getElementById(evidence.dataset.focus);
    const fragment=evidence.content.cloneNode(true);
    const end=article.querySelector('#reading-end');
    const nav=fragment.querySelector('nav');
    const issue=article.querySelector('.reading-context .issue-place');
    if(issue)issue.hidden=true;
    article.querySelector('[data-order]').replaceChildren(...fragment.querySelector('[data-evidence-head]').childNodes);
    section.querySelector('h2').after(fragment.querySelector('.evidence-focus'));
    end.setAttribute('aria-label','沿研究问题阅读');
    end.replaceChildren(...nav.cloneNode(true).childNodes);
    // Readers arriving at a particular section can continue without scrolling past unrelated material.
    if(section.nextElementSibling?.matches('[data-reading-section]')){
      nav.querySelector('.reading-end-links').remove();
      nav.setAttribute('aria-label','本节之后');
      section.after(nav);
      end.querySelector('p').remove();
    }
  }else if(first || (template && location.search==='?path='+template.dataset.pathEnd)){
    const end=article.querySelector('#reading-end');
    end.replaceChildren(template.content.cloneNode(true));
    const issue=article.querySelector('.reading-context .issue-place');
    if(issue)issue.hidden=true;
    end.setAttribute('aria-label',first?'短读导航':'串读导航');
    if(first)end.querySelector('.reading-next').rel='next';
    for(const anchor of end.querySelectorAll('[data-path-direction]'))anchor.rel=anchor.dataset.pathDirection;
    article.querySelector('[data-order]').replaceChildren(article.querySelector(first?'template[data-first-heading]':'template[data-path-heading]').content.cloneNode(true));
  }
  const picker=article.querySelector('[data-typeset]');
  if(picker){
    const key='adonne-reader-style-v1';
    const apply=()=>{article.dataset.typeface=picker.value;};
    try{
      const saved=localStorage.getItem(key);
      if([...picker.options].some(o=>o.value===saved))picker.value=saved;
    }catch{}
    picker.hidden=false;
    apply();
    picker.addEventListener('change',()=>{
      apply();
      try{localStorage.setItem(key,picker.value);}catch{}
    });
  }
  const toc=get('.toc');
  const contents=get('[data-toc]',toc);
  const narrow=matchMedia('(max-width:700px)');
  const fitContents=()=>{contents.open=!narrow.matches;};
  fitContents();
  narrow.addEventListener('change',fitContents);
  const resume=get('[data-resume-article]');
  connectEvidenceReturn(article);
  const follow=()=>{
    const original=hash();
    let target=resolveAnchor(articleId,original);
    const evidence=/^reading-reference-(.+)-[0-9]+$/.exec(original);
    if(evidence&&!document.getElementById(original))target=resolveAnchor(articleId,evidence[1])||'reading-start';
    if(target&&target!==original){
      history.replaceState(history.state,'',location.pathname+location.search+'#'+target);
      document.getElementById(target)?.scrollIntoView();
    }

    for(const link of all('a[href^="#"]',toc)){
      if(link.hash==='#'+(target||original))link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  };
  follow();
  window.addEventListener('hashchange',follow);
  const updateResume=()=>{
    try{
      const saved=personal.read().progress.find(row=>row.articleId===articleId);
      resume.hidden=!saved;
      if(saved)resume.replaceChildren('上次保存的位置 · ',anchorLink(articleId,saved.sectionId));
    }catch{resume.hidden=true;}
  };
  updateResume();
  personal.subscribe(updateResume);
  get('[data-progress]',article)?.addEventListener('adonne-progress',updateResume);
  for(const toggle of all('[data-term-toggle]',article)){
    toggle.previousElementSibling.hidden=true;
    toggle.hidden=false;
    toggle.addEventListener('click',()=>{
      const detail=toggle.nextElementSibling;
      detail.hidden=!detail.hidden;
      toggle.setAttribute('aria-expanded',String(!detail.hidden));
    });
  }
  preserveEvidence(article);
  for(const control of all('[data-copy-code]',article)){
    control.hidden=false;
    const figure=control.closest('figure');
    const feedback=get('[data-copy-status]',figure);
    control.addEventListener('click',async ()=>{
      const source=all('.code-text',figure).map(line=>line.textContent).join('\n');
      try{
        await navigator.clipboard.writeText(source);
        status(feedback,'已复制');
      }catch{
        const range=document.createRange();
        range.selectNodeContents(get('code',figure));
        const selection=window.getSelection();
        selection.removeAllRanges();selection.addRange(range);
        status(feedback,'已选中代码，请手动复制。',true);
      }
    });
  }
  const dialog=get('[data-image-dialog]',article);
  if(dialog?.showModal){
    const image=get('img',dialog),caption=get('p',dialog);
    let trigger=null;
    for(const link of all('[data-zoom-image]',article))link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      trigger=link;
      image.src=link.href;
      image.alt=get('img',link).alt;
      caption.textContent=get('figcaption',link.parentElement).textContent;
      dialog.showModal();
    });
    dialog.addEventListener('close',()=>trigger?.focus());
  }
  mountAnnotations(article,articleId);
}
