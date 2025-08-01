
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUsers } from '../handlers/get_users';

describe('getUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no users exist', async () => {
    const result = await getUsers();
    expect(result).toEqual([]);
  });

  it('should return all users', async () => {
    // Create test users directly with proper database format
    await db.insert(usersTable)
      .values([
        {
          email: 'admin@school.edu',
          password_hash: 'password123',
          role: 'administrator',
          first_name: 'John',
          last_name: 'Admin',
          phone: '555-0001',
          address: '123 Admin St',
          date_of_birth: '1980-01-15', // String format for date column
          is_active: true
        },
        {
          email: 'teacher@school.edu',
          password_hash: 'password123',
          role: 'teacher',
          first_name: 'Jane',
          last_name: 'Teacher',
          phone: '555-0002',
          address: '456 Teacher Ave',
          date_of_birth: '1985-03-22', // String format for date column
          is_active: true
        },
        {
          email: 'student@school.edu',
          password_hash: 'password123',
          role: 'student',
          first_name: 'Bob',
          last_name: 'Student',
          phone: null,
          address: null,
          date_of_birth: '2000-09-10', // String format for date column
          is_active: true
        }
      ])
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(3);
    
    // Check first user
    const admin = result.find(u => u.email === 'admin@school.edu');
    expect(admin).toBeDefined();
    expect(admin!.role).toBe('administrator');
    expect(admin!.first_name).toBe('John');
    expect(admin!.last_name).toBe('Admin');
    expect(admin!.phone).toBe('555-0001');
    expect(admin!.address).toBe('123 Admin St');
    expect(admin!.date_of_birth).toBeInstanceOf(Date);
    expect(admin!.is_active).toBe(true);
    expect(admin!.created_at).toBeInstanceOf(Date);
    expect(admin!.updated_at).toBeInstanceOf(Date);

    // Check second user
    const teacher = result.find(u => u.email === 'teacher@school.edu');
    expect(teacher).toBeDefined();
    expect(teacher!.role).toBe('teacher');
    expect(teacher!.first_name).toBe('Jane');
    expect(teacher!.last_name).toBe('Teacher');

    // Check third user with nullable fields
    const student = result.find(u => u.email === 'student@school.edu');
    expect(student).toBeDefined();
    expect(student!.role).toBe('student');
    expect(student!.phone).toBeNull();
    expect(student!.address).toBeNull();
    expect(student!.date_of_birth).toBeInstanceOf(Date);
  });

  it('should handle users with null optional fields', async () => {
    // Create user with minimal data
    await db.insert(usersTable)
      .values({
        email: 'minimal@school.edu',
        password_hash: 'password123',
        role: 'student',
        first_name: 'Minimal',
        last_name: 'User',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      })
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(1);
    const user = result[0];
    expect(user.email).toBe('minimal@school.edu');
    expect(user.phone).toBeNull();
    expect(user.address).toBeNull();
    expect(user.date_of_birth).toBeNull();
    expect(user.created_at).toBeInstanceOf(Date);
    expect(user.updated_at).toBeInstanceOf(Date);
  });

  it('should return users ordered by database insertion', async () => {
    // Create users one by one in specific order
    await db.insert(usersTable)
      .values({
        email: 'admin@school.edu',
        password_hash: 'password123',
        role: 'administrator',
        first_name: 'John',
        last_name: 'Admin'
      })
      .execute();

    await db.insert(usersTable)
      .values({
        email: 'teacher@school.edu',
        password_hash: 'password123',
        role: 'teacher',
        first_name: 'Jane',
        last_name: 'Teacher'
      })
      .execute();

    await db.insert(usersTable)
      .values({
        email: 'student@school.edu',
        password_hash: 'password123',
        role: 'student',
        first_name: 'Bob',
        last_name: 'Student'
      })
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(3);
    expect(result[0].email).toBe('admin@school.edu');
    expect(result[1].email).toBe('teacher@school.edu');
    expect(result[2].email).toBe('student@school.edu');
  });
});
