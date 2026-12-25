const get = async (k, d) => (await chrome.storage.local.get(k))[k] ?? d;
const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);

// One skill row: resume evidence, your saved example, and "teach it".
export async function skillRow(i, label) {
  const bank = await get('bank', {});
  const d = make('details');
  d.append(make('summary', { textContent: `${i.core ? '★ ' : ''}${i.name} · ${label}${bank[i.name] ? ' · example saved' : ''}`, className: i.status }),
    make('p', { textContent: i.evidence || 'Nothing in your resume.' }));
  const box = make('textarea', { rows: 3, value: bank[i.name] || '', placeholder: 'A true example of your work with this skill', ariaLabel: `Example for ${i.name}` });
  const keep = make('button', { textContent: 'Save example', onclick: async () => {
    await chrome.storage.local.set({ bank: { ...await get('bank', {}), [i.name]: box.value.trim() } });
    keep.textContent = 'Saved';
  } });
  const wrong = make('button', { className: 'ghost', textContent: 'Wrong: ignore this skill', onclick: async () => {
    await chrome.storage.local.set({ ignore: [...await get('ignore', []), i.name] });
    location.reload();
  } });
  d.append(box, keep, ' ', wrong);
  return d;
}

export async function addSkill(name) {
  const skill = name.trim();
  if (!skill) return;
  const extra = await get('extra', '');
  const ignore = (await get('ignore', [])).filter(n => n.toLowerCase() !== skill.toLowerCase());
  await chrome.storage.local.set({ extra: extra ? `${extra}, ${skill}` : skill, ignore });
  location.reload();
}
