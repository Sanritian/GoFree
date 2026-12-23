export type PostSource = "official" | "community";
export type PostValidity = "timed" | "longterm" | "oneshot";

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
  validity: PostValidity;
  isFeatured: boolean;
  publishedAt: Date;
  expiresAt: Date | null;
  /** 手动标记失效时间（一次性/长期线报） */
  endedAt: Date | null;
  /** 已手动标记失效，或限时线报已过 expiresAt */
  isExpired: boolean;
  /* ---- AI 大模型羊毛结构化字段 ---- */
  vendor: string | null;
  offerType: string | null;
  region: string | null;
  requirements: string[];
  value: string | null;
  code: string | null;
  riskNote: string | null;
  tags: string[];
  stockStatus: string;
  verifiedAt: Date | null;
  trustLevel: string | null;
  hasReferral: boolean;
  /** 域名后缀，如 .me / .tech / 子域名 */
  suffix: string | null;
  /** 续费价格 / 续费说明 */
  renewalPrice: string | null;
};

export type Category = { id: number; slug: string; name: string };
