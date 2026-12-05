import type { schema } from "@/lib/db";
import { Input, Select, inputCls } from "./ui";

export function AssignmentFields({ v }: { v?: typeof schema.assignments.$inferSelect }) {
  return (
    <>
      <Input label="Title" name="title" required defaultValue={v?.title} />
      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-muted">Instructions and how it will be marked</span>
        <textarea name="instructions" rows={4} className={inputCls} defaultValue={v?.instructions ?? ""} />
      </label>
      <Input label="Task file link (optional)" name="link" type="url" defaultValue={v?.link ?? ""} />
      <Input label="Due date" name="dueOn" type="date" required defaultValue={v?.dueOn} />
      <Input label="Total marks" name="totalMarks" type="number" min={1} max={1000} required defaultValue={v?.totalMarks ?? 100} />
      <Select label="Final project?" name="isFinal" defaultValue={v?.isFinal ? "yes" : "no"} options={[["no", "No"], ["yes", "Yes"]]} />
    </>
  );
}
