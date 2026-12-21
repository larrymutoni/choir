import { Env, isAuthorized, json } from "./http";

import { checkThrottle, clearThrottle, recordThrottle } from "./throttle";

import { deletePublicFile, putPublicFile, servePublicFile } from "./public-files";

import {
  archiveResponses,
  createCategory,
  createDocument,
  createResponse,
  deleteCategory,
  handleResponse,
  listDocuments,
  listResponses,
  updateCategory,
  updateDocument,
} from "./documents";

import {
  deleteUserAvatar,
  serveUserAvatar,
  updateUserPassword,
  uploadUserAvatar,
} from "./account";

import {
  createCustomRole,
  deleteCustomRole,
  listCustomRoles,
  updateCustomRole,
} from "./roles";

import {
  checkAuthorizedEmail,
  createUser,
  findUserByEmail,
  listUsers,
  updateUserProfile,
  updateUserRole,
  updateUserStatus,
} from "./users";

import {
  addAuthorizedEmail,
  deleteAuthorizedEmail,
  listAuthorizedEmails,
} from "./emails";

import { createSession, deleteSession, findSession } from "./sessions";
import { technicalStats } from "./technical";

import {
  consumeTwoFactorChallenge,
  createTrustedDevice,
  createTwoFactorChallenge,
  failTwoFactorChallenge,
  findTrustedDevice,
  getSecurityState,
  getTwoFactorChallenge,
  revokeTrustedDevice,
  updateTwoFactorState,
} from "./security";

import {
  consumePasswordResetToken,
  createPasswordResetToken,
  findPasswordResetToken,
} from "./password-resets";

import {
  clearCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEvent,
  listCalendarEvents,
  listPublicCalendarEvents,
  splitCalendarSeries,
  truncateCalendarSeries,
  updateCalendarEvent,
  upsertCalendarException,
} from "./calendar";

import { createImportedCalendarEvents } from "./calendar-import";

import {
  approveMemberUser,
  createMember,
  deleteMember,
  importMembers,
  listMembers,
  rejectMemberUser,
  updateMember,
  updateMemberPlannedRole,
} from "./members";

import {
  createSong,
  deleteResourceFile,
  deleteSong,
  handlePublicResourceRequest,
  listResources,
  serveResourceFile,
  updateResourceFile,
  updateSong,
  uploadResourceFile,
} from "./resources";

import {
  createNotification,
  listUnreadNotifications,
  markNotificationSeen,
} from "./notifications";

import {
  listSiteContent,
  updateSiteContent,
} from "./content";

import {
  createGalleryAlbum,
  deleteGalleryAlbum,
  deleteGalleryMedia,
  handlePublicGalleryRequest,
  listGallery,
  reorderGalleryAlbums,
  updateGalleryAlbum,
} from "./gallery";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      /*
       * PUBLIC ROUTES PROTECTED
       * BY SHORT-LIVED SIGNED TOKENS
       */

      const publicResourceResponse = await handlePublicResourceRequest(
        request,
        env,
      );

      if (publicResourceResponse) {
        return publicResourceResponse;
      }

      const publicFileResponse = await servePublicFile(request, env);

      if (publicFileResponse) {
        return publicFileResponse;
      }

      const publicGalleryResponse =
        await handlePublicGalleryRequest(
          request,
          env,
        );

      if (publicGalleryResponse) {
        return publicGalleryResponse;
      }

      /*
       * INTERNAL API
       */

      if (!isAuthorized(request, env)) {
        return json(
          {
            error: "Unauthorized",
          },
          401,
        );
      }

      const url = new URL(request.url);

      if (request.method === "GET" && url.pathname === "/health") {
        const dbResult = await env.DB.prepare("SELECT 1 AS ok").first<{
          ok: number;
        }>();

        await env.PUBLIC_STORAGE.list({
          limit: 1,
        });

        await env.PRIVATE_STORAGE.list({
          limit: 1,
        });

        return json({
          ok: dbResult?.ok === 1,

          services: {
            d1: dbResult?.ok === 1,

            public_storage: true,

            private_storage: true,
          },
        });
      }

      /*
       * SITE CONTENT
       */

      if (
        request.method === "GET" &&
        url.pathname === "/v1/site-content"
      ) {
        return listSiteContent(
          request,
          env,
        );
      }

      if (
        request.method === "PUT" &&
        url.pathname === "/v1/site-content"
      ) {
        return updateSiteContent(
          request,
          env,
        );
      }

      /*
       * RESOURCES
       */

      if (request.method === "GET" && url.pathname === "/v1/resources") {
        return listResources(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/resources/songs") {
        return createSong(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/resources/songs"
      ) {
        return updateSong(request, env);
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/resources/songs"
      ) {
        return deleteSong(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/resource-files") {
        return uploadResourceFile(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/resource-files") {
        return updateResourceFile(request, env);
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/resource-files"
      ) {
        return deleteResourceFile(request, env);
      }

      if (
        request.method === "GET" &&
        url.pathname.startsWith("/v1/resource-files/")
      ) {
        const id = decodeURIComponent(
          url.pathname.slice("/v1/resource-files/".length),
        );

        if (!id) {
          return json(
            {
              error: "Resource ID is required",
            },
            400,
          );
        }

        return serveResourceFile(request, env, id, true);
      }

      /*
       * MEMBERS
       */

      if (request.method === "GET" && url.pathname === "/v1/members") {
        return listMembers(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/members") {
        return createMember(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/members") {
        return updateMember(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname ===
          "/v1/members/planned-role"
      ) {
        return updateMemberPlannedRole(
          request,
          env,
        );
      }

      if (request.method === "DELETE" && url.pathname === "/v1/members") {
        return deleteMember(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/members/approve-user"
      ) {
        return approveMemberUser(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/members/reject-user"
      ) {
        return rejectMemberUser(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/members/import") {
        return importMembers(request, env);
      }

      /*
       * CALENDAR
       */

      if (request.method === "GET" && url.pathname === "/v1/calendar-events/public") {
        return listPublicCalendarEvents(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/calendar-events") {
        return listCalendarEvents(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/calendar-events/by-id"
      ) {
        return getCalendarEvent(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/calendar-events") {
        return createCalendarEvent(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/calendar-events/import"
      ) {
        return createImportedCalendarEvents(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/calendar-events"
      ) {
        return updateCalendarEvent(request, env);
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/calendar-events/all"
      ) {
        return clearCalendarEvents(
          request,
          env,
        );
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/calendar-events"
      ) {
        return deleteCalendarEvent(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/calendar-exceptions"
      ) {
        return upsertCalendarException(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/calendar-events/truncate"
      ) {
        return truncateCalendarSeries(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/calendar-events/split"
      ) {
        return splitCalendarSeries(request, env);
      }

      /*
       * NOTIFICATIONS
       */

      if (
        request.method === "GET" &&
        url.pathname === "/v1/notifications"
      ) {
        return listUnreadNotifications(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/notifications"
      ) {
        return createNotification(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/notifications/seen"
      ) {
        return markNotificationSeen(request, env);
      }

      /*
       * EMAILS
       */

      if (
        request.method === "POST" &&
        url.pathname === "/v1/emails/authorized"
      ) {
        return checkAuthorizedEmail(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/emails") {
        return listAuthorizedEmails(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/emails") {
        return addAuthorizedEmail(request, env);
      }

      if (request.method === "DELETE" && url.pathname === "/v1/emails") {
        return deleteAuthorizedEmail(request, env);
      }

      /*
       * CUSTOM ROLES
       */

      if (
        request.method === "GET" &&
        url.pathname === "/v1/custom-roles"
      ) {
        return listCustomRoles(
          request,
          env,
        );
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/custom-roles"
      ) {
        return createCustomRole(
          request,
          env,
        );
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/custom-roles"
      ) {
        return updateCustomRole(
          request,
          env,
        );
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/custom-roles"
      ) {
        return deleteCustomRole(
          request,
          env,
        );
      }

      /*
       * USERS
       */

      if (request.method === "POST" && url.pathname === "/v1/users/by-email") {
        return findUserByEmail(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/users") {
        return listUsers(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/users") {
        return createUser(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/users/status") {
        return updateUserStatus(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/users/role") {
        return updateUserRole(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/technical/stats") {
        return technicalStats(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/users/profile") {
        return updateUserProfile(request, env);
      }

      if (request.method === "PATCH" && url.pathname === "/v1/users/password") {
        return updateUserPassword(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/users/avatar") {
        return serveUserAvatar(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/users/avatar") {
        return uploadUserAvatar(request, env);
      }

      if (request.method === "DELETE" && url.pathname === "/v1/users/avatar") {
        return deleteUserAvatar(request, env);
      }

      /*
       * SESSIONS
       */

      if (request.method === "POST" && url.pathname === "/v1/sessions") {
        return createSession(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/sessions/by-token"
      ) {
        return findSession(request, env);
      }

      if (request.method === "DELETE" && url.pathname === "/v1/sessions") {
        return deleteSession(request, env);
      }

      /*
       * ACCOUNT SECURITY / 2FA
       */

      if (url.pathname.startsWith("/v1/public-files/")) {
        const key = decodeURIComponent(url.pathname.slice("/v1/public-files/".length));

        if (request.method === "PUT") {
          return putPublicFile(request, env, key);
        }

        if (request.method === "DELETE") {
          return deletePublicFile(env, key);
        }
      }

      if (url.pathname === "/v1/documents") {
        if (request.method === "GET") {
          return listDocuments(request, env);
        }

        if (request.method === "POST") {
          return createDocument(request, env);
        }

        if (request.method === "PATCH") {
          return updateDocument(request, env);
        }
      }

      if (url.pathname === "/v1/document-categories") {
        if (request.method === "POST") {
          return createCategory(request, env);
        }

        if (request.method === "PATCH") {
          return updateCategory(request, env);
        }

        if (request.method === "DELETE") {
          return deleteCategory(request, env);
        }
      }

      if (url.pathname === "/v1/document-responses") {
        if (request.method === "GET") {
          return listResponses(request, env);
        }

        if (request.method === "POST") {
          return createResponse(request, env);
        }
      }

      if (request.method === "POST" && url.pathname === "/v1/document-responses/archive") {
        return archiveResponses(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/document-responses/handled") {
        return handleResponse(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/auth-throttle/check") {
        return checkThrottle(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/auth-throttle/record") {
        return recordThrottle(request, env);
      }

      if (request.method === "POST" && url.pathname === "/v1/auth-throttle/clear") {
        return clearThrottle(request, env);
      }

      if (request.method === "GET" && url.pathname === "/v1/security") {
        return getSecurityState(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/security/challenges"
      ) {
        return createTwoFactorChallenge(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/security/challenges/get"
      ) {
        return getTwoFactorChallenge(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/security/challenges/fail"
      ) {
        return failTwoFactorChallenge(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/security/challenges/consume"
      ) {
        return consumeTwoFactorChallenge(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/security/two-factor"
      ) {
        return updateTwoFactorState(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/security/trusted-devices"
      ) {
        return createTrustedDevice(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/security/trusted-devices/by-token"
      ) {
        return findTrustedDevice(request, env);
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/security/trusted-devices"
      ) {
        return revokeTrustedDevice(request, env);
      }

      /*
       * PASSWORD RESET
       */

      if (request.method === "POST" && url.pathname === "/v1/password-resets") {
        return createPasswordResetToken(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/password-resets/by-token"
      ) {
        return findPasswordResetToken(request, env);
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/password-resets/consume"
      ) {
        return consumePasswordResetToken(request, env);
      }

      /*
       * PRIVATE GALLERY
       */

      if (
        request.method === "GET" &&
        url.pathname === "/v1/gallery"
      ) {
        return listGallery(
          request,
          env,
        );
      }

      if (
        request.method === "POST" &&
        url.pathname === "/v1/gallery/albums"
      ) {
        return createGalleryAlbum(
          request,
          env,
        );
      }

      if (
        request.method === "PUT" &&
        url.pathname === "/v1/gallery/albums"
      ) {
        return reorderGalleryAlbums(request, env);
      }

      if (
        request.method === "PATCH" &&
        url.pathname === "/v1/gallery/albums"
      ) {
        return updateGalleryAlbum(
          request,
          env,
        );
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/gallery/albums"
      ) {
        return deleteGalleryAlbum(
          request,
          env,
        );
      }

      if (
        request.method === "DELETE" &&
        url.pathname === "/v1/gallery/media"
      ) {
        return deleteGalleryMedia(
          request,
          env,
        );
      }

      return json(
        {
          error: "Not found",
        },
        404,
      );
    } catch (error) {
      console.error(error);

      return json(
        {
          error: "Internal server error",
        },
        500,
      );
    }
  },
};
