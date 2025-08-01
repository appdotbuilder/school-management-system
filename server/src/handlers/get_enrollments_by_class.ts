
import { db } from '../db';
import { enrollmentsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Enrollment } from '../schema';

export async function getEnrollmentsByClass(classId: number): Promise<Enrollment[]> {
  try {
    const results = await db.select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.class_id, classId))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch enrollments by class:', error);
    throw error;
  }
}
