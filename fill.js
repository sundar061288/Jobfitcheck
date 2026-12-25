// Runs inside the application page. Fills empty fields only. Never clicks or submits.
export function fillForm(p) {
  const [first, ...rest] = (p.name || '').trim().split(/\s+/);
  const rules = [[/first.?name|given/, first], [/last.?name|surname|family/, rest.join(' ')], [/e-?mail/, p.email],
    [/phone|mobile|contact number/, p.phone], [/linkedin/, p.linkedin], [/current (company|employer)|organi[sz]ation/, p.company],
    [/current (title|designation|role)|job title/, p.role], [/total.*experience|years of experience/, p.years],
    [/notice period/, p.notice], [/current location|\bcity\b/, p.city], [/full.?name|^name\b|your name/, p.name]];
  let n = 0;
  for (const el of document.querySelectorAll('input:not([type]), input[type=text], input[type=email], input[type=tel], input[type=url], input[type=number]')) {
    if (el.value || el.disabled || el.readOnly || !el.offsetParent) continue;
    const hint = [...(el.labels || [])].map(l => l.innerText).concat(el.name, el.id, el.placeholder, el.getAttribute('aria-label'), el.autocomplete).join(' ').toLowerCase().replace(/[_-]/g, ' ');
    if (/referr|emergency|reference|manager|company (e ?mail|phone)/.test(hint)) continue;
    const hit = rules.find(([re, v]) => v && re.test(hint));
    if (!hit) continue;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, hit[1]);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.style.outline = '2px solid #0d8a6a';
    n++;
  }
  return n;
}
