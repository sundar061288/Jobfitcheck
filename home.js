const { scores = [] } = await chrome.storage.local.get('scores');
const latest = [...new Map(scores.map(s => [s.q, s])).values()].sort((a, b) => a.score - b.score).slice(0, 8);
const lines = latest.map(s => `${s.score}/10 (${s.level}, ${new Date(s.date).toLocaleDateString()}, tried ${scores.filter(x => x.q === s.q).length}×): ${s.q}`);
document.getElementById('weak').append(...(lines.length ? lines : ['No rated answers yet. Try the 20 technical questions.']).map(t => Object.assign(document.createElement('li'), { textContent: t })));
