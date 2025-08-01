
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, gradesTable } from '../db/schema';
import { type GetGradesByStudentInput } from '../schema';
import { getGradesByStudent } from '../handlers/get_grades_by_student';

describe('getGradesByStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let studentId: number;
  let teacherId: number;
  let courseId: number;
  let classId1: number;
  let classId2: number;

  beforeEach(async () => {
    // Create test users
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'John',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();
    studentId = studentResult[0].id;

    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hash123',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Teacher',
        is_active: true
      })
      .returning()
      .execute();
    teacherId = teacherResult[0].id;

    // Create test course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Computer Science 101',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();
    courseId = courseResult[0].id;

    // Create test classes
    const class1Result = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'CS101 Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    classId1 = class1Result[0].id;

    const class2Result = await db.insert(classesTable)
      .values({
        course_id: courseId,
        teacher_id: teacherId,
        name: 'CS101 Section B',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();
    classId2 = class2Result[0].id;

    // Create test grades
    await db.insert(gradesTable)
      .values([
        {
          student_id: studentId,
          class_id: classId1,
          assignment_name: 'Homework 1',
          points_earned: 85.5,
          points_possible: 100,
          grade_percentage: 85.5,
          letter_grade: 'B',
          status: 'published',
          graded_by: teacherId
        },
        {
          student_id: studentId,
          class_id: classId1,
          assignment_name: 'Exam 1',
          points_earned: 92.0,
          points_possible: 100,
          grade_percentage: 92.0,
          letter_grade: 'A-',
          status: 'draft',
          graded_by: teacherId
        },
        {
          student_id: studentId,
          class_id: classId2,
          assignment_name: 'Quiz 1',
          points_earned: 78.5,
          points_possible: 100,
          grade_percentage: 78.5,
          letter_grade: 'C+',
          status: 'published',
          graded_by: teacherId
        }
      ])
      .execute();
  });

  it('should get all grades for a student', async () => {
    const input: GetGradesByStudentInput = {
      student_id: studentId
    };

    const result = await getGradesByStudent(input);

    expect(result).toHaveLength(3);
    
    // Check that all grades belong to the student
    result.forEach(grade => {
      expect(grade.student_id).toEqual(studentId);
    });

    // Check numeric conversions
    const homework1 = result.find(g => g.assignment_name === 'Homework 1');
    expect(homework1).toBeDefined();
    expect(typeof homework1!.points_earned).toBe('number');
    expect(typeof homework1!.points_possible).toBe('number');
    expect(typeof homework1!.grade_percentage).toBe('number');
    expect(homework1!.points_earned).toEqual(85.5);
    expect(homework1!.points_possible).toEqual(100);
    expect(homework1!.grade_percentage).toEqual(85.5);
  });

  it('should get grades for a specific class', async () => {
    const input: GetGradesByStudentInput = {
      student_id: studentId,
      class_id: classId1
    };

    const result = await getGradesByStudent(input);

    expect(result).toHaveLength(2);
    
    // Check that all grades belong to the correct student and class
    result.forEach(grade => {
      expect(grade.student_id).toEqual(studentId);
      expect(grade.class_id).toEqual(classId1);
    });

    // Check assignment names
    const assignmentNames = result.map(g => g.assignment_name).sort();
    expect(assignmentNames).toEqual(['Exam 1', 'Homework 1']);
  });

  it('should return empty array for non-existent student', async () => {
    const input: GetGradesByStudentInput = {
      student_id: 99999
    };

    const result = await getGradesByStudent(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for valid student with no grades in specified class', async () => {
    // Create another student with no grades
    const anotherStudentResult = await db.insert(usersTable)
      .values({
        email: 'another@test.com',
        password_hash: 'hash123',
        role: 'student',
        first_name: 'Another',
        last_name: 'Student',
        is_active: true
      })
      .returning()
      .execute();

    const input: GetGradesByStudentInput = {
      student_id: anotherStudentResult[0].id,
      class_id: classId1
    };

    const result = await getGradesByStudent(input);

    expect(result).toHaveLength(0);
  });

  it('should handle null points_earned and grade_percentage correctly', async () => {
    // Create grade with null points_earned
    await db.insert(gradesTable)
      .values({
        student_id: studentId,
        class_id: classId1,
        assignment_name: 'Incomplete Assignment',
        points_earned: null,
        points_possible: 50,
        grade_percentage: null,
        letter_grade: null,
        status: 'draft',
        graded_by: teacherId
      })
      .execute();

    const input: GetGradesByStudentInput = {
      student_id: studentId,
      class_id: classId1
    };

    const result = await getGradesByStudent(input);

    const incompleteGrade = result.find(g => g.assignment_name === 'Incomplete Assignment');
    expect(incompleteGrade).toBeDefined();
    expect(incompleteGrade!.points_earned).toBeNull();
    expect(incompleteGrade!.grade_percentage).toBeNull();
    expect(typeof incompleteGrade!.points_possible).toBe('number');
    expect(incompleteGrade!.points_possible).toEqual(50);
  });
});
