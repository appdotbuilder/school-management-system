
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable } from '../db/schema';
import { getEnrollmentsByClass } from '../handlers/get_enrollments_by_class';

describe('getEnrollmentsByClass', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all enrollments for a specific class', async () => {
    // Create test users
    const [student1, student2] = await db.insert(usersTable)
      .values([
        {
          email: 'student1@test.com',
          password_hash: 'hashed_password',
          role: 'student',
          first_name: 'John',
          last_name: 'Doe',
          is_active: true
        },
        {
          email: 'student2@test.com',
          password_hash: 'hashed_password',
          role: 'student',
          first_name: 'Jane',
          last_name: 'Smith',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create test course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Computer Science 101',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create test class
    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        name: 'CS101 - Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    // Create enrollments
    const [enrollment1, enrollment2] = await db.insert(enrollmentsTable)
      .values([
        {
          student_id: student1.id,
          class_id: testClass.id,
          is_active: true
        },
        {
          student_id: student2.id,
          class_id: testClass.id,
          is_active: true
        }
      ])
      .returning()
      .execute();

    const result = await getEnrollmentsByClass(testClass.id);

    expect(result).toHaveLength(2);
    
    // Check that both enrollments are returned
    const enrollmentIds = result.map(e => e.id).sort();
    const expectedIds = [enrollment1.id, enrollment2.id].sort();
    expect(enrollmentIds).toEqual(expectedIds);

    // Verify enrollment properties
    result.forEach(enrollment => {
      expect(enrollment.class_id).toEqual(testClass.id);
      expect(enrollment.is_active).toBe(true);
      expect(enrollment.enrollment_date).toBeInstanceOf(Date);
      expect(enrollment.created_at).toBeInstanceOf(Date);
      expect([student1.id, student2.id]).toContain(enrollment.student_id);
    });
  });

  it('should return empty array for class with no enrollments', async () => {
    // Create test course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS102',
        name: 'Computer Science 102',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create test class without enrollments
    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        name: 'CS102 - Section B',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    const result = await getEnrollmentsByClass(testClass.id);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return enrollments for the specified class', async () => {
    // Create test student
    const [student] = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashed_password',
        role: 'student',
        first_name: 'John',
        last_name: 'Doe',
        is_active: true
      })
      .returning()
      .execute();

    // Create test courses
    const [course1, course2] = await db.insert(coursesTable)
      .values([
        {
          code: 'CS101',
          name: 'Computer Science 101',
          credits: 3,
          is_active: true
        },
        {
          code: 'CS102',
          name: 'Computer Science 102',
          credits: 3,
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create test classes
    const [class1, class2] = await db.insert(classesTable)
      .values([
        {
          course_id: course1.id,
          name: 'CS101 - Section A',
          section: 'A',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: course2.id,
          name: 'CS102 - Section A',
          section: 'A',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create enrollments in both classes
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
          is_active: true
        }
      ])
      .execute();

    // Get enrollments for class1 only
    const result = await getEnrollmentsByClass(class1.id);

    expect(result).toHaveLength(1);
    expect(result[0].class_id).toEqual(class1.id);
    expect(result[0].student_id).toEqual(student.id);
  });

  it('should include both active and inactive enrollments', async () => {
    // Create test students
    const [student1, student2] = await db.insert(usersTable)
      .values([
        {
          email: 'student1@test.com',
          password_hash: 'hashed_password',
          role: 'student',
          first_name: 'John',
          last_name: 'Doe',
          is_active: true
        },
        {
          email: 'student2@test.com',
          password_hash: 'hashed_password',
          role: 'student',
          first_name: 'Jane',
          last_name: 'Smith',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create test course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Computer Science 101',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create test class
    const [testClass] = await db.insert(classesTable)
      .values({
        course_id: course.id,
        name: 'CS101 - Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    // Create active and inactive enrollments
    await db.insert(enrollmentsTable)
      .values([
        {
          student_id: student1.id,
          class_id: testClass.id,
          is_active: true
        },
        {
          student_id: student2.id,
          class_id: testClass.id,
          is_active: false
        }
      ])
      .execute();

    const result = await getEnrollmentsByClass(testClass.id);

    expect(result).toHaveLength(2);
    
    // Verify we have both active and inactive enrollments
    const activeEnrollments = result.filter(e => e.is_active);
    const inactiveEnrollments = result.filter(e => !e.is_active);
    
    expect(activeEnrollments).toHaveLength(1);
    expect(inactiveEnrollments).toHaveLength(1);
  });
});
