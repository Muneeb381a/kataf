// Inline per page, so one page's paper size does not leak into the next one visited.
const shared = `
.sheet { margin: 0 auto; background: #fff; color: #16211a; position: relative; overflow: hidden; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
@media print { .no-print { display: none !important; } body::before { display: none !important; } html, body { background: #fff !important; } }
`;

export const certificateCss = `@page { size: A4 landscape; margin: 0; }
${shared}
.sheet { width: 297mm; height: 209mm; padding: 9mm; }
.frame { height: 100%; border: 1.6mm solid #065a10; padding: 2mm; }
.inner { height: 100%; border: 0.6mm solid #b00000; padding: 8mm 18mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
.inner img.logo { width: 32mm; height: 32mm; }
.inner h1 { font-size: 38pt; line-height: 1.1; color: #065a10; margin-top: 3mm; }
.inner h2 { font-size: 13pt; letter-spacing: 0.2em; text-transform: uppercase; color: #b00000; }
.name { font-size: 30pt; font-style: italic; border-bottom: 0.5mm solid #16211a; min-width: 150mm; margin: 3mm 0; }
.course { font-size: 21pt; font-weight: 700; color: #b00000; }
.foot { margin-top: auto; width: 100%; display: grid; grid-template-columns: 1fr 34mm 1fr; gap: 14mm; align-items: end; font-size: 10pt; }
.foot .sign { border-top: 0.4mm solid #16211a; padding-top: 1mm; font-weight: 600; }
.qr svg { width: 28mm; height: 28mm; display: block; margin: 0 auto; }
.code { font-family: monospace; font-size: 10pt; margin-top: 1mm; }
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
