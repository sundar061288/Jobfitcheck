import { FIELDS } from './vaultText.js';
import { complete, allow, parseJson } from './ai.js';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let { vault = [], resume = '', ai = {} } = await chrome.storage.local.get(['vault', 'resume', 'ai']);
const save = () => chrome.storage.local.set({ vault });

function card(p) {
  const tick = el('input', { type: 'checkbox', checked: !!p.confirmed });
  const title = el('summary', { textContent: `${p.confirmed ? '✓' : 'Draft'} · ${p.name || 'New project'}` });
  const retitle = () => title.textContent = `${p.confirmed ? '✓' : 'Draft'} · ${p.name || 'New project'}`;
  const fields = FIELDS.map(([key, label]) => {
    const input = el(['actions', 'challenge', 'result', 'context'].includes(key) ? 'textarea' : 'input', { value: p[key] || '' });
    // Any edit needs confirming again.
    input.oninput = () => { p[key] = input.value; p.confirmed = tick.checked = false; retitle(); save(); };
    return el('label', {}, label, input);
  });
  tick.onchange = () => {
    if (tick.checked && !(p.name?.trim() && p.actions?.trim())) { tick.checked = false; $('state').textContent = 'Add a project name and what you did before confirming.'; return; }
    p.confirmed = tick.checked; retitle(); save();
  };
  const remove = el('button', { className: 'ghost', textContent: 'Delete', onclick: async () => { if (confirm('Delete this project?')) { vault = vault.filter(x => x !== p); await save(); draw(); } } });
  return el('details', { className: 'card', open: !p.confirmed }, title, ...fields, el('label', {}, tick, ' I confirm this is true and safe to share'), remove);
}
const draw = () => $('list').replaceChildren(...vault.map(card));
$('new').onclick = () => { vault.unshift({}); save(); draw(); };
$('draft').onclick = async () => {
  if (!ai.provider || !ai.model) return $('state').textContent = 'Set a provider and model under Resume and rules first.';
  $('draft').disabled = true;
  try {
    if (!await allow(ai)) throw new Error('Permission was declined.');
    $('state').textContent = 'Reading your resume…';
    const text = resume.replace(/^\s*.*\n/, '').replace(/\S+@\S+|\+?\d[\d ()-]{8,}\d|\S*linkedin\.com\S*/gi, '').slice(0, 9000);
    const reply = await complete(ai, `Extract up to 8 projects or major responsibilities from the resume. Copy only facts it states. Use "" when not stated. Reply with JSON only: {"projects":[{${FIELDS.map(([k]) => `"${k}":""`).join(',')}}]}`, text, { json: true });
    const found = parseJson(reply).projects.filter(p => p?.name && !vault.some(v => v.name === p.name))
      .map(p => Object.fromEntries(FIELDS.map(([k]) => [k, String([p[k]].flat().join('\n') || '')])));
    vault.push(...found);
    await save(); draw();
    $('state').textContent = `${found.length} drafts added. Check and complete each one, then confirm it.`;
  } catch (e) { $('state').textContent = 'Could not draft: ' + e.message; }
  $('draft').disabled = false;
};
draw();
