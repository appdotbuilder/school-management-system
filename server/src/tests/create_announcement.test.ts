
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, announcementsTable } from '../db/schema';
import { type CreateAnnouncementInput } from '../schema';
import { createAnnouncement } from '../handlers/create_announcement';
import { eq } from 'drizzle-orm';

describe('createAnnouncement', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let teacherId: number;
  let administratorId: number;
  let courseId: number;
  let classId: number;

  beforeEach(async () => {
    // Create prerequisite data
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashed_password',
        role: 'teacher',
        first_name: 'John',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();
    teacherId = teacherResult[0].id;

    const adminResult = await db.insert(usersTable)
      .values({
        email: 'admin@test.com',
        password_hash: 'hashed_password',
        role: 'administrator',
        first_name: 'Jane',
        last_name: 'Admin',
        is_active: true
      })
      .returning()
      .execute();
    administratorId = adminResult[0].id;

    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Introduction to Computer Science',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();
    courseId = courseResult[0].id;

    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'CS101 - Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    classId = classResult[0].id;
  });

  it('should create a general announcement', async () => {
    const input: CreateAnnouncementInput = {
      title: 'General Announcement',
      content: 'This is a general announcement for all users.',
      target_audience: 'all',
      is_published: true
    };

    const result = await createAnnouncement(input, administratorId);

    expect(result.title).toEqual('General Announcement');
    expect(result.content).toEqual(input.content);
    expect(result.target_audience).toEqual('all');
    expect(result.class_id).toBeNull();
    expect(result.author_id).toEqual(administratorId);
    expect(result.is_published).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a class-specific announcement', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Class Assignment Due',
      content: 'Your homework is due next week.',
      target_audience: 'class',
      class_id: classId,
      is_published: false
    };

    const result = await createAnnouncement(input, teacherId);

    expect(result.title).toEqual('Class Assignment Due');
    expect(result.content).toEqual(input.content);
    expect(result.target_audience).toEqual('class');
    expect(result.class_id).toEqual(classId);
    expect(result.author_id).toEqual(teacherId);
    expect(result.is_published).toBe(false);
  });

  it('should save announcement to database', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Test Announcement',
      content: 'This is a test announcement.',
      target_audience: 'students',
      is_published: true
    };

    const result = await createAnnouncement(input, administratorId);

    const announcements = await db.select()
      .from(announcementsTable)
      .where(eq(announcementsTable.id, result.id))
      .execute();

    expect(announcements).toHaveLength(1);
    expect(announcements[0].title).toEqual('Test Announcement');
    expect(announcements[0].content).toEqual(input.content);
    expect(announcements[0].target_audience).toEqual('students');
    expect(announcements[0].author_id).toEqual(administratorId);
    expect(announcements[0].is_published).toBe(true);
  });

  it('should handle optional publish and expire dates', async () => {
    const publishDate = new Date('2024-01-15');
    const expireDate = new Date('2024-01-30');

    const input: CreateAnnouncementInput = {
      title: 'Scheduled Announcement',
      content: 'This announcement has dates.',
      target_audience: 'teachers',
      publish_date: publishDate,
      expire_date: expireDate
    };

    const result = await createAnnouncement(input, administratorId);

    expect(result.publish_date).toEqual(publishDate);
    expect(result.expire_date).toEqual(expireDate);
  });

  it('should throw error when class_id is missing for class target', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Class Announcement',
      content: 'This should fail.',
      target_audience: 'class'
      // Missing class_id
    };

    await expect(createAnnouncement(input, teacherId))
      .rejects.toThrow(/class_id is required when target_audience is "class"/i);
  });

  it('should throw error when class does not exist', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Invalid Class Announcement',
      content: 'This should fail.',
      target_audience: 'class',
      class_id: 99999 // Non-existent class
    };

    await expect(createAnnouncement(input, teacherId))
      .rejects.toThrow(/class not found/i);
  });

  it('should throw error when teacher creates announcement for unassigned class', async () => {
    // Create another class with no teacher assigned
    const anotherClassResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: null, // No teacher assigned
        name: 'CS101 - Section B',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    const input: CreateAnnouncementInput = {
      title: 'Unauthorized Announcement',
      content: 'Teacher should not be able to create this.',
      target_audience: 'class',
      class_id: anotherClassResult[0].id
    };

    await expect(createAnnouncement(input, teacherId))
      .rejects.toThrow(/teachers can only create announcements for their assigned classes/i);
  });

  it('should allow administrators to create announcements for any class', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Admin Class Announcement',
      content: 'Administrators can create announcements for any class.',
      target_audience: 'class',
      class_id: classId
    };

    const result = await createAnnouncement(input, administratorId);

    expect(result.title).toEqual('Admin Class Announcement');
    expect(result.class_id).toEqual(classId);
    expect(result.author_id).toEqual(administratorId);
  });

  it('should throw error when author does not exist', async () => {
    const input: CreateAnnouncementInput = {
      title: 'Invalid Author',
      content: 'This should fail.',
      target_audience: 'all'
    };

    await expect(createAnnouncement(input, 99999)) // Non-existent author
      .rejects.toThrow(/author not found/i);
  });
});
