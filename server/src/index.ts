
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserInputSchema,
  updateUserInputSchema,
  getUsersByRoleInputSchema,
  createCourseInputSchema,
  updateCourseInputSchema,
  createClassInputSchema,
  updateClassInputSchema,
  createEnrollmentInputSchema,
  createGradeInputSchema,
  updateGradeInputSchema,
  getGradesByStudentInputSchema,
  createAttendanceInputSchema,
  updateAttendanceInputSchema,
  getAttendanceByStudentInputSchema,
  createAnnouncementInputSchema,
  updateAnnouncementInputSchema,
  getAnnouncementsForUserInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUsers } from './handlers/get_users';
import { getUsersByRole } from './handlers/get_users_by_role';
import { updateUser } from './handlers/update_user';
import { deleteUser } from './handlers/delete_user';
import { createCourse } from './handlers/create_course';
import { getCourses } from './handlers/get_courses';
import { updateCourse } from './handlers/update_course';
import { createClass } from './handlers/create_class';
import { getClasses } from './handlers/get_classes';
import { updateClass } from './handlers/update_class';
import { createEnrollment } from './handlers/create_enrollment';
import { getEnrollmentsByStudent } from './handlers/get_enrollments_by_student';
import { getEnrollmentsByClass } from './handlers/get_enrollments_by_class';
import { createGrade } from './handlers/create_grade';
import { getGradesByStudent } from './handlers/get_grades_by_student';
import { updateGrade } from './handlers/update_grade';
import { createAttendance } from './handlers/create_attendance';
import { getAttendanceByStudent } from './handlers/get_attendance_by_student';
import { updateAttendance } from './handlers/update_attendance';
import { createAnnouncement } from './handlers/create_announcement';
import { getAnnouncementsForUser } from './handlers/get_announcements_for_user';
import { updateAnnouncement } from './handlers/update_announcement';
import { getTeacherClasses } from './handlers/get_teacher_classes';
import { getStudentClasses } from './handlers/get_student_classes';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User Management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUsers: publicProcedure
    .query(() => getUsers()),
  
  getUsersByRole: publicProcedure
    .input(getUsersByRoleInputSchema)
    .query(({ input }) => getUsersByRole(input)),
  
  updateUser: publicProcedure
    .input(updateUserInputSchema)
    .mutation(({ input }) => updateUser(input)),
  
  deleteUser: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteUser(input.id)),

  // Course Management
  createCourse: publicProcedure
    .input(createCourseInputSchema)
    .mutation(({ input }) => createCourse(input)),
  
  getCourses: publicProcedure
    .query(() => getCourses()),
  
  updateCourse: publicProcedure
    .input(updateCourseInputSchema)
    .mutation(({ input }) => updateCourse(input)),

  // Class Management
  createClass: publicProcedure
    .input(createClassInputSchema)
    .mutation(({ input }) => createClass(input)),
  
  getClasses: publicProcedure
    .query(() => getClasses()),
  
  updateClass: publicProcedure
    .input(updateClassInputSchema)
    .mutation(({ input }) => updateClass(input)),
  
  getTeacherClasses: publicProcedure
    .input(z.object({ teacherId: z.number() }))
    .query(({ input }) => getTeacherClasses(input.teacherId)),
  
  getStudentClasses: publicProcedure
    .input(z.object({ studentId: z.number() }))
    .query(({ input }) => getStudentClasses(input.studentId)),

  // Enrollment Management
  createEnrollment: publicProcedure
    .input(createEnrollmentInputSchema)
    .mutation(({ input }) => createEnrollment(input)),
  
  getEnrollmentsByStudent: publicProcedure
    .input(z.object({ studentId: z.number() }))
    .query(({ input }) => getEnrollmentsByStudent(input.studentId)),
  
  getEnrollmentsByClass: publicProcedure
    .input(z.object({ classId: z.number() }))
    .query(({ input }) => getEnrollmentsByClass(input.classId)),

  // Grade Management
  createGrade: publicProcedure
    .input(createGradeInputSchema.extend({ gradedBy: z.number() }))
    .mutation(({ input }) => {
      const { gradedBy, ...gradeInput } = input;
      return createGrade(gradeInput, gradedBy);
    }),
  
  getGradesByStudent: publicProcedure
    .input(getGradesByStudentInputSchema)
    .query(({ input }) => getGradesByStudent(input)),
  
  updateGrade: publicProcedure
    .input(updateGradeInputSchema)
    .mutation(({ input }) => updateGrade(input)),

  // Attendance Management
  createAttendance: publicProcedure
    .input(createAttendanceInputSchema.extend({ recordedBy: z.number() }))
    .mutation(({ input }) => {
      const { recordedBy, ...attendanceInput } = input;
      return createAttendance(attendanceInput, recordedBy);
    }),
  
  getAttendanceByStudent: publicProcedure
    .input(getAttendanceByStudentInputSchema)
    .query(({ input }) => getAttendanceByStudent(input)),
  
  updateAttendance: publicProcedure
    .input(updateAttendanceInputSchema)
    .mutation(({ input }) => updateAttendance(input)),

  // Announcement Management
  createAnnouncement: publicProcedure
    .input(createAnnouncementInputSchema.extend({ authorId: z.number() }))
    .mutation(({ input }) => {
      const { authorId, ...announcementInput } = input;
      return createAnnouncement(announcementInput, authorId);
    }),
  
  getAnnouncementsForUser: publicProcedure
    .input(getAnnouncementsForUserInputSchema)
    .query(({ input }) => getAnnouncementsForUser(input)),
  
  updateAnnouncement: publicProcedure
    .input(updateAnnouncementInputSchema)
    .mutation(({ input }) => updateAnnouncement(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`School Management TRPC server listening at port: ${port}`);
}

start();
