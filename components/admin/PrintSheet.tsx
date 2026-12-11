"use client";

/** Screen-only toolbar for printable pages. */
export function PrintBar() {
  return (
    <div className="no-print flex justify-center gap-4 py-3">
      <button onClick={() => window.print()} className="rounded bg-olive px-4 py-2 font-medium text-paper">Print / Save as PDF</button>
      <button onClick={() => history.back()} className="link-quiet">Back</button>
    </div>
  );
}
