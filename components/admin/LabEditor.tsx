"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buildDoc, sameRows, trackLook, trackNames, type Check, type Track } from "@/lib/labs";

type Outcome = { checks: { label: string; ok: boolean }[]; logs: string[]; errors: string[]; table?: { fields: string[]; rows: unknown[][] }; note?: string };

const show = (v: unknown) => (v === null ? "NULL" : typeof v === "object" ? JSON.stringify(v) : String(v));

/** The coding screen: write code, press Run, see the result and which checks pass. Everything runs in the student's own browser. */
export function LabEditor({
  exerciseId,
  track,
  starter,
  saved,
  alreadyPassed,
  page,
  checks,
  sql,
  hint,
  next,
  back,
  save,
}: {
  exerciseId: number;
  track: Track;
  starter: string;
  saved: string | null;
  alreadyPassed: boolean;
  page: string;
  checks: Check[];
  sql: { setup: string; solution: string; verify: string };
  hint: string;
  next: { href: string; title: string } | null;
  back: string;
  save: (exerciseId: number, code: string, passed: boolean) => Promise<void>;
}) {
  const look = trackLook[track];
  const [code, setCode] = useState(saved ?? starter);
  const [doc, setDoc] = useState<string | null>(() => (track === "html" || track === "css" ? buildDoc(track, saved ?? starter, page, checks) : null));
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [passed, setPassed] = useState(alreadyPassed);
  const [hintOpen, setHintOpen] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const sqlDb = useRef<import("@electric-sql/pglite").PGlite | null>(null);
  const latest = useRef(code);
  // True only when the student pressed Run: typing alone updates the preview but is never saved or counted as solved.
  const manual = useRef(false);
  useEffect(() => {
    latest.current = code;
  });

  function finish(ok: boolean) {
    setBusy(false);
    if (ok) setPassed(true);
    void save(exerciseId, latest.current, ok).catch(() => undefined);
  }

  // HTML, CSS and JavaScript: the preview frame reports each check back to us.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || !e.data?.lab) return;
      const results: boolean[] = e.data.results;
      const done = checks.map((c, i) => ({ label: c.label, ok: Boolean(results[i]) }));
      setOutcome({ checks: done, logs: e.data.logs ?? [], errors: e.data.errors ?? [] });
      if (manual.current) {
        manual.current = false;
        finish(done.length > 0 && done.every((c) => c.ok));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  // HTML and CSS redraw as the student types.
  const live = track === "html" || track === "css";
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => setDoc(buildDoc(track, code, page, checks)), 400);
    return () => clearTimeout(t);
  }, [code, live, track, page, checks]);

  async function runSql() {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = (sqlDb.current ??= new PGlite());
    const start = async () => {
      await db.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
      if (sql.setup.trim()) await db.exec(sql.setup);
    };
    const resultOf = async (query: string) => {
      const all = await db.exec(query, { rowMode: "array" });
      const last = sql.verify.trim() ? await db.query(sql.verify, [], { rowMode: "array" }) : all[all.length - 1];
      return { fields: (last?.fields ?? []).map((f) => f.name), rows: (last?.rows ?? []) as unknown[][] };
    };
    const label = "Your query gives the expected rows";
    try {
      await start();
      const mine = await resultOf(code);
      await start();
      const want = await resultOf(sql.solution);
      const ok = sameRows(mine.rows, want.rows, /order\s+by/i.test(sql.solution));
      setOutcome({ checks: [{ label, ok }], logs: [], errors: [], table: mine, note: ok ? undefined : `Expected ${want.rows.length} row${want.rows.length === 1 ? "" : "s"}, your query gave ${mine.rows.length}.` });
      finish(ok);
    } catch (e) {
      setOutcome({ checks: [{ label, ok: false }], logs: [], errors: [e instanceof Error ? e.message : String(e)] });
      setBusy(false);
    }
  }

  function run() {
    setBusy(true);
    setOutcome(null);
    if (track === "sql") void runSql();
    else {
      manual.current = true;
      // The changing comment makes the frame reload even when the code is the same as the live preview.
      setDoc(`${buildDoc(track, code, page, checks)}<!--${Date.now()}-->`);
    }
  }

  const total = outcome?.checks.length ?? checks.length;
  const ok = outcome?.checks.filter((c) => c.ok).length ?? 0;
  const solvedNow = outcome ? ok === total && total > 0 : false;
  const lines = Math.max(code.split("\n").length, 14);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {/* Left: the editor */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#0d1a13] bg-[#14201a] shadow-[0_18px_40px_-24px_rgba(6,40,16,0.7)]">
        <div className="flex items-center gap-3 border-b border-white/10 bg-[#0f1a14] px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="rounded-md px-2 py-0.5 font-mono text-[12.5px] text-white" style={{ background: `${look.color}55` }}>
            {look.file}
          </span>
          <span className="flex-1" />
          {hint && (
            <button type="button" onClick={() => setHintOpen((v) => !v)} aria-expanded={hintOpen} className="rounded-md border border-white/20 px-2.5 py-1 text-[12.5px] font-medium text-white/85 hover:bg-white/10">
              💡 Hint
            </button>
          )}
          <button type="button" onClick={() => setCode(starter)} className="rounded-md border border-white/20 px-2.5 py-1 text-[12.5px] font-medium text-white/85 hover:bg-white/10">
            Start again
          </button>
        </div>
        {hintOpen && hint && <p className="border-b border-white/10 bg-[#1d2c22] px-4 py-3 text-[14px] leading-relaxed text-[#ffe9a8]">💡 {hint}</p>}
        <div className="flex h-[400px] font-mono text-[14px] leading-6">
          <div ref={gutter} aria-hidden="true" className="select-none overflow-hidden bg-[#101b15] py-4 pl-3 pr-3 text-right text-[#5d7a68]">
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onScroll={(e) => {
              if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
            }}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault();
                const t = e.currentTarget;
                const { selectionStart: a, selectionEnd: b } = t;
                setCode(code.slice(0, a) + "  " + code.slice(b));
                requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = a + 2));
              } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
            }}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label="Code editor"
            className="min-w-0 flex-1 resize-none overflow-auto whitespace-pre bg-transparent py-4 pl-2 pr-4 text-[#e8f0e9] caret-[#7ee08a] outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-[#0f1a14] px-4 py-3">
          <button type="button" onClick={run} disabled={busy} className="rounded-lg bg-[#2fae4a] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#35c154] disabled:opacity-60">
            {busy ? "Running…" : "▶ Run and check"}
          </button>
          <span className="text-[12.5px] text-white/55">Ctrl + Enter</span>
          <span className="flex-1" />
          {passed && <span className="rounded-full bg-[#2fae4a]/20 px-3 py-1 text-[13px] font-semibold text-[#8be39b]">✓ Solved</span>}
        </div>
      </section>

      {/* Right: what the code does */}
      <section className="min-w-0 space-y-4">
        {track === "sql" ? (
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_28px_-20px_rgba(6,90,16,0.35)]">
            <div className="flex items-center justify-between border-b border-line bg-[#f7f9f6] px-4 py-2.5">
              <p className="text-[13px] font-semibold text-muted">Result</p>
              {outcome?.table && <p className="text-[12.5px] text-muted">{outcome.table.rows.length} row{outcome.table.rows.length === 1 ? "" : "s"}</p>}
            </div>
            <div className="min-h-[200px] max-h-[330px] overflow-auto p-1">
              {outcome?.table ? (
                outcome.table.fields.length ? (
                  <table className="w-full text-left text-[13.5px]">
                    <thead className="sticky top-0 bg-white">
                      <tr>{outcome.table.fields.map((f) => <th key={f} className="border-b border-line px-3 py-2 font-semibold" style={{ color: look.color }}>{f}</th>)}</tr>
                    </thead>
                    <tbody>
                      {outcome.table.rows.map((r, i) => (
                        <tr key={i} className="odd:bg-[#fafbf9]">{r.map((v, j) => <td key={j} className="border-b border-line/50 px-3 py-1.5 font-mono">{show(v)}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="p-4 text-[14px] text-muted">The query ran but returned no table.</p>
                )
              ) : (
                <p className="p-6 text-[14px] text-muted">Press “Run and check” and the rows will appear here.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_28px_-20px_rgba(6,90,16,0.35)]">
            <div className="flex items-center gap-3 border-b border-line bg-[#f2f5f1] px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden="true">
                <i className="h-2.5 w-2.5 rounded-full bg-[#d6dcd4]" />
                <i className="h-2.5 w-2.5 rounded-full bg-[#d6dcd4]" />
                <i className="h-2.5 w-2.5 rounded-full bg-[#d6dcd4]" />
              </span>
              <span className="flex-1 truncate rounded-full bg-white px-3 py-1 text-[12.5px] text-muted">preview{live ? " · updates as you type" : ""}</span>
            </div>
            {doc === null ? (
              <p className="grid h-[330px] place-items-center p-6 text-center text-[14px] text-muted">Press “Run and check” to see your page here.</p>
            ) : (
              <iframe ref={frame} title="Preview" sandbox="allow-scripts" srcDoc={doc} className="h-[330px] w-full bg-white" />
            )}
          </div>
        )}

        <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_28px_-20px_rgba(6,90,16,0.35)]">
          <div className="mb-2 flex items-center justify-between text-[13px] font-semibold">
            <span className="text-muted">{trackNames[track]} checks</span>
            <span className={solvedNow ? "text-olive" : "text-muted"}>{outcome ? `${ok} of ${total} passed` : `${total} to pass`}</span>
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-[#e8eee7]">
            <div className="h-full rounded-full transition-all" style={{ width: `${total ? (ok / total) * 100 : 0}%`, background: solvedNow ? "#2fae4a" : look.color }} />
          </div>
          <ul className="space-y-2 text-[14.5px]">
            {(outcome?.checks ?? checks.map((c) => ({ label: c.label, ok: null as boolean | null }))).map((c) => (
              <li key={c.label} className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${c.ok === null ? "border border-line text-transparent" : c.ok ? "bg-olive text-white" : "bg-brand-red text-white"}`}
                  aria-hidden="true"
                >
                  {c.ok === null ? "·" : c.ok ? "✓" : "✗"}
                </span>
                <span>
                  {c.label}
                  {c.ok !== null && <span className="sr-only">{c.ok ? " passed" : " failed"}</span>}
                </span>
              </li>
            ))}
          </ul>
          {outcome?.note && <p className="mt-3 text-[13px] text-muted">{outcome.note}</p>}
          {outcome && outcome.errors.length > 0 && <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-[#fdecea] p-2.5 font-mono text-[12.5px] text-brand-red">{outcome.errors.join("\n")}</pre>}
          {outcome && outcome.logs.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-muted">Console</p>
              <pre className="whitespace-pre-wrap rounded-lg bg-[#14201a] p-2.5 font-mono text-[12.5px] text-[#e8f0e9]">{outcome.logs.join("\n")}</pre>
            </div>
          )}
        </div>

        {(solvedNow || passed) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-olive/30 bg-[#e8f5ea] p-4">
            <p className="font-serif text-[18px] text-olive-deep">🎉 {solvedNow ? "Well done, solved!" : "You solved this one."}</p>
            {next ? (
              <Link href={next.href} className="rounded-lg bg-olive px-4 py-2 text-[14.5px] font-semibold text-white">
                Next: {next.title} →
              </Link>
            ) : (
              <Link href={back} className="rounded-lg bg-olive px-4 py-2 text-[14.5px] font-semibold text-white">
                Back to all labs
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
