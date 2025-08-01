
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable } from '../db/schema';
import { type CreateEnrollmentInput } from '../schema';
import { createEnrollment } from '../handlers/create_enrollment';
import { eq, and, count } from 'drizzle-orm';

describe('createEnrollment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let studentId: number;
  let teacherId: number;
  let courseId: number;
  let classId: number;

  beforeEach(async () => {
    // Create test student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed_password_123',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe',
        is_active: true
      })
      .returning()
      .execute();
    studentId = studentResult[0].id;

    // Create test teacher
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashed_password_456',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith',
        is_active: true
      })
      .returning()
      .execute();
    teacherId = teacherResult[0].id;

    // Create test course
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

    // Create test class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'CS101 - Fall 2024',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        max_students: 25,
        is_active: true
      })
      .returning()
      .execute();
    classId = classResult[0].id;
  });

  const testInput: CreateEnrollmentInput = {
    student_id: 0, // Will be set in tests
    class_id: 0,   // Will be set in tests
    enrollment_date: new Date('2024-01-15')
  };

  it('should successfully create an enrollment', async () => {
    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    const result = await createEnrollment(input);

    expect(result.student_id).toEqual(studentId);
    expect(result.class_id).toEqual(classId);
    expect(result.enrollment_date).toEqual(new Date('2024-01-15'));
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should use current date when enrollment_date not provided', async () => {
    const input = {
      student_id: studentId,
      class_id: classId
    };

    const before = new Date();
    const result = await createEnrollment(input);
    const after = new Date();

    expect(result.enrollment_date >= before).toBe(true);
    expect(result.enrollment_date <= after).toBe(true);
  });

  it('should save enrollment to database', async () => {
    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    const result = await createEnrollment(input);

    const enrollments = await db.select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.id, result.id))
      .execute();

    expect(enrollments).toHaveLength(1);
    expect(enrollments[0].student_id).toEqual(studentId);
    expect(enrollments[0].class_id).toEqual(classId);
    expect(enrollments[0].is_active).toBe(true);
  });

  it('should throw error for non-existent student', async () => {
    const input = {
      ...testInput,
      student_id: 999999,
      class_id: classId
    };

    await expect(createEnrollment(input)).rejects.toThrow(/student not found/i);
  });

  it('should throw error for inactive student', async () => {
    // Deactivate student
    await db.update(usersTable)
      .set({ is_active: false })
      .where(eq(usersTable.id, studentId))
      .execute();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    await expect(createEnrollment(input)).rejects.toThrow(/student not found/i);
  });

  it('should throw error for non-student user', async () => {
    const input = {
      ...testInput,
      student_id: teacherId, // Using teacher ID instead of student
      class_id: classId
    };

    await expect(createEnrollment(input)).rejects.toThrow(/student not found/i);
  });

  it('should throw error for non-existent class', async () => {
    const input = {
      ...testInput,
      student_id: studentId,
      class_id: 999999
    };

    await expect(createEnrollment(input)).rejects.toThrow(/class not found/i);
  });

  it('should throw error for inactive class', async () => {
    // Deactivate class
    await db.update(classesTable)
      .set({ is_active: false })
      .where(eq(classesTable.id, classId))
      .execute();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    await expect(createEnrollment(input)).rejects.toThrow(/class not found/i);
  });

  it('should throw error for duplicate enrollment', async () => {
    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    // Create first enrollment
    await createEnrollment(input);

    // Try to create duplicate enrollment
    await expect(createEnrollment(input)).rejects.toThrow(/already enrolled/i);
  });

  it('should throw error when class is at capacity', async () => {
    // Create class with capacity of 1
    const limitedClassResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'Limited Class',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024',
        max_students: 1,
        is_active: true
      })
      .returning()
      .execute();
    const limitedClassId = limitedClassResult[0].id;

    // Create another student
    const student2Result = await db.insert(usersTable)
      .values({
        email: 'student2@test.com',
        password_hash: 'hashed_password_789',
        role: 'student',
        first_name: 'Alice',
        last_name: 'Johnson',
        is_active: true
      })
      .returning()
      .execute();
    const student2Id = student2Result[0].id;

    // Enroll first student
    await createEnrollment({
      student_id: studentId,
      class_id: limitedClassId
    });

    // Try to enroll second student (should fail)
    await expect(createEnrollment({
      student_id: student2Id,
      class_id: limitedClassId
    })).rejects.toThrow(/maximum capacity/i);
  });

  it('should allow enrollment in class with no capacity limit', async () => {
    // Create class with no capacity limit
    const unlimitedClassResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'Unlimited Class',
        section: 'C',
        semester: 'Fall',
        academic_year: '2024',
        max_students: null, // No limit
        is_active: true
      })
      .returning()
      .execute();
    const unlimitedClassId = unlimitedClassResult[0].id;

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: unlimitedClassId
    };

    const result = await createEnrollment(input);
    expect(result.student_id).toEqual(studentId);
    expect(result.class_id).toEqual(unlimitedClassId);
  });

  it('should not count inactive enrollments toward capacity', async () => {
    // Create class with capacity of 2
    const limitedClassResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'Limited Class',
        section: 'D',
        semester: 'Fall',
        academic_year: '2024',
        max_students: 2,
        is_active: true
      })
      .returning()
      .execute();
    const limitedClassId = limitedClassResult[0].id;

    // Create additional students
    const student2Result = await db.insert(usersTable)
      .values({
        email: 'student2@test.com',
        password_hash: 'hashed_password_789',
        role: 'student',
        first_name: 'Alice',
        last_name: 'Johnson',
        is_active: true
      })
      .returning()
      .execute();
    const student2Id = student2Result[0].id;

    const student3Result = await db.insert(usersTable)
      .values({
        email: 'student3@test.com',
        password_hash: 'hashed_password_101',
        role: 'student',
        first_name: 'Bob',
        last_name: 'Wilson',
        is_active: true
      })
      .returning()
      .execute();
    const student3Id = student3Result[0].id;

    // Create inactive enrollment directly in database
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentId,
        class_id: limitedClassId,
        is_active: false
      })
      .execute();

    // Should be able to enroll two more students since inactive enrollment doesn't count
    await createEnrollment({
      student_id: student2Id,
      class_id: limitedClassId
    });

    await createEnrollment({
      student_id: student3Id,
      class_id: limitedClassId
    });

    // Verify we have 2 active enrollments
    const activeCount = await db.select({ count: count() })
      .from(enrollmentsTable)
      .where(and(
        eq(enrollmentsTable.class_id, limitedClassId),
        eq(enrollmentsTable.is_active, true)
      ))
      .execute();

    expect(activeCount[0].count).toEqual(2);
  });
});
