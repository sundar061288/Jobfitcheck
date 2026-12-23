export async function readResume(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return file.text();
  const data = await file.arrayBuffer();
  if (ext === 'docx') {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/mammoth.browser.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    return (await mammoth.extractRawText({ arrayBuffer: data })).value;
  }
  const pdf = await import('./lib/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.mjs';
  const doc = await pdf.getDocument({ data, isEvalSupported: false }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++)
    text += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('');
  return text;
}

