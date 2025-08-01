
import { db } from '../db';
import { enrollmentsTable, classesTable, usersTable } from '../db/schema';
import { type CreateEnrollmentInput, type Enrollment } from '../schema';
import { eq, and, count } from 'drizzle-orm';

export const createEnrollment = async (input: CreateEnrollmentInput): Promise<Enrollment> => {
  try {
    // Verify student exists and has student role
    const student = await db.select()
      .from(usersTable)
      .where(and(
        eq(usersTable.id, input.student_id),
        eq(usersTable.role, 'student'),
        eq(usersTable.is_active, true)
      ))
      .execute();

    if (student.length === 0) {
      throw new Error('Student not found or inactive');
    }

    // Verify class exists and is active
    const classResult = await db.select()
      .from(classesTable)
      .where(and(
        eq(classesTable.id, input.class_id),
        eq(classesTable.is_active, true)
      ))
      .execute();

    if (classResult.length === 0) {
      throw new Error('Class not found or inactive');
    }

    const classData = classResult[0];

    // Check for existing enrollment
    const existingEnrollment = await db.select()
      .from(enrollmentsTable)
      .where(and(
        eq(enrollmentsTable.student_id, input.student_id),
        eq(enrollmentsTable.class_id, input.class_id)
      ))
      .execute();

    if (existingEnrollment.length > 0) {
      throw new Error('Student is already enrolled in this class');
    }

    // Check class capacity if max_students is set
    if (classData.max_students !== null) {
      const enrollmentCount = await db.select({ count: count() })
        .from(enrollmentsTable)
        .where(and(
          eq(enrollmentsTable.class_id, input.class_id),
          eq(enrollmentsTable.is_active, true)
        ))
        .execute();

      if (enrollmentCount[0].count >= classData.max_students) {
        throw new Error('Class has reached maximum capacity');
      }
    }

    // Create enrollment
    const result = await db.insert(enrollmentsTable)
      .values({
        student_id: input.student_id,
        class_id: input.class_id,
        enrollment_date: input.enrollment_date || new Date(),
        is_active: true
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Enrollment creation failed:', error);
    throw error;
  }
};
