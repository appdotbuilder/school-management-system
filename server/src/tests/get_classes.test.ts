
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { classesTable, coursesTable, usersTable } from '../db/schema';
import { getClasses } from '../handlers/get_classes';
import { eq } from 'drizzle-orm';

describe('getClasses', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no classes exist', async () => {
    const result = await getClasses();
    expect(result).toEqual([]);
  });

  it('should return active classes only', async () => {
    // Create test course
    const courses = await db.insert(coursesTable)
      .values({
        code: 'CS101',
        name: 'Computer Science 101',
        credits: 3
      })
      .returning()
      .execute();

    // Create test teacher
    const teachers = await db.insert(usersTable)
      .values({
        email: 'teacher@test.com',
        password_hash: 'hashedpassword',
        role: 'teacher',
        first_name: 'John',
        last_name: 'Doe'
      })
      .returning()
      .execute();

    // Create active and inactive classes
    await db.insert(classesTable)
      .values([
        {
          course_id: courses[0].id,
          teacher_id: teachers[0].id,
          name: 'CS101 Morning',
          section: 'A',
          semester: 'Fall',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: courses[0].id,
          teacher_id: teachers[0].id,
          name: 'CS101 Evening',
          section: 'B',
          semester: 'Fall',
          academic_year: '2024',
          is_active: false
        }
      ])
      .execute();

    const result = await getClasses();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('CS101 Morning');
    expect(result[0].section).toEqual('A');
    expect(result[0].is_active).toBe(true);
  });

  it('should return all active classes with correct data', async () => {
    // Create test course
    const courses = await db.insert(coursesTable)
      .values({
        code: 'MATH101',
        name: 'Mathematics 101',
        credits: 4
      })
      .returning()
      .execute();

    // Create test teacher
    const teachers = await db.insert(usersTable)
      .values({
        email: 'math.teacher@test.com',
        password_hash: 'hashedpassword',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Smith'
      })
      .returning()
      .execute();

    // Create multiple active classes
    await db.insert(classesTable)
      .values([
        {
          course_id: courses[0].id,
          teacher_id: teachers[0].id,
          name: 'MATH101 Section A',
          section: 'A',
          schedule: 'MWF 9:00-10:00',
          room: 'Room 101',
          max_students: 30,
          semester: 'Spring',
          academic_year: '2024',
          is_active: true
        },
        {
          course_id: courses[0].id,
          teacher_id: teachers[0].id,
          name: 'MATH101 Section B',
          section: 'B',
          schedule: 'TTH 11:00-12:30',
          room: 'Room 102',
          max_students: 25,
          semester: 'Spring',
          academic_year: '2024',
          is_active: true
        }
      ])
      .execute();

    const result = await getClasses();

    expect(result).toHaveLength(2);
    
    // Verify first class
    const classA = result.find(c => c.section === 'A');
    expect(classA).toBeDefined();
    expect(classA!.name).toEqual('MATH101 Section A');
    expect(classA!.course_id).toEqual(courses[0].id);
    expect(classA!.teacher_id).toEqual(teachers[0].id);
    expect(classA!.schedule).toEqual('MWF 9:00-10:00');
    expect(classA!.room).toEqual('Room 101');
    expect(classA!.max_students).toEqual(30);
    expect(classA!.semester).toEqual('Spring');
    expect(classA!.academic_year).toEqual('2024');
    expect(classA!.is_active).toBe(true);
    expect(classA!.created_at).toBeInstanceOf(Date);
    expect(classA!.updated_at).toBeInstanceOf(Date);

    // Verify second class
    const classB = result.find(c => c.section === 'B');
    expect(classB).toBeDefined();
    expect(classB!.name).toEqual('MATH101 Section B');
    expect(classB!.max_students).toEqual(25);
  });

  it('should handle classes without teacher assignment', async () => {
    // Create test course
    const courses = await db.insert(coursesTable)
      .values({
        code: 'ENG101',
        name: 'English 101',
        credits: 3
      })
      .returning()
      .execute();

    // Create class without teacher
    await db.insert(classesTable)
      .values({
        course_id: courses[0].id,
        teacher_id: null,
        name: 'ENG101 Unassigned',
        section: 'TBA',
        semester: 'Fall',
        academic_year: '2024',
        is_active: true
      })
      .execute();

    const result = await getClasses();

    expect(result).toHaveLength(1);
    expect(result[0].teacher_id).toBeNull();
    expect(result[0].name).toEqual('ENG101 Unassigned');
  });

  it('should verify data is saved correctly in database', async () => {
    // Create prerequisites
    const courses = await db.insert(coursesTable)
      .values({
        code: 'PHY101',
        name: 'Physics 101',
        credits: 4
      })
      .returning()
      .execute();

    // Create class
    const insertedClasses = await db.insert(classesTable)
      .values({
        course_id: courses[0].id,
        name: 'Physics Lab',
        section: 'LAB',
        semester: 'Summer',
        academic_year: '2024',
        is_active: true
      })
      .returning()
      .execute();

    // Verify through handler
    const result = await getClasses();
    expect(result).toHaveLength(1);

    // Verify directly in database
    const dbClasses = await db.select()
      .from(classesTable)
      .where(eq(classesTable.id, insertedClasses[0].id))
      .execute();

    expect(dbClasses).toHaveLength(1);
    expect(dbClasses[0].name).toEqual('Physics Lab');
    expect(dbClasses[0].section).toEqual('LAB');
    expect(dbClasses[0].is_active).toBe(true);
  });
});
