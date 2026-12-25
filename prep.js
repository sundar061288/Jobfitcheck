const { jobs = [], bank = {} } = await chrome.storage.local.get(['jobs', 'bank']);
const job = jobs.find(j => j.url === new URLSearchParams(location.search).get('url'));
const make = (tag, textContent = '') => Object.assign(document.createElement(tag), { textContent });
function card(title, lines) {
  const s = make('section'); s.className = 'card';
  const ul = make('ul'); ul.append(...(lines.length ? lines : ['Nothing to list.']).map(l => make('li', l)));
  s.append(make('h2', title), ul);
  document.getElementById('sheet').append(s);
}
document.getElementById('print').onclick = () => print();
document.getElementById('title').textContent = job?.title || 'Job not found';
if (!job?.items) card('One step first', ['Open this job again, click JobFitCheck and press Save job.']);
else {
  const rank = [...job.items].sort((a, b) => b.core - a.core || b.must - a.must);
  const strong = rank.filter(i => i.status === 'proven' || bank[i.name]);
  const weak = rank.filter(i => !strong.includes(i));
  card('Likely topics', rank.slice(0, 8).map(i => `${i.name}: “Tell me about a time you worked with ${i.name}.”`));
  card('Your examples (tell each as situation, task, action, result)', strong.map(i => `${i.name}: ${bank[i.name] || i.evidence}`));
  card('Weak areas: prepare an honest answer', weak.map(i => `${i.name}: say what you have done that is closest, and how you would learn the rest.`));
  card('Ask them', ['What are the shift and on-call expectations?', 'What would success look like in the first six months?', 'What is the salary range and work policy?']);
}
