
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable } from '../db/schema';
import { getTeacherClasses } from '../handlers/get_teacher_classes';

describe('getTeacherClasses', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return classes for a specific teacher', async () => {
    // Create a teacher user
    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@example.com',
        password_hash: 'hashed_password',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith',
        is_active: true
      })
      .returning()
      .execute();

    // Create a course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Introduction to Mathematics',
        description: 'Basic mathematics course',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create classes for the teacher
    const [class1, class2] = await db.insert(classesTable)
      .values([
        {
          course_id: course.id,
          teacher_id: teacher.id,
          name: 'Math 101 - Section A',
          section: 'A',
          schedule: 'MWF 9:00-10:00',
          room: 'Room 101',
          max_students: 30,
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: course.id,
          teacher_id: teacher.id,
          name: 'Math 101 - Section B',
          section: 'B',
          schedule: 'TTH 10:00-11:30',
          room: 'Room 102',
          max_students: 25,
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        }
      ])
      .returning()
      .execute();

    const result = await getTeacherClasses(teacher.id);

    expect(result).toHaveLength(2);
    
    // Verify first class details
    const resultClass1 = result.find(c => c.section === 'A');
    expect(resultClass1).toBeDefined();
    expect(resultClass1!.name).toEqual('Math 101 - Section A');
    expect(resultClass1!.course_id).toEqual(course.id);
    expect(resultClass1!.teacher_id).toEqual(teacher.id);
    expect(resultClass1!.schedule).toEqual('MWF 9:00-10:00');
    expect(resultClass1!.room).toEqual('Room 101');
    expect(resultClass1!.max_students).toEqual(30);
    expect(resultClass1!.semester).toEqual('Fall');
    expect(resultClass1!.academic_year).toEqual('2024');
    expect(resultClass1!.is_active).toBe(true);
    expect(resultClass1!.created_at).toBeInstanceOf(Date);
    expect(resultClass1!.updated_at).toBeInstanceOf(Date);

    // Verify second class details
    const resultClass2 = result.find(c => c.section === 'B');
    expect(resultClass2).toBeDefined();
    expect(resultClass2!.name).toEqual('Math 101 - Section B');
    expect(resultClass2!.schedule).toEqual('TTH 10:00-11:30');
    expect(resultClass2!.room).toEqual('Room 102');
    expect(resultClass2!.max_students).toEqual(25);
  });

  it('should return empty array when teacher has no classes', async () => {
    // Create a teacher user with no classes
    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'newteacher@example.com',
        password_hash: 'hashed_password',
        role: 'teacher',
        first_name: 'John',
        last_name: 'Doe',
        is_active: true
      })
      .returning()
      .execute();

    const result = await getTeacherClasses(teacher.id);

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('should only return classes for the specified teacher', async () => {
    // Create two teachers
    const [teacher1, teacher2] = await db.insert(usersTable)
      .values([
        {
          email: 'teacher1@example.com',
          password_hash: 'hashed_password',
          role: 'teacher',
          first_name: 'Alice',
          last_name: 'Johnson',
          is_active: true
        },
        {
          email: 'teacher2@example.com',
          password_hash: 'hashed_password',
          role: 'teacher',
          first_name: 'Bob',
          last_name: 'Wilson',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create a course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'ENG101',
        name: 'English Literature',
        description: 'Introduction to English Literature',
        credits: 3,
        is_active: true
      })
      .returning()
      .execute();

    // Create classes for both teachers
    await db.insert(classesTable)
      .values([
        {
          course_id: course.id,
          teacher_id: teacher1.id,
          name: 'English 101 - Section A',
          section: 'A',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: course.id,
          teacher_id: teacher2.id,
          name: 'English 101 - Section B',
          section: 'B',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        }
      ])
      .execute();

    // Get classes for teacher1 only
    const result = await getTeacherClasses(teacher1.id);

    expect(result).toHaveLength(1);
    expect(result[0].teacher_id).toEqual(teacher1.id);
    expect(result[0].section).toEqual('A');
    expect(result[0].name).toEqual('English 101 - Section A');
  });

  it('should include inactive classes for the teacher', async () => {
    // Create a teacher
    const [teacher] = await db.insert(usersTable)
      .values({
        email: 'teacher@example.com',
        password_hash: 'hashed_password',
        role: 'teacher',
        first_name: 'Maria',
        last_name: 'Garcia',
        is_active: true
      })
      .returning()
      .execute();

    // Create a course
    const [course] = await db.insert(coursesTable)
      .values({
        code: 'SCI101',
        name: 'General Science',
        credits: 4,
        is_active: true
      })
      .returning()
      .execute();

    // Create both active and inactive classes
    await db.insert(classesTable)
      .values([
        {
          course_id: course.id,
          teacher_id: teacher.id,
          name: 'Science 101 - Active',
          section: 'A',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: course.id,
          teacher_id: teacher.id,
          name: 'Science 101 - Inactive',
          section: 'B',
          semester: 'Spring',
          academic_year: '2024',
          is_active: false
        }
      ])
      .execute();

    const result = await getTeacherClasses(teacher.id);

    expect(result).toHaveLength(2);
    
    const activeClass = result.find(c => c.is_active === true);
    const inactiveClass = result.find(c => c.is_active === false);
    
    expect(activeClass).toBeDefined();
    expect(activeClass!.name).toEqual('Science 101 - Active');
    
    expect(inactiveClass).toBeDefined();
    expect(inactiveClass!.name).toEqual('Science 101 - Inactive');
  });
});
