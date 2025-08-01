
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable } from '../db/schema';
import { getEnrollmentsByStudent } from '../handlers/get_enrollments_by_student';

describe('getEnrollmentsByStudent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when student has no enrollments', async () => {
    // Create a student
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    const result = await getEnrollmentsByStudent(student.id);

    expect(result).toHaveLength(0);
  });

  it('should return enrollments for a student', async () => {
    // Create student
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    // Create course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Introduction to Computer Science',
        credits: 3
      })
      .returning()
      .execute();

    // Create class
    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        name: 'CS101 - Fall 2024',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollment
    const enrollmentDate = new Date('2024-01-15');
    const [enrollment] = await db.insert(enrollmentsTable)
      .values({
        student_id: student.id,
        class_id: testClass.id,
        enrollment_date: enrollmentDate,
        is_active: true
      })
      .returning()
      .execute();

    const result = await getEnrollmentsByStudent(student.id);

    expect(result).toHaveLength(1);
    expect(result[0].id).toEqual(enrollment.id);
    expect(result[0].student_id).toEqual(student.id);
    expect(result[0].class_id).toEqual(testClass.id);
    expect(result[0].enrollment_date).toEqual(enrollmentDate);
    expect(result[0].is_active).toBe(true);
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should return multiple enrollments for a student', async () => {
    // Create student
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Bob',
        last_name: 'Johnson'
      })
      .returning()
      .execute();

    // Create courses
    const [course1] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Introduction to Computer Science',
        credits: 3
      })
      .returning()
      .execute();

    const [course2] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Calculus I',
        credits: 4
      })
      .returning()
      .execute();

    // Create classes
    const [class1] = await db.insert(classesTable)
      .values({
        course_id: course1.id,
        name: 'CS101 - Fall 2024',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const [class2] = await db.insert(classesTable)
      .values({
        course_id: course2.id,
        name: 'MATH101 - Fall 2024',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollments
    await db.insert(enrollmentsTable)
      .values([
        {
          student_id: student.id,
          class_id: class1.id,
          is_active: true
        },
        {
          student_id: student.id,
          class_id: class2.id,
          is_active: false
        }
      ])
      .execute();

    const result = await getEnrollmentsByStudent(student.id);

    expect(result).toHaveLength(2);
    expect(result.every(enrollment => enrollment.student_id === student.id)).toBe(true);
    
    // Check that we have both class enrollments
    const classIds = result.map(enrollment => enrollment.class_id).sort();
    expect(classIds).toEqual([class1.id, class2.id].sort());
  });

  it('should not return enrollments for other students', async () => {
    // Create two students
    const [student1] = await db.insert(usersTable)
      .values({
        email: 'student1@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Alice',
        last_name: 'Brown'
      })
      .returning()
      .execute();

    const [student2] = await db.insert(usersTable)
      .values({
        email: 'student2@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'Charlie',
        last_name: 'Wilson'
      })
      .returning()
      .execute();

    // Create course and class
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'ENG101',
        name: 'English Composition',
        credits: 3
      })
      .returning()
      .execute();

    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        name: 'ENG101 - Spring 2024',
        section: 'A',
        semester: 'Spring',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollments for both students
    await db.insert(enrollmentsTable)
      .values([
        {
          student_id: student1.id,
          class_id: testClass.id
        },
        {
          student_id: student2.id,
          class_id: testClass.id
        }
      ])
      .execute();

    // Get enrollments for student1 only
    const result = await getEnrollmentsByStudent(student1.id);

    expect(result).toHaveLength(1);
    expect(result[0].student_id).toEqual(student1.id);
    expect(result[0].class_id).toEqual(testClass.id);
  });
});
