
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUsersByRole } from '../handlers/get_users_by_role';

// Simple password hash for testing
const testPasswordHash = 'hashed_password_123';

describe('getUsersByRole', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return users filtered by administrator role', async () => {
    // Create test users with different roles
    await db.insert(usersTable).values([
      {
        email: 'admin1@test.com',
        password_hash: testPasswordHash,
        role: 'administrator',
        first_name: 'Admin',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      },
      {
        email: 'admin2@test.com',
        password_hash: testPasswordHash,
        role: 'administrator',
        first_name: 'Admin',
        last_name: 'Two',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      },
      {
        email: 'teacher1@test.com',
        password_hash: testPasswordHash,
        role: 'teacher',
        first_name: 'Teacher',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'administrator' });

    expect(result).toHaveLength(2);
    expect(result[0].role).toEqual('administrator');
    expect(result[1].role).toEqual('administrator');
    expect(result[0].first_name).toEqual('Admin');
    expect(result[1].first_name).toEqual('Admin');
  });

  it('should return users filtered by teacher role', async () => {
    // Create test users with different roles
    await db.insert(usersTable).values([
      {
        email: 'teacher1@test.com',
        password_hash: testPasswordHash,
        role: 'teacher',
        first_name: 'Teacher',
        last_name: 'One',
        phone: '555-0101',
        address: '123 Teacher St',
        date_of_birth: '1985-05-15',
        is_active: true
      },
      {
        email: 'teacher2@test.com',
        password_hash: testPasswordHash,
        role: 'teacher',
        first_name: 'Teacher',
        last_name: 'Two',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: false
      },
      {
        email: 'student1@test.com',
        password_hash: testPasswordHash,
        role: 'student',
        first_name: 'Student',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'teacher' });

    expect(result).toHaveLength(2);
    expect(result[0].role).toEqual('teacher');
    expect(result[1].role).toEqual('teacher');
    expect(result[0].phone).toEqual('555-0101');
    expect(result[0].address).toEqual('123 Teacher St');
    expect(result[0].date_of_birth).toBeInstanceOf(Date);
    expect(result[0].is_active).toBe(true);
    expect(result[1].is_active).toBe(false);
  });

  it('should return users filtered by student role', async () => {
    // Create test users with different roles
    await db.insert(usersTable).values([
      {
        email: 'student1@test.com',
        password_hash: testPasswordHash,
        role: 'student',
        first_name: 'Student',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: '2000-01-01',
        is_active: true
      },
      {
        email: 'admin1@test.com',
        password_hash: testPasswordHash,
        role: 'administrator',
        first_name: 'Admin',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'student' });

    expect(result).toHaveLength(1);
    expect(result[0].role).toEqual('student');
    expect(result[0].first_name).toEqual('Student');
    expect(result[0].date_of_birth).toBeInstanceOf(Date);
  });

  it('should return empty array when no users match role', async () => {
    // Create only administrators
    await db.insert(usersTable).values([
      {
        email: 'admin1@test.com',
        password_hash: testPasswordHash,
        role: 'administrator',
        first_name: 'Admin',
        last_name: 'One',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'student' });

    expect(result).toHaveLength(0);
  });

  it('should include all user fields in response', async () => {
    await db.insert(usersTable).values([
      {
        email: 'test@test.com',
        password_hash: testPasswordHash,
        role: 'teacher',
        first_name: 'Test',
        last_name: 'User',
        phone: '555-1234',
        address: '123 Main St',
        date_of_birth: '1980-01-01',
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'teacher' });

    expect(result).toHaveLength(1);
    const user = result[0];
    expect(user.id).toBeDefined();
    expect(user.email).toEqual('test@test.com');
    expect(user.password_hash).toBeDefined();
    expect(user.role).toEqual('teacher');
    expect(user.first_name).toEqual('Test');
    expect(user.last_name).toEqual('User');
    expect(user.phone).toEqual('555-1234');
    expect(user.address).toEqual('123 Main St');
    expect(user.date_of_birth).toBeInstanceOf(Date);
    expect(user.is_active).toBe(true);
    expect(user.created_at).toBeInstanceOf(Date);
    expect(user.updated_at).toBeInstanceOf(Date);
  });

  it('should properly handle null date_of_birth values', async () => {
    await db.insert(usersTable).values([
      {
        email: 'nulldate@test.com',
        password_hash: testPasswordHash,
        role: 'student',
        first_name: 'Null',
        last_name: 'Date',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      }
    ]).execute();

    const result = await getUsersByRole({ role: 'student' });

    expect(result).toHaveLength(1);
    expect(result[0].date_of_birth).toBeNull();
  });
});
