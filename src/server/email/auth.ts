import { sendEmail } from "@/server/email/service";
import { choirSubject, renderEmail } from "@/server/email/template";
import type { TwoFactorPurpose } from "@/server/auth/security-repository";

export async function sendPasswordResetEmail(
  email: string,
  token: string,
  appUrl: string,
) {
  const resetUrl = `${appUrl}/reinitialiser-mot-de-passe?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: [{ email }],
    subject: choirSubject("Réinitialisation de votre mot de passe"),
    ...(await renderEmail({
      paragraphs: [
        "Vous avez demandé à réinitialiser votre mot de passe.",
        "Ce lien est valable 1 heure.",
      ],
      button: {
        label: "Réinitialiser mon mot de passe",
        url: resetUrl,
      },
    })),
  });
}

function twoFactorPurposeLabel(
  purpose: TwoFactorPurpose,
) {
  if (purpose === "enable") {
    return "activer la double authentification";
  }

  if (purpose === "disable") {
    return "désactiver la double authentification";
  }

  return "terminer votre connexion";
}

export async function sendTwoFactorCodeEmail(
  email: string,
  code: string,
  purpose: TwoFactorPurpose,
) {
  await sendEmail({
    to: [{ email }],
    subject: choirSubject("Votre code de sécurité"),
    ...(await renderEmail({
      paragraphs: [
        `Voici votre code pour ${twoFactorPurposeLabel(purpose)} :`,
      ],
      code,
    })),
  });
}

export async function sendTwoFactorStatusEmail(
  email: string,
  enabled: boolean,
) {
  const action = enabled
    ? "activée"
    : "désactivée";

  await sendEmail({
    to: [{ email }],
    subject: choirSubject(`Double authentification ${action}`),
    ...(await renderEmail({
      paragraphs: [
        `La double authentification a été ${action} sur votre compte.`,
      ],
    })),
  });
}
