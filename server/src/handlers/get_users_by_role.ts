
import { db } from '../db';
import { usersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type GetUsersByRoleInput, type User } from '../schema';

export const getUsersByRole = async (input: GetUsersByRoleInput): Promise<User[]> => {
  try {
    const results = await db.select()
      .from(usersTable)
      .where(eq(usersTable.role, input.role))
      .execute();

    // Convert date_of_birth from string to Date if it exists
    return results.map(user => ({
      ...user,
      date_of_birth: user.date_of_birth ? new Date(user.date_of_birth) : null
    }));
  } catch (error) {
    console.error('Get users by role failed:', error);
    throw error;
  }
};
