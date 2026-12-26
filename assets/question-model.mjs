// Pure functions shared by the drawings, the static render and the published examples.
function whole(n, min, max) {
  if (!Number.isInteger(n) || n < min || n > max) throw new RangeError('参数超出示例范围');
}

export function unfold(step, x, y) {
  whole(step, 0, 2);
  whole(x, 1, 7);
  whole(y, 1, 4);
  const points = [[x, y]];
  if (step > 0) points.push([x, -y]);
  if (step === 2) points.push([-x, -y], [-x, y]);
  return points;
}

export function tile(step) {
  whole(step, 0, 3);
  const squared = [4, 16, 9, 8][step];
  return {area: squared, ratio: squared / 4, side: Math.sqrt(squared)};
}

export const turns = [
  ['学生', '三尺。', '学生', '等等，三三得九，还多一格。', 'II(ii)', '同一个人把刚才那句话接了下去。'],
  ['学生', '三尺。', '老师', '三乘三是多少？', 'II(i)', '老师把下一步要做的运算说了出来。'],
  ['老师', '你猜边长是多少？', '学生', '三尺，四尺肯定大了。', 'I(i)', '学生接过问题，给出一个猜测。'],
  ['老师', '你猜边长是多少？', '老师', '先试三尺好吗？', 'I(ii)', '还没听到学生的猜测，老师先给了一个数。']
];

// Invented counts for a composition effect. Group sizes differ on purpose.
export function tally(group) {
  whole(group, 0, 2);
  const easy = [[72,80],[19,20]];
  const hard = [[4,20],[24,80]];
  const rows = group === 0 ? easy.map((row,i) => row.map((v,j) => v + hard[i][j])) : group === 1 ? easy : hard;
  return rows.map(([hits, n]) => ({hits, n, percent:100 * hits / n}));
}

export const words = [
  {cn:'熊', name:'beer', animal:true, last:'r'},
  {cn:'蜘蛛', name:'spin', animal:true, last:'n'},
  {cn:'门', name:'deur', animal:false, last:'r'},
  {cn:'鞋', name:'schoen', animal:false, last:'n'}
];

// Trial mappings are illustrative, not measurements or simulated brain signals.
export function response(word, rule) {
  whole(word, 0, words.length - 1);
  whole(rule, 0, 1);
  const {animal, last} = words[word];
  const left = rule === 0 ? animal : last === 'r';
  const go = rule === 0 ? last === 'r' : animal;
  return {hand:left ? '左手' : '右手', go};
}

export function stillApplies(sent, desk) {
  return desk.open &&
    sent.attempt === desk.attempt &&
    sent.revision === desk.revision &&
    sent.request === desk.request;
}

export const scripts = [
  [[2,'改成三尺',{revision:2, text:'三尺'}],[4,'画出对角线',{revision:3, text:'对角线'}],[5,'交卷',{open:false}]],
  [[2,'改成三尺',{revision:2, text:'三尺'}],[4,'改回四尺',{revision:3, text:'四尺'}]],
  [[2,'改问「只给图」',{request:2}]],
  [[2,'交卷',{open:false}],[4,'重新做题',{attempt:2,open:true}]]
];

export function deliver(scene, t, verify) {
  whole(scene, 0, scripts.length - 1);
  whole(t, 1, 7);
  if (typeof verify !== 'boolean') throw new TypeError('需要明确显示规则');
  const sent = {attempt:1,revision:1,request:1};
  const desk = {...sent,open:true,text:'四尺'};
  for (const [at,,patch] of scripts[scene]) if (at <= t) Object.assign(desk, patch);
  const current = stillApplies(sent,desk);
  const reason = !desk.open ? '已经交卷' : sent.attempt !== desk.attempt ? '已换到另一回作答' :
    sent.request !== desk.request ? '学生重新选过提示' :
    sent.revision !== desk.revision ? '草稿已经修改' : '还是求助时的那份草稿';
  return {desk, current, show:!verify || current, reason};
}

// Each element represents one candidate location, not a move in a real match.
export function compareSets(predicted, allowed) {
  const picks = new Set(predicted), legal = new Set(allowed);
  const extra = [...picks].filter(x=>!legal.has(x));
  const missed = [...legal].filter(x=>!picks.has(x));
  return {extra, missed, errors:extra.length + missed.length};
}
