
import { db } from '../db';
import { gradesTable } from '../db/schema';
import { type UpdateGradeInput, type Grade } from '../schema';
import { eq } from 'drizzle-orm';

export const updateGrade = async (input: UpdateGradeInput): Promise<Grade> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.points_earned !== undefined) {
      updateData.points_earned = input.points_earned;
    }

    if (input.grade_percentage !== undefined) {
      updateData.grade_percentage = input.grade_percentage;
    }

    if (input.letter_grade !== undefined) {
      updateData.letter_grade = input.letter_grade;
    }

    if (input.status !== undefined) {
      updateData.status = input.status;
      // Set graded_at timestamp when status changes to published
      if (input.status === 'published') {
        updateData.graded_at = new Date();
      }
    }

    if (input.comments !== undefined) {
      updateData.comments = input.comments;
    }

    // Update the grade record
    const result = await db.update(gradesTable)
      .set(updateData)
      .where(eq(gradesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Grade with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers
    const grade = result[0];
    return {
      ...grade,
      points_earned: grade.points_earned ? parseFloat(grade.points_earned.toString()) : null,
      points_possible: parseFloat(grade.points_possible.toString()),
      grade_percentage: grade.grade_percentage ? parseFloat(grade.grade_percentage.toString()) : null
    };
  } catch (error) {
    console.error('Grade update failed:', error);
    throw error;
  }
};
