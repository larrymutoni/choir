import "server-only";

import { dbRequest } from "@/server/db/client";

type ThrottleRule = {
  key: string;
  limit: number;
  windowSeconds: number;
  blockSeconds: number;
};

const FIFTEEN_MINUTES = 15 * 60;
const ONE_HOUR = 60 * 60;

export class TooManyAttemptsError extends Error {
  constructor(public retryAfterSeconds: number) {
    super("Too many attempts");
  }
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");

  return forwarded?.split(",")[0]?.trim() || "unknown";
}

export function loginRules(email: string, ip: string): ThrottleRule[] {
  return [
    { key: `login:email:${email.toLowerCase()}`, limit: 5, windowSeconds: FIFTEEN_MINUTES, blockSeconds: FIFTEEN_MINUTES },
    { key: `login:ip:${ip}`, limit: 20, windowSeconds: FIFTEEN_MINUTES, blockSeconds: FIFTEEN_MINUTES },
  ];
}

export function passwordResetRules(email: string, ip: string): ThrottleRule[] {
  return [
    { key: `reset:email:${email.toLowerCase()}`, limit: 3, windowSeconds: ONE_HOUR, blockSeconds: ONE_HOUR },
    { key: `reset:ip:${ip}`, limit: 10, windowSeconds: ONE_HOUR, blockSeconds: ONE_HOUR },
  ];
}

export function twoFactorCodeRules(userId: string): ThrottleRule[] {
  return [
    { key: `2fa:user:${userId}`, limit: 5, windowSeconds: FIFTEEN_MINUTES, blockSeconds: FIFTEEN_MINUTES },
  ];
}

export async function assertNotBlocked(rules: ThrottleRule[]) {
  const { blockedUntil } = await dbRequest<{ blockedUntil: string | null }>(
    "/v1/auth-throttle/check",
    {
      method: "POST",
      body: JSON.stringify({ keys: rules.map((rule) => rule.key) }),
    },
  );

  if (blockedUntil) {
    const seconds = Math.ceil((new Date(blockedUntil).getTime() - Date.now()) / 1000);

    throw new TooManyAttemptsError(Math.max(seconds, 1));
  }
}

export async function recordAttempt(rules: ThrottleRule[]) {
  await dbRequest("/v1/auth-throttle/record", {
    method: "POST",
    body: JSON.stringify({ rules }),
  });
}

export async function clearAttempts(rules: ThrottleRule[]) {
  await dbRequest("/v1/auth-throttle/clear", {
    method: "POST",
    body: JSON.stringify({ keys: rules.map((rule) => rule.key) }),
  });
}

export function tooManyAttemptsMessage(retryAfterSeconds: number) {
  const minutes = Math.ceil(retryAfterSeconds / 60);

  return `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`;
}
