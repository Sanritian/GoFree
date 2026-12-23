import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  summary: text("summary"),
  content: text("content").notNull(),
  url: text("url").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  source: text("source", { enum: ["official", "community"] })
    .notNull()
    .default("official"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isDisabled: integer("is_disabled", { mode: "boolean" }).notNull().default(false),
  publishedAt: integer("published_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const submissions = sqliteTable("submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  url: text("url").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  nickname: text("nickname"),
  contact: text("contact"),
  ip: text("ip").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  status: text("status", { enum: ["pending", "approved", "rejected"] })
    .notNull()
    .default("pending"),
  reviewerNote: text("reviewer_note"),
  postId: integer("post_id"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
});

export type PostRow = typeof posts.$inferSelect;
export type SubmissionRow = typeof submissions.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
