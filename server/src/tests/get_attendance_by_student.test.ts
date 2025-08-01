
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, attendanceTable } from '../db/schema';
import { type GetAttendanceByStudentInput } from '../schema';
import { getAttendanceByStudent } from '../handlers/get_attendance_by_student';

describe('getAttendanceByStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch attendance records for a student', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash456',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Introduction to Computer Science',
        credits: 3
      })
      .returning()
      .execute();

    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'CS101 Fall 2023',
        section: 'A',
        semester: 'Fall',
        academic_year: '2023'
      })
      .returning()
      .execute();

    // Create attendance records (dates as strings in YYYY-MM-DD format)
    await db.insert(attendanceTable)
      .values([
        {
          student_id: user.id,
          class_id: class1.id,
          date: '2023-09-01', // String format for date column
          status: 'present',
          recorded_by: teacher.id,
          notes: 'On time'
        },
        {
          student_id: user.id,
          class_id: class1.id,
          date: '2023-09-02', // String format for date column
          status: 'late',
          recorded_by: teacher.id,
          notes: '5 minutes late'
        }
      ])
      .execute();

    const input: GetAttendanceByStudentInput = {
      student_id: user.id
    };

    const result = await getAttendanceByStudent(input);

    expect(result).toHaveLength(2);
    expect(result[0].student_id).toEqual(user.id);
    expect(result[0].class_id).toEqual(class1.id);
    expect(result[0].status).toEqual('present');
    expect(result[0].notes).toEqual('On time');
    expect(result[0].date).toEqual(new Date('2023-09-01'));

    expect(result[1].student_id).toEqual(user.id);
    expect(result[1].status).toEqual('late');
    expect(result[1].notes).toEqual('5 minutes late');
    expect(result[1].date).toEqual(new Date('2023-09-02'));
  });

  it('should filter by class_id when provided', async () => {
    // Create prerequisite data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Alice',
        last_name: 'Johnson'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash456',
        role: 'teacher',
        first_name: 'Bob',
        last_name: 'Wilson'
      })
      .returning()
      .execute();

    const [course1] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Calculus I',
        credits: 4
      })
      .returning()
      .execute();

    const [course2] = await db.insert(coursesTable)
      .values({
        code: 'PHYS101',
        name: 'Physics I',
        credits: 4
      })
      .returning()
      .execute();

    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course1.id,
        teacher_id: teacher.id,
        name: 'MATH101 Fall 2023',
        section: 'A',
        semester: 'Fall',
        academic_year: '2023'
      })
      .returning()
      .execute();

    const [class2] = await db.insert(classesTable)
      .values({
        course_id: course2.id,
        teacher_id: teacher.id,
        name: 'PHYS101 Fall 2023',
        section: 'B',
        semester: 'Fall',
        academic_year: '2023'
      })
      .returning()
      .execute();

    // Create attendance records for both classes
    await db.insert(attendanceTable)
      .values([
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-01',
          status: 'present',
          recorded_by: teacher.id
        },
        {
          student_id: student.id,
          class_id: class2.id,
          date: '2023-09-01',
          status: 'absent',
          recorded_by: teacher.id
        }
      ])
      .execute();

    const input: GetAttendanceByStudentInput = {
      student_id: student.id,
      class_id: class1.id
    };

    const result = await getAttendanceByStudent(input);

    expect(result).toHaveLength(1);
    expect(result[0].class_id).toEqual(class1.id);
    expect(result[0].status).toEqual('present');
  });

  it('should filter by date range when provided', async () => {
    // Create prerequisite data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Charlie',
        last_name: 'Brown'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash456',
        role: 'teacher',
        first_name: 'Diana',
        last_name: 'Prince'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'ENG101',
        name: 'English Composition',
        credits: 3
      })
      .returning()
      .execute();

    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'ENG101 Fall 2023',
        section: 'A',
        semester: 'Fall',
        academic_year: '2023'
      })
      .returning()
      .execute();

    // Create attendance records across different dates
    await db.insert(attendanceTable)
      .values([
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-08-30', // Before range
          status: 'present',
          recorded_by: teacher.id
        },
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-05', // In range
          status: 'late',
          recorded_by: teacher.id
        },
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-12', // In range
          status: 'present',
          recorded_by: teacher.id
        },
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-20', // After range
          status: 'absent',
          recorded_by: teacher.id
        }
      ])
      .execute();

    const input: GetAttendanceByStudentInput = {
      student_id: student.id,
      start_date: new Date('2023-09-01'),
      end_date: new Date('2023-09-15')
    };

    const result = await getAttendanceByStudent(input);

    expect(result).toHaveLength(2);
    expect(result.every(record => 
      record.date >= new Date('2023-09-01') && 
      record.date <= new Date('2023-09-15')
    )).toBe(true);
  });

  it('should return empty array when no attendance records exist', async () => {
    // Create just a student without any attendance records
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Empty',
        last_name: 'Student'
      })
      .returning()
      .execute();

    const input: GetAttendanceByStudentInput = {
      student_id: student.id
    };

    const result = await getAttendanceByStudent(input);

    expect(result).toHaveLength(0);
  });

  it('should handle combined filters correctly', async () => {
    // Create prerequisite data
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Multi',
        last_name: 'Filter'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash456',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'HIST101',
        name: 'World History',
        credits: 3
      })
      .returning()
      .execute();

    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'HIST101 Fall 2023',
        section: 'A',
        semester: 'Fall',
        academic_year: '2023'
      })
      .returning()
      .execute();

    // Create attendance records
    await db.insert(attendanceTable)
      .values([
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-05',
          status: 'present',
          recorded_by: teacher.id
        },
        {
          student_id: student.id,
          class_id: class1.id,
          date: '2023-09-20', // Outside date range
          status: 'absent',
          recorded_by: teacher.id
        }
      ])
      .execute();

    const input: GetAttendanceByStudentInput = {
      student_id: student.id,
      class_id: class1.id,
      start_date: new Date('2023-09-01'),
      end_date: new Date('2023-09-15')
    };

    const result = await getAttendanceByStudent(input);

    expect(result).toHaveLength(1);
    expect(result[0].date).toEqual(new Date('2023-09-05'));
    expect(result[0].status).toEqual('present');
  });
});
