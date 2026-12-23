import type { PostWithCategory } from "@/lib/types";
import {
  dayBucket,
  dayString,
  formatEndLabel,
  formatTime,
  type DayBucket,
} from "./format";

/** 首页/列表用的视图模型：在服务端把时间与分组算好，客户端只负责倒计时与开关 */
export type PostView = PostWithCategory & {
  timeLabel: string;
  dayKey: DayBucket;
  dayDate: string;
  endLabel: string;
  remainingMs: number;
};

export function toPostView(post: PostWithCategory, now: Date): PostView {
  return {
    ...post,
    timeLabel: formatTime(post.publishedAt),
    dayKey: dayBucket(post.publishedAt, now),
    dayDate: dayString(post.publishedAt),
    endLabel: post.expiresAt ? formatEndLabel(post.expiresAt, now) : "",
    remainingMs: post.expiresAt ? post.expiresAt.getTime() - now.getTime() : 0,
  };
}
