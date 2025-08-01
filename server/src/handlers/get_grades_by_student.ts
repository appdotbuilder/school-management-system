
import { db } from '../db';
import { gradesTable } from '../db/schema';
import { type GetGradesByStudentInput, type Grade } from '../schema';
import { eq, and, SQL } from 'drizzle-orm';

export async function getGradesByStudent(input: GetGradesByStudentInput): Promise<Grade[]> {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];
    
    // Always filter by student_id
    conditions.push(eq(gradesTable.student_id, input.student_id));
    
    // Filter by class_id if provided
    if (input.class_id) {
      conditions.push(eq(gradesTable.class_id, input.class_id));
    }

    // Build and execute query
    const query = db.select()
      .from(gradesTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions));

    const results = await query.execute();

    // Convert numeric fields back to numbers
    return results.map(grade => ({
      ...grade,
      points_earned: grade.points_earned !== null ? parseFloat(grade.points_earned.toString()) : null,
      points_possible: parseFloat(grade.points_possible.toString()),
      grade_percentage: grade.grade_percentage !== null ? parseFloat(grade.grade_percentage.toString()) : null
    }));
  } catch (error) {
    console.error('Get grades by student failed:', error);
    throw error;
  }
}
