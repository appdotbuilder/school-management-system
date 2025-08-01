
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable, gradesTable } from '../db/schema';
import { type CreateGradeInput } from '../schema';
import { createGrade } from '../handlers/create_grade';
import { eq, and } from 'drizzle-orm';

describe('createGrade', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let teacherId: number;
  let studentId: number;
  let classId: number;

  beforeEach(async () => {
    // Create test teacher
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashedpassword',
        role: 'teacher',
        first_name: 'John',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();
    teacherId = teacherResult[0].id;

    // Create test student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'Jane',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();
    studentId = studentResult[0].id;

    // Create test course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Introduction to Computer Science',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create test class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        teacher_id: teacherId,
        name: 'CS101 - Section A',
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
  });

  const testInput: CreateGradeInput = {
    student_id: 0, // Will be set in tests
    class_id: 0, // Will be set in tests
    assignment_name: 'Midterm Exam',
    points_earned: 85,
    points_possible: 100,
    grade_percentage: null,
    letter_grade: 'B',
    status: 'draft',
    comments: 'Good work, but could improve on problem 3'
  };

  it('should create a grade successfully', async () => {
    const input = { ...testInput, student_id: studentId, class_id: classId };
    const result = await createGrade(input, teacherId);

    expect(result.student_id).toEqual(studentId);
    expect(result.class_id).toEqual(classId);
    expect(result.assignment_name).toEqual('Midterm Exam');
    expect(result.points_earned).toEqual(85);
    expect(result.points_possible).toEqual(100);
    expect(result.letter_grade).toEqual('B');
    expect(result.status).toEqual('draft');
    expect(result.graded_by).toEqual(teacherId);
    expect(result.comments).toEqual('Good work, but could improve on problem 3');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.graded_at).toBeNull();
  });

  it('should calculate grade percentage automatically when points are provided', async () => {
    const input = { 
      ...testInput, 
      student_id: studentId, 
      class_id: classId,
      points_earned: 90,
      points_possible: 100,
      grade_percentage: null
    };
    const result = await createGrade(input, teacherId);

    expect(result.grade_percentage).toEqual(90);
  });

  it('should use provided grade percentage over calculated one', async () => {
    const input = { 
      ...testInput, 
      student_id: studentId, 
      class_id: classId,
      points_earned: 85,
      points_possible: 100,
      grade_percentage: 88
    };
    const result = await createGrade(input, teacherId);

    expect(result.grade_percentage).toEqual(88);
  });

  it('should set graded_at when status is published', async () => {
    const input: CreateGradeInput = { 
      ...testInput, 
      student_id: studentId, 
      class_id: classId,
      status: 'published'
    };
    const result = await createGrade(input, teacherId);

    expect(result.status).toEqual('published');
    expect(result.graded_at).toBeInstanceOf(Date);
  });

  it('should save grade to database', async () => {
    const input = { ...testInput, student_id: studentId, class_id: classId };
    const result = await createGrade(input, teacherId);

    const grades = await db.select()
      .from(gradesTable)
      .where(eq(gradesTable.id, result.id))
      .execute();

    expect(grades).toHaveLength(1);
    expect(grades[0].assignment_name).toEqual('Midterm Exam');
    expect(grades[0].points_earned).toEqual(85);
    expect(grades[0].points_possible).toEqual(100);
    expect(grades[0].graded_by).toEqual(teacherId);
  });

  it('should throw error when teacher is not assigned to class', async () => {
    // Create another teacher
    const otherTeacherResult = await db.insert(usersTable)
      .values({
        email: 'other@test.com',
        password_hash: 'hashedpassword',
        role: 'teacher',
        first_name: 'Other',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();

    const input = { ...testInput, student_id: studentId, class_id: classId };
    
    await expect(createGrade(input, otherTeacherResult[0].id))
      .rejects.toThrow(/teacher is not assigned to this class/i);
  });

  it('should throw error when student is not enrolled in class', async () => {
    // Create another student
    const otherStudentResult = await db.insert(usersTable)
      .values({
        email: 'other.student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'Other',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();

    const input = { ...testInput, student_id: otherStudentResult[0].id, class_id: classId };
    
    await expect(createGrade(input, teacherId))
      .rejects.toThrow(/student is not enrolled in this class/i);
  });

  it('should handle null points_earned', async () => {
    const input = { 
      ...testInput, 
      student_id: studentId, 
      class_id: classId,
      points_earned: null,
      grade_percentage: 75
    };
    const result = await createGrade(input, teacherId);

    expect(result.points_earned).toBeNull();
    expect(result.grade_percentage).toEqual(75);
  });

  it('should round calculated grade percentage to 2 decimal places', async () => {
    const input = { 
      ...testInput, 
      student_id: studentId, 
      class_id: classId,
      points_earned: 87,
      points_possible: 90,
      grade_percentage: null
    };
    const result = await createGrade(input, teacherId);

    expect(result.grade_percentage).toEqual(96.67); // 87/90 * 100 = 96.666...
  });
});
