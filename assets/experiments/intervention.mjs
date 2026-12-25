export const strategies = {
  explain:'直接讲解',
  hint:'给一句局部提示',
  diagnose:'提一个诊断问题',
  wait:'等待一次新的尝试',
  clarify:'询问实验信息'
};

export const cases = {
  exploration: {
    title:'记录 A',
    explain:['助教示范怎样用误差带读出稳定区间。学生在下一栏填入同一区间。','这次作答发生在示范之后。还可让他在另一张图上自己画出区间。','提前给出示范，打断了学生原本要做的两条曲线对照。'],
    hint:['助教提醒学生观察输出有没有再次离开误差带。学生据此补做一次比较。','留下了对照结果。不过线索来自助教，可以再问他原本想核实什么。','对已有比较计划的学生，这句话可能只是重复。'],
    diagnose:['学生指出两条曲线都经过目标线，但一条之后又离开了误差带。他想比较哪条更早稳定。','有一条来自学生自己的解释，可继续让他标出两个区间。','提问会占用一点时间，学生也可以在写完当前比较之后再回答。'],
    wait:['学生又运行一次，用相同显示比例把两条曲线摆在一起，并提交比较理由。','新理由来自独立尝试。可按同一判据检查这两条曲线。','在进展可见的这一轮，等待保留了学生的比较。若下一轮没有新证据，仍需重新判断。'],
    clarify:['学生补上当前两次运行的参数与目标线，说明正在试图作对照。','核对了比较对象，也知道他的下一步打算。曲线解释尚未提交。','信息已经够清楚时，重复索取参数会拖慢比较。']
  },
  confusion: {
    title:'记录 B',
    explain:['助教区分了首次穿过目标值与之后保持在误差带内。学生按示范标出了正确区间。','结果来自直接讲解后的作答。还需一张不同的图查看判据是否理解。','及时纠正了读法，也少了一次由学生自行发现两处标记差别的机会。'],
    hint:['助教问：「穿过目标值以后，曲线还离开过允许范围吗？」学生回图中检查，调整了标记。','记录可以说明他如何使用这条线索。下一张图上可撤去提示再测。','帮助较少，但单看改对的区间，还不知学生怎样理解稳态。'],
    diagnose:['学生圈出第一次穿过目标值的位置，说「到这里就稳定了」。','具体疑点显现了。可以请他比较之后仍有波动的区间，再自己修正。','问完仍需安排下一步。这条解释本身不会自动修复误解。'],
    wait:['学生按原来的读法标出另一条曲线，随后提交报告。','新增一次类似错误，但报告里缺少判据。还需询问他为什么选这个点。','本次等待保留了独立尝试，也让同一种误读进入了报告。'],
    clarify:['学生补上显示完整的曲线和时间轴，指出他关注第一个相交点。','排除了视图裁切。追问他为何把交点当区间起点，可以进一步区分误读。','如果只问参数值，仍看不出他采用的判据。']
  },
  missing: {
    title:'记录 C',
    explain:['助教按照会话里最后收到的一条曲线讲解。学生指出他正在看另一轮实验。','关键参照对象不一致。需要重新取得本轮带编号的图。','先给解释消耗了时间，也可能把上轮的判断带入本轮报告。'],
    hint:['助教建议对照目标线，学生回复当前视图的目标线被裁掉了。','发现了界面信息缺口。这一步无法判断学生是否理解曲线。','提示间接暴露问题，仍要补取完整视图。'],
    diagnose:['学生说还没找到目标线，因此暂时没有选区间。','知道了他为什么没有作答。取得完整曲线后仍可以请他自己判断。','过早按概念错误去追问，容易把显示问题误作理解困难。'],
    wait:['页面保持原样，没有生成新的曲线数据或学生解释。','多等一次只增加了等待时长，现有证据没有改变。','可以先核对本轮编号和显示范围，减少无效等待。'],
    clarify:['学生给出本轮编号，并补上含目标线、误差带和时间轴的完整图。','可以确认接下来讨论的是同一轮实验。现在才适合让学生标稳态区间。','需要一次新的交互，但保留了学生自己读图的机会。']
  }
};

export function interventionSnapshot(scenario, action) {
  if(!Object.hasOwn(cases,scenario)||!Object.hasOwn(strategies,action))return null;
  const [observation,evidence,tradeoff]=cases[scenario][action];
  return {scenarioId:scenario,step:null,prediction:null,input:{action},result:{observation,evidence,tradeoff}};
}

export const intervention = {
  id:'intervention-lab',version:'1.0.0',renderer:'intervention',mode:'合成案例',
  summary:'学生要比较不同增益下的输出曲线，找出何时进入并保持在误差带内。三份记录显示相同的过程：实验开始五分钟，比例增益调整三次，还未提交曲线解释。先选一个动作，再看它会留下什么。',
  fallback:'同样的五分钟和三次调整，可能对应独立比较、持续误读或资料缺失。等待、诊断性提问与索取完整曲线能留下不同的证据。',
  validate(record) {
    const {input,result,scenarioId,step,prediction}=record;
    const expected=interventionSnapshot(scenarioId,input?.action);
    return Boolean(expected&&step===null&&prediction===null&&Object.keys(input).length===1&&result&&
      Object.keys(result).length===3&&Object.entries(expected.result).every(([key,value])=>result[key]===value));
  }
};
