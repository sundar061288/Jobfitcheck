// Name|aliases ~related terms (partial credit). Add your field's skills here.
const DICT = `Hyper-V|hyperv
VMware|vsphere|vcenter|esxi
Failover clustering|failover cluster ~hyperflex|vsphere ha|cluster
Cluster Shared Volumes|csv ~cluster
Quorum / witness|quorum|witness
Hyper-V Replica ~disaster recovery|replication
SCVMM|virtual machine manager
Windows Admin Center
Hyper-V Manager
HA / DRS|drs|vsphere ha ~high availability
VM lifecycle|provision ~virtual machines
Windows Server|wintel
Active Directory
PowerShell
SAN / NAS|san|nas ~netapp|flexpod|storage
Fibre Channel|fiber channel|fc ~fabric interconnect
iSCSI
SMB 3|smb3|smb
MPIO|multipath
HBA|hbas ~vhba
Backup tools|veeam|commvault ~backup
iDRAC / iLO|idrac|ilo
Server hardware|physical server ~rack-and-stack|ucs
Patching|patch management|wsus
Vulnerability remediation|vulnerability ~patching|security
Security compliance|security standards|hardening|compliance
Capacity and monitoring|capacity|monitoring|vrops
Virtual networking|virtual switch|vswitch ~vlan|networking
Nutanix|ahv
Cisco UCS|ucs
HyperFlex
Azure
AWS|amazon web services
Terraform
Ansible
Kubernetes|k8s|aks|eks
Docker
Linux|rhel|red hat
DNS / DHCP|dns|dhcp
Firewall|firewalls
Load balancing|load balancer|f5
Disaster recovery
ITIL
ServiceNow
SCCM / Intune|sccm|intune|mecm
Microsoft 365|office 365|m365
CI/CD|jenkins|azure devops|github actions
Git|github|gitlab
Python
Java
JavaScript|typescript
SQL
Exchange Server|exchange
Citrix
OpenShift
Helm
vSAN
NSX
Nutanix Prism|prism central|prism element ~nutanix
Bash / shell|bash|shell scripting
PowerCLI ~powershell
IIS
Group Policy|gpo
RBAC|role-based access
Infrastructure as Code|iac ~ansible|terraform
Dell storage|powerstore|powerflex|data domain ~netapp
Migration|migrations`.split('\n').map(l => {
  const [main, rel = ''] = l.split(' ~');
  const names = main.split('|');
  return { name: names[0], terms: names, rel: rel ? rel.split('|') : [] };
});

const rx = terms => new RegExp(`(?<![a-z0-9])(?:${terms.map(t => t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z0-9])`);
const has = (text, terms) => terms.length > 0 && rx(terms).test(text);

export function analyze(jd, resume, years, extra = '', title = '', ignore = [], overrides = {}) {
  const j = jd.toLowerCase(), r = resume.toLowerCase(), head = title.toLowerCase();
  const start = r.search(/(professional|work) experience|employment history/);
  let work = '';
  if (start >= 0) {
    const tail = r.slice(start);
    const end = tail.search(/\n\W*(education|certifications|technical skills)\b/);
    work = end > 0 ? tail.slice(0, end) : tail;
  }
  const lines = j.split(/\n|•|(?<=\.)\s/);
  const pref = new Set(); let inPref = false;
  for (const l of lines) {
    if (l.length < 60 && /preferred|nice to have|good to have|desirable/.test(l)) inPref = true;
    else if (l.length < 60 && /require|must|responsibilit|mandatory|skills|experience/.test(l)) inPref = false;
    if (inPref || /familiar|preferred|nice to have|a plus|desirable|exposure/.test(l)) pref.add(l);
  }
  const custom = extra.split(',').map(s => s.trim()).filter(Boolean).map(s => ({ name: s, terms: [s], rel: [] }));
  const items = [];
  for (const d of [...DICT, ...custom]) {
    if (ignore.includes(d.name)) continue;
    const hits = lines.filter(l => has(l, d.terms));
    if (!hits.length || items.some(i => i.name.toLowerCase() === d.name.toLowerCase())) continue;
    const optional = hits.every(l => pref.has(l));
    const core = has(head, d.terms) || (!optional && (hits.length > 2 || hits.some(l => /strong|expert|must|mandatory|proficien/.test(l))));
    const status = has(work, d.terms) ? 'proven' : has(r, d.terms) ? 'listed' : has(r, d.rel) ? 'related' : 'missing';
    const quote = t => (status === 'missing' ? '' : (t.split('\n').find(l => has(l.toLowerCase(), status === 'related' ? d.rel : d.terms)) || '').trim().slice(0, 220));
    const inWork = start >= 0 && status === 'proven' ? resume.slice(start) : resume;
    items.push({ name: d.name, core, must: !optional, evidence: quote(inWork), weight: core ? 3 : optional ? 1 : 2, status,
      credit: { proven: 1, listed: 0.6, related: 0.3, missing: 0 }[status] });
  }

  const m = j.match(/(\d{1,2})\s*(?:(?:-|–|—|to)\s*(\d{1,2}))?\s*\+?\s*(?:years|yrs)/);
  const min = m ? +m[1] : null, max = m && m[2] ? +m[2] : null;
  const mine = years || +(r.match(/(\d{1,2})\+?\s*years/) || [])[1] || 0;
  const risks = [];
  let factor = 1, score = null;
  if (min && mine && mine < min) { factor = Math.max(0.6, mine / min); risks.push(`Asks for at least ${min} years; you have ${mine}.`); }
  if (max && mine >= max + 3) { factor = 0.9; risks.push(`Asks for ${min}–${max} years; you have ${mine}. You may be screened out as too senior or too costly.`); }
  for (const i of items) if (overrides[i.name]) {
    i.must = overrides[i.name] === 'must';
    i.weight = i.must ? 2 : 1;
    if (!i.must) i.core = false;
  }
  const gaps = items.filter(i => i.core && i.credit < 0.6);
  if (gaps.length) risks.push(`Core requirements not shown in your resume: ${gaps.map(i => i.name).join(', ')}.`);
  if (items.length >= 4) {
    const sum = f => items.reduce((a, i) => a + f(i), 0);
    score = Math.round(100 * factor * sum(i => i.weight * i.credit) / sum(i => i.weight));
    if (gaps.length) score = Math.min(score, 75);
  }
  const saysHybrid = /\bhybrid\b/.test(j);
  const saysRemote = /fully remote|100% remote|remote[- ]first|work(?:ing)? from home|\bwfh\b|work(?:ing)? remotely|\bremote (?:job|work|position|role|within|across)\b|\bremote\b.{0,24}\b(?:india|uk|europe|united states|usa|canada|australia)\b/.test(j)
    && !/\b(?:not|no|never) remote\b|remote work is not (?:available|allowed)/.test(j);
  const policy = saysHybrid ? 'Hybrid' : saysRemote ? 'Remote' : /on-?site|work from office|office-based/.test(j) ? 'On-site' : 'Not stated';
  return { score, items, risks, facts: {
    Experience: min ? `${min}${max ? '–' + max : '+'} years (you: ${mine || '?'})` : 'Not stated',
    'Work policy': policy, Requirements: `${items.length} found${items.length < 8 ? ' (low confidence)' : ''}` } };
}

// Key fields and dealbreakers. A blank result means "not stated", never "safe".
export function keyFields(jd, page, title = '') {
  const j = jd.toLowerCase(), all = (page + '\n' + jd).toLowerCase();
  const pick = (re, text = all) => (text.match(re) || [])[0];
  const applicants = pick(/applicants:\s*[\d,]+\+?|(?:over )?[\d,]+\+? (?:applicants|people clicked)/);
  const t = title.toLowerCase();
  const level = /\b(lead|principal|architect|manager)\b/.test(t) ? 'Lead or above' : /\b(senior|sr)\b/.test(t) ? 'Senior' : /\b(junior|associate|trainee)\b/.test(t) ? 'Junior' : 'Not in title';
  const city = /\b(chennai|bengaluru|bangalore|hyderabad|pune|mumbai|gurugram|noida|dubai|abu dhabi|singapore|amsterdam|berlin|zurich|stockholm|sydney|melbourne)\b/;
  const shift = pick(/night shift|rotational shift|rotating shift|24\s*[x*\/]\s*7|work(?:ing)? in shifts|shifts?\b[^.\n]{0,30}business/, j);
  const oncall = pick(/on[- ]call|weekend support/, j);
  const travel = pick(/travel[^.\n]{0,30}\d{1,2}\s*(?:[-–]\s*\d{1,2})?\s*%/, j);
  return {
    Visa: /(no|not|unable to|without)[^.\n]{0,40}(sponsor|visa)/.test(j) ? 'Not offered (check wording)' : /visa|sponsorship/.test(j) ? 'Mentioned (check wording)' : 'Not mentioned',
    'Role level': level,
    Location: pick(city, j) || pick(city) || 'Not stated',
    Competition: applicants || 'Not shown',
    Urgency: pick(/immediate joiners?|urgent(?:ly)?|actively (?:hiring|recruiting)/) || 'Not stated',
    Salary: pick(/(?:₹|inr|\$|aed|sgd|€)\s?[\d.,]+\s?[kl]?(?:\s*[-–]\s*(?:₹|\$)?\s?[\d.,]+\s?[kl]?)?(?:\s*(?:lpa|\/yr|per (?:year|annum|month)))?|[\d.]+\s*[-–]\s*[\d.]+\s*(?:lpa|lacs)/, j) || 'Not stated',
    'Shift warning': shift || 'None stated',
    'On-call': oncall || 'None stated',
    Travel: travel || 'Not stated'
  };
}
