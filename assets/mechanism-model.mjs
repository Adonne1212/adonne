import {groups, observe} from './experiments/bkt.mjs?v=0.5.2';

export function moodleScores(penalty, stage = 2) {
  return {
    lin: stage >= 1 ? 1 : null,
    xu: stage >= 2 ? Math.max(0, 1 - penalty / 100) : null,
    attempts: [stage >= 1 ? 1 : 0, stage]
  };
}

export function bktCounts(guessPercent) {
  const guess = guessPercent / 100;
  const cells = groups(guess).map(group => ({...group, count: Math.round(group.count)}));
  const result = observe(guess, 'correct', true);
  return {...result, cells, known: 18, total: 18 + cells[2].count};
}

// Each step is a visualisation of one observed poll in the stored simulated-client replay.
export function emailRounds(stage) {
  return {
    threads: stage === 0 ? 0 : 1,
    requests: stage,
    mailId: 'A',
    threadId: 'T',
    cleanupCalls: 0
  };
}
