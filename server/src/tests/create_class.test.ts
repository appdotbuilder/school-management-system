
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { classesTable, coursesTable, usersTable } from '../db/schema';
import { type CreateClassInput } from '../schema';
import { createClass } from '../handlers/create_class';
import { eq } from 'drizzle-orm';

// Test data
const testCourse = {
  code: 'CS101',
  name: 'Introduction to Computer Science',
  description: 'Basic computer science concepts',
  credits: 3,
  is_active: true
};

const testTeacher = {
  email: 'teacher@test.com',
  password_hash: 'hashed_password',
  role: 'teacher' as const,
  first_name: 'John',
  last_name: 'Teacher',
  phone: null,
  address: null,
  date_of_birth: null,
  is_active: true
};

const testInput: CreateClassInput = {
  course_id: 1, // Will be set after course creation
  teacher_id: 1, // Will be set after teacher creation
  name: 'CS101 - Fall 2024',
  section: 'A',
  schedule: 'MWF 9:00-10:00',
  room: 'Room 101',
  max_students: 30,
  semester: 'Fall',
  academic_year: '2024',
  is_active: true
};

describe('createClass', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a class with all fields', async () => {
    // Create prerequisite course
    const courseResult = await db.insert(coursesTable)
      .values(testCourse)
      .returning()
      .execute();
    
    // Create prerequisite teacher
    const teacherResult = await db.insert(usersTable)
      .values(testTeacher)
      .returning()
      .execute();

    // Update input with actual IDs
    const input = {
      ...testInput,
      course_id: courseResult[0].id,
      teacher_id: teacherResult[0].id
    };

    const result = await createClass(input);

    // Verify all fields
    expect(result.id).toBeDefined();
    expect(result.course_id).toEqual(courseResult[0].id);
    expect(result.teacher_id).toEqual(teacherResult[0].id);
    expect(result.name).toEqual('CS101 - Fall 2024');
    expect(result.section).toEqual('A');
    expect(result.schedule).toEqual('MWF 9:00-10:00');
    expect(result.room).toEqual('Room 101');
    expect(result.max_students).toEqual(30);
    expect(result.semester).toEqual('Fall');
    expect(result.academic_year).toEqual('2024');
    expect(result.is_active).toEqual(true);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a class without optional fields', async () => {
    // Create prerequisite course
    const courseResult = await db.insert(coursesTable)
      .values(testCourse)
      .returning()
      .execute();

    const minimalInput: CreateClassInput = {
      course_id: courseResult[0].id,
      name: 'CS101 - Minimal',
      section: 'B',
      semester: 'Spring',
      academic_year: '2024'
    };

    const result = await createClass(minimalInput);

    expect(result.course_id).toEqual(courseResult[0].id);
    expect(result.teacher_id).toBeNull();
    expect(result.name).toEqual('CS101 - Minimal');
    expect(result.section).toEqual('B');
    expect(result.schedule).toBeNull();
    expect(result.room).toBeNull();
    expect(result.max_students).toBeNull();
    expect(result.is_active).toEqual(true); // Default value
  });

  it('should save class to database', async () => {
    // Create prerequisite course
    const courseResult = await db.insert(coursesTable)
      .values(testCourse)
      .returning()
      .execute();

    const input = {
      ...testInput,
      course_id: courseResult[0].id,
      teacher_id: null // No teacher assigned
    };

    const result = await createClass(input);

    // Query database to verify record was saved
    const classes = await db.select()
      .from(classesTable)
      .where(eq(classesTable.id, result.id))
      .execute();

    expect(classes).toHaveLength(1);
    expect(classes[0].name).toEqual('CS101 - Fall 2024');
    expect(classes[0].section).toEqual('A');
    expect(classes[0].course_id).toEqual(courseResult[0].id);
    expect(classes[0].teacher_id).toBeNull();
  });

  it('should throw error when course does not exist', async () => {
    const input = {
      ...testInput,
      course_id: 999 // Non-existent course ID
    };

    await expect(createClass(input)).rejects.toThrow(/Course with ID 999 does not exist/i);
  });

  it('should throw error when teacher does not exist', async () => {
    // Create prerequisite course
    const courseResult = await db.insert(coursesTable)
      .values(testCourse)
      .returning()
      .execute();

    const input = {
      ...testInput,
      course_id: courseResult[0].id,
      teacher_id: 999 // Non-existent teacher ID
    };

    await expect(createClass(input)).rejects.toThrow(/Teacher with ID 999 does not exist/i);
  });

  it('should throw error when teacher ID belongs to non-teacher user', async () => {
    // Create prerequisite course
    const courseResult = await db.insert(coursesTable)
      .values(testCourse)
      .returning()
      .execute();

    // Create a student user (not a teacher)
    const studentResult = await db.insert(usersTable)
      .values({
        ...testTeacher,
        email: 'student@test.com',
        role: 'student'
      })
      .returning()
      .execute();

    const input = {
      ...testInput,
      course_id: courseResult[0].id,
      teacher_id: studentResult[0].id
    };

    await expect(createClass(input)).rejects.toThrow(/Teacher with ID .* does not exist/i);
  });
});
