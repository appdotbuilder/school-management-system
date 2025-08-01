
import { db } from '../db';
import { gradesTable, usersTable, classesTable, enrollmentsTable } from '../db/schema';
import { type CreateGradeInput, type Grade } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createGrade(input: CreateGradeInput, gradedBy: number): Promise<Grade> {
  try {
    // Verify that the teacher is assigned to the class
    const teacherClass = await db.select()
      .from(classesTable)
      .where(and(
        eq(classesTable.id, input.class_id),
        eq(classesTable.teacher_id, gradedBy)
      ))
      .execute();

    if (teacherClass.length === 0) {
      throw new Error('Teacher is not assigned to this class');
    }

    // Verify that the student is enrolled in the class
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

    // Calculate grade percentage if points are provided
    let gradePercentage = input.grade_percentage;
    if (input.points_earned !== null && input.points_earned !== undefined && !gradePercentage) {
      gradePercentage = Math.round((input.points_earned / input.points_possible) * 100 * 100) / 100; // Round to 2 decimal places
    }

    // Set graded_at timestamp if status is published
    const gradedAt = input.status === 'published' ? new Date() : null;

    // Insert grade record
    const result = await db.insert(gradesTable)
      .values({
        student_id: input.student_id,
        class_id: input.class_id,
        assignment_name: input.assignment_name,
        points_earned: input.points_earned,
        points_possible: input.points_possible,
        grade_percentage: gradePercentage,
        letter_grade: input.letter_grade || null,
        status: input.status || 'draft',
        graded_by: gradedBy,
        graded_at: gradedAt,
        comments: input.comments || null
      })
      .returning()
      .execute();

    const grade = result[0];
    return {
      ...grade,
      // Convert real (float) fields back to numbers
      points_earned: grade.points_earned,
      points_possible: grade.points_possible,
      grade_percentage: grade.grade_percentage
    };
  } catch (error) {
    console.error('Grade creation failed:', error);
    throw error;
  }
}
