
import { db } from '../db';
import { coursesTable } from '../db/schema';
import { type Course } from '../schema';
import { eq } from 'drizzle-orm';

export const getCourses = async (): Promise<Course[]> => {
  try {
    const results = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.is_active, true))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get courses:', error);
    throw error;
  }
};
