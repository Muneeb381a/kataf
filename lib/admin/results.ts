// Pure certificate rules. No imports, so they can be tested on their own.

export type Work = {
  title: string;
  dueOn: string;
  totalMarks: number;
  isFinal: boolean;
  status: "submitted" | "checked" | "resubmit" | null;
  marks: number | null;
};

/** All assignments together. Work never sent counts as zero once its due date has passed. */
export function result(work: Work[], passing: number, today: string) {
  const total = work.reduce((n, w) => n + w.totalMarks, 0);
  const got = work.reduce((n, w) => n + (w.status === "checked" ? (w.marks ?? 0) : 0), 0);
  const waiting = work.filter((w) => w.status === "submitted" || w.status === "resubmit" || (w.status === null && w.dueOn >= today));
  const finals = work.filter((w) => w.isFinal);
  // Compared in whole numbers so 74.9% never rounds up to a pass.
  const finalPassed = finals.length > 0 && finals.every((w) => w.status === "checked" && (w.marks ?? 0) * 100 >= passing * w.totalMarks);
  return {
    total,
    got,
    percent: total ? Math.floor((got * 100) / total) : null,
    passed: total > 0 && got * 100 >= passing * total,
    waiting: waiting.length,
    finals: finals.length,
    finalPassed,
  };
}

export function eligibility(input: {
  result: ReturnType<typeof result>;
  attendance: number | null;
  feeBalance: number;
  dropped: boolean;
  minAttendance: number;
  passing: number;
}) {
  const { result: r, attendance, feeBalance, dropped, minAttendance, passing } = input;
  const checks = [
    { ok: attendance !== null && attendance >= minAttendance, text: `Attendance ${attendance === null ? "not recorded" : `${attendance}%`} (needs ${minAttendance}%)` },
    { ok: r.passed, text: `Marks ${r.percent === null ? "none yet" : `${r.percent}%`} (needs ${passing}%)` },
    { ok: r.finalPassed, text: r.finals ? "Final project passed" : "Final project not given yet" },
    { ok: r.waiting === 0, text: r.waiting ? `${r.waiting} assignment(s) still open or waiting for marks` : "No assignment left open" },
    { ok: feeBalance === 0, text: feeBalance ? "Fee not fully paid" : "Fee clear" },
    ...(dropped ? [{ ok: false, text: "Student has dropped" }] : []),
  ];
  return { checks, eligible: checks.every((c) => c.ok) };
}
