export type PostSource = "official" | "community";

export type PostWithCategory = {
  id: number;
  title: string;
  summary: string | null;
  content: string;
  url: string;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
  source: PostSource;
  isFeatured: boolean;
  publishedAt: Date;
  expiresAt: Date | null;
  /** expiresAt < now */
  isExpired: boolean;
};

export type Category = { id: number; slug: string; name: string };
