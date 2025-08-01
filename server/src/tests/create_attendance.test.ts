
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable, attendanceTable } from '../db/schema';
import { type CreateAttendanceInput } from '../schema';
import { createAttendance } from '../handlers/create_attendance';
import { eq, and } from 'drizzle-orm';

describe('createAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let teacherId: number;
  let studentId: number;
  let courseId: number;
  let classId: number;

  const setupTestData = async () => {
    // Create teacher
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@example.com',
        password_hash: 'hashed_password',
        role: 'teacher',
        first_name: 'John',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();
    teacherId = teacherResult[0].id;

    // Create student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@example.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Jane',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();
    studentId = studentResult[0].id;

    // Create course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Mathematics 101',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();
    courseId = courseResult[0].id;

    // Create class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'Math Class A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    classId = classResult[0].id;

    // Enroll student in class
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentId,
        class_id: classId,
        is_active: true
      })
      .execute();
  };

  const testInput: CreateAttendanceInput = {
    student_id: 0, // Will be set in tests
    class_id: 0, // Will be set in tests
    date: new Date('2024-01-15'),
    status: 'present',
    notes: 'On time'
  };

  it('should create attendance record successfully', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    const result = await createAttendance(input, teacherId);

    expect(result.student_id).toEqual(studentId);
    expect(result.class_id).toEqual(classId);
    expect(result.date).toEqual(new Date('2024-01-15'));
    expect(result.status).toEqual('present');
    expect(result.notes).toEqual('On time');
    expect(result.recorded_by).toEqual(teacherId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save attendance record to database', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    const result = await createAttendance(input, teacherId);

    const attendanceRecords = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();

    expect(attendanceRecords).toHaveLength(1);
    expect(attendanceRecords[0].student_id).toEqual(studentId);
    expect(attendanceRecords[0].class_id).toEqual(classId);
    expect(attendanceRecords[0].status).toEqual('present');
    expect(attendanceRecords[0].recorded_by).toEqual(teacherId);
    expect(attendanceRecords[0].date).toEqual('2024-01-15'); // Database stores as string
  });

  it('should handle different attendance statuses', async () => {
    await setupTestData();

    const statuses = ['present', 'absent', 'late', 'excused'] as const;

    for (const status of statuses) {
      const input = {
        ...testInput,
        student_id: studentId,
        class_id: classId,
        date: new Date(`2024-01-${15 + statuses.indexOf(status)}`), // Different dates
        status
      };

      const result = await createAttendance(input, teacherId);
      expect(result.status).toEqual(status);
    }
  });

  it('should throw error for invalid recorder', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    await expect(createAttendance(input, 999)).rejects.toThrow(/invalid recorder/i);
  });

  it('should throw error for invalid student', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: 999,
      class_id: classId
    };

    await expect(createAttendance(input, teacherId)).rejects.toThrow(/invalid student/i);
  });

  it('should throw error for invalid class', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: 999
    };

    await expect(createAttendance(input, teacherId)).rejects.toThrow(/invalid class/i);
  });

  it('should throw error for non-enrolled student', async () => {
    await setupTestData();

    // Create another student not enrolled in the class
    const anotherStudentResult = await db.insert(usersTable)
      .values({
        email: 'another@example.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Another',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();

    const input = {
      ...testInput,
      student_id: anotherStudentResult[0].id,
      class_id: classId
    };

    await expect(createAttendance(input, teacherId)).rejects.toThrow(/not enrolled/i);
  });

  it('should throw error for duplicate attendance record', async () => {
    await setupTestData();

    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId
    };

    // Create first attendance record
    await createAttendance(input, teacherId);

    // Try to create duplicate record for same date
    await expect(createAttendance(input, teacherId)).rejects.toThrow(/already exists/i);
  });

  it('should allow attendance for different dates', async () => {
    await setupTestData();

    const input1 = {
      ...testInput,
      student_id: studentId,
      class_id: classId,
      date: new Date('2024-01-15')
    };

    const input2 = {
      ...testInput,
      student_id: studentId,
      class_id: classId,
      date: new Date('2024-01-16')
    };

    const result1 = await createAttendance(input1, teacherId);
    const result2 = await createAttendance(input2, teacherId);

    expect(result1.date).toEqual(new Date('2024-01-15'));
    expect(result2.date).toEqual(new Date('2024-01-16'));
    expect(result1.id).not.toEqual(result2.id);
  });

  it('should handle null notes', async () => {
    await setupTestData();

    const input = {
      student_id: studentId,
      class_id: classId,
      date: new Date('2024-01-15'),
      status: 'present' as const
      // notes omitted
    };

    const result = await createAttendance(input, teacherId);
    expect(result.notes).toBeNull();
  });

  it('should handle date conversion correctly', async () => {
    await setupTestData();

    const testDate = new Date('2024-03-20');
    const input = {
      ...testInput,
      student_id: studentId,
      class_id: classId,
      date: testDate
    };

    const result = await createAttendance(input, teacherId);

    // Verify the returned date matches input
    expect(result.date).toEqual(testDate);
    expect(result.date).toBeInstanceOf(Date);

    // Verify database stores as string
    const dbRecord = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, result.id))
      .execute();

    expect(dbRecord[0].date).toEqual('2024-03-20');
  });
});
