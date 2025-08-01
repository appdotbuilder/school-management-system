
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, coursesTable, classesTable } from '../db/schema';
import { type UpdateClassInput } from '../schema';
import { updateClass } from '../handlers/update_class';
import { eq } from 'drizzle-orm';

// Test data
const testTeacher = {
  email: 'teacher@test.com',
  password_hash: 'hashed_password',
  role: 'teacher' as const,
  first_name: 'John',
  last_name: 'Teacher',
  is_active: true
};

const testCourse = {
  code: 'CS101',
  name: 'Computer Science 101',
  description: 'Introduction to Computer Science',
  credits: 3,
  is_active: true
};

const testClass = {
  course_id: 1,
  teacher_id: 1,
  name: 'CS 101 - Fall 2024',
  section: 'A',
  schedule: 'MWF 9:00-10:00',
  room: 'Room 101',
  max_students: 30,
  semester: 'Fall',
  academic_year: '2024',
  is_active: true
};

describe('updateClass', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a class successfully', async () => {
    // Create prerequisite data
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      name: 'Updated CS 101 - Fall 2024',
      section: 'B',
      room: 'Room 202',
      max_students: 25
    };

    const result = await updateClass(updateInput);

    expect(result.id).toEqual(createdClass[0].id);
    expect(result.name).toEqual('Updated CS 101 - Fall 2024');
    expect(result.section).toEqual('B');
    expect(result.room).toEqual('Room 202');
    expect(result.max_students).toEqual(25);
    expect(result.course_id).toEqual(course[0].id);
    expect(result.teacher_id).toEqual(teacher[0].id);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update database record', async () => {
    // Create prerequisite data
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      name: 'Updated Class Name',
      is_active: false
    };

    await updateClass(updateInput);

    const updatedClass = await db.select()
      .from(classesTable)
      .where(eq(classesTable.id, createdClass[0].id))
      .execute();

    expect(updatedClass).toHaveLength(1);
    expect(updatedClass[0].name).toEqual('Updated Class Name');
    expect(updatedClass[0].is_active).toEqual(false);
    expect(updatedClass[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update teacher assignment', async () => {
    // Create prerequisite data
    const teacher1 = await db.insert(usersTable).values(testTeacher).returning().execute();
    const teacher2 = await db.insert(usersTable).values({
      ...testTeacher,
      email: 'teacher2@test.com',
      first_name: 'Jane'
    }).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher1[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      teacher_id: teacher2[0].id
    };

    const result = await updateClass(updateInput);

    expect(result.teacher_id).toEqual(teacher2[0].id);
  });

  it('should allow setting teacher to null', async () => {
    // Create prerequisite data
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      teacher_id: null
    };

    const result = await updateClass(updateInput);

    expect(result.teacher_id).toBeNull();
  });

  it('should throw error for non-existent class', async () => {
    const updateInput: UpdateClassInput = {
      id: 999,
      name: 'Updated Name'
    };

    await expect(updateClass(updateInput)).rejects.toThrow(/Class with id 999 not found/i);
  });

  it('should throw error for non-existent course', async () => {
    // Create prerequisite data
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      course_id: 999
    };

    await expect(updateClass(updateInput)).rejects.toThrow(/Course with id 999 not found/i);
  });

  it('should throw error for non-existent teacher', async () => {
    // Create prerequisite data
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      teacher_id: 999
    };

    await expect(updateClass(updateInput)).rejects.toThrow(/Teacher with id 999 not found/i);
  });

  it('should throw error when assigning non-teacher user', async () => {
    // Create prerequisite data  
    const teacher = await db.insert(usersTable).values(testTeacher).returning().execute();
    const student = await db.insert(usersTable).values({
      ...testTeacher,
      email: 'student@test.com',
      role: 'student' as const,
      first_name: 'Student'
    }).returning().execute();
    const course = await db.insert(coursesTable).values(testCourse).returning().execute();
    const createdClass = await db.insert(classesTable).values({
      ...testClass,
      course_id: course[0].id,
      teacher_id: teacher[0].id
    }).returning().execute();

    const updateInput: UpdateClassInput = {
      id: createdClass[0].id,
      teacher_id: student[0].id
    };

    await expect(updateClass(updateInput)).rejects.toThrow(/is not a teacher/i);
  });
});
