// Inline per page, so one page's paper size does not leak into the next one visited.
const shared = `
.sheet { margin: 0 auto; background: #fff; color: #16211a; position: relative; overflow: hidden; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
@media print { .no-print { display: none !important; } body::before { display: none !important; } html, body { background: #fff !important; } }
`;

export const certificateCss = `@page { size: A4 landscape; margin: 0; }
${shared}
.cert-sheet { margin: 0 auto 24px; max-width: 297mm; padding: 0 8px; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.cert { display: block; width: 100%; height: auto; box-shadow: 0 20px 50px -25px rgba(0,0,0,0.45); }
@media print {
  .cert-sheet { margin: 0; padding: 0; max-width: none; }
  .cert { width: 297mm; height: 209.6mm; box-shadow: none; }
}
`;

export const letterCss = `@page { size: A4; margin: 0; }
${shared}
.sheet { width: 210mm; min-height: 297mm; padding: 16mm 18mm; font-size: 11pt; line-height: 1.55; }
.lhead { display: flex; gap: 5mm; align-items: center; border-bottom: 1mm solid #065a10; padding-bottom: 4mm; }
.lhead img { width: 24mm; height: 24mm; }
.lhead b { display: block; font-size: 20pt; color: #065a10; }
.sheet h1 { font-size: 17pt; text-align: center; margin: 9mm 0 6mm; color: #065a10; }
.sheet table { width: 100%; border-collapse: collapse; margin: 4mm 0; }
.sheet th, .sheet td { border: 0.3mm solid #9db4a1; padding: 1.6mm 3mm; text-align: left; }
.sheet p { margin: 3mm 0; }
.signs { display: flex; justify-content: space-between; margin-top: 24mm; }
.signs p { border-top: 0.4mm solid #16211a; padding-top: 1mm; width: 60mm; text-align: center; font-weight: 600; }
`;
