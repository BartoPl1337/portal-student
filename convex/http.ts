import { maxUploadBytes } from "../lib/file-limits";
import { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth, getSiteUrl } from "./auth";

const http = httpRouter();
authComponent.registerRoutesLazy(http, createAuth);

const SAFE_INLINE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function uploadHeaders() {
  return {
    "Access-Control-Allow-Origin": getSiteUrl(),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, X-File-Name, X-Course-Id, X-File-Title, X-File-Description",
  };
}

http.route({
  path: "/files",
  method: "OPTIONS",
  handler: httpAction(
    async () => new Response(null, { status: 204, headers: uploadHeaders() }),
  ),
});

http.route({
  path: "/files",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const headers = uploadHeaders();
    const reject = (status: number) => new Response(null, { status, headers });
    if (!(await authComponent.safeGetAuthUser(ctx))) return reject(401);
    if (Number(request.headers.get("content-length")) > maxUploadBytes)
      return reject(413);

    const field = (name: string) =>
      decodeURIComponent(request.headers.get(name) ?? "").trim();
    try {
      const fileName = field("X-File-Name");
      const course = request.headers.get("X-Course-Id");
      if (!fileName || fileName.length > 200) return reject(400);
      const title = field("X-File-Title");
      const description = field("X-File-Description");
      if (
        course !== null &&
        (!title || title.length > 120 || description.length > 300)
      )
        return reject(400);
      const courseId =
        course === null
          ? null
          : await ctx.runQuery(internal.materials.uploadCourse, {
              courseId: course,
            });
      const blob = await request.blob();
      if (blob.size > maxUploadBytes) return reject(413);

      // Identyfikator pochodzi wyłącznie z zapisu treści tego żądania.
      const storageId = await ctx.storage.store(blob);
      try {
        if (courseId) {
          await ctx.runMutation(internal.materials.createCourseResource, {
            courseId,
            storageId,
            fileName,
            title,
            description,
          });
        } else {
          await ctx.runMutation(internal.materials.savePersonalFile, {
            storageId,
            fileName,
          });
        }
      } catch (error) {
        await ctx.storage.delete(storageId);
        throw error;
      }
      return new Response(null, { status: 201, headers });
    } catch (error) {
      if (error instanceof URIError) return reject(400);
      if (error instanceof ConvexError) return reject(403);
      throw error;
    }
  }),
});

http.route({
  path: "/files",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const params = new URL(request.url).searchParams;
    const kind = params.has("resource")
      ? "resource"
      : params.has("avatar")
        ? "avatar"
        : "personal";
    const id = params.get(kind);
    if (!id) return new Response(null, { status: 400 });
    try {
      const file = await ctx.runQuery(internal.materials.resolveDownload, {
        kind,
        id,
      });
      const blob = file && (await ctx.storage.get(file.storageId));
      if (!file || !blob) return new Response(null, { status: 404 });
      const inlineAvatar =
        kind === "avatar" &&
        file.contentType !== null &&
        SAFE_INLINE_IMAGE_TYPES.has(file.contentType);
      return new Response(blob, {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Type": inlineAvatar
            ? file.contentType!
            : "application/octet-stream",
          "Content-Disposition": inlineAvatar
            ? `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`
            : `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      if (error instanceof ConvexError)
        return new Response(null, { status: 404 });
      throw error;
    }
  }),
});

export default http;
