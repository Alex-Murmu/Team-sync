import { registerUser } from "@team-sync/auth";
import type { RegisterInput } from "@team-sync/types";
import type { Context } from "../../context";
import { setAuthCookie } from "../../lib/cookies";
import { toTRPCError } from "./errors";

export async function signupHandler({input,ctx,}: {input: RegisterInput;ctx: Context;}) {
  try {
    const { user, token } = await registerUser(input);
    console.log("Signup check ",token , user)

    setAuthCookie(ctx.res, token);
    ctx.res.status(201);
    // The response carries a bearer token, so it must never be cached.
    ctx.res.setHeader("Cache-Control", "no-store");

    return { user, token };
  } catch (error) {
    throw toTRPCError(error);
  }
}
