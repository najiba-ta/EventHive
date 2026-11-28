import { Request, Response } from "express";
import { loginUser, signupUser } from "./auth.service";
import { LoginInput, SignupInput } from "./auth.validation";

export async function signupController(
  req: Request,
  res: Response
): Promise<void> {
  const input = req.body as SignupInput;
  const user = await signupUser(input);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
}

export async function loginController(
  req: Request,
  res: Response
): Promise<void> {
  const input = req.body as LoginInput;
  const result = await loginUser(input);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
}
