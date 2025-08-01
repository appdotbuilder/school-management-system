
import { db } from '../db';
import { classesTable, coursesTable } from '../db/schema';
import { type Class } from '../schema';
import { eq } from 'drizzle-orm';

export async function getTeacherClasses(teacherId: number): Promise<Class[]> {
  try {
    // Query classes with course information joined
    const results = await db.select()
      .from(classesTable)
      .innerJoin(coursesTable, eq(classesTable.course_id, coursesTable.id))
      .where(eq(classesTable.teacher_id, teacherId))
      .execute();

    // Map the joined results back to Class objects
    return results.map(result => ({
      id: result.classes.id,
      course_id: result.classes.course_id,
      teacher_id: result.classes.teacher_id,
      name: result.classes.name,
      section: result.classes.section,
      schedule: result.classes.schedule,
      room: result.classes.room,
      max_students: result.classes.max_students,
      semester: result.classes.semester,
      academic_year: result.classes.academic_year,
      is_active: result.classes.is_active,
      created_at: result.classes.created_at,
      updated_at: result.classes.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch teacher classes:', error);
    throw error;
  }
}
