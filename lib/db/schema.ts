import { boolean, date, index, integer, jsonb, pgTable, serial, text, timestamp, unique, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Every record carries institute_id so the system can later serve other institutes.
 * Today there is exactly one, with id 1.
 */
const instituteId = () => integer("institute_id").notNull().default(1);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  businessType: text("business_type"),
  interestedIn: text("interested_in").notNull(),
  message: text("message").notNull(),
  budget: text("budget"),
  sourcePage: text("source_page"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const applications = pgTable("applications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  city: text("city"),
  course: text("course").notNull(),
  background: text("background"),
  batch: text("batch"),
  slot: text("slot"),
  message: text("message"),
  sourcePage: text("source_page"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  instituteId: instituteId(),
  status: text("status").notNull().default("new"),
  followUpOn: date("follow_up_on"),
  notes: text("notes"),
  studentId: integer("student_id"),
});

export const certificates = pgTable("certificates", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  studentName: text("student_name").notNull(),
  course: text("course").notNull(),
  issuedOn: date("issued_on").notNull().defaultNow(),
  revoked: boolean("revoked").notNull().default(false),
  instituteId: instituteId(),
  /** Null for certificates issued from the command line before the portal existed. */
  enrollmentId: integer("enrollment_id"),
  issuedBy: integer("issued_by"),
  /** Set when an admin issued it although a rule was not met. */
  overrideReason: text("override_reason"),
  revokedReason: text("revoked_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [uniqueIndex("one_live_certificate").on(t.enrollmentId).where(sql`revoked = false`)]);

export const institutes = pgTable("institutes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  rollPrefix: text("roll_prefix").notNull().default("AK"),
  minAttendance: integer("min_attendance").notNull().default(75),
  passingMarks: integer("passing_marks").notNull().default(75),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "office", "teacher"] }).notNull().default("office"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    track: text("track").notNull(),
    weeks: integer("weeks"),
    defaultFee: integer("default_fee"),
    active: boolean("active").notNull().default(true),
  },
  (t) => [unique().on(t.instituteId, t.slug)],
);

export const batches = pgTable("batches", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  courseId: integer("course_id").notNull().references(() => courses.id),
  name: text("name").notNull(),
  gender: text("gender", { enum: ["men", "women"] }).notNull(),
  days: text("days").notNull(),
  time: text("time").notNull(),
  teacher: text("teacher"),
  /** The login that may mark this batch. `teacher` is the printed name. */
  teacherId: integer("teacher_id").references(() => users.id),
  room: text("room"),
  seats: integer("seats").notNull().default(20),
  startsOn: date("starts_on"),
  status: text("status", { enum: ["upcoming", "running", "finished"] }).notNull().default("upcoming"),
  createdAt: createdAt(),
});

export const students = pgTable(
  "students",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    rollNo: text("roll_no").notNull(),
    name: text("name").notNull(),
    fatherName: text("father_name").notNull(),
    cnic: text("cnic"),
    dob: date("dob"),
    gender: text("gender", { enum: ["male", "female"] }).notNull(),
    phone: text("phone").notNull(),
    whatsapp: text("whatsapp"),
    email: text("email"),
    address: text("address"),
    city: text("city"),
    qualification: text("qualification"),
    emergencyName: text("emergency_name"),
    emergencyPhone: text("emergency_phone"),
    notes: text("notes"),
    /** Matric, intermediate and the like, as written on the admission form: [{ level, board, year, marks }]. */
    academic: jsonb("academic"),
    experience: text("experience"),
    occupation: text("occupation"),
    goal: text("goal"),
    heardFrom: text("heard_from"),
    /** Which papers came with the form, for example ["photos", "cnic"]. */
    documents: jsonb("documents"),
    status: text("status", { enum: ["active", "frozen", "completed", "dropped"] }).notNull().default("active"),
    createdAt: createdAt(),
  },
  // The email is the student's login, so two students cannot share one.
  (t) => [unique().on(t.instituteId, t.rollNo), uniqueIndex("students_email_unique").on(sql`lower(${t.email})`)],
);

/** One student on one course. The fee is agreed per student, so it lives here and not only on the course. */
export const enrollments = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  studentId: integer("student_id").notNull().references(() => students.id),
  courseId: integer("course_id").notNull().references(() => courses.id),
  batchId: integer("batch_id").references(() => batches.id),
  admittedOn: date("admitted_on").notNull(),
  admissionFee: integer("admission_fee").notNull().default(0),
  courseFee: integer("course_fee").notNull().default(0),
  discount: integer("discount").notNull().default(0),
  discountReason: text("discount_reason"),
  installments: integer("installments").notNull().default(1),
  feeSetBy: integer("fee_set_by").references(() => users.id),
  createdAt: createdAt(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: integer("entity_id"),
  details: jsonb("details"),
  createdAt: createdAt(),
});

/** What a student owes, line by line. `manual` lines were added by hand and survive a fee change. */
export const charges = pgTable(
  "charges",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    enrollmentId: integer("enrollment_id").notNull().references(() => enrollments.id),
    kind: text("kind", { enum: ["admission", "course", "certificate", "other"] }).notNull(),
    label: text("label").notNull(),
    amount: integer("amount").notNull(),
    dueOn: date("due_on").notNull(),
    manual: boolean("manual").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.enrollmentId)],
);

/** Money received. Never deleted or edited: a wrong receipt is cancelled, with who and why. */
export const receipts = pgTable(
  "receipts",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    number: integer("number").notNull(),
    enrollmentId: integer("enrollment_id").notNull().references(() => enrollments.id),
    amount: integer("amount").notNull(),
    method: text("method").notNull(),
    txnRef: text("txn_ref"),
    paidOn: date("paid_on").notNull(),
    remarks: text("remarks"),
    /** Balance and next due date as they stood when printed, so a reprint matches the original. */
    balanceAfter: integer("balance_after").notNull(),
    nextDueOn: date("next_due_on"),
    receivedBy: integer("received_by").notNull().references(() => users.id),
    createdAt: createdAt(),
    cancelRequestedBy: integer("cancel_requested_by").references(() => users.id),
    cancelReason: text("cancel_reason"),
    cancelledBy: integer("cancelled_by").references(() => users.id),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [unique().on(t.instituteId, t.number), index().on(t.enrollmentId), index().on(t.instituteId, t.paidOn)],
);

/** The counted cash at the end of a day. A later count for the same day is a new row. */
export const dayClosings = pgTable("day_closings", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  day: date("day").notNull(),
  expectedCash: integer("expected_cash").notNull(),
  countedCash: integer("counted_cash").notNull(),
  note: text("note"),
  closedBy: integer("closed_by").notNull().references(() => users.id),
  createdAt: createdAt(),
});

/** One class that was held. Attendance hangs off it. */
export const classSessions = pgTable(
  "class_sessions",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    batchId: integer("batch_id").notNull().references(() => batches.id),
    heldOn: date("held_on").notNull(),
    topic: text("topic"),
    markedBy: integer("marked_by").notNull().references(() => users.id),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.batchId, t.heldOn)],
);

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id").notNull().references(() => classSessions.id, { onDelete: "cascade" }),
    enrollmentId: integer("enrollment_id").notNull().references(() => enrollments.id),
    status: text("status", { enum: ["present", "absent", "late", "leave"] }).notNull(),
  },
  (t) => [unique().on(t.sessionId, t.enrollmentId), index().on(t.enrollmentId)],
);

/** Where a batch is in its syllabus, plus the notes link shared for that module. */
export const batchModules = pgTable(
  "batch_modules",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    batchId: integer("batch_id").notNull().references(() => batches.id),
    name: text("name").notNull(),
    startedOn: date("started_on"),
    doneOn: date("done_on"),
    link: text("link"),
    updatedBy: integer("updated_by").notNull().references(() => users.id),
  },
  (t) => [unique().on(t.batchId, t.name)],
);

/** Portal logins for students are kept apart from staff `users`, so one can never turn into the other. */
export const studentAccounts = pgTable("student_accounts", {
  studentId: integer("student_id").primaryKey().references(() => students.id, { onDelete: "cascade" }),
  passwordHash: text("password_hash").notNull(),
  mustChange: boolean("must_change").notNull().default(true),
  active: boolean("active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentSessions = pgTable("student_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const assignments = pgTable(
  "assignments",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    batchId: integer("batch_id").notNull().references(() => batches.id),
    title: text("title").notNull(),
    instructions: text("instructions"),
    link: text("link"),
    dueOn: date("due_on").notNull(),
    totalMarks: integer("total_marks").notNull(),
    isFinal: boolean("is_final").notNull().default(false),
    createdBy: integer("created_by").notNull().references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.batchId)],
);

export const submissions = pgTable(
  "submissions",
  {
    id: serial("id").primaryKey(),
    assignmentId: integer("assignment_id").notNull().references(() => assignments.id),
    enrollmentId: integer("enrollment_id").notNull().references(() => enrollments.id),
    link: text("link"),
    note: text("note"),
    /** Null when the teacher marked work that was shown in class. */
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    late: boolean("late").notNull().default(false),
    status: text("status", { enum: ["submitted", "checked", "resubmit"] }).notNull(),
    marks: integer("marks"),
    feedback: text("feedback"),
    checkedBy: integer("checked_by").references(() => users.id),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
  },
  (t) => [unique().on(t.assignmentId, t.enrollmentId), index().on(t.enrollmentId)],
);

export const internships = pgTable("internships", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  enrollmentId: integer("enrollment_id").notNull().unique().references(() => enrollments.id),
  role: text("role").notNull(),
  mentor: text("mentor").notNull(),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on"),
  status: text("status", { enum: ["running", "completed", "stopped"] }).notNull().default("running"),
  createdBy: integer("created_by").notNull().references(() => users.id),
});

/** Tasks given to an intern and the mentor's feedback. */
export const internshipNotes = pgTable("internship_notes", {
  id: serial("id").primaryKey(),
  internshipId: integer("internship_id").notNull().references(() => internships.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["task", "feedback"] }).notNull(),
  text: text("text").notNull(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: createdAt(),
});

/** People on the payroll. Not every one of them has a login. */
export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  instituteId: instituteId(),
  name: text("name").notNull(),
  job: text("job").notNull(),
  phone: text("phone"),
  monthlySalary: integer("monthly_salary").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

/** Money paid out, salaries included. Like receipts: never deleted, only cancelled with who and why. */
export const expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    spentOn: date("spent_on").notNull(),
    category: text("category").notNull(),
    payee: text("payee").notNull(),
    amount: integer("amount").notNull(),
    method: text("method").notNull(),
    note: text("note"),
    /** Set together, only on salary payments. */
    staffId: integer("staff_id").references(() => staff.id),
    salaryMonth: text("salary_month"),
    createdBy: integer("created_by").notNull().references(() => users.id),
    createdAt: createdAt(),
    cancelledBy: integer("cancelled_by").references(() => users.id),
    cancelReason: text("cancel_reason"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [index().on(t.instituteId, t.spentOn), index().on(t.staffId, t.salaryMonth)],
);

export const labTracks = ["html", "css", "js", "sql"] as const;
export type LabCheck = { label: string; test: string };

/**
 * A coding exercise students solve in the browser. For html/css/js the checks are JavaScript
 * expressions run on the student's page; for sql the answer is compared with the solution query.
 */
export const labExercises = pgTable(
  "lab_exercises",
  {
    id: serial("id").primaryKey(),
    instituteId: instituteId(),
    track: text("track", { enum: labTracks }).notNull(),
    title: text("title").notNull(),
    level: text("level", { enum: ["easy", "medium", "hard"] }).notNull().default("easy"),
    instructions: text("instructions").notNull(),
    hint: text("hint").notNull().default(""),
    starter: text("starter").notNull().default(""),
    /** css and js: the page the student's code is added to. */
    page: text("page").notNull().default(""),
    checks: jsonb("checks").$type<LabCheck[]>().notNull().default([]),
    setupSql: text("setup_sql").notNull().default(""),
    solutionSql: text("solution_sql").notNull().default(""),
    verifySql: text("verify_sql").notNull().default(""),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdBy: integer("created_by").notNull().references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.instituteId, t.track, t.position)],
);

/** The student's last code and whether the checks have ever passed. Practice only: not part of any mark. */
export const labProgress = pgTable(
  "lab_progress",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id").notNull().references(() => students.id),
    exerciseId: integer("exercise_id").notNull().references(() => labExercises.id),
    code: text("code").notNull().default(""),
    passed: boolean("passed").notNull().default(false),
    passedAt: timestamp("passed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.studentId, t.exerciseId)],
);
