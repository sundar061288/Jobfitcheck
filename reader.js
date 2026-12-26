let mammothReady;

async function ensureMammoth() {
  if (globalThis.mammoth) return globalThis.mammoth;
  if (!mammothReady) {
    mammothReady = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-jobfitcheck-mammoth]');
      if (existing) {
        existing.addEventListener('load', () => resolve(globalThis.mammoth), { once: true });
        existing.addEventListener('error', () => { existing.remove(); reject(new Error('Could not load the DOCX reader.')); }, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'lib/mammoth.browser.min.js';
      script.dataset.jobfitcheckMammoth = 'true';
      script.onload = () => globalThis.mammoth ? resolve(globalThis.mammoth) : reject(new Error('The DOCX reader did not initialise.'));
      script.onerror = () => { script.remove(); reject(new Error('Could not load the DOCX reader.')); };
      document.head.append(script);
    });
  }
  try { return await mammothReady; }
  catch (e) { mammothReady = null; throw e; }
}

export async function readResume(file) {
  if (!file || typeof file.arrayBuffer !== 'function') throw new Error('Choose a resume file first.');
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return file.text();
  const data = await file.arrayBuffer();
  if (ext === 'docx') {
    const mammoth = await ensureMammoth();
    return (await mammoth.extractRawText({ arrayBuffer: data })).value;
  }
  if (ext !== 'pdf') throw new Error('Supported resume formats are PDF, DOCX and TXT.');
  const pdf = await import('./lib/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.mjs';
  const doc = await pdf.getDocument({ data, isEvalSupported: false }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('') + '\n';
  }
  return text;
}
