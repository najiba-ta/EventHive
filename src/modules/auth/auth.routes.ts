import { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import { loginController, signupController } from "./auth.controller";
import { loginSchema, signupSchema } from "./auth.validation";

export const authRoutes = Router();

authRoutes.post("/signup", validate({ body: signupSchema }), signupController);
authRoutes.post("/login", validate({ body: loginSchema }), loginController);
