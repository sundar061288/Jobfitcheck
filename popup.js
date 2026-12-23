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
  $('years').value = s.years || ''; $('extra').value = s.extra || '';
  const rules = { ...DEFAULTS, ...(await chrome.storage.local.get('rules')).rules };
  for (const k of ['places', 'minScore', 'minLpa']) $(k).value = rules[k];
  $('noNight').checked = rules.noNight;
  document.body.className = 'tab';
  $('setup').hidden = false; $('edit').hidden = true;
}

$('edit').onclick = showSetup;
$('save').onclick = async () => {
  try {
    const save = { years: +$('years').value, extra: $('extra').value,
      rules: { places: $('places').value, minScore: +$('minScore').value, minLpa: +$('minLpa').value, noNight: $('noNight').checked } };
    const file = $('file').files[0];
    if (file) {
      save.resume = await readResume(file);
      if (save.resume.trim().length < 100) throw new Error('No text found. A scanned image will not work.');
    } else if (!(await chrome.storage.local.get('resume')).resume) throw new Error('Choose a resume file first.');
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
  if (!resume) { $('status').textContent = 'Add your resume to get a match score.'; $('edit').textContent = 'Add resume'; return; }
  $('status').textContent = 'Reading this job…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: grabJob });
    const best = frames.map(f => f.result).filter(Boolean).sort((a, b) => b.rank - a.rank || b.text.length - a.text.length)[0];
    const out = analyze(best.text, resume, years, extra, tab.title);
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
      const job = { ...old, jd: best.text, url: tab.url, title: tab.title, date: Date.now(), status: old?.status || 'Saved', score: out.score, verdict: v0.call,
        location: fields.Location, shift: fields['Shift warning'], core: out.items.filter(i => i.core).map(i => i.name), gaps: out.items.filter(i => i.credit < 0.6).map(i => i.name) };
      await chrome.storage.local.set({ jobs: [...jobs.filter(x => x.url !== tab.url), job] });
      $('keep').textContent = 'Saved';
    };
    $('tailor').onclick = async () => { await $('keep').onclick(); chrome.tabs.create({ url: 'dashboard.html' }); };
    for (const [k, v] of Object.entries(fields))
      {
      const box = document.createElement('div');
      box.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v }));
      $('facts').append(box);
    }
    const label = { proven: 'Used at work', listed: 'Listed only', related: 'Related only', missing: 'No evidence' };
    for (const [id, must] of [['must', true], ['pref', false]]) {
      const list = out.items.filter(i => i.must === must).sort((a, b) => b.core - a.core);
      $(id).append(...(list.length ? list : [{ name: 'None found' }]).map(i => {
        const d = document.createElement('details');
        d.append(Object.assign(document.createElement('summary'), { textContent: `${i.core ? '★ ' : ''}${i.name}${i.status ? ' · ' + label[i.status] : ''}`, className: i.status || '' }),
          Object.assign(document.createElement('p'), { textContent: i.evidence || 'Nothing in your resume.' }));
        return d;
      }));
    }
    $('risks').append(...out.risks.map(t => Object.assign(document.createElement('li'), { textContent: t })));
    $('riskhead').hidden = !out.risks.length;
    $('result').hidden = false;
  } catch (e) { $('status').textContent = 'Cannot read this page. Open a job posting, reload it and try again.'; }
}
run();
