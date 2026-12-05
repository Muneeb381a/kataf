import { boolean, date, integer, jsonb, pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";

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
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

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
  role: text("role", { enum: ["admin", "office"] }).notNull().default("office"),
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
    status: text("status", { enum: ["active", "frozen", "completed", "dropped"] }).notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.instituteId, t.rollNo)],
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
