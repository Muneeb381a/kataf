"use client";

import { useEffect, useRef, useState } from "react";
import { buildDoc, sameRows, trackNames, type Check, type Track } from "@/lib/labs";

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
  save: (exerciseId: number, code: string, passed: boolean) => Promise<void>;
}) {
  const [code, setCode] = useState(saved ?? starter);
  const [doc, setDoc] = useState<string | null>(() => (track === "html" || track === "css" ? buildDoc(track, saved ?? starter, page, checks) : null));
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [passed, setPassed] = useState(alreadyPassed);
  const frame = useRef<HTMLIFrameElement>(null);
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

  const total = outcome?.checks.length ?? 0;
  const ok = outcome?.checks.filter((c) => c.ok).length ?? 0;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-muted">Your {trackNames[track]} code</p>
          <button type="button" onClick={() => setCode(starter)} className="text-[13px] font-medium text-muted underline underline-offset-2 hover:text-brand-red">
            Start again
          </button>
        </div>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab") {
              e.preventDefault();
              const t = e.currentTarget;
              const { selectionStart: a, selectionEnd: b } = t;
              setCode(code.slice(0, a) + "  " + code.slice(b));
              requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = a + 2));
            } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Code editor"
          className="h-[360px] w-full resize-y rounded-xl border border-line bg-[#14201a] p-4 font-mono text-[14px] leading-6 text-[#e8f0e9] outline-none focus:border-olive"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={run} disabled={busy} className="rounded-lg bg-olive px-5 py-2.5 text-[15px] font-semibold text-white disabled:opacity-60">
            {busy ? "Running…" : "▶ Run and check"}
          </button>
          <span className="text-[12.5px] text-muted">Ctrl + Enter</span>
          {passed && <span className="rounded-full bg-[#e6f4e8] px-3 py-1 text-[13px] font-semibold text-olive">✓ Solved</span>}
        </div>
      </section>

      <section className="min-w-0 space-y-3">
        {track === "sql" ? (
          <div className="rounded-xl border border-line bg-white p-3">
            <p className="mb-2 text-[13px] font-semibold text-muted">Result</p>
            {outcome?.table ? (
              outcome.table.fields.length ? (
                <div className="max-h-[260px] overflow-auto">
                  <table className="w-full text-left text-[13.5px]">
                    <thead>
                      <tr>{outcome.table.fields.map((f) => <th key={f} className="border-b border-line px-2 py-1 font-semibold">{f}</th>)}</tr>
                    </thead>
                    <tbody>
                      {outcome.table.rows.map((r, i) => (
                        <tr key={i}>{r.map((v, j) => <td key={j} className="border-b border-line/60 px-2 py-1 font-mono">{show(v)}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-[14px] text-muted">The query ran but returned no table.</p>
              )
            ) : (
              <p className="text-[14px] text-muted">Press “Run and check” to see rows here.</p>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-white">
            <p className="border-b border-line px-3 py-2 text-[13px] font-semibold text-muted">Preview{live && <span className="ml-2 font-normal">updates as you type</span>}</p>
            {doc === null ? (
              <p className="p-6 text-[14px] text-muted">Press “Run and check” to see your page here.</p>
            ) : (
              <iframe ref={frame} title="Preview" sandbox="allow-scripts" srcDoc={doc} className="h-[360px] w-full bg-white" />
            )}
          </div>
        )}

        {outcome && (
          <div className="rounded-xl border border-line bg-white p-3">
            <p className="mb-2 flex justify-between text-[13px] font-semibold">
              <span className="text-muted">Checks</span>
              <span className={ok === total && total > 0 ? "text-olive" : "text-brand-red"}>{ok} of {total} passed</span>
            </p>
            <ul className="space-y-1.5 text-[14.5px]">
              {outcome.checks.map((c) => (
                <li key={c.label} className="flex gap-2">
                  <span className={c.ok ? "text-olive" : "text-brand-red"} aria-hidden="true">{c.ok ? "✓" : "✗"}</span>
                  <span>{c.label}<span className="sr-only">{c.ok ? " passed" : " failed"}</span></span>
                </li>
              ))}
            </ul>
            {outcome.note && <p className="mt-2 text-[13px] text-muted">{outcome.note}</p>}
            {outcome.errors.length > 0 && <pre className="mt-2 whitespace-pre-wrap rounded bg-[#fdecea] p-2 font-mono text-[12.5px] text-brand-red">{outcome.errors.join("\n")}</pre>}
            {outcome.logs.length > 0 && <pre className="mt-2 whitespace-pre-wrap rounded bg-paper p-2 font-mono text-[12.5px]">{outcome.logs.join("\n")}</pre>}
            {ok === total && total > 0 && <p className="mt-2 text-[14px] font-semibold text-olive">Well done, this exercise is solved.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
