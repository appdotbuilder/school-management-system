
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, attendanceTable } from '../db/schema';
import { type UpdateAttendanceInput } from '../schema';
import { updateAttendance } from '../handlers/update_attendance';
import { eq } from 'drizzle-orm';

describe('updateAttendance', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update attendance status', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    const [classRecord] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'Math Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const [attendance] = await db.insert(attendanceTable)
      .values({
        student_id: user.id,
        class_id: classRecord.id,
        date: '2024-01-15',
        status: 'absent',
        recorded_by: teacher.id
      })
      .returning()
      .execute();

    const input: UpdateAttendanceInput = {
      id: attendance.id,
      status: 'present',
      notes: 'Student arrived late but was present'
    };

    const result = await updateAttendance(input);

    expect(result.id).toEqual(attendance.id);
    expect(result.student_id).toEqual(user.id);
    expect(result.class_id).toEqual(classRecord.id);
    expect(result.status).toEqual('present');
    expect(result.notes).toEqual('Student arrived late but was present');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update only status when notes not provided', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    const [classRecord] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'Math Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const [attendance] = await db.insert(attendanceTable)
      .values({
        student_id: user.id,
        class_id: classRecord.id,
        date: '2024-01-15',
        status: 'absent',
        notes: 'Original note',
        recorded_by: teacher.id
      })
      .returning()
      .execute();

    const input: UpdateAttendanceInput = {
      id: attendance.id,
      status: 'late'
    };

    const result = await updateAttendance(input);

    expect(result.status).toEqual('late');
    expect(result.notes).toEqual('Original note'); // Should preserve original notes
  });

  it('should save updated attendance to database', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    const [course] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    const [classRecord] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        teacher_id: teacher.id,
        name: 'Math Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const [attendance] = await db.insert(attendanceTable)
      .values({
        student_id: user.id,
        class_id: classRecord.id,
        date: '2024-01-15',
        status: 'absent',
        recorded_by: teacher.id
      })
      .returning()
      .execute();

    const input: UpdateAttendanceInput = {
      id: attendance.id,
      status: 'excused',
      notes: 'Medical appointment'
    };

    await updateAttendance(input);

    // Verify changes in database
    const updatedRecords = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, attendance.id))
      .execute();

    expect(updatedRecords).toHaveLength(1);
    expect(updatedRecords[0].status).toEqual('excused');
    expect(updatedRecords[0].notes).toEqual('Medical appointment');
    expect(updatedRecords[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when attendance record not found', async () => {
    const input: UpdateAttendanceInput = {
      id: 999,
      status: 'present'
    };

    await expect(updateAttendance(input)).rejects.toThrow(/attendance record not found/i);
  });
});
