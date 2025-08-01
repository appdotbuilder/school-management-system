
import { db } from '../db';
import { attendanceTable } from '../db/schema';
import { type GetAttendanceByStudentInput, type Attendance } from '../schema';
import { eq, gte, lte, and, type SQL } from 'drizzle-orm';

export async function getAttendanceByStudent(input: GetAttendanceByStudentInput): Promise<Attendance[]> {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];
    
    // Always filter by student_id
    conditions.push(eq(attendanceTable.student_id, input.student_id));

    // Filter by class_id if provided
    if (input.class_id) {
      conditions.push(eq(attendanceTable.class_id, input.class_id));
    }

    // Filter by date range if provided (convert Date to string format)
    if (input.start_date) {
      const startDateStr = input.start_date.toISOString().split('T')[0]; // YYYY-MM-DD format
      conditions.push(gte(attendanceTable.date, startDateStr));
    }

    if (input.end_date) {
      const endDateStr = input.end_date.toISOString().split('T')[0]; // YYYY-MM-DD format
      conditions.push(lte(attendanceTable.date, endDateStr));
    }

    // Build and execute query
    const query = db.select()
      .from(attendanceTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions));

    const results = await query.execute();

    // Convert date strings back to Date objects to match schema
    return results.map(result => ({
      ...result,
      date: new Date(result.date) // Convert string to Date
    }));
  } catch (error) {
    console.error('Failed to get attendance by student:', error);
    throw error;
  }
}
