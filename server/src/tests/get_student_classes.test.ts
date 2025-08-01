
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable, enrollmentsTable } from '../db/schema';
import { getStudentClasses } from '../handlers/get_student_classes';

describe('getStudentClasses', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when student has no enrollments', async () => {
    // Create a student with no enrollments
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'John',
        last_name: 'Student'
      })
      .returning()
      .execute();

    const student = studentResult[0];
    const classes = await getStudentClasses(student.id);

    expect(classes).toEqual([]);
  });

  it('should return classes for enrolled student', async () => {
    // Create student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'John',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create teacher
    const teacherResult = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashedpassword',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Teacher'
      })
      .returning()
      .execute();

    // Create course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Introduction to Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    // Create class
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        teacher_id: teacherResult[0].id,
        name: 'Math 101 - Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollment
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentResult[0].id,
        class_id: classResult[0].id
      })
      .execute();

    const classes = await getStudentClasses(studentResult[0].id);

    expect(classes).toHaveLength(1);
    expect(classes[0].id).toBe(classResult[0].id);
    expect(classes[0].name).toBe('Math 101 - Section A');
    expect(classes[0].section).toBe('A');
    expect(classes[0].semester).toBe('Fall');
    expect(classes[0].academic_year).toBe('2024');
    expect(classes[0].course_id).toBe(courseResult[0].id);
    expect(classes[0].teacher_id).toBe(teacherResult[0].id);
  });

  it('should return multiple classes for student with multiple enrollments', async () => {
    // Create student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'John',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create courses
    const mathCourse = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Introduction to Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    const scienceCourse = await db.insert(coursesTable)
      .values({
        code: 'SCI101',
        name: 'Introduction to Science',
        credits: 4
      })
      .returning()
      .execute();

    // Create classes
    const mathClass = await db.insert(classesTable)
      .values({
        course_id: mathCourse[0].id,
        name: 'Math 101 - Section A',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    const scienceClass = await db.insert(classesTable)
      .values({
        course_id: scienceCourse[0].id,
        name: 'Science 101 - Section B',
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
          student_id: studentResult[0].id,
          class_id: mathClass[0].id
        },
        {
          student_id: studentResult[0].id,
          class_id: scienceClass[0].id
        }
      ])
      .execute();

    const classes = await getStudentClasses(studentResult[0].id);

    expect(classes).toHaveLength(2);
    
    // Sort classes by name for consistent testing
    const sortedClasses = classes.sort((a, b) => a.name.localeCompare(b.name));
    
    expect(sortedClasses[0].name).toBe('Math 101 - Section A');
    expect(sortedClasses[1].name).toBe('Science 101 - Section B');
  });

  it('should only return active classes and enrollments', async () => {
    // Create student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'John',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Introduction to Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    // Create active and inactive classes
    const activeClass = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        name: 'Active Class',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    const inactiveClass = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        name: 'Inactive Class',
        section: 'B',
        semester: 'Fall',
        academic_year: '2024',
        is_active: false
      })
      .returning()
      .execute();

    // Create active enrollment for active class
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentResult[0].id,
        class_id: activeClass[0].id,
        is_active: true
      })
      .execute();

    // Create inactive enrollment for active class
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentResult[0].id,
        class_id: inactiveClass[0].id,
        is_active: false
      })
      .execute();

    const classes = await getStudentClasses(studentResult[0].id);

    // Should only return the active class with active enrollment
    expect(classes).toHaveLength(1);
    expect(classes[0].name).toBe('Active Class');
    expect(classes[0].is_active).toBe(true);
  });

  it('should return classes with null teacher_id', async () => {
    // Create student
    const studentResult = await db.insert(usersTable)
      .values({
        email: 'student@test.com',
        password_hash: 'hashedpassword',
        role: 'student',
        first_name: 'John',
        last_name: 'Student'
      })
      .returning()
      .execute();

    // Create course
    const courseResult = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Introduction to Mathematics',
        credits: 3
      })
      .returning()
      .execute();

    // Create class without teacher
    const classResult = await db.insert(classesTable)
      .values({
        course_id: courseResult[0].id,
        teacher_id: null,
        name: 'Math 101 - No Teacher',
        section: 'A',
        semester: 'Fall',
        academic_year: '2024'
      })
      .returning()
      .execute();

    // Create enrollment
    await db.insert(enrollmentsTable)
      .values({
        student_id: studentResult[0].id,
        class_id: classResult[0].id
      })
      .execute();

    const classes = await getStudentClasses(studentResult[0].id);

    expect(classes).toHaveLength(1);
    expect(classes[0].teacher_id).toBeNull();
    expect(classes[0].name).toBe('Math 101 - No Teacher');
  });
});
