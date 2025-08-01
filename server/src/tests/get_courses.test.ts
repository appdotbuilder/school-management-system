
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { coursesTable } from '../db/schema';
import { type CreateCourseInput } from '../schema';
import { getCourses } from '../handlers/get_courses';

describe('getCourses', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no courses exist', async () => {
    const result = await getCourses();
    expect(result).toEqual([]);
  });

  it('should return active courses', async () => {
    // Create test courses
    await db.insert(coursesTable).values([
      {
        code: 'CS101',
        name: 'Introduction to Computer Science',
        description: 'Basic programming concepts',
        credits: 3,
        is_active: true
      },
      {
        code: 'MATH201',
        name: 'Calculus I',
        description: 'Differential calculus',
        credits: 4,
        is_active: true
      }
    ]).execute();

    const result = await getCourses();

    expect(result).toHaveLength(2);
    expect(result[0].code).toEqual('CS101');
    expect(result[0].name).toEqual('Introduction to Computer Science');
    expect(result[0].description).toEqual('Basic programming concepts');
    expect(result[0].credits).toEqual(3);
    expect(result[0].is_active).toBe(true);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);

    expect(result[1].code).toEqual('MATH201');
    expect(result[1].name).toEqual('Calculus I');
    expect(result[1].credits).toEqual(4);
    expect(result[1].is_active).toBe(true);
  });

  it('should not return inactive courses', async () => {
    // Create one active and one inactive course
    await db.insert(coursesTable).values([
      {
        code: 'CS101',
        name: 'Introduction to Computer Science',
        description: 'Basic programming concepts',
        credits: 3,
        is_active: true
      },
      {
        code: 'OLD101',
        name: 'Obsolete Course',
        description: 'This course is no longer offered',
        credits: 2,
        is_active: false
      }
    ]).execute();

    const result = await getCourses();

    expect(result).toHaveLength(1);
    expect(result[0].code).toEqual('CS101');
    expect(result[0].is_active).toBe(true);
  });

  it('should handle courses with null description', async () => {
    await db.insert(coursesTable).values({
      code: 'TEST101',
      name: 'Test Course',
      description: null,
      credits: 1,
      is_active: true
    }).execute();

    const result = await getCourses();

    expect(result).toHaveLength(1);
    expect(result[0].code).toEqual('TEST101');
    expect(result[0].description).toBeNull();
  });
});
