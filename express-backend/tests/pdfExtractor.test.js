import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTextFromPdf } from '../services/pdfExtractor.js';

function createPdf() {
  const stream = 'BT /F1 12 Tf 40 740 Td (Synthetic resume JavaScript React Node Express developer) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const buffer = Buffer.alloc(Buffer.byteLength(pdf));
  buffer.write(pdf);
  return buffer;
}

test('extracts text from an uploaded Buffer slice with a nonzero offset', { timeout: 10000 }, async () => {
  const pdf = createPdf();
  const backing = Buffer.alloc(pdf.length + 128, 120);
  pdf.copy(backing, 64);
  const uploaded = backing.subarray(64, 64 + pdf.length);
  assert.notEqual(uploaded.byteOffset, 0);
  assert.ok(uploaded.buffer.byteLength > uploaded.byteLength);
  const extracted = await extractTextFromPdf(uploaded);
  assert.match(extracted, /JavaScript React Node Express/);
});

test('extracts text from a standalone PDF buffer', { timeout: 10000 }, async () => {
  assert.match(await extractTextFromPdf(createPdf()), /JavaScript React Node Express/);
});
