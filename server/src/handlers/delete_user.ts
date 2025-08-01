
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteUser = async (id: number): Promise<User> => {
  try {
    // Soft delete user by setting is_active to false
    const result = await db.update(usersTable)
      .set({ 
        is_active: false,
        updated_at: new Date()
      })
      .where(eq(usersTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`User with id ${id} not found`);
    }

    // Convert date fields from string to Date for schema compliance
    const user = result[0];
    return {
      ...user,
      date_of_birth: user.date_of_birth ? new Date(user.date_of_birth) : null
    };
  } catch (error) {
    console.error('User deletion failed:', error);
    throw error;
  }
};
