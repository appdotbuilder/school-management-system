
import { db } from '../db';
import { announcementsTable, classesTable, usersTable } from '../db/schema';
import { type CreateAnnouncementInput, type Announcement } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createAnnouncement(input: CreateAnnouncementInput, authorId: number): Promise<Announcement> {
  try {
    // Validate that author exists first
    const authorQuery = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, authorId))
      .execute();

    if (authorQuery.length === 0) {
      throw new Error('Author not found');
    }

    const author = authorQuery[0];

    // Validate that class_id is provided when target_audience is 'class'
    if (input.target_audience === 'class' && !input.class_id) {
      throw new Error('class_id is required when target_audience is "class"');
    }

    // If class_id is provided, validate that it exists and check teacher permissions
    if (input.class_id) {
      const classQuery = await db.select()
        .from(classesTable)
        .where(eq(classesTable.id, input.class_id))
        .execute();

      if (classQuery.length === 0) {
        throw new Error('Class not found');
      }

      const classData = classQuery[0];

      // Teachers can only create announcements for their assigned classes
      if (author.role === 'teacher' && classData.teacher_id !== authorId) {
        throw new Error('Teachers can only create announcements for their assigned classes');
      }
    }

    // Insert announcement record
    const result = await db.insert(announcementsTable)
      .values({
        title: input.title,
        content: input.content,
        target_audience: input.target_audience,
        class_id: input.class_id || null,
        author_id: authorId,
        is_published: input.is_published ?? false,
        publish_date: input.publish_date || null,
        expire_date: input.expire_date || null
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Announcement creation failed:', error);
    throw error;
  }
}
