'use strict';

// Derive these measurements from the existing history. Older baselines, XP
// and individual results stay intact in storage and in exported backups.
const LearningMetrics = (() => {
  const levelKnown = n => Number.isInteger(n) && n >= 1 && n <= 5;
  const named = r => typeof r.title === 'string' && r.title.trim().length > 0;
  const scored = r => Number.isInteger(r.score) && r.score >= 0 && r.score <= 2;

  // These are product guardrails for accidental finishes, not reading targets.
  // Legacy recordings may only supply WPM. When possible, check the raw timing
  // as well, since a displayed rate rounded down to 900 may exceed the limit.
  function valid(run) {
    if (!Number.isFinite(run?.wpm) || run.wpm <= 0 || run.wpm > 900) return false;
    if (run.seconds !== undefined && (!Number.isFinite(run.seconds) || run.seconds < 3)) return false;
    if (run.words !== undefined && (!Number.isSafeInteger(run.words) || run.words < 1)) return false;
    return run.words === undefined || run.seconds === undefined || run.words * 60 <= 900 * run.seconds;
  }

  // Supply one language's reading history, oldest first. Familiarity transfers
  // across modes, even though each mode has its own first timed result.
  function analyse(history, mode = 'classic') {
    const first = [], repeats = [], excluded = [];
    const seen = new Set(), groups = new Map();
    let baseline = null, comparison = null;
    for (const run of history) {
      if (!run || run.practice) continue;
      const match = (run.mode || 'classic') === mode;
      if (!valid(run) || !named(run)) {
        if (match) excluded.push(run);
        continue;
      }
      const repeated = seen.has(run.title);
      seen.add(run.title);
      if (!match) continue;
      if (!scored(run)) {
        excluded.push(run);
        continue;
      }
      baseline ??= run;
      if (repeated) {
        repeats.push(run);
        continue;
      }
      first.push(run);
      if (!levelKnown(run.level)) continue;
      if (mode !== 'classic' && !(Number.isInteger(run.target) && run.target >= 80 && run.target <= 600)) continue;
      const length = run.words >= 500 ? 'long' : 'short';
      const key = [length,run.level,mode === 'classic' ? '' : run.target].join('/');
      if (!groups.has(key)) groups.set(key, []);
      const group = groups.get(key);
      group.push(run);
      // Use the most recently completed comparison, with equal sample sizes.
      // A single pair is shown as an observation, never a trend.
      const n = Math.min(3, Math.floor(group.length / 2));
      if (n) comparison = {
        level:run.level, before:group.slice(-2 * n, -n), after:group.slice(-n)
      };
    }
    return {first, repeats, excluded, baseline, comparison};
  }

  function suggestedLevel(history) {
    const recent = history.filter(r => valid(r) && !r.practice && named(r) && scored(r) && levelKnown(r.level)).slice(-3);
    const level = recent.at(-1)?.level ?? 1;
    const streak = (size, perfect) => {
      const last = recent.slice(-size);
      return new Set(last.map(r => r.title)).size === size &&
        last.every(r => r.level === level && (r.score === 2) === perfect);
    };
    if (streak(3, true)) return Math.min(5, level + 1);
    if (streak(2, false)) return Math.max(1, level - 1);
    return level;
  }

  // Base the hint on recent first attempts. Repeating a familiar passage
  // cannot hide a missed skill or crowd out all other examples.
  function weakest(history) {
    const seen = new Set(), first = [];
    for (const run of history) {
      if (!valid(run) || run.practice || !named(run) || seen.has(run.title)) continue;
      seen.add(run.title);
      if (scored(run)) first.push(run);
    }
    const counts = new Map();
    for (const run of first.slice(-8)) {
      if (!Array.isArray(run.skills)) continue;
      for (const answer of run.skills) {
        if (!['M','D','I','V'].includes(answer?.skill) || typeof answer.correct !== 'boolean') continue;
        if (!counts.has(answer.skill)) counts.set(answer.skill, {skill:answer.skill, total:0, misses:0});
        const entry = counts.get(answer.skill);
        entry.total++;
        if (!answer.correct) entry.misses++;
      }
    }
    return [...counts.values()].filter(s => s.misses)
      .sort((a,b) => b.misses / b.total - a.misses / a.total || b.total - a.total)[0]?.skill ?? null;
  }

  function recommend(history, target, bank, levels, skills, topics = []) {
    const available = levels.flatMap((level, i) => level === target ? [i] : []);
    if (!available.length) return 0;
    const lastSeen = new Map();
    history.forEach((r,i) => {
      if (valid(r) && !r.practice && named(r)) lastSeen.set(r.title,i);
    });
    const unseen = available.filter(i => !lastSeen.has(bank[i][1]));
    if (unseen.length) {
      const skill = weakest(history);
      const practice = skill && unseen.filter(i => skills[i]?.includes(skill));
      const choices = practice?.length ? practice : unseen;
      return choices.find(i => topics.includes(bank[i][0])) ?? choices[0];
    }
    // Rotate through the level when the supply of fresh passages runs out.
    return available.reduce((best,i) => lastSeen.get(bank[i][1]) < lastSeen.get(bank[best][1]) ? i : best);
  }

  return {valid, analyse, suggestedLevel, weakest, recommend};
})();
if (typeof module !== 'undefined') module.exports = LearningMetrics;
