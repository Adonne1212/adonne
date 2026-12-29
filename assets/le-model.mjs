// Pure checks for the four local teaching examples. Inputs are deliberately bounded.
export function checkGraph(answer) {
  if (answer === '') return '先选一张图，再检查。';
  if (answer === 'correct') return '对。第 2 至 4 分钟都是 100 米，末段再升到 200 米。';
  if (answer === 'up') return '第 2 至 4 分钟累计路程仍为 100 米；再看这一段是否应该上升。';
  if (answer === 'down') return '累计路程从 100 米增加到 200 米；再检查最后一段的方向。';
  return '这个选项不在本例中。';
}
export function checkDifference(first, second) {
  if (first.trim() === '' || second.trim() === '') return '两格都填上再检查。';
  const a=Number(first), b=Number(second);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return '请填写数字。';
  if (a===100 && b===0) return '对。两个时刻都是 100 米，路程的增加量是 0 米；它不表示行人位于出发点。';
  if (a!==100) return '先看表格中第 4 分钟对应的累计路程，再减去第 2 分钟的累计路程。';
  return '第 2 和第 4 分钟都是 100 米；后一项减前一项是多少？';
}
export function checkReasons(selected) {
  const a=selected.includes('endpoints'), b=selected.includes('road'), c=selected.includes('axis');
  if (!selected.length) return '先选你愿意用来核对的理由。';
  if (a && c && !b && selected.length===2) return '这两条能一起核对：先看纵轴，再比较两个时刻的累计路程。平线本身不提供路面坡度。';
  if (b) return '图线的形状没有直接给出道路坡度；再找可以从轴和两个端点核对的理由。';
  return '再检查另一条：既要知道纵轴记录什么，也要比较这段的两个端点。';
}
export function checkTransfer(answer, hints) {
  if (!['stop','steady','unknown'].includes(answer)) return '先选一个判断，再检查。';
  const used = Number.isInteger(hints) && hints>=0 && hints<=2 ? hints : 0;
  const prefix=used===0?'这次没有打开提示。':`这次打开了 ${used} 条提示。`;
  if (answer==='steady') return prefix+'纵轴是速度，水平线在 40 米/分钟表示速度保持不变；两分钟走了 80 米。';
  if (answer==='stop') return prefix+'这次纵轴是速度，40 米/分钟不是零。再看水平线维持的是哪个量。';
  return prefix+'题目给了速度与时长，可以据此判断运动状态；先看速度是否为零。';
}
