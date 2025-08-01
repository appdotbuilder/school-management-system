
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type User } from '../schema';

export const createUser = async (input: CreateUserInput): Promise<User> => {
  try {
    // Hash the password (simple hash for demo - in production use bcrypt)
    const password_hash = `hashed_${input.password}`;

    // Insert user record
    const result = await db.insert(usersTable)
      .values({
        email: input.email,
        password_hash,
        role: input.role,
        first_name: input.first_name,
        last_name: input.last_name,
        phone: input.phone || null,
        address: input.address || null,
        date_of_birth: input.date_of_birth ? input.date_of_birth.toISOString().split('T')[0] : null,
        is_active: input.is_active ?? true
      })
      .returning()
      .execute();

    // Convert date string back to Date object for return type
    const user = result[0];
    return {
      ...user,
      date_of_birth: user.date_of_birth ? new Date(user.date_of_birth) : null
    };
  } catch (error) {
    console.error('User creation failed:', error);
    throw error;
  }
};
