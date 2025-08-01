
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, classesTable, coursesTable, enrollmentsTable, gradesTable, attendanceTable, announcementsTable } from '../db/schema';
import { deleteUser } from '../handlers/delete_user';
import { eq } from 'drizzle-orm';

describe('deleteUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should soft delete a user by setting is_active to false', async () => {
    // Create test user directly in database
    const [createdUser] = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password_123',
        role: 'student',
        first_name: 'Test',
        last_name: 'User',
        phone: '555-0123',
        address: '123 Test St',
        date_of_birth: '1990-01-01',
        is_active: true
      })
      .returning()
      .execute();

    // Delete the user
    const result = await deleteUser(createdUser.id);

    // Verify the result
    expect(result.id).toEqual(createdUser.id);
    expect(result.email).toEqual('test@example.com');
    expect(result.first_name).toEqual('Test');
    expect(result.last_name).toEqual('User');
    expect(result.is_active).toBe(false);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.date_of_birth).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(createdUser.updated_at.getTime());
  });

  it('should persist soft delete in database', async () => {
    // Create test user directly in database
    const [createdUser] = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password_123',
        role: 'student',
        first_name: 'Test',
        last_name: 'User',
        is_active: true
      })
      .returning()
      .execute();

    // Delete the user
    await deleteUser(createdUser.id);

    // Verify in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, createdUser.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].is_active).toBe(false);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should work for teacher users', async () => {
    // Create test teacher
    const [createdTeacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@example.com',
        password_hash: 'hashed_password_123',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();

    // Delete the teacher
    const result = await deleteUser(createdTeacher.id);

    expect(result.role).toEqual('teacher');
    expect(result.is_active).toBe(false);
  });

  it('should work for administrator users', async () => {
    // Create test admin
    const [createdAdmin] = await db.insert(usersTable)
      .values({
        email: 'admin@example.com',
        password_hash: 'hashed_password_123',
        role: 'administrator',
        first_name: 'Test',
        last_name: 'Admin',
        is_active: true
      })
      .returning()
      .execute();

    // Delete the admin
    const result = await deleteUser(createdAdmin.id);

    expect(result.role).toEqual('administrator');
    expect(result.is_active).toBe(false);
  });

  it('should handle user with related data without affecting relationships', async () => {
    // Create prerequisite data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@example.com',
        password_hash: 'hashed_password_123',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@example.com',
        password_hash: 'hashed_password_123',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'TEST101',
        name: 'Test Course',
        description: 'A test course',
        credits: 3
      })
      .returning()
      .execute();

    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'Test Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollment
    await db.insert(enrollmentsTable)
      .values({
        student_id: student.id,
        class_id: testClass.id
      })
      .execute();

    // Create grade
    await db.insert(gradesTable)
      .values({
        student_id: student.id,
        class_id: testClass.id,
        assignment_name: 'Test Assignment',
        points_earned: 85,
        points_possible: 100,
        graded_by: teacher.id
      })
      .execute();

    // Create attendance record (date as string)
    await db.insert(attendanceTable)
      .values({
        student_id: student.id,
        class_id: testClass.id,
        date: '2024-01-15',
        status: 'present',
        recorded_by: teacher.id
      })
      .execute();

    // Create announcement
    await db.insert(announcementsTable)
      .values({
        title: 'Test Announcement',
        content: 'This is a test announcement',
        target_audience: 'students',
        author_id: teacher.id
      })
      .execute();

    // Delete the student
    const result = await deleteUser(student.id);

    expect(result.is_active).toBe(false);

    // Verify related data still exists
    const enrollments = await db.select().from(enrollmentsTable).execute();
    const grades = await db.select().from(gradesTable).execute();
    const attendance = await db.select().from(attendanceTable).execute();
    const announcements = await db.select().from(announcementsTable).execute();

    expect(enrollments.length).toBeGreaterThan(0);
    expect(grades.length).toBeGreaterThan(0);
    expect(attendance.length).toBeGreaterThan(0);
    expect(announcements.length).toBeGreaterThan(0);
  });

  it('should throw error for non-existent user', async () => {
    await expect(deleteUser(99999)).rejects.toThrow(/not found/i);
  });

  it('should handle user with null date_of_birth', async () => {
    // Create test user with null date_of_birth
    const [createdUser] = await db.insert(usersTable)
      .values({
        email: 'test-null-date@example.com',
        password_hash: 'hashed_password_123',
        role: 'student',
        first_name: 'Test',
        last_name: 'User',
        date_of_birth: null,
        is_active: true
      })
      .returning()
      .execute();

    // Delete the user
    const result = await deleteUser(createdUser.id);

    expect(result.is_active).toBe(false);
    expect(result.date_of_birth).toBeNull();
  });
});
