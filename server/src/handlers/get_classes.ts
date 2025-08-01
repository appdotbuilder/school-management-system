
import { db } from '../db';
import { classesTable } from '../db/schema';
import { type Class } from '../schema';
import { eq } from 'drizzle-orm';

export async function getClasses(): Promise<Class[]> {
  try {
    const results = await db.select()
      .from(classesTable)
      .where(eq(classesTable.is_active, true))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch classes:', error);
    throw error;
  }
}
