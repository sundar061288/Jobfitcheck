export const FIELDS = [['name', 'Project name'], ['role', 'Your role'], ['context', 'Business context (no client secrets)'], ['tech', 'Technologies'],
  ['scale', 'Scale (servers, users, sites)'], ['actions', 'What you personally did, one action per line'], ['challenge', 'Problem or incident and your decision'], ['result', 'Result and metrics you can prove']];
export const confirmed = vault => (vault || []).filter(p => p.confirmed);
export const vaultFacts = vault => '\n\nCONFIRMED PROJECT FACTS (written and checked by the candidate):\n' +
  (confirmed(vault).map(p => FIELDS.filter(([k]) => p[k]).map(([k, label]) => `${label}: ${p[k]}`).join('\n')).join('\n\n').slice(0, 6000) || 'None');
