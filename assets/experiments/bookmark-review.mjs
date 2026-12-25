// The trace is recorded by the same loop that builds the actual output.
export const policies = {
  title: {name: '用标题辨认文章', field: 'title', remember: true},
  old: {name: '只查导入前的 ID', field: 'id', remember: false},
  live: {name: '每收下一条就登记 ID', field: 'id', remember: true}
};
export const initialInput = {identity: 'new', title: 'same', copies: 1};
const original = Object.freeze({id: 'A', title: '一次求助'});
export function specimen({identity, title, copies}) {
  const incoming = {id: identity === 'new' ? 'B' : 'A', title: title === 'same' ? original.title : '提示走哪一路'};
  return {before: [original], incoming: Array.from({length: copies}, () => ({...incoming})),
    expected: identity === 'new' ? [original, incoming] : [original]};
}
export function execute(policy, {before, incoming}) {
  const {field, remember} = policies[policy];
  const kept = [...before];
  const seen = new Set(before.map(row => row[field]));
  const frames = [{kept: [...kept], keys: [...seen]}];
  for (const row of incoming) {
    const key = row[field];
    const added = !seen.has(key);
    if (added) {
      kept.push(row);
      if (remember) seen.add(key);
    }
    frames.push({row, key, added, kept: [...kept], keys: [...seen]});
  }
  return frames;
}
export function validInput(input) {
  return Boolean(input && Object.keys(input).length === 3 && ['new','same'].includes(input.identity) &&
    ['same','different'].includes(input.title) && [1,2].includes(input.copies));
}
export function matches(actual, expected) {
  return actual.length === expected.length && actual.every((row, i) => row.id === expected[i].id && row.title === expected[i].title);
}
export function checkpoint(scenarioId, input, step, prediction) {
  const sample = specimen(input);
  const frame = execute(scenarioId, sample)[step];
  const verdict = step === input.copies ? (matches(frame.kept, sample.expected) ? '符合约定' : '与约定不符') : '尚未处理完';
  return {scenarioId, input: {...input}, step, prediction,
    result: policies[scenarioId].name + '，已处理 ' + step + '/' + input.copies + ' 条，书签夹中有 ' + frame.kept.length + ' 条。' + verdict + '。'};
}
export const bookmarkReview = {
  id: 'bookmark-review', version: '1.0.0', mode: '合成书签实验', renderer: 'bookmarkReview',
  summary: '约定用 ID 辨认文章。已有的书签保留原样，每个新 ID 只追加一次。试着找一份让程序违反约定的备份。',
  fallback: '书签 A、B 可以都叫《一次求助》。按标题去重会丢掉 B。改为只检查旧 ID 后，如果备份里连续出现两个 B，两条又都会被收下。每收下一条就登记它的 ID，两种情况都能按约定处理。',
  validate(record) {
    const {scenarioId, input, step, prediction} = record;
    return Object.hasOwn(policies, scenarioId) && validInput(input) && Number.isInteger(step) &&
      step >= 0 && step <= input.copies && [null,1,2,3].includes(prediction) &&
      record.result === checkpoint(scenarioId, input, step, prediction).result;
  }
};
