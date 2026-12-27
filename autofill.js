// Runs inside the application page. Fills empty fields only and never submits.
export function fillForm(p) {
  const [first = '', ...rest] = (p.name || '').split(' ');
  const rules = [[/first.?name|given.?name/, first], [/last.?name|surname|family.?name/, rest.join(' ')], [/e-?mail/, p.email],
    [/phone|mobile|contact number/, p.phone], [/linkedin/, p.linkedin], [/nationality|citizenship/, p.nationality],
    [/address.{0,8}2|apartment|suite/, p.address2], [/address|street/, p.address1], [/zip|postal|pin ?code/, p.pincode],
    [/country(?!.?code)/, p.country], [/\bstate\b|province/, p.state], [/\bcity\b|town|current location/, p.city],
    [/current (company|employer)/, p.company], [/current (title|designation|role)|job title/, p.role], [/notice period/, p.notice],
    [/(total|years of).{0,10}experience/, p.years], [/full.?name|^name|your name/, p.name]];
  let count = 0;
  const rows = text => (text || '').split('\n').filter(l => l.trim()).map(l => l.split('|').map(x => x.trim()));
  const history = { work: rows(p.work), edu: rows(p.education) };
  const columns = {
    work: [[/company|employer|organi[sz]ation/, 0], [/job title|designation|position|^title|^role/, 1], [/^(from|start)( date)?\b|start date|joining date/, 3], [/^(to|end)( date)?\b|end date|relieving/, 4]],
    edu: [[/school|college|university|institut/, 0], [/degree|qualification/, 1], [/field of study|major|speciali[sz]ation|discipline/, 2], [/^(from|start)( date)?\b|start date/, 3], [/^(to|end)( date)?\b|end date|year of passing|graduation/, 4]]
  };
  const seen = {};
  let section;
  // Repeated blocks: the nth "Company" field takes the nth job.
  function fromHistory(el) {
    const t = (el.labels?.[0]?.textContent || el.getAttribute('aria-label') || el.placeholder || el.name || '').toLowerCase().replace(/[_*-]+/g, ' ').trim();
    if (!t || /current|desired|expected|reference|referr|salary/.test(t)) return;
    if (/company|employer|job title|designation/.test(t)) section = 'work';
    else if (/school|college|university|institut|degree/.test(t)) section = 'edu';
    const hit = section && columns[section].find(([re]) => re.test(t));
    if (!hit) return;
    const key = section + hit[1];
    const value = history[section][seen[key] = (seen[key] ?? -1) + 1]?.[hit[1]];
    if (el.type === 'month') { const m = value?.match(/^(\d\d)\/(\d{4})$/); return { value: m ? `${m[2]}-${m[1]}` : '' }; }
    return { value: el.type === 'date' ? '' : value };
  }
  for (const el of document.querySelectorAll('input, textarea, select')) {
    const isSelect = el.tagName === 'SELECT';
    if (!['text', 'email', 'tel', 'url', 'number', 'textarea', 'select-one', 'month'].includes(el.type) || el.disabled || el.readOnly || !el.offsetParent) continue;
    const past = fromHistory(el);
    if (isSelect ? el.selectedIndex > 0 : el.value) continue;
    let value = past?.value;
    if (!past) for (const h of [el.labels?.[0]?.textContent, el.getAttribute('aria-label'), el.placeholder, el.name, el.id].filter(Boolean)) {
      const t = h.toLowerCase().replace(/[_-]+/g, ' ').trim();
      if (/company name|reference|referr|emergency|password|salary|ctc/.test(t)) break;
      value = rules.find(([re]) => re.test(t))?.[1];
      if (value) break;
    }
    if (!value) continue;
    if (isSelect) {
      const want = value.toLowerCase(), options = [...el.options];
      const hit = options.find(o => o.text.trim().toLowerCase() === want) || options.find(o => o.text.toLowerCase().startsWith(want));
      if (!hit) continue;
      el.value = hit.value;
    } else Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.style.outline = '2px solid #0d9f6e';
    count++;
  }
  return count;
}
