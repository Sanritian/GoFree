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
  /** 有效期类型：timed 限时（按 expiresAt 到期）/ longterm 长期有效 / oneshot 一次性（手动标记失效） */
  validity: text("validity", { enum: ["timed", "longterm", "oneshot"] })
    .notNull()
    .default("timed"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isDisabled: integer("is_disabled", { mode: "boolean" }).notNull().default(false),
  /** 草稿：前台不展示，后台可编辑后发布 */
  isDraft: integer("is_draft", { mode: "boolean" }).notNull().default(false),
  /** 软删除时间：进入回收站，可恢复或彻底删除 */
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
  publishedAt: integer("published_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
  /** 手动标记失效的时间（一次性/长期线报结束时使用），保留存档 */
  endedAt: integer("ended_at", { mode: "timestamp" }),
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
  validity: text("validity", { enum: ["timed", "longterm", "oneshot"] })
    .notNull()
    .default("timed"),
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

export const feedbacks = sqliteTable("feedbacks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  postId: integer("post_id"),
  kind: text("kind", { enum: ["ended", "broken", "changed", "other"] })
    .notNull()
    .default("other"),
  message: text("message").notNull(),
  contact: text("contact"),
  ip: text("ip").notNull().default(""),
  status: text("status", { enum: ["pending", "handled"] })
    .notNull()
    .default("pending"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  actor: text("actor").notNull().default("admin"),
  action: text("action").notNull(),
  targetType: text("target_type").notNull().default(""),
  targetId: integer("target_id"),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type PostRow = typeof posts.$inferSelect;
export type SubmissionRow = typeof submissions.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
