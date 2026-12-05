"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/admin/util";

/** Runs a server action without clearing what was typed when validation fails. */
export function ActionForm({
  action,
  children,
  submit,
  className = "",
  resetOnOk = false,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit: string;
  className?: string;
  resetOnOk?: boolean;
}) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);

  return (
    <form
      ref={ref}
      method="post"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      <div className="col-span-full flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded bg-olive px-4 py-2 text-[15px] font-medium text-paper disabled:opacity-60">
          {pending ? "Saving…" : submit}
        </button>
        <p role="status" className={`text-[14px] ${state.error ? "text-brand-red" : "text-olive"}`}>
          {state.error ?? state.ok}
        </p>
      </div>
    </form>
  );
}
