
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable, announcementsTable } from '../db/schema';
import { type GetAnnouncementsForUserInput } from '../schema';
import { getAnnouncementsForUser } from '../handlers/get_announcements_for_user';

describe('getAnnouncementsForUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return announcements targeted to all users', async () => {
    // Create test user
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create announcement for all users
    const [announcement] = await db.insert(announcementsTable)
      .values({
        title: 'General Announcement',
        content: 'This is for everyone',
        target_audience: 'all',
        author_id: user.id,
        is_published: true
      })
      .returning()
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: user.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(1);
    expect(result[0].id).toEqual(announcement.id);
    expect(result[0].title).toEqual('General Announcement');
    expect(result[0].target_audience).toEqual('all');
  });

  it('should return announcements targeted to specific role', async () => {
    // Create test users
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashed',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher'
      })
      .returning()
      .execute();

    // Create announcements for different roles
    await db.insert(announcementsTable)
      .values([
        {
          title: 'Student Announcement',
          content: 'For students only',
          target_audience: 'students',
          author_id: teacher.id,
          is_published: true
        },
        {
          title: 'Teacher Announcement',
          content: 'For teachers only',
          target_audience: 'teachers',
          author_id: teacher.id,
          is_published: true
        }
      ])
      .execute();

    // Test student sees only student announcements
    const studentInput: GetAnnouncementsForUserInput = {
      user_id: student.id,
      role: 'student'
    };

    const studentResult = await getAnnouncementsForUser(studentInput);
    expect(studentResult).toHaveLength(1);
    expect(studentResult[0].title).toEqual('Student Announcement');

    // Test teacher sees only teacher announcements
    const teacherInput: GetAnnouncementsForUserInput = {
      user_id: teacher.id,
      role: 'teacher'
    };

    const teacherResult = await getAnnouncementsForUser(teacherInput);
    expect(teacherResult).toHaveLength(1);
    expect(teacherResult[0].title).toEqual('Teacher Announcement');
  });

  it('should return class-specific announcements for enrolled students', async () => {
    // Create test data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashed',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Intro to Computer Science',
        credits: 3
      })
      .returning()
      .execute();

    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'CS101 Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const [class2] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'CS101 Section B',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Enroll student in class1 only
    await db.insert(enrollmentsTable)
      .values({
        student_id: student.id,
        class_id: class1.id
      })
      .execute();

    // Create class announcements
    await db.insert(announcementsTable)
      .values([
        {
          title: 'Class 1 Announcement',
          content: 'For class 1 students',
          target_audience: 'class',
          class_id: class1.id,
          author_id: teacher.id,
          is_published: true
        },
        {
          title: 'Class 2 Announcement',
          content: 'For class 2 students',
          target_audience: 'class',
          class_id: class2.id,
          author_id: teacher.id,
          is_published: true
        }
      ])
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: student.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Class 1 Announcement');
    expect(result[0].class_id).toEqual(class1.id);
  });

  it('should not return unpublished announcements', async () => {
    // Create test user
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create unpublished announcement
    await db.insert(announcementsTable)
      .values({
        title: 'Draft Announcement',
        content: 'This is not published',
        target_audience: 'all',
        author_id: user.id,
        is_published: false
      })
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: user.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(0);
  });

  it('should not return expired announcements', async () => {
    // Create test user
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create expired announcement
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await db.insert(announcementsTable)
      .values({
        title: 'Expired Announcement',
        content: 'This has expired',
        target_audience: 'all',
        author_id: user.id,
        is_published: true,
        expire_date: yesterday
      })
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: user.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(0);
  });

  it('should not return future scheduled announcements', async () => {
    // Create test user
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create future scheduled announcement
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await db.insert(announcementsTable)
      .values({
        title: 'Future Announcement',
        content: 'This is scheduled for future',
        target_audience: 'all',
        author_id: user.id,
        is_published: true,
        publish_date: tomorrow
      })
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: user.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(0);
  });

  it('should return multiple relevant announcements', async () => {
    // Create test data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashed',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher'
      })
      .returning()
      .execute();

    // Create multiple announcements
    await db.insert(announcementsTable)
      .values([
        {
          title: 'General Announcement',
          content: 'For everyone',
          target_audience: 'all',
          author_id: teacher.id,
          is_published: true
        },
        {
          title: 'Student Announcement',
          content: 'For students',
          target_audience: 'students',
          author_id: teacher.id,
          is_published: true
        },
        {
          title: 'Teacher Announcement',
          content: 'For teachers only',
          target_audience: 'teachers',
          author_id: teacher.id,
          is_published: true
        }
      ])
      .execute();

    const input: GetAnnouncementsForUserInput = {
      user_id: student.id,
      role: 'student'
    };

    const result = await getAnnouncementsForUser(input);

    expect(result).toHaveLength(2);
    const titles = result.map(a => a.title);
    expect(titles).toContain('General Announcement');
    expect(titles).toContain('Student Announcement');
    expect(titles).not.toContain('Teacher Announcement');
  });
});
