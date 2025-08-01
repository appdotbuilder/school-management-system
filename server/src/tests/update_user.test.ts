
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserInput } from '../schema';
import { updateUser } from '../handlers/update_user';
import { eq } from 'drizzle-orm';

// Helper to create a test user
const createTestUser = async (): Promise<number> => {
  const result = await db.insert(usersTable)
    .values({
      email: 'test@example.com',
      password_hash: 'hashed_password_placeholder',
      role: 'student',
      first_name: 'John',
      last_name: 'Doe',
      phone: '555-1234',
      address: '123 Test St',
      date_of_birth: '1990-01-01', // Store as string in database
      is_active: true
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update user with all fields', async () => {
    const userId = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: userId,
      email: 'updated@example.com',
      role: 'teacher',
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '555-9999',
      address: '456 New St',
      date_of_birth: new Date('1985-05-15'),
      is_active: false
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(userId);
    expect(result.email).toEqual('updated@example.com');
    expect(result.role).toEqual('teacher');
    expect(result.first_name).toEqual('Jane');
    expect(result.last_name).toEqual('Smith');
    expect(result.phone).toEqual('555-9999');
    expect(result.address).toEqual('456 New St');
    expect(result.date_of_birth).toEqual(new Date('1985-05-15'));
    expect(result.is_active).toEqual(false);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update user with partial fields', async () => {
    const userId = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: userId,
      first_name: 'Updated',
      email: 'newemail@example.com'
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(userId);
    expect(result.email).toEqual('newemail@example.com');
    expect(result.first_name).toEqual('Updated');
    // Original values should remain unchanged
    expect(result.last_name).toEqual('Doe');
    expect(result.role).toEqual('student');
    expect(result.phone).toEqual('555-1234');
    expect(result.is_active).toEqual(true);
  });

  it('should update user with nullable fields', async () => {
    const userId = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: userId,
      phone: null,
      address: null,
      date_of_birth: null
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(userId);
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.date_of_birth).toBeNull();
    // Other fields should remain unchanged
    expect(result.email).toEqual('test@example.com');
    expect(result.first_name).toEqual('John');
    expect(result.last_name).toEqual('Doe');
  });

  it('should save updated user to database', async () => {
    const userId = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: userId,
      first_name: 'DatabaseTest',
      role: 'administrator'
    };

    await updateUser(updateInput);

    // Verify changes were persisted
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].first_name).toEqual('DatabaseTest');
    expect(users[0].role).toEqual('administrator');
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update the updated_at timestamp', async () => {
    const userId = await createTestUser();
    
    // Get original timestamp
    const originalUser = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();
    
    const originalUpdatedAt = originalUser[0].updated_at;
    
    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const updateInput: UpdateUserInput = {
      id: userId,
      first_name: 'TimestampTest'
    };

    const result = await updateUser(updateInput);

    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent user', async () => {
    const updateInput: UpdateUserInput = {
      id: 99999,
      first_name: 'NonExistent'
    };

    await expect(updateUser(updateInput)).rejects.toThrow(/User with id 99999 not found/i);
  });

  it('should handle role change correctly', async () => {
    const userId = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: userId,
      role: 'administrator'
    };

    const result = await updateUser(updateInput);

    expect(result.role).toEqual('administrator');
    
    // Verify in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    expect(users[0].role).toEqual('administrator');
  });

  it('should handle date conversion properly', async () => {
    const userId = await createTestUser();
    
    const testDate = new Date('1995-12-25');
    const updateInput: UpdateUserInput = {
      id: userId,
      date_of_birth: testDate
    };

    const result = await updateUser(updateInput);

    expect(result.date_of_birth).toEqual(testDate);
    expect(result.date_of_birth).toBeInstanceOf(Date);
    
    // Verify date was stored correctly in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    expect(users[0].date_of_birth).toEqual('1995-12-25'); // Stored as string
  });
});
