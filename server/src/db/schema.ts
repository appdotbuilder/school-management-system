
import { serial, text, pgTable, timestamp, integer, boolean, pgEnum, real, date, unique } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['administrator', 'teacher', 'student']);
export const gradeStatusEnum = pgEnum('grade_status', ['draft', 'published']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'late', 'excused']);
export const announcementTargetEnum = pgEnum('announcement_target', ['all', 'administrators', 'teachers', 'students', 'class']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  role: userRoleEnum('role').notNull(),
  first_name: text('first_name').notNull(),
  last_name: text('last_name').notNull(),
  phone: text('phone'),
  address: text('address'),
  date_of_birth: date('date_of_birth'),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Courses table
export const coursesTable = pgTable('courses', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  credits: integer('credits').notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Classes table
export const classesTable = pgTable('classes', {
  id: serial('id').primaryKey(),
  course_id: integer('course_id').notNull().references(() => coursesTable.id),
  teacher_id: integer('teacher_id').references(() => usersTable.id),
  name: text('name').notNull(),
  section: text('section').notNull(),
  schedule: text('schedule'),
  room: text('room'),
  max_students: integer('max_students'),
  semester: text('semester').notNull(),
  academic_year: text('academic_year').notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  uniqueClassSection: unique().on(table.course_id, table.section, table.semester, table.academic_year),
}));

// Enrollments table
export const enrollmentsTable = pgTable('enrollments', {
  id: serial('id').primaryKey(),
  student_id: integer('student_id').notNull().references(() => usersTable.id),
  class_id: integer('class_id').notNull().references(() => classesTable.id),
  enrollment_date: timestamp('enrollment_date').defaultNow().notNull(),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  uniqueEnrollment: unique().on(table.student_id, table.class_id),
}));

// Grades table
export const gradesTable = pgTable('grades', {
  id: serial('id').primaryKey(),
  student_id: integer('student_id').notNull().references(() => usersTable.id),
  class_id: integer('class_id').notNull().references(() => classesTable.id),
  assignment_name: text('assignment_name').notNull(),
  points_earned: real('points_earned'),
  points_possible: real('points_possible').notNull(),
  grade_percentage: real('grade_percentage'),
  letter_grade: text('letter_grade'),
  status: gradeStatusEnum('status').notNull().default('draft'),
  graded_by: integer('graded_by').notNull().references(() => usersTable.id),
  graded_at: timestamp('graded_at'),
  comments: text('comments'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Attendance table
export const attendanceTable = pgTable('attendance', {
  id: serial('id').primaryKey(),
  student_id: integer('student_id').notNull().references(() => usersTable.id),
  class_id: integer('class_id').notNull().references(() => classesTable.id),
  date: date('date').notNull(),
  status: attendanceStatusEnum('status').notNull(),
  notes: text('notes'),
  recorded_by: integer('recorded_by').notNull().references(() => usersTable.id),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  uniqueAttendance: unique().on(table.student_id, table.class_id, table.date),
}));

// Announcements table
export const announcementsTable = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  target_audience: announcementTargetEnum('target_audience').notNull(),
  class_id: integer('class_id').references(() => classesTable.id),
  author_id: integer('author_id').notNull().references(() => usersTable.id),
  is_published: boolean('is_published').notNull().default(false),
  publish_date: timestamp('publish_date'),
  expire_date: timestamp('expire_date'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  taughtClasses: many(classesTable),
  enrollments: many(enrollmentsTable),
  grades: many(gradesTable),
  attendanceRecords: many(attendanceTable),
  announcements: many(announcementsTable),
}));

export const coursesRelations = relations(coursesTable, ({ many }) => ({
  classes: many(classesTable),
}));

export const classesRelations = relations(classesTable, ({ one, many }) => ({
  course: one(coursesTable, {
    fields: [classesTable.course_id],
    references: [coursesTable.id],
  }),
  teacher: one(usersTable, {
    fields: [classesTable.teacher_id],
    references: [usersTable.id],
  }),
  enrollments: many(enrollmentsTable),
  grades: many(gradesTable),
  attendance: many(attendanceTable),
  announcements: many(announcementsTable),
}));

export const enrollmentsRelations = relations(enrollmentsTable, ({ one }) => ({
  student: one(usersTable, {
    fields: [enrollmentsTable.student_id],
    references: [usersTable.id],
  }),
  class: one(classesTable, {
    fields: [enrollmentsTable.class_id],
    references: [classesTable.id],
  }),
}));

export const gradesRelations = relations(gradesTable, ({ one }) => ({
  student: one(usersTable, {
    fields: [gradesTable.student_id],
    references: [usersTable.id],
  }),
  class: one(classesTable, {
    fields: [gradesTable.class_id],
    references: [classesTable.id],
  }),
  gradedBy: one(usersTable, {
    fields: [gradesTable.graded_by],
    references: [usersTable.id],
  }),
}));

export const attendanceRelations = relations(attendanceTable, ({ one }) => ({
  student: one(usersTable, {
    fields: [attendanceTable.student_id],
    references: [usersTable.id],
  }),
  class: one(classesTable, {
    fields: [attendanceTable.class_id],
    references: [classesTable.id],
  }),
  recordedBy: one(usersTable, {
    fields: [attendanceTable.recorded_by],
    references: [usersTable.id],
  }),
}));

export const announcementsRelations = relations(announcementsTable, ({ one }) => ({
  author: one(usersTable, {
    fields: [announcementsTable.author_id],
    references: [usersTable.id],
  }),
  class: one(classesTable, {
    fields: [announcementsTable.class_id],
    references: [classesTable.id],
  }),
}));

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  courses: coursesTable,
  classes: classesTable,
  enrollments: enrollmentsTable,
  grades: gradesTable,
  attendance: attendanceTable,
  announcements: announcementsTable,
};
