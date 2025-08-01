
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test inputs for different user roles
const testUserInputs = {
  administrator: {
    email: 'admin@school.edu',
    password: 'password123',
    role: 'administrator' as const,
    first_name: 'John',
    last_name: 'Admin',
    phone: '555-0101',
    address: '123 Admin St',
    date_of_birth: new Date('1980-01-01'),
    is_active: true
  },
  teacher: {
    email: 'teacher@school.edu',
    password: 'password123',
    role: 'teacher' as const,
    first_name: 'Jane',
    last_name: 'Teacher',
    phone: '555-0102',
    address: '456 Teacher Ave',
    date_of_birth: new Date('1985-05-15'),
    is_active: true
  },
  student: {
    email: 'student@school.edu',
    password: 'password123',
    role: 'student' as const,
    first_name: 'Bob',
    last_name: 'Student',
    phone: null,
    address: null,
    date_of_birth: new Date('2000-09-10'),
    is_active: true
  }
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an administrator user', async () => {
    const input = testUserInputs.administrator;
    const result = await createUser(input);

    // Basic field validation
    expect(result.email).toEqual(input.email);
    expect(result.password_hash).toEqual('hashed_password123');
    expect(result.role).toEqual('administrator');
    expect(result.first_name).toEqual('John');
    expect(result.last_name).toEqual('Admin');
    expect(result.phone).toEqual('555-0101');
    expect(result.address).toEqual('123 Admin St');
    expect(result.date_of_birth).toEqual(new Date('1980-01-01'));
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a teacher user', async () => {
    const input = testUserInputs.teacher;
    const result = await createUser(input);

    expect(result.email).toEqual(input.email);
    expect(result.role).toEqual('teacher');
    expect(result.first_name).toEqual('Jane');
    expect(result.last_name).toEqual('Teacher');
    expect(result.phone).toEqual('555-0102');
    expect(result.address).toEqual('456 Teacher Ave');
    expect(result.date_of_birth).toEqual(new Date('1985-05-15'));
    expect(result.is_active).toEqual(true);
  });

  it('should create a student user', async () => {
    const input = testUserInputs.student;
    const result = await createUser(input);

    expect(result.email).toEqual(input.email);
    expect(result.role).toEqual('student');
    expect(result.first_name).toEqual('Bob');
    expect(result.last_name).toEqual('Student');
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.date_of_birth).toEqual(new Date('2000-09-10'));
    expect(result.is_active).toEqual(true);
  });

  it('should save user to database', async () => {
    const input = testUserInputs.administrator;
    const result = await createUser(input);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual(input.email);
    expect(users[0].password_hash).toEqual('hashed_password123');
    expect(users[0].role).toEqual('administrator');
    expect(users[0].first_name).toEqual('John');
    expect(users[0].last_name).toEqual('Admin');
    expect(users[0].date_of_birth).toEqual('1980-01-01'); // Database stores as string
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle optional fields correctly', async () => {
    const input: CreateUserInput = {
      email: 'minimal@school.edu',
      password: 'password123',
      role: 'student',
      first_name: 'Min',
      last_name: 'User'
      // Omitting optional fields
    };

    const result = await createUser(input);

    expect(result.email).toEqual('minimal@school.edu');
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.date_of_birth).toBeNull();
    expect(result.is_active).toEqual(true); // Should default to true
  });

  it('should throw error for duplicate email', async () => {
    const input = testUserInputs.administrator;
    
    // Create first user
    await createUser(input);

    // Try to create second user with same email
    await expect(createUser(input)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });

  it('should hash the password', async () => {
    const input = testUserInputs.teacher;
    const result = await createUser(input);

    expect(result.password_hash).not.toEqual(input.password);
    expect(result.password_hash).toEqual('hashed_password123');
  });

  it('should handle different date formats', async () => {
    const input: CreateUserInput = {
      email: 'datetest@school.edu',
      password: 'password123',
      role: 'student',
      first_name: 'Date',
      last_name: 'Test',
      date_of_birth: new Date('1995-12-25')
    };

    const result = await createUser(input);

    expect(result.date_of_birth).toEqual(new Date('1995-12-25'));
  });

  it('should convert date correctly between input and database', async () => {
    const testDate = new Date('1990-06-15');
    const input: CreateUserInput = {
      email: 'dateconvert@school.edu',
      password: 'password123',
      role: 'teacher',
      first_name: 'Date',
      last_name: 'Convert',
      date_of_birth: testDate
    };

    const result = await createUser(input);

    // Check that the returned date matches the input date
    expect(result.date_of_birth).toEqual(testDate);
    
    // Verify in database it's stored as string
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users[0].date_of_birth).toEqual('1990-06-15');
  });
});
