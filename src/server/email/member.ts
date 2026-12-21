import { sendEmail } from "@/server/email/service";
import { choirSubject, renderEmail } from "@/server/email/template";

export async function sendMemberInvitationEmail(
  email: string,
  registrationUrl: string,
) {
  await sendEmail({
    to: [{ email }],
    subject: choirSubject("Votre accès à l’espace membre"),
    ...(await renderEmail({
      paragraphs: [
        "Votre adresse e-mail a été ajoutée à la liste des membres de la chorale.",
        "Vous pouvez maintenant créer votre compte, avec cette même adresse e-mail.",
        `Pour savoir comment vos données sont utilisées : ${new URL(registrationUrl).origin}/vie-privee/membres`,
      ],
      button: {
        label: "Créer mon compte",
        url: registrationUrl,
      },
    })),
  });
}

export async function sendMemberWelcomeEmail(
  email: string,
  _firstname: string,
  status: "active" | "pending",
  siteUrl: string,
) {
  await sendEmail({
    to: [{ email }],
    subject: choirSubject("Votre compte est créé"),
    ...(await renderEmail({
      paragraphs: [
        status === "active"
          ? "Votre compte a été créé. Vous pouvez maintenant accéder à votre espace membre."
          : "Votre compte a été créé et attend la validation d’un administrateur.",
      ],
      button: {
        label: "Accéder au site",
        url: siteUrl,
      },
    })),
  });
}
