
import { db } from '../db';
import { classesTable, coursesTable, usersTable } from '../db/schema';
import { type UpdateClassInput, type Class } from '../schema';
import { eq } from 'drizzle-orm';

export const updateClass = async (input: UpdateClassInput): Promise<Class> => {
  try {
    // First, verify the class exists
    const existingClass = await db.select()
      .from(classesTable)
      .where(eq(classesTable.id, input.id))
      .execute();

    if (existingClass.length === 0) {
      throw new Error(`Class with id ${input.id} not found`);
    }

    // Validate course exists if course_id is being updated
    if (input.course_id !== undefined) {
      const course = await db.select()
        .from(coursesTable)
        .where(eq(coursesTable.id, input.course_id))
        .execute();

      if (course.length === 0) {
        throw new Error(`Course with id ${input.course_id} not found`);
      }
    }

    // Validate teacher exists and has teacher role if teacher_id is being updated
    if (input.teacher_id !== undefined && input.teacher_id !== null) {
      const teacher = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, input.teacher_id))
        .execute();

      if (teacher.length === 0) {
        throw new Error(`Teacher with id ${input.teacher_id} not found`);
      }

      if (teacher[0].role !== 'teacher') {
        throw new Error(`User with id ${input.teacher_id} is not a teacher`);
      }
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.course_id !== undefined) updateData.course_id = input.course_id;
    if (input.teacher_id !== undefined) updateData.teacher_id = input.teacher_id;
    if (input.name !== undefined) updateData.name = input.name;
    if (input.section !== undefined) updateData.section = input.section;
    if (input.schedule !== undefined) updateData.schedule = input.schedule;
    if (input.room !== undefined) updateData.room = input.room;
    if (input.max_students !== undefined) updateData.max_students = input.max_students;
    if (input.semester !== undefined) updateData.semester = input.semester;
    if (input.academic_year !== undefined) updateData.academic_year = input.academic_year;
    if (input.is_active !== undefined) updateData.is_active = input.is_active;

    // Update the class
    const result = await db.update(classesTable)
      .set(updateData)
      .where(eq(classesTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Class update failed:', error);
    throw error;
  }
};
