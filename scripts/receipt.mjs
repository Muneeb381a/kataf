// Builds the fee receipt: one A4 sheet = student copy (top) + office copy (bottom).
//   npm run receipt              ->  syllabus/Al-Kausar-Fee-Receipt.pdf (number written by hand)
//   npm run receipt -- 1 50      ->  syllabus/Al-Kausar-Receipts-0001-0050.pdf (pre-numbered book)
import puppeteer from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { site, whatsappDisplay } from "../lib/config.ts";

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
if (!chrome) throw new Error("Chrome or Edge not found");
const logo = "data:image/png;base64," + readFileSync("public/logo/alkausar.png").toString("base64");

const [start, count = 1] = process.argv.slice(2).map(Number);
const numbered = process.argv.length > 2;
if (numbered && !(Number.isInteger(start) && start > 0 && Number.isInteger(count) && count > 0 && count <= 500)) {
  throw new Error("Usage: npm run receipt -- <first number> <how many, up to 500>");
}
const pad = (n) => String(n).padStart(4, "0");
const numbers = numbered ? Array.from({ length: count }, (_, i) => `AK-${pad(start + i)}`) : [""];

const css = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
:root { --g:#065a10; --r:#b00000; --ink:#16211a; --mute:#5d6b60; --line:#9db4a1; --soft:#eef7ef }
body { font-family: 'Outfit', 'Segoe UI', sans-serif; color: var(--ink); font-size: 9pt; line-height: 1.3; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.page { width: 210mm; height: 297mm; position: relative; overflow: hidden; break-after: page; background: #fff }
.page:last-child { break-after: auto }
.copy { height: 148.5mm; padding: 6mm 11mm 4.5mm; position: relative; display: flex; flex-direction: column; overflow: hidden }
.copy > * { position: relative }
.copy + .copy { border-top: .4mm dashed var(--ink) }
.cut { position: absolute; top: 148.5mm; left: 8mm; transform: translateY(-50%); background: #fff; padding: 0 2mm; font-size: 7.4pt; color: var(--mute); z-index: 2 }
.stripe { position: absolute !important; top: 0; left: 11mm; right: 11mm; height: 2.2mm; background: linear-gradient(90deg, var(--g) 0 70%, var(--r) 70% 100%) }
.wm { position: absolute !important; left: 62mm; top: 34mm; width: 86mm; opacity: .05 }
.head { display: grid; grid-template-columns: 19mm 1fr auto; gap: 4mm; align-items: center }
.head img { width: 19mm; height: 19mm }
.head h1 { font-size: 21pt; font-weight: 800; font-style: italic; color: var(--g); line-height: 1 }
.pill { display: inline-block; margin-top: 1mm; background: var(--r); color: #fff; font-weight: 700; font-size: 9.6pt; padding: .3mm 4.5mm; border-radius: 10mm }
.head p { margin-top: 1.2mm; font-size: 7.8pt; color: var(--mute) }
.tag { text-align: right }
.tag span { display: inline-block; font-size: 8pt; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #fff; background: var(--g); padding: 1mm 3.5mm; border-radius: 1mm }
.office .tag span { background: var(--r) }
.no { margin-top: 2mm; display: flex; justify-content: flex-end; align-items: center; gap: 2mm; font-size: 8pt; color: var(--mute); font-weight: 600 }
.no b { min-width: 30mm; height: 7mm; border: .4mm solid var(--r); border-radius: 1mm; color: var(--r); font-size: 12pt; letter-spacing: .05em; display: flex; align-items: center; justify-content: center; background: #fff }
.band { display: flex; justify-content: space-between; align-items: center; background: var(--g); color: #fff; border-radius: 1.2mm; padding: 1.2mm 3.5mm; margin-top: 2.5mm }
.band h2 { font-size: 11.5pt; letter-spacing: .14em; text-transform: uppercase }
.band span { font-size: 8pt; display: flex; align-items: center; gap: 1.5mm }
.band i { display: inline-block; width: 30mm; height: 4.8mm; background: #fff; border-radius: .8mm }
.fields { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1.4mm 4mm; margin-top: 2.2mm }
.f { display: flex; align-items: flex-end; gap: 2mm; height: 5.6mm }
.f label { font-size: 7.4pt; font-weight: 700; color: var(--mute); text-transform: uppercase; white-space: nowrap }
.f u { flex: 1; border-bottom: .3mm solid var(--line); height: 100% }
.s2 { grid-column: span 2 } .s3 { grid-column: span 3 }
.money { display: grid; grid-template-columns: 1fr 62mm; gap: 4mm; margin-top: 2.2mm; align-items: stretch }
table { width: 100%; border-collapse: collapse }
th { background: var(--soft); color: var(--g); font-size: 7.6pt; text-transform: uppercase; letter-spacing: .05em; text-align: left }
th, td { border: .3mm solid var(--line); padding: 0 2.4mm; height: 5.2mm; font-size: 8.4pt }
td.n, th.n { width: 8mm; text-align: center; padding: 0 }
th.a, td.a { width: 30mm; text-align: right }
.sum td { font-weight: 700; height: 8.4mm; font-size: 8.8pt }
.sum td:first-child { width: 28mm; background: var(--soft) }
.sum tr.paid td { background: var(--g); color: #fff; font-size: 10pt }
.sum tr.bal td:first-child { color: var(--r) }
.sum td:last-child { text-align: right; color: var(--mute) }
.sum { height: 100% }
.words { margin-top: 2.2mm }
.pay { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5mm 4mm; margin-top: 2.4mm; font-size: 8.4pt }
.pay > label { font-size: 7.4pt; font-weight: 700; color: var(--mute); text-transform: uppercase }
.box { display: inline-flex; align-items: center; gap: 1.4mm }
.box:before { content: ''; width: 3.4mm; height: 3.4mm; border: .35mm solid var(--g); border-radius: .6mm; background: #fff }
.pay .f { flex: 1; min-width: 48mm }
.sign { margin-top: auto; display: grid; grid-template-columns: 1fr 34mm 1fr; gap: 8mm; align-items: end; padding-top: 2mm }
.sign div.l { border-top: .4mm solid var(--ink); padding-top: .8mm; text-align: center; font-size: 8pt; font-weight: 600 }
.stamp { height: 12.5mm; border: .35mm dashed var(--line); border-radius: 1.5mm; display: flex; align-items: center; justify-content: center; font-size: 7.4pt; color: var(--mute) }
.note { margin-top: 2mm; padding-top: 1.2mm; border-top: .25mm solid var(--line); font-size: 7.2pt; color: var(--mute); text-align: center }
`;

const f = (label, span = "s2") => `<div class="f ${span}"><label>${label}</label><u></u></div>`;
const heads = ["Admission fee", "Course fee (month / instalment: ________ )", "Certificate fee", "Other: ", "Previous balance"];

const copy = (kind, no) => `<div class="copy ${kind}">
  <div class="stripe"></div><img class="wm" src="${logo}" alt="">
  <div class="head">
    <img src="${logo}" alt="">
    <div><h1>Al-Kausar</h1><span class="pill">Computer Institute</span><p>WhatsApp ${whatsappDisplay} · ${site.email}</p></div>
    <div class="tag"><span>${kind === "student" ? "Student copy" : "Office record"}</span><div class="no">Receipt No.<b>${no}</b></div></div>
  </div>
  <div class="band"><h2>Fee Receipt</h2><span>Date<i></i></span></div>
  <div class="fields">
    ${f("Student name", "s3")}${f("Father's name", "s3")}
    ${f("Roll no.")}${f("Form no.")}${f("Mobile")}
    ${f("Course", "s3")}${f("Batch / time", "s3")}
  </div>
  <div class="money">
    <table><tr><th class="n">#</th><th>Particulars</th><th class="a">Amount (Rs.)</th></tr>
      ${heads.map((h, i) => `<tr><td class="n">${i + 1}</td><td>${h}</td><td class="a"></td></tr>`).join("")}</table>
    <table class="sum">
      <tr><td>Total</td><td>Rs.</td></tr>
      <tr><td>Discount</td><td>Rs.</td></tr>
      <tr class="paid"><td>Amount paid</td><td style="color:#fff">Rs.</td></tr>
      <tr class="bal"><td>Balance due</td><td>Rs.</td></tr>
    </table>
  </div>
  <div class="words">${f("Amount paid in words", "")}</div>
  <div class="pay"><label>Paid by</label>${["Cash", "Bank transfer", "Easypaisa", "JazzCash"].map((m) => `<span class="box">${m}</span>`).join("")}${f("Transaction ID", "")}</div>
  <div class="pay">${f("Next due date", "")}${f("Remarks", "")}</div>
  <div class="sign"><div class="l">Paid by (student / guardian)</div><div class="stamp">Institute stamp</div><div class="l">Received by (name and signature)</div></div>
  <p class="note">${kind === "student"
    ? "Keep this receipt safe and show it for any fee query. Valid only with the institute's stamp and signature."
    : "Office record: file in receipt number order. If a receipt is spoiled, write CANCELLED across both copies and keep them."}</p>
</div>`;

const pages = numbers.map((no) => `<section class="page">${copy("student", no)}<span class="cut">✂ Cut here</span>${copy("office", no)}</section>`).join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Al-Kausar Computer Institute - Fee Receipt</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Outfit:ital,wght@0,800;1,800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>${pages}</body></html>`;

const out = numbered
  ? `syllabus/Al-Kausar-Receipts-${pad(start)}-${pad(start + count - 1)}.pdf`
  : "syllabus/Al-Kausar-Fee-Receipt.pdf";
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new" });
const page = await browser.newPage();
await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.4 });
await page.setContent(html, { waitUntil: "networkidle0", timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
const overflow = await page.$$eval(".copy", (els) => els.some((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1));
if (overflow) console.warn("WARNING: a receipt copy overflows its half of the page.");
const pdf = await page.pdf({ width: "210mm", height: "297mm", printBackground: true });
writeFileSync(out, pdf);
if (process.env.SHOT) await (await page.$(".page")).screenshot({ path: process.env.SHOT });
await browser.close();
console.log(`${out}: ${(await PDFDocument.load(pdf)).getPageCount()} page(s).`);
