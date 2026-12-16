import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { getAccessibleCourseIds, requireProfile } from "./lib/auth";

const RESULT_LIMIT = 6;

const courseSearchHitValidator = v.object({
  id: v.id("courses"),
  label: v.string(),
  href: v.string(),
});

const resourceSearchHitValidator = v.object({
  id: v.id("courseResources"),
  label: v.string(),
  href: v.string(),
});

const announcementSearchHitValidator = v.object({
  id: v.id("courseAnnouncements"),
  label: v.string(),
  href: v.string(),
});

const forumSearchHitValidator = v.object({
  id: v.id("forumPosts"),
  label: v.string(),
  href: v.string(),
});

export const globalSearch = query({
  args: {
    term: v.string(),
  },
  returns: v.object({
    courses: v.array(courseSearchHitValidator),
    resources: v.array(resourceSearchHitValidator),
    announcements: v.array(announcementSearchHitValidator),
    forumPosts: v.array(forumSearchHitValidator),
  }),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const term = args.term.trim();
    if (!term) {
      return {
        courses: [],
        resources: [],
        announcements: [],
        forumPosts: [],
      };
    }

    if (role === "admin") {
      const [courseHits, resourceHits, announcementHits, forumHits] =
        await Promise.all([
          ctx.db
            .query("courses")
            .withSearchIndex("search_name", (q) => q.search("name", term))
            .take(RESULT_LIMIT),
          ctx.db
            .query("courseResources")
            .withSearchIndex("search_title", (q) => q.search("title", term))
            .take(RESULT_LIMIT),
          ctx.db
            .query("courseAnnouncements")
            .withSearchIndex("search_title", (q) => q.search("title", term))
            .take(RESULT_LIMIT),
          ctx.db
            .query("forumPosts")
            .withSearchIndex("search_title", (q) =>
              q.search("title", term).eq("parentPostId", undefined),
            )
            .take(RESULT_LIMIT),
        ]);

      return {
        courses: courseHits.map((course) => ({
          id: course._id,
          label: course.name,
          href: `/courses?room=${course._id}`,
        })),
        resources: resourceHits.map((resource) => ({
          id: resource._id,
          label: resource.title,
          href: `/courses?room=${resource.courseId}`,
        })),
        announcements: announcementHits.map((item) => ({
          id: item._id,
          label: item.title,
          href: item.courseId
            ? `/courses?room=${item.courseId}&tab=announcements`
            : "/announcements",
        })),
        forumPosts: forumHits.map((post) => ({
          id: post._id,
          label: post.title,
          href: `/forum?thread=${post._id}`,
        })),
      };
    }

    const accessibleCourseIds = Array.from(
      await getAccessibleCourseIds(ctx, user._id, role),
    );
    const announcementAndForumPartitions: Array<Id<"courses"> | undefined> = [
      undefined,
      ...accessibleCourseIds,
    ];
    const lowerTerm = term.toLocaleLowerCase("pl-PL");

    const [
      accessibleCourseDocs,
      resourcePartitionHits,
      announcementPartitionHits,
      forumPartitionHits,
    ] = await Promise.all([
      Promise.all(accessibleCourseIds.map((id) => ctx.db.get(id))),
      Promise.all(
        accessibleCourseIds.map((courseId) =>
          ctx.db
            .query("courseResources")
            .withSearchIndex("search_title", (q) =>
              q.search("title", term).eq("courseId", courseId),
            )
            .take(RESULT_LIMIT),
        ),
      ),
      Promise.all(
        announcementAndForumPartitions.map((courseId) =>
          ctx.db
            .query("courseAnnouncements")
            .withSearchIndex("search_title", (q) =>
              q.search("title", term).eq("courseId", courseId),
            )
            .take(RESULT_LIMIT),
        ),
      ),
      Promise.all(
        announcementAndForumPartitions.map((courseId) =>
          ctx.db
            .query("forumPosts")
            .withSearchIndex("search_title", (q) =>
              q
                .search("title", term)
                .eq("courseId", courseId)
                .eq("parentPostId", undefined),
            )
            .take(RESULT_LIMIT),
        ),
      ),
    ]);

    const courses = accessibleCourseDocs
      .filter(
        (course): course is Doc<"courses"> =>
          course !== null &&
          (`${course.name} ${course.shortName ?? ""}`
            .toLocaleLowerCase("pl-PL")
            .includes(lowerTerm)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "pl-PL"))
      .slice(0, RESULT_LIMIT)
      .map((course) => ({
        id: course._id,
        label: course.name,
        href: `/courses?room=${course._id}`,
      }));

    const resources = resourcePartitionHits
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, RESULT_LIMIT)
      .map((resource) => ({
        id: resource._id,
        label: resource.title,
        href: `/courses?room=${resource.courseId}`,
      }));

    const announcements = announcementPartitionHits
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, RESULT_LIMIT)
      .map((item) => ({
        id: item._id,
        label: item.title,
        href: item.courseId
          ? `/courses?room=${item.courseId}&tab=announcements`
          : "/announcements",
      }));

    const forumPosts = forumPartitionHits
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, RESULT_LIMIT)
      .map((post) => ({
        id: post._id,
        label: post.title,
        href: `/forum?thread=${post._id}`,
      }));

    return { courses, resources, announcements, forumPosts };
  },
});
