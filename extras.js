const $ = id => document.getElementById(id);
const row = (cells, tag = 'td') => { const tr = document.createElement('tr'); tr.append(...cells.map(c => Object.assign(document.createElement(tag), { textContent: c }))); return tr; };
const portal = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'other'; } };

export function insights(jobs) {
  const due = jobs.filter(j => j.status === 'Applied' && Date.now() - j.applied > 7 * 864e5);
  $('due').textContent = due.length ? `Follow up (no update in 7+ days): ${due.map(j => j.title).join(' | ')}` : '';
  const applied = jobs.filter(j => j.status !== 'Saved');
  const groups = [['Score', j => j.score === null ? 'No score' : j.score >= 75 ? '75%+' : j.score >= 60 ? '60–74%' : 'Under 60%'],
    ['Portal', j => portal(j.url)], ['Resume', j => j.file || 'Master / not checked']];
  const rows = [row(['Group', 'Applied', 'Interviews', 'Rate'], 'th')];
  for (const [name, key] of groups) {
    const g = {};
    applied.forEach(j => { const x = g[key(j)] ||= [0, 0]; x[0]++; if (j.interviewed) x[1]++; });
    for (const [k, [a, i]] of Object.entries(g)) rows.push(row([`${name}: ${k}`, a, i, Math.round(100 * i / a) + '%']));
  }
  $('insights').replaceChildren(...rows);
  $('confidence').textContent = applied.length < 20 ? `${applied.length} applications so far. Treat these as hints until you have about 20.` : '';

  const target = jobs.filter(j => j.verdict !== 'Skip'), n = {};
  target.forEach(j => j.gaps.forEach(g => { n[g] ||= [0, 0]; n[g][0]++; if (j.core?.includes(g)) n[g][1]++; }));
  const plan = Object.entries(n).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).slice(0, 8);
  $('gaps').replaceChildren(row(['Priority', 'Skill', 'Asked by', 'Next step'], 'th'), ...plan.map(([s, [c, core]], i) =>
    row([i + 1, s, `${c} of ${target.length} jobs${core ? `, core in ${core}` : ''}`, i < 3 ? 'Learn now: build a small lab and note what you did' : 'Later'])));
}

const download = (name, text, type) => Object.assign(document.createElement('a'), { download: name, href: URL.createObjectURL(new Blob([text], { type })) }).click();

export function wireBackup() {
  $('csv').onclick = async () => {
    const { jobs = [] } = await chrome.storage.local.get('jobs');
    const safe = v => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [['Job', 'Link', 'Score', 'Tailored', 'Verdict', 'Status', 'Location', 'Resume', 'Saved'],
      ...jobs.map(j => [j.title, j.url, j.score, j.tailored, j.verdict, j.status, j.location, j.file, new Date(j.date).toISOString().slice(0, 10)])];
    download('jobfitcheck-jobs.csv', '\ufeff' + lines.map(l => l.map(safe).join(',')).join('\n'), 'text/csv');
  };
  $('backup').onclick = async () => download('jobfitcheck-backup.json', JSON.stringify(await chrome.storage.local.get(['jobs', 'rules', 'years', 'extra', 'bank', 'ignore', 'vault', 'profile', 'scores', 'overrides'])), 'application/json');
  $('restore').onchange = async () => {
    try {
      const data = JSON.parse(await $('restore').files[0].text());
      if (!Array.isArray(data.jobs) || !data.jobs.every(j => j.url && Array.isArray(j.gaps))) throw 0;
      const { jobs = [] } = await chrome.storage.local.get('jobs');
      const merged = [...new Map([...jobs, ...data.jobs].map(j => [j.url, j])).values()];
      await chrome.storage.local.set({ ...data, jobs: merged });
      location.reload();
    } catch { $('note').textContent = 'That is not a JobFitCheck backup file.'; }
  };
}
