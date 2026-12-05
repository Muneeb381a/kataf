"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded bg-olive px-4 py-2 font-medium text-paper">
      Print
    </button>
  );
}
