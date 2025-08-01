
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';

export const getUsers = async (): Promise<User[]> => {
  try {
    const results = await db.select()
      .from(usersTable)
      .execute();

    // Convert date fields and return users
    return results.map(user => ({
      ...user,
      date_of_birth: user.date_of_birth ? new Date(user.date_of_birth) : null,
      created_at: new Date(user.created_at),
      updated_at: new Date(user.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch users:', error);
    throw error;
  }
};
