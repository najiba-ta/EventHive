import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { JwtUserPayload, UserRole } from "../../types";
import { AppError } from "../../utils/AppError";
import {
  createUser,
  findUserByEmail,
  PublicUserRow,
} from "./auth.repository";
import { LoginInput, SignupInput } from "./auth.validation";

const BCRYPT_SALT_ROUNDS = 10;

interface LoginResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

export async function signupUser(input: SignupInput): Promise<PublicUserRow> {
  const existingUser = await findUserByEmail(input.email);

  if (existingUser) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const createdUser = await createUser({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    role: input.role,
  });

  return createdUser;
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const user = await findUserByEmail(input.email);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.password);

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  const payload: JwtUserPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
