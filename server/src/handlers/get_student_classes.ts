
import { db } from '../db';
import { classesTable, enrollmentsTable, coursesTable, usersTable } from '../db/schema';
import { type Class } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getStudentClasses(studentId: number): Promise<Class[]> {
  try {
    // Join enrollments with classes, courses, and teachers to get complete class information
    const results = await db.select({
      id: classesTable.id,
      course_id: classesTable.course_id,
      teacher_id: classesTable.teacher_id,
      name: classesTable.name,
      section: classesTable.section,
      schedule: classesTable.schedule,
      room: classesTable.room,
      max_students: classesTable.max_students,
      semester: classesTable.semester,
      academic_year: classesTable.academic_year,
      is_active: classesTable.is_active,
      created_at: classesTable.created_at,
      updated_at: classesTable.updated_at
    })
      .from(enrollmentsTable)
      .innerJoin(classesTable, eq(enrollmentsTable.class_id, classesTable.id))
      .where(
        and(
          eq(enrollmentsTable.student_id, studentId),
          eq(enrollmentsTable.is_active, true),
          eq(classesTable.is_active, true)
        )
      )
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get student classes:', error);
    throw error;
  }
}
