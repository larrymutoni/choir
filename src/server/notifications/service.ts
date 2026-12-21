import "server-only";

import { getUsersForAdmin } from "@/server/auth/service";
import { sendEmail } from "@/server/email/service";
import { choirSubject, renderEmail } from "@/server/email/template";
import {
  createMemberNotification,
  type NotificationKind,
} from "@/server/notifications/repository";

type MemberUpdateInput = {
  message: string;
  href: string;
  kind: NotificationKind;
  createdByUserId: string;
  appUrl: string;
  sendEmail: boolean;
  subject?: string;
};

const BATCH_SIZE = 10;

export async function notifyMembersOfUpdate({
  message,
  href,
  kind,
  createdByUserId,
  appUrl,
  sendEmail: shouldSendEmail,
  subject = "Mise à jour de votre espace membre",
}: MemberUpdateInput) {
  const users = await getUsersForAdmin();

  const recipients = users.filter(
    (user) => user.status === "active",
  );

  if (recipients.length === 0) {
    return {
      recipients: 0,
      emailsSent: 0,
      emailsFailed: 0,
    };
  }

  await createMemberNotification({
    id: crypto.randomUUID(),
    message,
    href,
    kind,
    createdByUserId,
    recipientUserIds: recipients.map((recipient) => recipient.id),
    createdAt: new Date().toISOString(),
  });

  if (!shouldSendEmail) {
    return {
      recipients: recipients.length,
      emailsSent: 0,
      emailsFailed: 0,
    };
  }

  const destinationUrl = new URL(href, appUrl).toString();

  const email = await renderEmail({
    paragraphs: [message],
    button: {
      label: "Consulter",
      url: destinationUrl,
    },
  });

  let emailsSent = 0;
  let emailsFailed = 0;

  for (let index = 0; index < recipients.length; index += BATCH_SIZE) {
    const batch = recipients.slice(index, index + BATCH_SIZE);

    const results = await Promise.all(
      batch.map(async (recipient) => {
        try {
          await sendEmail({
            to: [
              {
                email: recipient.email,
                name: `${recipient.firstname} ${recipient.lastname}`.trim(),
              },
            ],

            subject: choirSubject(subject),
            ...email,
          });

          return true;
        } catch (error) {
          console.error(
            `Notification email failed for ${recipient.email}:`,
            error,
          );

          return false;
        }
      }),
    );

    emailsSent += results.filter(Boolean).length;

    emailsFailed += results.filter((result) => !result).length;
  }

  return {
    recipients: recipients.length,
    emailsSent,
    emailsFailed,
  };
}
