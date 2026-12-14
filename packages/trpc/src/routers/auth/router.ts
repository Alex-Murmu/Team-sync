import { loginSchema, registerSchema } from "@team-sync/validators";
import { rateLimit } from "../../middleware/rate-limit";
import { publicProcedure, router } from "../../trpc";
import { loginHandler } from "./login.handler";
import { logoutHandler } from "./logout.handler";
import { meHandler } from "./me.handler";
import { signupHandler } from "./signup.handler";

// 5 signups per hour per IP, 10 login attempts per 15 minutes per IP.
const signupRateLimit = rateLimit({
  scope: "signup",
  windowMs: 60 * 60 * 1_000,
  max: 5,
});
const loginRateLimit = rateLimit({
  scope: "login",
  windowMs: 15 * 60 * 1_000,
  max: 10,      
});

export const authRouter = router({
  signup: publicProcedure
    .use(signupRateLimit)
    .input(registerSchema)
    .mutation(signupHandler),

  login: publicProcedure
    .use(loginRateLimit)
    .input(loginSchema)
    .mutation(loginHandler),

  logout: publicProcedure.mutation(logoutHandler),

  me: publicProcedure.query(meHandler),
});
