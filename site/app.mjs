import { clubs, maps, signals, sides, lanes, verdicts, sessionsFrom, track } from './analysis.mjs';
import { ids, timing, pad, windowName, ratio, rehearsal, sheet } from './notes.mjs';
import { board } from './board.mjs';

const $ = selector => document.querySelector(selector);
const page = $('#page');
const tools = $('#toolbar');
const save = $('#save');
const feedback = $('#feedback');
const state = {
  view: 'against', lastView: 'against', focus: null, fromHistory: false,
  club: 'kites', map: 'salt', side: 'Defense', signal: 'sensor', session: 4,
  findClub: '', findSignal: '', findVerdict: ''
};
const inspected = ['drop', 'mixed', 'higher', 'repeat'];
let rows = [];

function current() {
  return rows.find(r => ids(r) === ids(state));
}

function control(name, label, options) {
  const list = Object.entries(options).map(([value, text]) =>
    `<option value="${value}"${String(state[name]) === value ? ' selected' : ''}>${text}</option>`).join('');
  return `<label><span>${label}</span><select id="${name}" name="${name}">${list}</select></label>`;
}

function toolbar() {
  if (state.view === 'record') {
    return `<div class="filters history-filters">
      ${control('findClub', 'Team', { '': 'All teams', ...clubs })}
      ${control('findSignal', 'Signal', { '': 'All signals', ...signals })}
      ${control('findVerdict', 'Result', { '': 'All results', ...verdicts })}
      <button id="reset">Clear filters</button>
    </div>`;
  }
  return `<div class="filters">
    ${control('club', state.view === 'own' ? 'Our team' : 'Opposition', clubs)}
    ${control('map', 'Practice board', { salt: maps.salt.name, kiln: maps.kiln.name })}
    ${control('side', state.view === 'own' ? 'Our side' : 'Their side', Object.fromEntries(sides.map(s => [s, s])))}
    ${control('signal', 'Signal by 0:30', signals)}
    ${control('session', 'Check against', { 2: 'Session 02', 3: 'Session 03', 4: 'Session 04' })}
  </div>`;
}

function status(row) {
  const color = ['drop', 'mixed'].includes(row.verdict) ? 'warn' :
    inspected.includes(row.verdict) ? 'match' : '';
  return `<strong class="result ${color}">${verdicts[row.verdict]}</strong>`;
}

function countsTable(row, focus, via) {
  const list = lanes.map(lane => {
    const isFocus = lane === focus;
    const isRoute = lane === via;
    const flag = isFocus ? 'Inspecting' : isRoute ? 'Drill route' : '';
    return `<button class="lane${isRoute ? ' route' : ''}" aria-pressed="${isFocus}" data-lane="${lane}">
      <span class="key">${lane}</span><span>${maps[row.map][lane]}</span>
      <span class="flag">${flag}</span>
      <span>${ratio(row.before, lane)}<span class="reader"> earlier</span></span>
      <span>${ratio(row.after, lane)}<span class="reader"> later</span></span>
    </button>`;
  }).join('');
  return `<div class="counts">
    <div class="lanes-head"><span>Inspect a lane</span><span>Earlier</span><span>S${pad(row.session)}</span></div>
    ${list}
  </div>`;
}

function timeline(row, focus) {
  const cells = row.after.rounds.map(({ round, eligible, logged, at }) => {
    const seen = focus in at;
    const label = !logged ? 'Unlogged' : !eligible ? 'No full buy' : seen ? timing(at[focus]) : 'Absent by 0:30';
    return `<li class="${!eligible ? 'out' : seen ? 'hit' : 'empty'}" title="Round ${round} · ${label}">
      <span class="reader">Round </span>${pad(round)}<span class="reader"> · ${label}</span>
      <b aria-hidden="true">${!eligible ? '×' : seen ? at[focus] + 's' : '–'}</b></li>`;
  }).join('');
  return `<section class="strip">
    <h3>First sighting at ${maps[row.map][focus]} <span>Session ${pad(row.session)}</span></h3>
    <ol>${cells}</ol>
    <p>Seconds from the start. A dash means absent by 0:30.${row.after.n < 12 ? ' × means excluded.' : ''}</p>
  </section>`;
}

function review(row) {
  const own = state.view === 'own';
  const focus = state.focus || row.leader || 'A';
  const p = rehearsal(row, focus, own);
  const map = maps[row.map];
  const previous = state.fromHistory ? '<button id="back">← Back to track record</button>' : '';
  const legend = p.via
    ? `<span class="line">Drill via ${map[p.via]}</span>`
    : '<span>No route drawn</span>';
  const reset = row.leader && focus !== row.leader ?
    `<button id="original" data-lane="${row.leader}">Return to ${map[row.leader]}</button>` : '';
  const early = windowName(row);
  const note = `${row.signal === 'rifle' ? 'Logged full buys only' : 'Logged rounds only'}. One count per lane per round. Lanes may overlap.`;
  const first = p.earliest === null ? '' : ` Earliest time within a round was ${timing(p.earliest)}.`;
  return `${previous}<article class="desk">
    <div class="brief">
      <p class="eyeline"><span>Fictional scrims</span> <span>Drill on ${p.teamSide.toLowerCase()}</span></p>
      ${row.verdict === 'drop' && row.leader !== focus ? `<p class="warn">${map[row.leader]} dropped off in session ${pad(row.session)}.</p>` : ''}
      <h2 tabindex="-1">${p.title}</h2>
      <p class="cause">${p.cause}</p>
    </div>
    <figure class="plate">
      <figcaption><b>${map.name}</b><span>${signals[row.signal]} · ${early.includes('–') ? 'Sessions' : 'Session'} ${early}</span></figcaption>
      <div class="drawing">${board({
        map: row.map, side: row.side, focus, via: p.via, counts: row.before.counts
      })}</div>
      <div class="legend"><span class="spot">Inspecting ${map[focus]}</span>${legend}</div>
    </figure>
    <section class="details" aria-label="Rehearsal and observations">
      <div class="check"><div>${status(row)} <span>Session ${pad(row.session)}</span></div>
        <p>${p.check}</p>${reset}</div>
      <dl>
        <dt>Rehearse</dt><dd>${p.task}</dd>
        <dt>${p.via ? 'Reset if' : 'Next step'}</dt><dd>${p.fallback}</dd>
      </dl>
      ${countsTable(row, focus, p.via)}
      <p class="fine">${note}</p>
      ${timeline(row, focus)}
      <details class="annotate"><summary>What went into this check?</summary>
        <p>Session ${pad(row.session)} was held out. We used ${row.before.n} rounds from ${early.includes('–') ? 'sessions' : 'session'} ${early} to identify the earlier pattern and ${row.after.n} rounds to check it.</p>
        <p>For ${map[focus]} we counted ${row.after.counts[focus]} later rounds with ${signals[row.signal].toLowerCase()} activity by 0:30.${first}</p>
        <p>The board shows earlier counts only. Routes are exercises for practice, never a live call.</p>
      </details>
    </section>
  </article>`;
}

function history() {
  const filtered = rows.filter(r => (!state.findClub || r.club === state.findClub) &&
    (!state.findSignal || r.signal === state.findSignal) && (!state.findVerdict || r.verdict === state.findVerdict));
  const order = Object.keys(verdicts);
  filtered.sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict) || b.session - a.session);
  const eligible = filtered.filter(r => inspected.includes(r.verdict)).length;
  const dropped = filtered.filter(r => r.verdict === 'drop').length;
  const list = filtered.map(r => {
    const map = maps[r.map];
    const l = r.leader;
    const earlier = l ? ratio(r.before, l) : '–';
    const next = l ? ratio(r.after, l) : '–';
    const label = `${clubs[r.club]}, ${map.name}, ${r.side}, ${signals[r.signal]}, session ${pad(r.session)}`;
    return `<tr>
      <td><button data-record="${ids(r)}" aria-label="Review ${label}">${clubs[r.club]}</button><small>${map.name} · ${r.side}</small></td>
      <td>${signals[r.signal]}<small>${l ? map[l] : 'Tied'}</small></td>
      <td><span class="reader">Session </span>${pad(r.session)}</td>
      <td>${earlier}</td><td>${next}</td>
      <td>${status(r)}</td>
    </tr>`;
  }).join('');
  return `<section class="history">
    <p class="eyeline">Fictional scrims · Session checks</p>
    <h2 tabindex="-1">${eligible ? `${dropped} of ${eligible} reads dropped off` : 'No qualifying reads'}</h2>
    <p>${filtered.length} comparisons in this view. ${filtered.length - eligible} set aside. Select a team to review that session.</p>
    ${list ? `<table>
      <thead><tr><th>Team / Board</th><th>Signal / Earlier leader</th>
      <th>Session</th><th>Earlier</th><th>Next</th><th>Result</th></tr></thead>
      <tbody>${list}</tbody>
    </table>` : '<p>No comparisons match these filters. Clear filters to see every session.</p>'}
  </section>`;
}

function render(refreshControls = false) {
  if (refreshControls) {
    for (const button of document.querySelectorAll('nav button')) {
      button.setAttribute('aria-pressed', button.dataset.view === state.view);
    }
    tools.innerHTML = toolbar();
  }
  const isRecord = state.view === 'record';
  save.disabled = isRecord;
  page.innerHTML = isRecord ? history() : review(current());
  feedback.textContent = page.querySelector('h2').textContent;
}

function inspect(lane, onMap) {
  if (!lanes.includes(lane)) return;
  state.focus = lane;
  render();
  const attr = onMap ? 'zone' : 'lane';
  page.querySelector(`[data-${attr}="${lane}"]`).focus({ preventScroll: true });
}

function showRecord(restore) {
  state.view = 'record';
  render(true);
  if (restore) page.querySelector(`[data-record="${ids(state)}"]`)?.focus();
}

function bind() {
  $('nav').addEventListener('click', event => {
    const to = event.target.closest('[data-view]')?.dataset.view;
    if (!to || to === state.view) return;
    if (to === 'record') return showRecord(false);
    state.view = state.lastView = to;
    state.fromHistory = false;
    state.focus = null;
    render(true);
  });

  tools.addEventListener('change', ({ target }) => {
    state[target.name] = target.name === 'session' ? Number(target.value) : target.value;
    state.focus = null;
    if (state.view !== 'record') state.fromHistory = false;
    render();
  });
  tools.addEventListener('click', ({ target }) => {
    if (target.id === 'reset') {
      state.findClub = state.findSignal = state.findVerdict = '';
      render(true);
      $('#findClub').focus();
    }
  });

  page.addEventListener('click', ({ target }) => {
    const zone = target.closest('[data-zone]');
    if (zone) return inspect(zone.dataset.zone, true);
    const lane = target.closest('[data-lane]');
    if (lane) return inspect(lane.dataset.lane, false);
    if (target.id === 'back') return showRecord(true);
    const id = target.closest('[data-record]')?.dataset.record;
    if (!id) return;
    const { club, map, side, signal, session } = rows.find(r => ids(r) === id);
    Object.assign(state, { club, map, side, signal, session, view: state.lastView, focus: null, fromHistory: true });
    render(true);
    page.querySelector('h2').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  page.addEventListener('keydown', event => {
    const zone = event.target.closest('[data-zone]');
    if (zone && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      inspect(zone.dataset.zone, true);
    }
  });

  save.addEventListener('click', () => {
    const row = current();
    const focus = state.focus || row.leader || 'A';
    const body = sheet(row, focus, state.view === 'own');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: 'text/markdown;charset=utf-8' }));
    link.download = `round-notes-${state.view}-${ids(row)}-${focus}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    feedback.textContent = 'Markdown practice note prepared.';
  });
}

try {
  const response = await fetch('./rounds.json');
  if (!response.ok) throw new Error('Missing log');
  rows = track(sessionsFrom(await response.json()));
  render(true);
  bind();
} catch {
  save.disabled = true;
  tools.replaceChildren();
  page.innerHTML = '<p role="alert">The practice log could not be opened. Reload this page over HTTP to try again.</p>';
}
