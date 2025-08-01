
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, announcementsTable, coursesTable, classesTable } from '../db/schema';
import { type UpdateAnnouncementInput } from '../schema';
import { updateAnnouncement } from '../handlers/update_announcement';
import { eq } from 'drizzle-orm';

describe('updateAnnouncement', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let authorId: number;
  let announcementId: number;
  let classId: number;

  beforeEach(async () => {
    // Create author user
    const authorResult = await db.insert(usersTable)
      .values({
        email: 'author@test.com',
        password_hash: 'hashed_password',
        role: 'administrator',
        first_name: 'Test',
        last_name: 'Author',
        is_active: true
      })
      .returning()
      .execute();
    authorId = authorResult[0].id;

    // Create course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'TEST101',
        name: 'Test Course',
        description: 'A test course',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        teacher_id: authorId,
        name: 'Test Class',
        section: 'A',
        schedule: 'MWF 10:00-11:00',
        room: '101',
        max_students: 30,
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    classId = classResult[0].id;

    // Create test announcement
    const announcementResult = await db.insert(announcementsTable)
      .values({
        title: 'Original Title',
        content: 'Original content',
        target_audience: 'all',
        class_id: null,
        author_id: authorId,
        is_published: false,
        publish_date: null,
        expire_date: null
      })
      .returning()
      .execute();
    announcementId = announcementResult[0].id;
  });

  it('should update announcement title', async () => {
    const input: UpdateAnnouncementInput = {
      id: announcementId,
      title: 'Updated Title'
    };

    const result = await updateAnnouncement(input);

    expect(result.id).toEqual(announcementId);
    expect(result.title).toEqual('Updated Title');
    expect(result.content).toEqual('Original content'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update announcement content', async () => {
    const input: UpdateAnnouncementInput = {
      id: announcementId,
      content: 'Updated content with more details'
    };

    const result = await updateAnnouncement(input);

    expect(result.content).toEqual('Updated content with more details');
    expect(result.title).toEqual('Original Title'); // Unchanged
  });

  it('should update target audience', async () => {
    const input: UpdateAnnouncementInput = {
      id: announcementId,
      target_audience: 'teachers'
    };

    const result = await updateAnnouncement(input);

    expect(result.target_audience).toEqual('teachers');
    expect(result.is_published).toEqual(false); // Unchanged
  });

  it('should update publication status', async () => {
    const input: UpdateAnnouncementInput = {
      id: announcementId,
      is_published: true,
      publish_date: new Date('2024-01-15T10:00:00Z')
    };

    const result = await updateAnnouncement(input);

    expect(result.is_published).toEqual(true);
    expect(result.publish_date).toBeInstanceOf(Date);
    expect(result.publish_date?.toISOString()).toEqual('2024-01-15T10:00:00.000Z');
  });

  it('should update multiple fields at once', async () => {
    const publishDate = new Date('2024-01-20T09:00:00Z');
    const expireDate = new Date('2024-02-20T23:59:59Z');

    const input: UpdateAnnouncementInput = {
      id: announcementId,
      title: 'Multi-field Update',
      content: 'Updated content',
      target_audience: 'students',
      is_published: true,
      publish_date: publishDate,
      expire_date: expireDate
    };

    const result = await updateAnnouncement(input);

    expect(result.title).toEqual('Multi-field Update');
    expect(result.content).toEqual('Updated content');
    expect(result.target_audience).toEqual('students');
    expect(result.is_published).toEqual(true);
    expect(result.publish_date).toBeInstanceOf(Date);
    expect(result.expire_date).toBeInstanceOf(Date);
    expect(result.publish_date?.toISOString()).toEqual('2024-01-20T09:00:00.000Z');
    expect(result.expire_date?.toISOString()).toEqual('2024-02-20T23:59:59.000Z');
  });

  it('should save updated announcement to database', async () => {
    const input: UpdateAnnouncementInput = {
      id: announcementId,
      title: 'Database Update Test',
      is_published: true
    };

    await updateAnnouncement(input);

    // Verify changes were saved to database
    const announcements = await db.select()
      .from(announcementsTable)
      .where(eq(announcementsTable.id, announcementId))
      .execute();

    expect(announcements).toHaveLength(1);
    expect(announcements[0].title).toEqual('Database Update Test');
    expect(announcements[0].is_published).toEqual(true);
    expect(announcements[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent announcement', async () => {
    const input: UpdateAnnouncementInput = {
      id: 99999,
      title: 'Non-existent Update'
    };

    await expect(updateAnnouncement(input)).rejects.toThrow(/not found/i);
  });

  it('should update class_id to null', async () => {
    // First set a class_id using valid class
    await db.update(announcementsTable)
      .set({ class_id: classId })
      .where(eq(announcementsTable.id, announcementId))
      .execute();

    const input: UpdateAnnouncementInput = {
      id: announcementId,
      class_id: null
    };

    const result = await updateAnnouncement(input);

    expect(result.class_id).toBeNull();
  });
});
