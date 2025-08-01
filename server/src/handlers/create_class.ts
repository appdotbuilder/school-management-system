
import { db } from '../db';
import { classesTable, coursesTable, usersTable } from '../db/schema';
import { type CreateClassInput, type Class } from '../schema';
import { eq, and } from 'drizzle-orm';

export const createClass = async (input: CreateClassInput): Promise<Class> => {
  try {
    // Verify course exists
    const courseExists = await db.select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.id, input.course_id))
      .execute();

    if (courseExists.length === 0) {
      throw new Error(`Course with ID ${input.course_id} does not exist`);
    }

    // Verify teacher exists if provided
    if (input.teacher_id) {
      const teacherExists = await db.select({ id: usersTable.id, role: usersTable.role })
        .from(usersTable)
        .where(and(
          eq(usersTable.id, input.teacher_id),
          eq(usersTable.role, 'teacher')
        ))
        .execute();

      if (teacherExists.length === 0) {
        throw new Error(`Teacher with ID ${input.teacher_id} does not exist`);
      }
    }

    // Insert class record
    const result = await db.insert(classesTable)
      .values({
        course_id: input.course_id,
        teacher_id: input.teacher_id || null,
        name: input.name,
        section: input.section,
        schedule: input.schedule || null,
        room: input.room || null,
        max_students: input.max_students || null,
        semester: input.semester,
        academic_year: input.academic_year,
        is_active: input.is_active ?? true
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Class creation failed:', error);
    throw error;
  }
};
