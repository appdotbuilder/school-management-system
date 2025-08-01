
import { db } from '../db';
import { announcementsTable, enrollmentsTable } from '../db/schema';
import { type GetAnnouncementsForUserInput, type Announcement } from '../schema';
import { eq, and, or, lte, gte, isNull, SQL, inArray, desc } from 'drizzle-orm';

export async function getAnnouncementsForUser(input: GetAnnouncementsForUserInput): Promise<Announcement[]> {
  try {
    // Get user's enrolled class IDs if they are a student
    let userClassIds: number[] = [];
    if (input.role === 'student') {
      const enrollments = await db.select({ class_id: enrollmentsTable.class_id })
        .from(enrollmentsTable)
        .where(and(
          eq(enrollmentsTable.student_id, input.user_id),
          eq(enrollmentsTable.is_active, true)
        ))
        .execute();
      
      userClassIds = enrollments.map(e => e.class_id);
    }

    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    // Only published announcements
    conditions.push(eq(announcementsTable.is_published, true));

    // Not expired (expire_date is null or in the future)
    const now = new Date();
    conditions.push(
      or(
        isNull(announcementsTable.expire_date),
        gte(announcementsTable.expire_date, now)
      )!
    );

    // Published (publish_date is null or in the past)
    conditions.push(
      or(
        isNull(announcementsTable.publish_date),
        lte(announcementsTable.publish_date, now)
      )!
    );

    // Target audience conditions
    const audienceConditions: SQL<unknown>[] = [];

    // Universal announcements
    audienceConditions.push(eq(announcementsTable.target_audience, 'all'));

    // Role-specific announcements
    audienceConditions.push(eq(announcementsTable.target_audience, input.role + 's' as any));

    // Class-specific announcements for students
    if (input.role === 'student' && userClassIds.length > 0) {
      audienceConditions.push(
        and(
          eq(announcementsTable.target_audience, 'class'),
          inArray(announcementsTable.class_id, userClassIds)
        )!
      );
    }

    // Add audience conditions to main conditions
    conditions.push(or(...audienceConditions)!);

    // Execute query with all conditions
    const results = await db.select()
      .from(announcementsTable)
      .where(and(...conditions))
      .orderBy(desc(announcementsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get announcements for user:', error);
    throw error;
  }
}
