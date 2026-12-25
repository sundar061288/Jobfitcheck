// Minimal one-column .docx: an uncompressed zip with three XML parts.
const enc = new TextEncoder();
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => (b.reduce((c, x) => table[(c ^ x) & 255] ^ (c >>> 8), ~0 >>> 0) ^ ~0) >>> 0;
const le = (...pairs) => new Uint8Array(pairs.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)));
function zip(files) {
  const parts = [], dir = []; let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), d = enc.encode(text), c = crc(d);
    const meta = [[20, 2], [0, 2], [0, 2], [0, 2], [33, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    parts.push(le([0x04034b50, 4], ...meta), n, d);
    dir.push(le([0x02014b50, 4], [20, 2], ...meta, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), n);
    offset += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, p) => a + p.length, 0), count = dir.length / 2;
  return new Blob([...parts, ...dir, le([0x06054b50, 4], [0, 4], [count, 2], [count, 2], [size, 4], [offset, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const x = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function makeDocx(blocks) {
  const body = blocks.map(({ text, type }) => `<w:p><w:pPr><w:spacing w:after="${type === 'h' ? 80 : 60}" w:before="${type === 'h' ? 160 : 0}"/>${type === 'li' ? '<w:ind w:left="360" w:hanging="240"/>' : ''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${type === 'h' ? '<w:b/>' : ''}<w:sz w:val="${type === 'h' ? 24 : 22}"/></w:rPr><w:t xml:space="preserve">${x((type === 'li' ? '• ' : '') + text)}</w:t></w:r></w:p>`).join('');
  return zip({
    '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:bottom="1000" w:left="1000" w:right="1000"/></w:sectPr></w:body></w:document>`
  });
}
