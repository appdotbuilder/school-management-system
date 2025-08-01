
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { coursesTable } from '../db/schema';
import { type CreateCourseInput } from '../schema';
import { createCourse } from '../handlers/create_course';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateCourseInput = {
  code: 'CS101',
  name: 'Introduction to Computer Science',
  description: 'A foundational course in computer science',
  credits: 3,
  is_active: true
};

describe('createCourse', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a course with all fields', async () => {
    const result = await createCourse(testInput);

    // Basic field validation
    expect(result.code).toEqual('CS101');
    expect(result.name).toEqual('Introduction to Computer Science');
    expect(result.description).toEqual('A foundational course in computer science');
    expect(result.credits).toEqual(3);
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a course with minimal fields', async () => {
    const minimalInput: CreateCourseInput = {
      code: 'MATH101',
      name: 'Calculus I',
      credits: 4
    };

    const result = await createCourse(minimalInput);

    expect(result.code).toEqual('MATH101');
    expect(result.name).toEqual('Calculus I');
    expect(result.description).toBeNull();
    expect(result.credits).toEqual(4);
    expect(result.is_active).toEqual(true); // Should default to true
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save course to database', async () => {
    const result = await createCourse(testInput);

    // Query database to verify course was saved
    const courses = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.id, result.id))
      .execute();

    expect(courses).toHaveLength(1);
    expect(courses[0].code).toEqual('CS101');
    expect(courses[0].name).toEqual('Introduction to Computer Science');
    expect(courses[0].description).toEqual('A foundational course in computer science');
    expect(courses[0].credits).toEqual(3);
    expect(courses[0].is_active).toEqual(true);
    expect(courses[0].created_at).toBeInstanceOf(Date);
    expect(courses[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle null description properly', async () => {
    const inputWithNullDescription: CreateCourseInput = {
      code: 'PHY101',
      name: 'Physics I',
      description: null,
      credits: 3
    };

    const result = await createCourse(inputWithNullDescription);

    expect(result.description).toBeNull();

    // Verify in database
    const courses = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.id, result.id))
      .execute();

    expect(courses[0].description).toBeNull();
  });

  it('should enforce unique course code constraint', async () => {
    // Create first course
    await createCourse(testInput);

    // Try to create another course with same code
    const duplicateInput: CreateCourseInput = {
      code: 'CS101', // Same code as testInput
      name: 'Different Course Name',
      credits: 2
    };

    await expect(createCourse(duplicateInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });

  it('should handle is_active false', async () => {
    const inactiveInput: CreateCourseInput = {
      code: 'OLD101',
      name: 'Deprecated Course',
      credits: 1,
      is_active: false
    };

    const result = await createCourse(inactiveInput);

    expect(result.is_active).toEqual(false);

    // Verify in database
    const courses = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.id, result.id))
      .execute();

    expect(courses[0].is_active).toEqual(false);
  });
});
