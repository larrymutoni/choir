import { NextResponse } from "next/server";
import { z } from "zod";

import { createUserSession } from "@/server/auth/session";
import { loginUser } from "@/server/auth/service";
import { getSecurityState } from "@/server/auth/security-repository";
import {
  isCurrentDeviceTrusted,
  issueTwoFactorChallenge,
} from "@/server/auth/two-factor";
import {
  TooManyAttemptsError,
  assertNotBlocked,
  clearAttempts,
  clientIp,
  loginRules,
  recordAttempt,
  tooManyAttemptsMessage,
} from "@/server/auth/throttle";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Adresse email ou mot de passe invalide." },
      { status: 400 },
    );
  }

  const rules = loginRules(parsed.data.email, clientIp(request));

  try {
    await assertNotBlocked(rules);

    const result = await loginUser(parsed.data.email, parsed.data.password);

    if (!result.ok) {
      if (result.reason === "pending") {
        return NextResponse.json(
          { message: "Votre compte est en attente de validation." },
          { status: 403 },
        );
      }

      if (result.reason === "rejected") {
        return NextResponse.json(
          { message: "Votre compte n’est pas autorisé." },
          { status: 403 },
        );
      }

      await recordAttempt(rules);

      return NextResponse.json(
        { message: "Adresse email ou mot de passe incorrect." },
        { status: 401 },
      );
    }

    await clearAttempts(rules.slice(0, 1));

    const security = await getSecurityState(result.user.id);

    if (security.twoFactorEnabled) {
      const trusted = await isCurrentDeviceTrusted(result.user.id);

      if (!trusted) {
        const challenge = await issueTwoFactorChallenge({
          userId: result.user.id,
          email: result.user.email,
          purpose: "login",
        });

        return NextResponse.json({
          ok: true,
          requiresTwoFactor: true,
          challengeId: challenge.id,
          expiresInMinutes: challenge.expiresInMinutes,
        });
      }
    }

    await createUserSession(result.user.id);

    return NextResponse.json({
      ok: true,
      requiresTwoFactor: false,
      user: result.user,
    });
  } catch (error) {
    if (error instanceof TooManyAttemptsError) {
      return NextResponse.json(
        { message: tooManyAttemptsMessage(error.retryAfterSeconds) },
        { status: 429 },
      );
    }

    console.error("Login failed:", error);

    return NextResponse.json(
      { message: "Connexion impossible pour le moment. Réessayez plus tard." },
      { status: 500 },
    );
  }
}
