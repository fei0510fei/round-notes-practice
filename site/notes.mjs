import { clubs, maps, sides, signals, verdicts, lanes, recommendation, cutoff } from './analysis.mjs';

export const timing = n => '0:' + String(n).padStart(2, '0');
export const ids = r => [r.club, r.map, r.side, r.signal, r.session].join('-');
export const pad = n => String(n).padStart(2, '0');
export const windowName = r => r.session === 2 ? '01' : '01–' + pad(r.session - 1);
export const ratio = (sample, lane) => sample.counts[lane] + '/' + sample.n;

const cue = {
  sensor: 'a trip sensor', recon: 'a recon pulse', rifle: 'a long rifle'
};

function facts(r, focus, own) {
  const subject = own ? 'We' : clubs[r.club];
  const action = { sensor: 'set a trip sensor', recon: 'used a recon pulse', rifle: 'showed a long rifle' };
  const place = maps[r.map][focus];
  return `${subject} ${action[r.signal]} at ${place} in ${r.before.counts[focus]} of ${r.before.n} earlier rounds and ${r.after.counts[focus]} of ${r.after.n} in session ${pad(r.session)}.`;
}

export function summary(r) {
  const { before, after, verdict, leader } = r;
  const place = maps[r.map][leader];
  const next = after.counts[leader];
  if (r.session === 2) return 'Only one earlier session. Keep the next set as practice.';
  if (verdict === 'thin') return `The check needs 16 earlier and 6 later eligible rounds. This set has ${before.n} and ${after.n}.`;
  if (verdict === 'tie') return 'Two or more lanes shared the earlier high count. There was no single lane to check.';
  if (verdict === 'weak') return `Even ${place}, the busiest lane, appeared in fewer than half of earlier rounds.`;
  const [low, high] = r.limits;
  const band = `The earlier pattern gave a range of ${low}–${high} rounds out of ${after.n} at ${place}.`;
  const result = {
    drop: next === 0 ? 'There were no sightings.' : `We saw it in just ${next}.`,
    higher: `It appeared in ${next}, above that range.`,
    mixed: `It appeared in ${next}, fewer than half.`,
    repeat: `It appeared in ${next}.`
  };
  return `${band} ${result[verdict]}`;
}

export function rehearsal(r, focus, own = false) {
  const via = recommendation(r, focus, own);
  const map = maps[r.map];
  const here = map[focus];
  const signal = cue[r.signal];
  const cause = facts(r, focus, own);
  const attack = r.side === 'Defense';
  const teamSide = own ? r.side : sides.find(s => s !== r.side);
  const sample = r.after.rounds.filter(round => focus in round.at).map(round => round.at[focus]);
  const earliest = sample.length ? Math.min(...sample) : null;
  const cut = timing(cutoff);
  const selected = focus !== r.leader && r.leader;
  const stable = ['repeat', 'higher'].includes(r.verdict);
  const note = { focus, via, teamSide, cause, earliest, own, check: summary(r) };
  if (selected) {
    return { ...note,
      title: `Review ${here}`,
      task: `Mark the first sign of ${signal} at ${here} in each replay through ${cut}.`,
      fallback: `Return to ${map[selected]} for the original read. Selecting a different lane never changes that check.`
    };
  }
  if (!stable) {
    const title = {
      drop: `Retire the ${here} read`, mixed: `Recheck ${here}`,
      thin: 'Log another session', tie: 'Leave the route open', weak: 'Watch all three lanes'
    }[r.verdict];
    return { ...note, title,
      task: r.verdict === 'drop'
        ? `Replay the first 30 seconds of each round. Find where the opening changed before drawing another route.`
        : `Have one observer track ${signal} across all three lanes through ${cut}.`,
      fallback: 'Keep the route undecided. Check the next complete set before building a drill around one lane.'
    };
  }
  if (own) {
    return { ...note,
      title: `Vary our ${here} opener`,
      task: `Rehearse two openings. In one, show ${signal} early at ${here}. In the other, hold it until after ${cut}.`,
      fallback: 'If the observer can identify both openings before the cutoff, change the timing and replay the pair.'
    };
  }
  if (!via) {
    return { ...note,
      title: `Check cover at ${here}`,
      task: `Ask a second observer to mark ${signal} through ${cut}.`,
      fallback: 'No lane had a lower count in both sets. Compare two openings before choosing a route.'
    };
  }
  const other = map[via];
  return { ...note,
    title: attack ? `Send two through ${other}` : `Rehearse a hold at ${other}`,
    task: `${other} had ${ratio(r.before, via)} earlier and ${ratio(r.after, via)} later. ` +
      (attack ? `Send a pair there. Keep a third on watch at ${here} through ${cut}.`
        : `Place a pair there. Keep a spotter on ${here} through ${cut}.`),
    fallback: `If the pair spots ${signal} at ${other} by ${cut}, stop the drill and reset at the start. A low count does not mean a clear lane.`
  };
}

export function sheet(r, focus, own) {
  const p = rehearsal(r, focus, own);
  const map = maps[r.map];
  const where = zone => `${zone} · ${map[zone]}`;
  const lines = [
    '# Round Notes — ' + p.title, '',
    'Fictional practice log. Post-session rehearsal only.', '',
    `${own ? 'Our side' : 'Opposition'} — ${clubs[r.club]} on ${r.side.toLowerCase()} · ${map.name}`,
    `Drill on ${p.teamSide.toLowerCase()} · ${signals[r.signal]} through ${timing(cutoff)}`,
    `Inspect ${where(focus)} · ${p.via ? 'Rehearse via ' + where(p.via) : 'No route drawn'}`, '',
    '## Rehearsal', '', p.cause, '', p.task, '', p.fallback, '',
    '## Earlier read — ' + verdicts[r.verdict], '', p.check, '',
    `Lane | Sessions ${windowName(r)} | Session ${pad(r.session)}`,
    '--- | --- | ---',
    ...lanes.map(l => `${where(l)} | ${ratio(r.before, l)} | ${ratio(r.after, l)}`), '',
    `First observations at ${map[focus]} in session ${pad(r.session)}`, '',
    r.after.rounds.map(round => `R${pad(round.round)} ` +
      (!round.eligible ? 'excluded' : focus in round.at ? timing(round.at[focus]) : 'absent by 0:30')).join(' · '), '',
    'Counts are rounds with a signal, at most one per lane. Lanes can overlap. Unlogged rounds are excluded.' +
      (r.signal === 'rifle' ? ' Only full buys count here.' : ''),
    'The reference range uses earlier observations and the size of the next sample. It does not measure win probability.', ''
  ];
  return lines.join('\n');
}
