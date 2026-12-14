import { loginUser } from "@team-sync/auth";
import type { LoginInput } from "@team-sync/types";
import type { Context } from "../../context";
import { setAuthCookie } from "../../lib/cookies";
import { toTRPCError } from "./errors";

export async function loginHandler({
  input,
  ctx,
}: {
  input: LoginInput;
  ctx: Context;
}) {
  try {
    const { user, token } = await loginUser(input);

    setAuthCookie(ctx.res, token);
    ctx.res.setHeader("Cache-Control", "no-store");

    return { user, token };
  } catch (error) {
    throw toTRPCError(error);
  }
}
