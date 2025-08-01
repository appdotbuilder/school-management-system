
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { coursesTable } from '../db/schema';
import { type CreateCourseInput, type UpdateCourseInput } from '../schema';
import { updateCourse } from '../handlers/update_course';
import { eq } from 'drizzle-orm';

// Helper function to create a test course
const createTestCourse = async (): Promise<number> => {
  const courseData: CreateCourseInput = {
    code: 'CS101',
    name: 'Introduction to Computer Science',
    description: 'Basic computer science concepts',
    credits: 3,
    is_active: true
  };

  const result = await db.insert(coursesTable)
    .values({
      ...courseData,
      updated_at: new Date()
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateCourse', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update course name and code', async () => {
    const courseId = await createTestCourse();

    const updateInput: UpdateCourseInput = {
      id: courseId,
      code: 'CS102',
      name: 'Advanced Computer Science'
    };

    const result = await updateCourse(updateInput);

    expect(result.id).toEqual(courseId);
    expect(result.code).toEqual('CS102');
    expect(result.name).toEqual('Advanced Computer Science');
    expect(result.description).toEqual('Basic computer science concepts'); // Should remain unchanged
    expect(result.credits).toEqual(3); // Should remain unchanged
    expect(result.is_active).toBe(true); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update description and credits', async () => {
    const courseId = await createTestCourse();

    const updateInput: UpdateCourseInput = {
      id: courseId,
      description: 'Updated description for computer science',
      credits: 4
    };

    const result = await updateCourse(updateInput);

    expect(result.id).toEqual(courseId);
    expect(result.code).toEqual('CS101'); // Should remain unchanged
    expect(result.name).toEqual('Introduction to Computer Science'); // Should remain unchanged
    expect(result.description).toEqual('Updated description for computer science');
    expect(result.credits).toEqual(4);
    expect(result.is_active).toBe(true); // Should remain unchanged
  });

  it('should update is_active status', async () => {
    const courseId = await createTestCourse();

    const updateInput: UpdateCourseInput = {
      id: courseId,
      is_active: false
    };

    const result = await updateCourse(updateInput);

    expect(result.id).toEqual(courseId);
    expect(result.is_active).toBe(false);
    expect(result.code).toEqual('CS101'); // Should remain unchanged
    expect(result.name).toEqual('Introduction to Computer Science'); // Should remain unchanged
  });

  it('should save changes to database', async () => {
    const courseId = await createTestCourse();

    const updateInput: UpdateCourseInput = {
      id: courseId,
      code: 'MATH101',
      name: 'Mathematics Fundamentals',
      description: null,
      credits: 2,
      is_active: false
    };

    await updateCourse(updateInput);

    // Verify changes were persisted
    const courses = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.id, courseId))
      .execute();

    expect(courses).toHaveLength(1);
    const course = courses[0];
    expect(course.code).toEqual('MATH101');
    expect(course.name).toEqual('Mathematics Fundamentals');
    expect(course.description).toBeNull();
    expect(course.credits).toEqual(2);
    expect(course.is_active).toBe(false);
    expect(course.updated_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    const courseId = await createTestCourse();

    const updateInput: UpdateCourseInput = {
      id: courseId,
      name: 'Only Name Changed'
    };

    const result = await updateCourse(updateInput);

    expect(result.name).toEqual('Only Name Changed');
    expect(result.code).toEqual('CS101'); // Original value
    expect(result.description).toEqual('Basic computer science concepts'); // Original value
    expect(result.credits).toEqual(3); // Original value
    expect(result.is_active).toBe(true); // Original value
  });

  it('should throw error when course does not exist', async () => {
    const updateInput: UpdateCourseInput = {
      id: 999999,
      name: 'Non-existent Course'
    };

    expect(updateCourse(updateInput)).rejects.toThrow(/course with id 999999 not found/i);
  });

  it('should update updated_at timestamp', async () => {
    const courseId = await createTestCourse();

    // Get original timestamp
    const originalCourse = await db.select()
      .from(coursesTable)
      .where(eq(coursesTable.id, courseId))
      .execute();
    
    const originalTimestamp = originalCourse[0].updated_at;

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateCourseInput = {
      id: courseId,
      name: 'Updated Name'
    };

    const result = await updateCourse(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalTimestamp.getTime());
  });
});
