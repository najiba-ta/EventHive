import { pool } from "../../config/db";
import { UserRole } from "../../types";

export interface PublicUserRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface UserWithPasswordRow extends PublicUserRow {
  password: string;
}

interface CreateUserParams {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export async function findUserByEmail(
  email: string
): Promise<UserWithPasswordRow | null> {
  const query = `
    SELECT id, name, email, password, role, created_at, updated_at
    FROM users
    WHERE LOWER(email) = LOWER($1)
  `;

  const result = await pool.query<UserWithPasswordRow>(query, [email]);
  return result.rows[0] ?? null;
}

export async function createUser(
  params: CreateUserParams
): Promise<PublicUserRow> {
  const query = `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
  `;

  const values = [params.name, params.email, params.password, params.role];
  const result = await pool.query<PublicUserRow>(query, values);

  return result.rows[0];
}
