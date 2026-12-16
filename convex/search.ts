import { v } from "convex/values";
import { query } from "./_generated/server";
import {
  getAccessibleCourseIds,
  getEffectiveRole,
  requireAuth,
} from "./lib/auth";

export const globalSearch = query({
  args: {
    term: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const term = args.term.trim();
    if (!term) {
      return {
        courses: [],
        resources: [],
        announcements: [],
        forumPosts: [],
      };
    }

    const role = await getEffectiveRole(ctx, user._id);
    const accessibleCourseIds = await getAccessibleCourseIds(
      ctx,
      user._id,
      role,
    );

    const [courseHits, resourceHits, announcementHits, forumHits] =
      await Promise.all([
        ctx.db
          .query("courses")
          .withSearchIndex("search_name", (q) => q.search("name", term))
          .take(10),
        ctx.db
          .query("courseResources")
          .withSearchIndex("search_title", (q) => q.search("title", term))
          .take(15),
        ctx.db
          .query("courseAnnouncements")
          .withSearchIndex("search_title", (q) => q.search("title", term))
          .take(15),
        ctx.db
          .query("forumPosts")
          .withSearchIndex("search_title", (q) => q.search("title", term))
          .take(15),
      ]);

    const courses = courseHits
      .filter((course) => accessibleCourseIds.has(course._id))
      .slice(0, 6)
      .map((course) => ({
        id: course._id,
        label: course.name,
        href: `/courses?room=${course._id}`,
      }));

    const resources = resourceHits
      .filter((resource) => accessibleCourseIds.has(resource.courseId))
      .slice(0, 6)
      .map((resource) => ({
        id: resource._id,
        label: resource.title,
        href: `/courses?room=${resource.courseId}`,
      }));

    const announcements = announcementHits
      .filter(
        (item) => !item.courseId || accessibleCourseIds.has(item.courseId),
      )
      .slice(0, 6)
      .map((item) => ({
        id: item._id,
        label: item.title,
        href: item.courseId
          ? `/courses?room=${item.courseId}&tab=announcements`
          : "/announcements",
      }));

    const forumPosts = forumHits
      .filter(
        (post) =>
          !post.parentPostId &&
          (!post.courseId || accessibleCourseIds.has(post.courseId)),
      )
      .slice(0, 6)
      .map((post) => ({
        id: post._id,
        label: post.title,
        href: `/forum?thread=${post._id}`,
      }));

    return { courses, resources, announcements, forumPosts };
  },
});
