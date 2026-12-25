export const denominators=[10,12,24];
export const hintLevels=3;
export const graphs=[
  {title:'只收录 12',paths:[12]},
  {title:'收录 12 和 24',paths:[12,24]}
];
const startHints=[
  '先找一个能同时被 4 和 6 整除的数。',
  '从 4、8、12 往下找。哪一个也是 6 的倍数？',
  '这条路用 12 作公分母。'
];

export function branchResponse(paths,denominator,level){
  if(paths.includes(denominator)){
    const factor=denominator/4;
    const hints=['改写四分之一，分数的大小要保持不变。',
      '从 4 到 '+denominator+' 乘了 '+factor+'。分子 1 也要乘几？',
      '在分子栏填 '+factor+'，四分之一等于 '+factor+'/'+denominator+'。'];
    return {feedback:'已接受公分母 '+denominator+'。',next:'填写 1/4 = □/'+denominator+' 的分子',hint:hints[level-1]??null};
  }
  let feedback='等待提交公分母。';
  if(denominator===10)feedback='10 不能被 4 和 6 整除。请重新选公分母。';
  if(denominator===24)feedback='没有匹配到 24 这条路。';
  return {feedback,next:'选择公分母',hint:startHints[level-1]??null};
}

export function branchSnapshot(denominator,level){
  const next=graphs.map(graph=>branchResponse(graph.paths,denominator,level).next);
  const action=denominator===null?'尚未提交':'提交 '+denominator;
  const help=level?'第 '+level+' 层提示':'尚未请求提示';
  return {scenarioId:'fractions',step:level,input:{denominator},prediction:null,
    result:action+'，'+help+'。左图：'+next[0]+'。右图：'+next[1]+'。'};
}

export const hintBranches={
  id:'hint-branches',version:'1.0.0',renderer:'hintBranches',mode:'站内简化模拟',
  summary:'为 1/4 + 1/6 选公分母。两边收到相同的输入，左边只收录了通分到 12 的解法，右边还收录了 24。提示文字由本站编写。',
  fallback:'提交 24 后，左图找不到已录入的解法，提示仍指向公分母；右图接纳 24，提示改为怎样把 1/4 写成二十四分之几。',
  validate(record){
    const {input,step}=record;
    return record.scenarioId==='fractions'&&record.prediction===null&&Number.isInteger(step)&&step>=0&&step<=hintLevels&&
      input&&Object.keys(input).length===1&&(input.denominator===null||denominators.includes(input.denominator))&&
      record.result===branchSnapshot(input.denominator,step).result;
  }
};
