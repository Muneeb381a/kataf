// Shared by the server (forms) and the browser (editor). No imports, so it can be tested alone.

export const trackNames = { html: "HTML", css: "CSS", js: "JavaScript", sql: "PostgreSQL" } as const;
export type Track = keyof typeof trackNames;

export const levels = ["easy", "medium", "hard"] as const;
export const levelNames = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;
export type Level = (typeof levels)[number];

/** Each subject has its own colour and file name so the screens are easy to tell apart. */
export const trackLook = {
  html: { color: "#c2410c", soft: "#fdf0e8", file: "index.html", tag: "</>" },
  css: { color: "#1d4ed8", soft: "#e8eefc", file: "style.css", tag: "{ }" },
  js: { color: "#a16207", soft: "#fbf2dc", file: "script.js", tag: "JS" },
  sql: { color: "#0f766e", soft: "#e2f3f1", file: "query.sql", tag: "SQL" },
} as const;

export type Check = { label: string; test: string };

/** "Label :: expression" per line, as typed in the form. */
export function parseChecks(text: string): Check[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf("::");
      return at < 0 ? { label: line, test: line } : { label: line.slice(0, at).trim(), test: line.slice(at + 2).trim() };
    })
    .filter((c) => c.label && c.test);
}

export const checksText = (checks: Check[]) => checks.map((c) => `${c.label} :: ${c.test}`).join("\n");

const safeScript = (code: string) => code.replace(/<\/script/gi, "<\\/script");

/**
 * The page shown in the preview frame. After the student's code has run, each check is evaluated
 * and the result is sent to the editor. The frame has no access to this site (sandbox without
 * allow-same-origin), so the student's code can only affect its own preview.
 */
export function buildDoc(track: Track, code: string, page: string, checks: Check[]) {
  // Put first so it sees the student's errors and console output.
  const capture = `<script>
window.__logs=[];window.__errors=[];
addEventListener("error",function(e){window.__errors.push(String(e.message))});
(function(){var log=console.log;console.log=function(){window.__logs.push([].slice.call(arguments).map(function(a){try{return typeof a==="string"?a:JSON.stringify(a)}catch(_){return String(a)}}).join(" "));log.apply(console,arguments)}})();
</script>`;
  // Put last, once the student's page has loaded.
  const run = `<script>
(function(){
  var checks=${safeScript(JSON.stringify(checks.map((c) => c.test)))};
  function go(){setTimeout(function(){
    var results=checks.map(function(t){try{return !!(0,eval)(t)}catch(e){return false}});
    parent.postMessage({lab:true,results:results,logs:window.__logs||[],errors:window.__errors||[]},"*");
  },60)}
  if(document.readyState==="complete")go();else addEventListener("load",go);
})();
</script>`;
  if (track === "html") return `${code}${capture}${run}`;
  if (track === "css") return `${capture}<style>${code.replace(/<\/style/gi, "")}</style>${page}${run}`;
  return `${capture}${page}<script>${safeScript(code)}</script>${run}`;
}

/** Rows of a query as comparable text. Unordered unless the solution orders them. */
export function sameRows(a: unknown[][], b: unknown[][], ordered: boolean) {
  const key = (rows: unknown[][]) => rows.map((r) => JSON.stringify(r, (_, v) => (typeof v === "bigint" ? v.toString() : v)));
  const x = key(a);
  const y = key(b);
  if (x.length !== y.length) return false;
  return ordered ? x.every((v, i) => v === y[i]) : x.slice().sort().join("\n") === y.slice().sort().join("\n");
}
