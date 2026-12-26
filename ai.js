const BASE = {
  gemini: 'https://generativelanguage.googleapis.com/v1beta',
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1'
};

function root(c) {
  if (!c?.provider) throw new Error('Choose an AI provider first.');
  const base = BASE[c.provider] || c.base?.trim();
  if (!base) throw new Error('Enter the base URL for this provider.');
  let url;
  try { url = new URL(base); } catch { throw new Error('The AI provider base URL is invalid.'); }
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('The AI provider URL must use HTTP or HTTPS.');
  if (url.username || url.password) throw new Error('Do not put credentials in the provider URL.');
  return url.toString().replace(/\/$/, '');
}

const headers = c => c.provider === 'gemini'
  ? { 'x-goog-api-key': c.key }
  : c.provider === 'anthropic'
    ? { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }
    : c.key ? { authorization: `Bearer ${c.key}` } : {};

export const allow = c => {
  const u = new URL(root(c));
  return chrome.permissions.request({ origins: [`${u.protocol}//${u.host}/*`] });
};

async function call(c, path, body) {
  const base = root(c);
  if (c.provider !== 'custom' && !c.key) throw new Error('Add the API key for the selected provider.');
  if (!c.model && path.includes(':generateContent')) throw new Error('Choose a model first.');

  let response;
  try {
    response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...headers(c), ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(90000)
    });
  } catch (e) {
    if (e.name === 'TimeoutError' || e.name === 'AbortError') throw new Error('The AI request timed out after 90 seconds. Try again or choose a faster model.');
    throw new Error(`Could not reach the AI provider: ${e.message}`);
  }

  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { data = { raw }; }
  if (response.status === 429) throw new Error('429 Your AI usage limit is reached. Wait and try again, pick another model, or check billing.');
  if (!response.ok) {
    const detail = data?.error?.message || data?.message || data?.raw || `HTTP ${response.status}`;
    throw new Error(`${response.status} ${String(detail).slice(0, 260)}`);
  }
  return data;
}

export async function listModels(c) {
  const d = await call(c, '/models');
  if (c.provider === 'gemini') {
    const models = Array.isArray(d.models) ? d.models : [];
    return models.filter(m => m.supportedGenerationMethods?.includes('generateContent'))
      .map(m => m.name?.replace(/^models\//, '')).filter(Boolean).sort();
  }
  const models = Array.isArray(d.data) ? d.data : [];
  return models.map(m => m.id).filter(Boolean).sort();
}

export async function complete(c, system, user, options = {}) {
  if (!c?.model) throw new Error('Choose an AI model in Resume and rules first.');
  const jsonMode = options.json === true;
  const maxTokens = Math.min(Math.max(Number(options.maxOutputTokens) || 8192, 256), 16000);

  if (c.provider === 'gemini') {
    const generationConfig = { maxOutputTokens: maxTokens };
    if (jsonMode) generationConfig.responseMimeType = 'application/json';
    const model = encodeURIComponent(c.model.replace(/^models\//, ''));
    const d = await call(c, `/models/${model}:generateContent`, {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig
    });
    if (d.promptFeedback?.blockReason) throw new Error(`Gemini blocked this request: ${d.promptFeedback.blockReason}. Review the supplied job or resume text and try again.`);
    const candidate = d.candidates?.[0];
    const text = candidate?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!text) {
      const reason = candidate?.finishReason || 'No candidate returned';
      throw new Error(`Gemini returned no usable text (${reason}). Try again or use another model.`);
    }
    if (candidate.finishReason === 'MAX_TOKENS') throw new Error('Gemini reached its output limit. Shorten the job description or resume and try again.');
    return text;
  }

  if (c.provider === 'anthropic') {
    const d = await call(c, '/messages', {
      model: c.model, max_tokens: maxTokens, system,
      messages: [{ role: 'user', content: user }]
    });
    const text = d.content?.filter(p => p.type === 'text').map(p => p.text || '').join('').trim();
    if (!text) throw new Error(`Anthropic returned no usable text (${d.stop_reason || 'empty response'}).`);
    if (d.stop_reason === 'max_tokens') throw new Error('The AI response reached its output limit. Shorten the input and try again.');
    return text;
  }

  const body = {
    model: c.model,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    max_tokens: maxTokens
  };
  if (jsonMode && c.provider === 'openai') body.response_format = { type: 'json_object' };
  const d = await call(c, '/chat/completions', body);
  const text = d.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('The AI provider returned an empty response.');
  if (d.choices?.[0]?.finish_reason === 'length') throw new Error('The AI response reached its output limit. Shorten the input and try again.');
  return text.trim();
}

// Extract a single JSON object/array even when a provider wraps it in Markdown fences.
export function parseJson(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('The AI returned an empty response.');
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try { return JSON.parse(cleaned); } catch {}

  const start = [...cleaned].findIndex(ch => ch === '{' || ch === '[');
  if (start < 0) throw new Error('The AI response did not contain JSON.');
  const stack = [];
  let quoted = false, escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ']') {
      const open = stack.pop();
      if ((open === '{' && ch !== '}') || (open === '[' && ch !== ']')) throw new Error('The AI returned malformed JSON. Try again.');
      if (!stack.length) {
        try { return JSON.parse(cleaned.slice(start, i + 1)); }
        catch { throw new Error('The AI returned malformed JSON. Try again.'); }
      }
    }
  }
  throw new Error('The AI response contained incomplete JSON. Try again.');
}
