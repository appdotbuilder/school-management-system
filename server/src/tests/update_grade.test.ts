
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, gradesTable } from '../db/schema';
import { type UpdateGradeInput } from '../schema';
import { updateGrade } from '../handlers/update_grade';
import { eq } from 'drizzle-orm';

describe('updateGrade', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testGradeId: number;
  let testUserId: number;
  let testTeacherId: number;
  let testCourseId: number;
  let testClassId: number;

  beforeEach(async () => {
    // Create test user (student)
    const userResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Test',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create test teacher
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash456',
        role: 'teacher',
        first_name: 'Test',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();
    testTeacherId = teacherResult[0].id;

    // Create test course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'TEST101',
        name: 'Test Course',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();
    testCourseId = courseResult[0].id;

    // Create test class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: testCourseId,
        teacher_id: testTeacherId,
        name: 'Test Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    testClassId = classResult[0].id;

    // Create test grade
    const gradeResult = await db.insert(gradesTable)
      .values({
        student_id: testUserId,
        class_id: testClassId,
        assignment_name: 'Test Assignment',
        points_possible: 100,
        status: 'draft',
        graded_by: testTeacherId
      })
      .returning()
      .execute();
    testGradeId = gradeResult[0].id;
  });

  it('should update grade with basic fields', async () => {
    const input: UpdateGradeInput = {
      id: testGradeId,
      points_earned: 85,
      grade_percentage: 85.0,
      letter_grade: 'B'
    };

    const result = await updateGrade(input);

    expect(result.id).toEqual(testGradeId);
    expect(result.points_earned).toEqual(85);
    expect(result.grade_percentage).toEqual(85.0);
    expect(result.letter_grade).toEqual('B');
    expect(result.status).toEqual('draft'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update status to published and set graded_at', async () => {
    const input: UpdateGradeInput = {
      id: testGradeId,
      status: 'published'
    };

    const result = await updateGrade(input);

    expect(result.status).toEqual('published');
    expect(result.graded_at).toBeInstanceOf(Date);
  });

  it('should update comments', async () => {
    const input: UpdateGradeInput = {
      id: testGradeId,
      comments: 'Great improvement!'
    };

    const result = await updateGrade(input);

    expect(result.comments).toEqual('Great improvement!');
  });

  it('should handle null values', async () => {
    const input: UpdateGradeInput = {
      id: testGradeId,
      points_earned: null,
      grade_percentage: null,
      letter_grade: null,
      comments: null
    };

    const result = await updateGrade(input);

    expect(result.points_earned).toBeNull();
    expect(result.grade_percentage).toBeNull();
    expect(result.letter_grade).toBeNull();
    expect(result.comments).toBeNull();
  });

  it('should save updates to database', async () => {
    const input: UpdateGradeInput = {
      id: testGradeId,
      points_earned: 92,
      letter_grade: 'A-',
      status: 'published'
    };

    await updateGrade(input);

    // Verify in database
    const grades = await db.select()
      .from(gradesTable)
      .where(eq(gradesTable.id, testGradeId))
      .execute();

    expect(grades).toHaveLength(1);
    const grade = grades[0];
    expect(parseFloat(grade.points_earned!.toString())).toEqual(92);
    expect(grade.letter_grade).toEqual('A-');
    expect(grade.status).toEqual('published');
    expect(grade.graded_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent grade', async () => {
    const input: UpdateGradeInput = {
      id: 99999,
      points_earned: 85
    };

    await expect(updateGrade(input)).rejects.toThrow(/Grade with id 99999 not found/);
  });

  it('should update only provided fields', async () => {
    // First, set some initial values
    await db.update(gradesTable)
      .set({
        points_earned: 75,
        letter_grade: 'C',
        comments: 'Initial comment'
      })
      .where(eq(gradesTable.id, testGradeId))
      .execute();

    // Update only points_earned
    const input: UpdateGradeInput = {
      id: testGradeId,
      points_earned: 90
    };

    const result = await updateGrade(input);

    expect(result.points_earned).toEqual(90);
    expect(result.letter_grade).toEqual('C'); // Should remain unchanged
    expect(result.comments).toEqual('Initial comment'); // Should remain unchanged
  });
});
