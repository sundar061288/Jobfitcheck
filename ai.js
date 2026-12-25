const BASE = { gemini: 'https://generativelanguage.googleapis.com/v1beta', openai: 'https://api.openai.com/v1', anthropic: 'https://api.anthropic.com/v1' };
const root = c => (BASE[c.provider] || c.base).replace(/\/$/, '');
const headers = c => c.provider === 'gemini' ? { 'x-goog-api-key': c.key }
  : c.provider === 'anthropic' ? { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }
  : c.key ? { authorization: `Bearer ${c.key}` } : {};
export const allow = c => { const u = new URL(root(c)); return chrome.permissions.request({ origins: [`${u.protocol}//${u.hostname}/*`] }); };
async function call(c, path, body) {
  const r = await fetch(root(c) + path, { method: body ? 'POST' : 'GET', headers: { ...headers(c), ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 180)}`);
  return r.json();
}
export async function listModels(c) {
  const d = await call(c, '/models');
  return c.provider === 'gemini' ? d.models.filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', '')) : d.data.map(m => m.id);
}
export async function complete(c, system, user) {
  if (c.provider === 'gemini') {
    const d = await call(c, `/models/${c.model}:generateContent`, { systemInstruction: { parts: [{ text: system }] }, contents: [{ parts: [{ text: user }] }] });
    return d.candidates[0].content.parts.map(p => p.text || '').join('');
  }
  if (c.provider === 'anthropic') {
    const d = await call(c, '/messages', { model: c.model, max_tokens: 8000, system, messages: [{ role: 'user', content: user }] });
    return d.content.map(p => p.text || '').join('');
  }
  const d = await call(c, '/chat/completions', { model: c.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
  return d.choices[0].message.content;
}
