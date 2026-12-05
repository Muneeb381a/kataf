// Builds the printable two-page admission form.
//   npm run forms  ->  syllabus/Al-Kausar-Admission-Form.pdf
import puppeteer from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { syllabus, order } from "./syllabus-data.mjs";
import { site, siteUrl, whatsappDisplay } from "../lib/config.ts";
import { batches } from "../lib/schedule.ts";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
if (!chrome) throw new Error("Chrome or Edge not found");
const logo = "data:image/png;base64," + readFileSync("public/logo/alkausar.png").toString("base64");

const courses = order.map((s) => syllabus.find((c) => c.slug === s)).map((c) => ({ ...c, weeks: c.modules.reduce((n, x) => n + x.weeks, 0) }));

const css = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
:root { --g:#065a10; --g2:#1aa324; --r:#b00000; --ink:#16211a; --mute:#5d6b60; --line:#9db4a1; --soft:#eef7ef }
body { font-family: 'Outfit', 'Segoe UI', sans-serif; color: var(--ink); font-size: 9pt; line-height: 1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.page { width: 210mm; height: 297mm; padding: 10mm 12mm 12mm; position: relative; overflow: hidden; break-after: page; display: flex; flex-direction: column; background: #fff }
.page:last-child { break-after: auto }
.page > * { position: relative }
.stripe { position: absolute !important; left: 0; right: 0; height: 3.2mm; background: linear-gradient(90deg, var(--g) 0 70%, var(--r) 70% 100%) }
.stripe.top { top: 0 } .stripe.bot { bottom: 0; transform: scaleX(-1) }
.wm { position: absolute !important; left: 45mm; top: 95mm; width: 120mm; opacity: .045 }
.head { display: grid; grid-template-columns: 28mm 1fr 27mm; gap: 5mm; align-items: center; margin-top: 1mm }
.head > img { width: 28mm; height: 28mm }
.name { text-align: center }
.name h1 { font-size: 28pt; font-weight: 800; font-style: italic; color: var(--g); line-height: 1; letter-spacing: -.01em }
.name .pill { display: inline-block; margin-top: 1.4mm; background: var(--r); color: #fff; font-weight: 700; font-size: 12.5pt; padding: .6mm 7mm; border-radius: 10mm }
.name p { margin-top: 2mm; font-size: 8.6pt; color: var(--mute) }
.name p b { color: var(--ink); font-weight: 600 }
.photo { width: 27mm; height: 32mm; border: .4mm solid var(--g); border-radius: 1.5mm; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 7.4pt; color: var(--mute); background: var(--soft) }
.band { display: flex; align-items: center; justify-content: space-between; background: var(--g); color: #fff; border-radius: 1.5mm; padding: 1.8mm 4mm; margin-top: 3mm }
.band h2 { font-size: 14pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase }
.band .meta { display: flex; gap: 4mm; font-size: 8pt; align-items: center }
.band .meta span i { display: inline-block; width: 22mm; height: 5mm; background: #fff; border-radius: .8mm; margin-left: 1.4mm; vertical-align: middle }
.sec { display: flex; align-items: center; gap: 2.4mm; margin: 2.7mm 0 1.7mm }
.sec b { background: var(--r); color: #fff; width: 6.4mm; height: 6.4mm; border-radius: 1mm; display: flex; align-items: center; justify-content: center; font-size: 9pt; font-weight: 700 }
.sec h3 { font-size: 10.6pt; font-weight: 700; color: var(--g); text-transform: uppercase; letter-spacing: .07em; white-space: nowrap }
.sec:after { content: ''; flex: 1; height: .5mm; background: var(--g); opacity: .35 }
.sec small { font-size: 7.4pt; color: var(--mute); order: 3 }
.lbl { font-size: 7.8pt; font-weight: 600; color: var(--mute); margin-bottom: .7mm; text-transform: uppercase; letter-spacing: .04em }
.row { display: flex; gap: 5mm; margin-bottom: 1.6mm; align-items: flex-end }
.row > div { min-width: 0 }
.cells { display: flex; align-items: center }
.cells i { width: 5.9mm; height: 5.9mm; border: .3mm solid var(--line); border-left-width: 0; background: #fff; display: block }
.cells i:first-child, .cells em + i { border-left-width: .3mm }
.cells em { font-style: normal; padding: 0 1mm; color: var(--mute); font-weight: 600 }
.line { height: 5.9mm; border-bottom: .35mm solid var(--line); background: var(--soft) }
.opts { display: flex; flex-wrap: wrap; gap: 1.4mm 5mm; align-items: center; min-height: 5.9mm }
.box { display: inline-flex; align-items: center; gap: 1.5mm; white-space: nowrap }
.box:before { content: ''; width: 3.7mm; height: 3.7mm; border: .35mm solid var(--g); border-radius: .6mm; background: #fff; display: inline-block }
table { width: 100%; border-collapse: collapse; background: rgba(255,255,255,.7) }
th { background: var(--soft); color: var(--g); font-size: 7.8pt; text-transform: uppercase; letter-spacing: .05em; text-align: left; font-weight: 700 }
th, td { border: .3mm solid var(--line); padding: .6mm 2.4mm }
td { height: 5.5mm }
td.c { text-align: center; width: 9mm }
.tick { width: 3.7mm; height: 3.7mm; border: .35mm solid var(--g); border-radius: .6mm; display: inline-block; vertical-align: middle }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; align-items: start }
a { color: var(--g); font-weight: 600; text-decoration: none }
.foot { margin-top: auto; display: flex; justify-content: space-between; font-size: 7.6pt; color: var(--mute); padding-top: 2mm }
.mini { display: flex; align-items: center; justify-content: space-between; border-bottom: .6mm solid var(--g); padding: 1mm 0 2mm }
.mini div { display: flex; align-items: center; gap: 3mm }
.mini img { width: 14mm; height: 14mm }
.mini b { font-size: 14pt; font-style: italic; font-weight: 800; color: var(--g) }
.mini span { font-size: 8pt; color: var(--mute) }
ol { list-style: none; counter-reset: t }
ol li { counter-increment: t; display: grid; grid-template-columns: 6mm 1fr; padding: .85mm 0; border-bottom: .25mm dotted var(--line); font-size: 8.6pt }
ol li:before { content: counter(t) '.'; color: var(--r); font-weight: 700 }
.sig { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10mm; margin-top: 11mm }
.sig div { border-top: .4mm solid var(--ink); padding-top: 1mm; text-align: center; font-size: 8pt; font-weight: 600 }
.office { border: .6mm solid var(--r); border-radius: 1.5mm; margin-top: 4mm; background: #fff }
.office h4 { background: var(--r); color: #fff; font-size: 9pt; letter-spacing: .12em; text-transform: uppercase; padding: 1.2mm 3mm; text-align: center }
.office .in { padding: 2.4mm }
.office td:nth-child(odd) { background: var(--soft); font-weight: 600; font-size: 8pt; width: 28mm }
.slip { margin-top: 5mm; border-top: .4mm dashed var(--ink); padding-top: 3mm }
.slip:before { content: '✂  Cut here'; position: absolute; margin-top: -5.6mm; background: #fff; padding: 0 2mm; font-size: 7.6pt; color: var(--mute) }
`;

const sec = (n, title, note = "") => `<div class="sec"><b>${n}</b><h3>${title}</h3>${note ? `<small>${note}</small>` : ""}</div>`;
const cells = (...groups) => `<div class="cells">${groups.map((n) => "<i></i>".repeat(n)).join("<em>-</em>")}</div>`;
const field = (label, body, style = "flex:1") => `<div style="${style}"><p class="lbl">${label}</p>${body}</div>`;
const line = `<div class="line"></div>`;
const opts = (...list) => `<div class="opts">${list.map((t) => `<span class="box">${t}</span>`).join("")}</div>`;
const stripes = `<div class="stripe top"></div><div class="stripe bot"></div><img class="wm" src="${logo}" alt="">`;

const courseTable = (track, label) => `<table><tr><th class="c">✓</th><th>${label}</th><th style="width:17mm">Duration</th></tr>${courses
  .filter((c) => c.track === track)
  .map((c) => `<tr><td class="c"><span class="tick"></span></td><td>${esc(c.name)}</td><td>${c.weeks} weeks</td></tr>`)
  .join("")}</table>`;

const batchTable = (key, label) => `<table><tr><th class="c">✓</th><th>${label}</th><th>Time and days</th></tr>${batches[key].slots
  .map((s) => `<tr><td class="c"><span class="tick"></span></td><td>${esc(s.name)}</td><td style="font-size:7.4pt;white-space:nowrap">${esc(s.time.replaceAll(":00", ""))} · ${s.days.join("/")}</td></tr>`)
  .join("")}</table>`;

const page1 = `<section class="page">${stripes}
  <header class="head">
    <img src="${logo}" alt="">
    <div class="name"><h1>Al-Kausar</h1><span class="pill">Computer Institute</span>
      <p>WhatsApp <b>${esc(whatsappDisplay)}</b><br>${esc(site.email)}</p></div>
    <div class="photo">Paste recent<br>passport size<br>photograph</div>
  </header>
  <div class="band"><h2>Admission Form</h2><div class="meta"><span>Form No.<i></i></span><span>Date<i></i></span><span>Session<i></i></span></div></div>

  ${sec(1, "Student information", "Fill in CAPITAL letters, one letter per box")}
  <div class="row">${field("Full name", cells(31))}</div>
  <div class="row">${field("Father's / guardian's name", cells(31))}</div>
  <div class="row">${field("CNIC / B-Form number", cells(5, 7, 1), "")}${field("Date of birth (day - month - year)", cells(2, 2, 4), "")}</div>
  <div class="row">${field("Mobile number", cells(4, 7), "")}${field("WhatsApp number", cells(4, 7), "")}</div>
  <div class="row">${field("Gender", opts("Male", "Female"), "width:52mm")}${field("Email (optional)", line)}</div>
  <div class="row">${field("Present address", line)}${field("City", line, "width:44mm")}</div>

  ${sec(2, "Academic record")}
  <table><tr><th style="width:38mm">Qualification</th><th>Board / institute</th><th style="width:24mm">Year</th><th style="width:32mm">Marks / grade</th></tr>
    ${["Matric / O-Level", "Intermediate / A-Level", "Graduation or other"].map((q) => `<tr><td>${q}</td><td></td><td></td><td></td></tr>`).join("")}</table>

  ${sec(3, "Course applied for", "Tick one")}
  <div class="two">${courseTable("beginner", "Beginner courses")}<div>${courseTable("advanced", "Advanced courses")}<div style="margin-top:2.4mm">${opts("Not sure, please guide me")}</div></div></div>

  ${sec(4, "Batch and timing", "Separate batches for men and women")}
  <div class="two">${batchTable("men", "Men's batch")}${batchTable("women", "Women's batch")}</div>

  <div class="foot"><span>Page 1 of 2 · Please continue overleaf</span><span>Verify certificates: <a href="${siteUrl}/verify">${esc(site.domain)}/verify</a></span></div>
</section>`;

const page2 = `<section class="page">${stripes}
  <div class="mini"><div><img src="${logo}" alt=""><div style="display:block"><b>Al-Kausar</b><br><span>Computer Institute · Admission Form</span></div></div><span>Page 2 of 2</span></div>

  ${sec(5, "About you")}
  <div class="row">${field("Computer experience", opts("None", "Basic", "Good"))}${field("Currently", opts("Student", "Job", "Business", "At home", "Other"), "flex:1.6")}</div>
  <div class="row">${field("Goal after the course", opts("A job", "Freelancing", "Own business", "New skills"))}</div>
  <div class="row">${field("How did you hear about us?", opts("Facebook", "Instagram", "WhatsApp", "Friend / family", "Banner / flyer", "Website", "Walk-in"))}</div>
  <div class="row">${field("Emergency contact name", line)}${field("Relation", line, "width:36mm")}${field("Phone number", cells(4, 7), "")}</div>

  ${sec(6, "Documents attached")}
  ${opts("2 passport size photographs", "Copy of CNIC / B-Form", "Copy of father's / guardian's CNIC", "Copy of last certificate")}

  ${sec(7, "Declaration and rules")}
  <ol>
    <li><span>I declare that the information given in this form is true and correct. Admission may be cancelled if it is found to be false.</span></li>
    <li><span>I will attend classes regularly and on time, and complete the practical work and projects given to me.</span></li>
    <li><span>I will take care of the institute's computers and property, and behave respectfully with staff and students.</span></li>
    <li><span>The certificate is awarded after I complete every module and the final project. It carries a unique ID that can be verified at <a href="${siteUrl}/verify">${esc(site.domain)}/verify</a>.</span></li>
    <li><span>An internship follows the course. Its dates, hours and terms are explained to me at admission.</span></li>
    <li><span>I have received the fee, instalment and refund terms in writing and read them before paying.</span></li>
  </ol>
  <div class="sig"><div>Student's signature</div><div>Father's / guardian's signature</div><div>Principal / admission officer</div></div>

  <div class="office"><h4>For office use only</h4><div class="in"><table>
    <tr><td>Roll no.</td><td></td><td>Course</td><td></td></tr>
    <tr><td>Batch and time</td><td></td><td>Start date</td><td></td></tr>
    <tr><td>Total fee</td><td></td><td>Discount</td><td></td></tr>
    <tr><td>Paid</td><td></td><td>Balance</td><td></td></tr>
    <tr><td>Receipt no.</td><td></td><td>Next due date</td><td></td></tr>
  </table></div></div>

  <div class="slip">
    <div class="mini" style="border-bottom-width:.4mm"><div><img src="${logo}" alt=""><div style="display:block"><b>Al-Kausar</b><br><span>Student's admission slip · keep this</span></div></div><span>${esc(whatsappDisplay)}</span></div>
    <div class="row" style="margin-top:2.4mm">${field("Student name", line)}${field("Roll no.", line, "width:30mm")}${field("Form no.", line, "width:30mm")}</div>
    <div class="row" style="margin-bottom:0">${field("Course", line)}${field("Batch and time", line)}${field("Fee paid", line, "width:30mm")}${field("Signature / stamp", line, "width:38mm")}</div>
  </div>
</section>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Al-Kausar Computer Institute - Admission Form</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Outfit:ital,wght@0,800;1,800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>${page1}${page2}</body></html>`;

const tmp = "syllabus/_tmp";
mkdirSync(tmp, { recursive: true });
writeFileSync(`${tmp}/admission.html`, html);
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new" });
const pg = await browser.newPage();
await pg.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.4 });
await pg.goto("file:///" + process.cwd().split("\\").join("/") + `/${tmp}/admission.html`, { waitUntil: "networkidle0" });
await pg.evaluate(() => document.fonts.ready);
const bad = await pg.$$eval(".page", (els) => els.map((e, i) => (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 ? i + 1 : 0)).filter(Boolean));
if (bad.length) console.warn(`WARNING: page(s) ${bad.join(", ")} overflow the A4 page.`);
const pdf = await pg.pdf({ width: "210mm", height: "297mm", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
writeFileSync("syllabus/Al-Kausar-Admission-Form.pdf", pdf);
if (process.env.KEEP_TMP) {
  const pages = await pg.$$(".page");
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: `${tmp}/form${i + 1}.png` });
}
await browser.close();
console.log(`Admission form: ${(await PDFDocument.load(pdf)).getPageCount()} pages.`);
if (!process.env.KEEP_TMP) rmSync(tmp, { recursive: true, force: true });
