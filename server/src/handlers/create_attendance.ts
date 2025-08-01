
import { db } from '../db';
import { attendanceTable, usersTable, classesTable, enrollmentsTable } from '../db/schema';
import { type CreateAttendanceInput, type Attendance } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createAttendance(input: CreateAttendanceInput, recordedBy: number): Promise<Attendance> {
  try {
    // Validate that the recorder is a user (teacher/admin)
    const recorder = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, recordedBy))
      .execute();

    if (recorder.length === 0) {
      throw new Error('Invalid recorder: user not found');
    }

    // Validate that the student exists and is a student
    const student = await db.select()
      .from(usersTable)
      .where(and(
        eq(usersTable.id, input.student_id),
        eq(usersTable.role, 'student')
      ))
      .execute();

    if (student.length === 0) {
      throw new Error('Invalid student: student not found');
    }

    // Validate that the class exists
    const classRecord = await db.select()
      .from(classesTable)
      .where(eq(classesTable.id, input.class_id))
      .execute();

    if (classRecord.length === 0) {
      throw new Error('Invalid class: class not found');
    }

    // Validate that the student is enrolled in the class
    const enrollment = await db.select()
      .from(enrollmentsTable)
      .where(and(
        eq(enrollmentsTable.student_id, input.student_id),
        eq(enrollmentsTable.class_id, input.class_id),
        eq(enrollmentsTable.is_active, true)
      ))
      .execute();

    if (enrollment.length === 0) {
      throw new Error('Student is not enrolled in this class');
    }

    // Convert date to string format for database storage
    const dateString = input.date.toISOString().split('T')[0];

    // Check for duplicate attendance record for the same date
    const existingAttendance = await db.select()
      .from(attendanceTable)
      .where(and(
        eq(attendanceTable.student_id, input.student_id),
        eq(attendanceTable.class_id, input.class_id),
        eq(attendanceTable.date, dateString)
      ))
      .execute();

    if (existingAttendance.length > 0) {
      throw new Error('Attendance record already exists for this student on this date');
    }

    // Insert attendance record
    const result = await db.insert(attendanceTable)
      .values({
        student_id: input.student_id,
        class_id: input.class_id,
        date: dateString,
        status: input.status,
        notes: input.notes || null,
        recorded_by: recordedBy
      })
      .returning()
      .execute();

    // Convert date string back to Date object for return type
    const attendanceRecord = result[0];
    return {
      ...attendanceRecord,
      date: new Date(attendanceRecord.date)
    };
  } catch (error) {
    console.error('Attendance creation failed:', error);
    throw error;
  }
}
