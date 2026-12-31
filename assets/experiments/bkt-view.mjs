import {guessRates,observe,percent,bkt,bktSnapshot} from './bkt.mjs?v=0.5.2';

export function bktView(ui,state,changed){
  let answer='correct';
  const learning=ui.get('[data-bkt-learning]');
  const buttons=['correct','incorrect'].map(v=>ui.get('[data-observation="'+v+'"]'));
  if(state&&bkt.validate(state)){
    answer=state.input.answer;
    learning.checked=state.input.learning;
  }
  function render(){
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.observation===answer));
    guessRates.forEach((g,i)=>{
      const panel=ui.get('[data-bkt-panel="'+i+'"]');
      panel.dataset.answer=answer;
      const {known,total,posterior,after,next}=observe(g,answer,learning.checked);
      panel.querySelector('[data-counts]').textContent=total+' 个'+(answer==='correct'?'答对':'答错')+'格中，'+known+' 格原本已掌握。';
      for(const [field,value] of Object.entries({posterior,after,next})){
        panel.querySelector('[data-value="'+field+'"]').textContent=percent(value);
      }
    });
    changed();
  }
  for(const button of buttons)button.addEventListener('click',()=>{answer=button.dataset.observation;render();});
  learning.addEventListener('change',render);
  return {render,reset(){answer='correct';learning.checked=true;render();},snapshot:()=>bktSnapshot(answer,learning.checked)};
}
