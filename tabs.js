const $ = id => document.getElementById(id);
const GROUPS = {
  Virtualisation: /vmware|hyper|nutanix|scvmm|cluster|quorum|vsan|drs|vm lifecycle|citrix|ucs|prism/i,
  'Windows and identity': /windows|active directory|group policy|iis|exchange|patching/i,
  Cloud: /azure|aws|gcp|microsoft 365|sccm/i,
  'Network and security': /network|firewall|dns|load bal|nsx|security|vulnerab|rbac/i,
  'Storage and recovery': /storage|san |fibre|iscsi|smb|mpio|hba|backup|disaster|replica/i,
  'Automation and containers': /powershell|powercli|terraform|ansible|kubernetes|docker|openshift|helm|ci\/cd|git|python|bash|infrastructure as code/i
};
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

export function showTabs(items, title) {
  for (const b of $('tabs').children) b.onclick = () => {
    $('result').dataset.view = b.dataset.view;
    for (const o of $('tabs').children) o.setAttribute('aria-selected', o === b);
  };
  const have = items.filter(i => i.status === 'proven' || i.status === 'listed');
  $('counts').textContent = `${have.length} matched · ${items.length - have.length} missing or weak`;

  const groups = {};
  for (const i of items) (groups[Object.keys(GROUPS).find(g => GROUPS[g].test(i.name + ' ')) || 'Other'] ||= []).push(i);
  $('stack').replaceChildren(...Object.entries(groups).flatMap(([name, list]) => {
    const row = el('div');
    row.append(...list.map(i => el('span', { className: 'chip ' + i.status, textContent: (have.includes(i) ? '✓ ' : '✗ ') + i.name })));
    return [el('h2', { textContent: name }), row];
  }));

  // Chrome supplies each site's own icon; nothing is copied into the extension.
  for (const [id, url] of [['li', 'https://www.linkedin.com'], ['nk', 'https://www.naukri.com'], ['hc', 'https://hiring.cafe'], ['go', 'https://www.google.com']])
    $(id).firstElementChild.src = `${chrome.runtime?.getURL('/_favicon/') || ''}?pageUrl=${encodeURIComponent(url)}&size=32`;
  const parts = title.split(/\s[|–-]\s/);
  $('role').value = parts[0] || '';
  $('company').value = title.includes('|') && parts.length > 2 ? parts[1] : '';
  const open = url => chrome.tabs.create({ url });
  const q = encodeURIComponent;
  const need = (id, go) => () => $(id).value.trim() ? go($(id).value.trim()) : $(id).focus();
  $('li').onclick = need('role', v => open(`https://www.linkedin.com/jobs/search/?keywords=${q(v)}`));
  $('nk').onclick = need('role', v => open(`https://www.google.com/search?q=${q('site:naukri.com ' + v)}`));
  $('hc').onclick = need('role', v => open(`https://hiring.cafe/?searchState=${q(JSON.stringify({ searchQuery: v }))}`));
  $('go').onclick = need('role', v => open(`https://www.google.com/search?q=${q(v + ' jobs')}`));
  for (const [id, term] of [['about', 'company overview'], ['news', 'latest news'], ['iq', 'interview questions'], ['pay', 'salaries']])
    $(id).onclick = need('company', v => open(`https://www.google.com/search?q=${q(v + ' ' + term)}`));
}
