
import { db } from '../db';
import { attendanceTable } from '../db/schema';
import { type UpdateAttendanceInput, type Attendance } from '../schema';
import { eq } from 'drizzle-orm';

export const updateAttendance = async (input: UpdateAttendanceInput): Promise<Attendance> => {
  try {
    // Check if attendance record exists
    const existingRecord = await db.select()
      .from(attendanceTable)
      .where(eq(attendanceTable.id, input.id))
      .execute();

    if (existingRecord.length === 0) {
      throw new Error('Attendance record not found');
    }

    // Update attendance record
    const result = await db.update(attendanceTable)
      .set({
        status: input.status,
        notes: input.notes,
        updated_at: new Date()
      })
      .where(eq(attendanceTable.id, input.id))
      .returning()
      .execute();

    const attendance = result[0];
    return {
      ...attendance,
      date: new Date(attendance.date), // Convert date string to Date object
      created_at: attendance.created_at,
      updated_at: attendance.updated_at
    };
  } catch (error) {
    console.error('Attendance update failed:', error);
    throw error;
  }
};
