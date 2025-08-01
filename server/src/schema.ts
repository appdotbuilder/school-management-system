
import { z } from 'zod';

// Enums
export const userRoleSchema = z.enum(['administrator', 'teacher', 'student']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const gradeStatusSchema = z.enum(['draft', 'published']);
export type GradeStatus = z.infer<typeof gradeStatusSchema>;

export const attendanceStatusSchema = z.enum(['present', 'absent', 'late', 'excused']);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const announcementTargetSchema = z.enum(['all', 'administrators', 'teachers', 'students', 'class']);
export type AnnouncementTarget = z.infer<typeof announcementTargetSchema>;

// User schemas
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  password_hash: z.string(),
  role: userRoleSchema,
  first_name: z.string(),
  last_name: z.string(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  date_of_birth: z.coerce.date().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Course schemas
export const courseSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  credits: z.number().int(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Course = z.infer<typeof courseSchema>;

// Class schemas
export const classSchema = z.object({
  id: z.number(),
  course_id: z.number(),
  teacher_id: z.number().nullable(),
  name: z.string(),
  section: z.string(),
  schedule: z.string().nullable(),
  room: z.string().nullable(),
  max_students: z.number().int().nullable(),
  semester: z.string(),
  academic_year: z.string(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Class = z.infer<typeof classSchema>;

// Enrollment schemas
export const enrollmentSchema = z.object({
  id: z.number(),
  student_id: z.number(),
  class_id: z.number(),
  enrollment_date: z.coerce.date(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type Enrollment = z.infer<typeof enrollmentSchema>;

// Grade schemas
export const gradeSchema = z.object({
  id: z.number(),
  student_id: z.number(),
  class_id: z.number(),
  assignment_name: z.string(),
  points_earned: z.number().nullable(),
  points_possible: z.number(),
  grade_percentage: z.number().nullable(),
  letter_grade: z.string().nullable(),
  status: gradeStatusSchema,
  graded_by: z.number(),
  graded_at: z.coerce.date().nullable(),
  comments: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Grade = z.infer<typeof gradeSchema>;

// Attendance schemas
export const attendanceSchema = z.object({
  id: z.number(),
  student_id: z.number(),
  class_id: z.number(),
  date: z.coerce.date(),
  status: attendanceStatusSchema,
  notes: z.string().nullable(),
  recorded_by: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Attendance = z.infer<typeof attendanceSchema>;

// Announcement schemas
export const announcementSchema = z.object({
  id: z.number(),
  title: z.string(),
  content: z.string(),
  target_audience: announcementTargetSchema,
  class_id: z.number().nullable(),
  author_id: z.number(),
  is_published: z.boolean(),
  publish_date: z.coerce.date().nullable(),
  expire_date: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Announcement = z.infer<typeof announcementSchema>;

// Input schemas for creating/updating
export const createUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: userRoleSchema,
  first_name: z.string(),
  last_name: z.string(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  date_of_birth: z.coerce.date().nullable().optional(),
  is_active: z.boolean().optional()
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const updateUserInputSchema = z.object({
  id: z.number(),
  email: z.string().email().optional(),
  role: userRoleSchema.optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  date_of_birth: z.coerce.date().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

export const createCourseInputSchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  credits: z.number().int().positive(),
  is_active: z.boolean().optional()
});

export type CreateCourseInput = z.infer<typeof createCourseInputSchema>;

export const updateCourseInputSchema = z.object({
  id: z.number(),
  code: z.string().optional(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  credits: z.number().int().positive().optional(),
  is_active: z.boolean().optional()
});

export type UpdateCourseInput = z.infer<typeof updateCourseInputSchema>;

export const createClassInputSchema = z.object({
  course_id: z.number(),
  teacher_id: z.number().nullable().optional(),
  name: z.string(),
  section: z.string(),
  schedule: z.string().nullable().optional(),
  room: z.string().nullable().optional(),
  max_students: z.number().int().positive().nullable().optional(),
  semester: z.string(),
  academic_year: z.string(),
  is_active: z.boolean().optional()
});

export type CreateClassInput = z.infer<typeof createClassInputSchema>;

export const updateClassInputSchema = z.object({
  id: z.number(),
  course_id: z.number().optional(),
  teacher_id: z.number().nullable().optional(),
  name: z.string().optional(),
  section: z.string().optional(),
  schedule: z.string().nullable().optional(),
  room: z.string().nullable().optional(),
  max_students: z.number().int().positive().nullable().optional(),
  semester: z.string().optional(),
  academic_year: z.string().optional(),
  is_active: z.boolean().optional()
});

export type UpdateClassInput = z.infer<typeof updateClassInputSchema>;

export const createEnrollmentInputSchema = z.object({
  student_id: z.number(),
  class_id: z.number(),
  enrollment_date: z.coerce.date().optional()
});

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentInputSchema>;

export const createGradeInputSchema = z.object({
  student_id: z.number(),
  class_id: z.number(),
  assignment_name: z.string(),
  points_earned: z.number().nullable().optional(),
  points_possible: z.number().positive(),
  grade_percentage: z.number().min(0).max(100).nullable().optional(),
  letter_grade: z.string().nullable().optional(),
  status: gradeStatusSchema.optional(),
  comments: z.string().nullable().optional()
});

export type CreateGradeInput = z.infer<typeof createGradeInputSchema>;

export const updateGradeInputSchema = z.object({
  id: z.number(),
  points_earned: z.number().nullable().optional(),
  grade_percentage: z.number().min(0).max(100).nullable().optional(),
  letter_grade: z.string().nullable().optional(),
  status: gradeStatusSchema.optional(),
  comments: z.string().nullable().optional()
});

export type UpdateGradeInput = z.infer<typeof updateGradeInputSchema>;

export const createAttendanceInputSchema = z.object({
  student_id: z.number(),
  class_id: z.number(),
  date: z.coerce.date(),
  status: attendanceStatusSchema,
  notes: z.string().nullable().optional()
});

export type CreateAttendanceInput = z.infer<typeof createAttendanceInputSchema>;

export const updateAttendanceInputSchema = z.object({
  id: z.number(),
  status: attendanceStatusSchema.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateAttendanceInput = z.infer<typeof updateAttendanceInputSchema>;

export const createAnnouncementInputSchema = z.object({
  title: z.string(),
  content: z.string(),
  target_audience: announcementTargetSchema,
  class_id: z.number().nullable().optional(),
  is_published: z.boolean().optional(),
  publish_date: z.coerce.date().nullable().optional(),
  expire_date: z.coerce.date().nullable().optional()
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementInputSchema>;

export const updateAnnouncementInputSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  content: z.string().optional(),
  target_audience: announcementTargetSchema.optional(),
  class_id: z.number().nullable().optional(),
  is_published: z.boolean().optional(),
  publish_date: z.coerce.date().nullable().optional(),
  expire_date: z.coerce.date().nullable().optional()
});

export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementInputSchema>;

// Query input schemas
export const getUsersByRoleInputSchema = z.object({
  role: userRoleSchema
});

export type GetUsersByRoleInput = z.infer<typeof getUsersByRoleInputSchema>;

export const getGradesByStudentInputSchema = z.object({
  student_id: z.number(),
  class_id: z.number().optional()
});

export type GetGradesByStudentInput = z.infer<typeof getGradesByStudentInputSchema>;

export const getAttendanceByStudentInputSchema = z.object({
  student_id: z.number(),
  class_id: z.number().optional(),
  start_date: z.coerce.date().optional(),
  end_date: z.coerce.date().optional()
});

export type GetAttendanceByStudentInput = z.infer<typeof getAttendanceByStudentInputSchema>;

export const getAnnouncementsForUserInputSchema = z.object({
  user_id: z.number(),
  role: userRoleSchema
});

export type GetAnnouncementsForUserInput = z.infer<typeof getAnnouncementsForUserInputSchema>;
