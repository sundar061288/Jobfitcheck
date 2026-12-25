import { analyze } from './engine.js';
import { readResume } from './reader.js';
import { insights, wireBackup } from './extras.js';
const $ = id => document.getElementById(id);
const STATUS = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let jobs = (await chrome.storage.local.get('jobs')).jobs || [];
const save = () => chrome.storage.local.set({ jobs }).then(draw);
$('fs').append(...STATUS.map(s => el('option', { textContent: s })));

async function tailored(job, file) {
  try {
    const { resume, years, extra } = await chrome.storage.local.get(['resume', 'years', 'extra']);
    const text = await readResume(file);
    const { ignore } = await chrome.storage.local.get('ignore');
    const run = r => analyze(job.jd, r, years, extra, job.title, ignore);
    const before = run(resume), after = run(text);
    const had = new Set(before.items.filter(i => i.status !== 'missing').map(i => i.name));
    const added = after.items.filter(i => i.status !== 'missing' && !had.has(i.name)).map(i => i.name);
    Object.assign(job, { score: before.score, tailored: after.score, file: file.name });
    $('note').textContent = added.length ? `New in the tailored resume: ${added.join(', ')}. Keep only what you can defend in an interview.` : 'No new skills added compared with your master resume.';
    save();
  } catch (e) { $('note').textContent = 'Could not check that file: ' + e.message; }
}
function tailorCell(j) {
  if (!j.jd) return 'Save this job again';
  const input = el('input', { type: 'file', accept: '.pdf,.docx,.txt', ariaLabel: 'Tailored resume', onchange: () => input.files[0] && tailored(j, input.files[0]) });
  return el('div', {}, j.file ? `${j.tailored ?? '–'}% · ${j.file} ` : '', input);
}
function draw() {
  jobs.forEach(j => { if (j.status !== 'Saved') j.applied ||= j.date; if (j.status === 'Interview' || j.status === 'Offer') j.interviewed = true; });
  const key = $('sort').value;
  const shown = jobs.filter(j => (!$('fv').value || j.verdict === $('fv').value) && (!$('fs').value || j.status === $('fs').value))
    .sort((a, b) => key === 'date' ? b.date - a.date : (b.score ?? -1) - (a.score ?? -1));
  $('stats').replaceChildren(...[['Saved jobs', jobs.length], ['Worth applying', jobs.filter(j => j.verdict === 'Apply' || j.verdict === 'Stretch').length],
    ['Applied', jobs.filter(j => j.status !== 'Saved').length], ['Interviews', jobs.filter(j => j.status === 'Interview' || j.status === 'Offer').length]]
    .map(([t, n]) => el('div', { className: 'card' }, el('b', { textContent: n }), t)));
  $('empty').hidden = shown.length > 0;
  $('rows').replaceChildren(...shown.map(j => {
    const status = el('select', { ariaLabel: 'Status', onchange: () => { j.status = status.value;
      if (j.status !== 'Saved') j.applied ||= Date.now();
      if (j.status === 'Interview' || j.status === 'Offer') j.interviewed = true;
      save(); } }, ...STATUS.map(s => el('option', { textContent: s })));
    status.value = j.status;
    const link = el('a', { textContent: j.title, target: '_blank', href: /^https?:/.test(j.url) ? j.url : '#' });
    const del = el('button', { textContent: 'Delete', onclick: () => { if (confirm('Delete this job?')) { jobs = jobs.filter(x => x !== j); save(); } } });
    return el('tr', {}, ...[el('div', {}, link, el('br'), el('a', { textContent: 'Interview prep', href: 'prep.html?url=' + encodeURIComponent(j.url), target: '_blank' })), j.score === null ? '–' : j.score + '%', tailorCell(j), el('span', { className: 'pill ' + j.verdict, textContent: j.verdict }), j.location, j.shift, status, del].map(c => el('td', {}, c)));
  }));
  insights(jobs);
}
for (const id of ['fv', 'fs', 'sort']) $(id).onchange = draw;
wireBackup();
draw();
