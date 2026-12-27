import { listModels, allow } from './ai.js';
import { showTabs } from './tabs.js';
import { fillForm } from './autofill.js';
import { skillRow, addSkill } from './learn.js';
import { readResume } from './reader.js';
import { verdict, DEFAULTS } from './rules.js';
import { analyze, keyFields } from './engine.js';
const $ = id => document.getElementById(id);
const inTab = new URLSearchParams(location.search).has('setup');

// Runs inside the job page.
function grabJob() {
  const page = document.body.innerText.slice(0, 6000);
  const clean = s => (s || '').replace(/[ \t]+/g, ' ').trim();
  const sel = clean(String(getSelection()));
  if (sel.length > 200) return { text: sel, rank: 3, page };
  const known = document.querySelector('.jobs-description__content, #job-details, #jobDescriptionText, [class*="JobDescription"], [class*="job-desc"], [data-automation="jobAdDetails"], [data-automation-id="jobPostingDescription"]');
  if (known && clean(known.innerText).length > 200) return { text: clean(known.innerText), rank: 2, page };
  const about = [...document.querySelectorAll('h2,h3')].find(h => /about the job|job description/i.test(h.textContent));
  if (about && clean(about.parentElement.parentElement.innerText).length > 300) return { text: clean(about.parentElement.parentElement.innerText), rank: 2, page };
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const job = [JSON.parse(s.textContent)].flat().find(x => x['@type'] === 'JobPosting');
      if (job) return { text: new DOMParser().parseFromString(job.description, 'text/html').body.textContent, rank: 2, page };
    } catch {}
  }
  return { text: clean((document.querySelector('main') || document.body).innerText), rank: 1, page };
}

async function showSetup() {
  // The file picker can close a popup, so setup opens in a full tab.
  if (!inTab) return chrome.tabs.create({ url: 'popup.html?setup' });
  const s = await chrome.storage.local.get(['years', 'extra']);
  $('ignored').value = ((await chrome.storage.local.get('ignore')).ignore || []).join(', ');
  $('years').value = s.years || ''; $('extra').value = s.extra || '';
  const rules = { ...DEFAULTS, ...(await chrome.storage.local.get('rules')).rules };
  for (const k of ['places', 'minScore', 'minLpa']) $(k).value = rules[k];
  $('noNight').checked = rules.noNight;
  const { profile = {} } = await chrome.storage.local.get('profile');
  for (const k of KEYS) $('p_' + k).value = profile[k] || '';
  const { ai = {} } = await chrome.storage.local.get('ai');
  for (const k of AI) $(k).value = ai[k] || '';
  document.body.className = 'tab';
  $('setup').hidden = false; $('edit').hidden = true;
}

$('edit').onclick = showSetup;
const AI = ['provider', 'key', 'base', 'model'];
const aiConfig = () => Object.fromEntries(AI.map(k => [k, $(k).value.trim()]));
if (!inTab) $('home').href = location.href;
$('load').onclick = async () => {
  try {
    const c = aiConfig();
    if (!c.provider) throw new Error('Choose a provider first.');
    if (!await allow(c)) throw new Error('Permission was declined.');
    const names = await listModels(c);
    $('models').replaceChildren(...names.map(n => new Option(n, n)));
    $('load').textContent = `${names.length} models loaded. Pick one in Model.`;
  } catch (e) { $('load').textContent = 'Could not load: ' + e.message.slice(0, 80); }
};
const KEYS = ['work', 'education', 'name', 'email', 'phone', 'city', 'linkedin', 'nationality', 'address1', 'address2', 'state', 'country', 'pincode', 'company', 'role', 'notice'];
$('fill').onclick = async () => {
  const { profile, years } = await chrome.storage.local.get(['profile', 'years']);
  if (!profile?.name) { $('status').textContent = 'Add your autofill details under Resume and rules first.'; return scrollTo(0, 0); }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const done = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: fillForm, args: [{ ...profile, years: String(years || '') }] });
    $('fill').textContent = `Filled ${done.reduce((n, f) => n + (f.result || 0), 0)} fields. Review, then submit.`;
  } catch { $('fill').textContent = 'Cannot fill this page'; }
};
$('save').onclick = async () => {
  try {
    const save = { years: +$('years').value, extra: $('extra').value, ignore: $('ignored').value.split(',').map(x => x.trim()).filter(Boolean),
      rules: { places: $('places').value, minScore: +$('minScore').value, minLpa: +$('minLpa').value, noNight: $('noNight').checked } };
    const file = $('file').files[0];
    if (file) {
      save.resume = await readResume(file);
      if (save.resume.trim().length < 100) throw new Error('No text found. A scanned image will not work.');
    } else if (!(await chrome.storage.local.get('resume')).resume) throw new Error('Choose a resume file first.');
    save.profile = Object.fromEntries(KEYS.map(k => [k, $('p_' + k).value.trim()]));
    save.ai = aiConfig();
    if (file?.name.toLowerCase().endsWith('.docx')) save.resumeHtml = (await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) })).value;
    else if (file) await chrome.storage.local.remove('resumeHtml');
    await chrome.storage.local.set(save);
    $('status').textContent = 'Saved. Open a job page and click the JobFitCheck icon.';
  } catch (e) { $('status').textContent = 'Could not save: ' + e.message; }
};

const inPanel = new URLSearchParams(location.search).has('panel');
const origins = ['https://*/*', 'http://*/*'];
let windowId;
chrome.windows.getCurrent().then(w => windowId = w.id);
$('side').onclick = async () => {
  if (!inPanel) { await chrome.sidePanel.open({ windowId }); return window.close(); }
  if (await chrome.permissions.request({ origins })) location.reload();
};

async function run() {
  if (inTab) return showSetup();
  if (inPanel) {
    document.body.className = '';
    $('side').textContent = 'Analyse this page';
    if (!await chrome.permissions.contains({ origins })) { $('status').textContent = 'The side panel needs permission to read job pages. Press the button to allow it.'; return; }
  }
  const { resume, years, extra } = await chrome.storage.local.get(['resume', 'years', 'extra']);
  if (!resume) { $('status').textContent = 'Add your resume to get a match score.'; return; }
  $('status').textContent = 'Reading this job…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: grabJob });
    const best = frames.map(f => f.result).filter(Boolean).sort((a, b) => b.rank - a.rank || b.text.length - a.text.length)[0];
    const edited = sessionStorage.getItem('jd:' + tab.url);
    if (edited) Object.assign(best, { text: edited, rank: 3 });
    $('read').value = best.text;
    $('rescore').onclick = () => { sessionStorage.setItem('jd:' + tab.url, $('read').value); location.reload(); };
    $('add').onclick = () => addSkill($('missed').value);
    const { ignore } = await chrome.storage.local.get('ignore');
    const { overrides = {} } = await chrome.storage.local.get('overrides');
    const out = analyze(best.text, resume, years, extra, tab.title, ignore, overrides[tab.url]);
    $('status').textContent = best.rank === 1 ? 'Read the whole page. For a better score, select the job description and click the icon again.' : '';
    $('score').textContent = out.score === null ? '–' : out.score + '%';
    $('ring').style.setProperty('--p', out.score || 0);
    $('verdict').textContent = out.score === null ? 'Too few known skills found to score this.' : out.score >= 75 ? 'Good fit on skills. Check the risks, then apply.' : out.score >= 50 ? 'Partial fit. Tailor your resume first.' : 'Weak fit as your resume reads now.';
    const page = frames.map(f => f.result?.page || '').join('\n');
    if (out.facts['Work policy'] === 'Hybrid' && /^\s*remote\b/im.test(page)) out.facts['Work policy'] = 'Hybrid and Remote both shown. Confirm.';
    const fields = { ...out.facts, ...keyFields(best.text, page, tab.title) };
    const v0 = verdict(out.score, fields, (await chrome.storage.local.get('rules')).rules, out.items.filter(i => i.core && i.must && i.credit < 0.6).length);
    $('call').textContent = v0.call;
    $('call').classList.add(v0.call);
    $('why').append(...v0.why.map(t => Object.assign(document.createElement('li'), { textContent: t })));
    $('keep').onclick = async () => {
      const jobs = (await chrome.storage.local.get('jobs')).jobs || [];
      const old = jobs.find(x => x.url === tab.url);
      const job = { ...old, items: out.items, jd: best.text, url: tab.url, title: tab.title, date: Date.now(), status: old?.status || 'Saved', score: out.score, verdict: v0.call,
        location: fields.Location, shift: fields['Shift warning'], core: out.items.filter(i => i.core).map(i => i.name), gaps: out.items.filter(i => i.credit < 0.6).map(i => i.name) };
      await chrome.storage.local.set({ jobs: [...jobs.filter(x => x.url !== tab.url), job] });
      $('keep').textContent = 'Saved';
    };
    const openJobWorkspace = async page => {
      const id = crypto.randomUUID();
      const job = { title: tab.title, url: tab.url, jd: best.text, items: out.items, createdAt: Date.now() };
      const { cvJobs = {} } = await chrome.storage.local.get('cvJobs');
      cvJobs[id] = job;
      // Keep recent workspaces only; each tab retains its own job context.
      const keep = Object.entries(cvJobs).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0)).slice(0, 20);
      await chrome.storage.local.set({ cvJobs: Object.fromEntries(keep), cvJob: job });
      chrome.tabs.create({ url: `${page}?job=${encodeURIComponent(id)}` });
    };
    $('coach').onclick = () => openJobWorkspace('coach.html');
    $('gen').onclick = () => openJobWorkspace('cv.html');
    $('letterbtn').onclick = () => openJobWorkspace('letter.html');
    showTabs(out.items, tab.title);
    for (const [k, v] of Object.entries(fields))
      {
      const box = document.createElement('div');
      box.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v }));
      $('facts').append(box);
    }
    const label = { proven: 'Used at work', listed: 'Listed only', related: 'Related only', missing: 'No evidence' };
    for (const [id, must] of [['must', true], ['pref', false]]) {
      const list = out.items.filter(i => i.must === must).sort((a, b) => b.core - a.core);
      for (const i of list) $(id).append(await skillRow(i, label[i.status], tab.url));
      if (!list.length) $(id).textContent = 'None found';
    }
    $('risks').append(...out.risks.map(t => Object.assign(document.createElement('li'), { textContent: t })));
    $('riskhead').hidden = !out.risks.length;
    $('result').hidden = false;
  } catch (e) { $('status').textContent = 'Cannot read this page. Open a job posting, reload it and try again.'; }
}
run();
