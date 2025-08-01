
import { db } from '../db';
import { enrollmentsTable, classesTable, coursesTable, usersTable } from '../db/schema';
import { type Enrollment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getEnrollmentsByStudent(studentId: number): Promise<Enrollment[]> {
  try {
    // Fetch enrollments for the specific student
    const results = await db.select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.student_id, studentId))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch enrollments for student:', error);
    throw error;
  }
}
