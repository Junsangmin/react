import type { TagId } from "../domain/models";

export const TAG_LABEL: Record<TagId, string> = {
  price: "가격",
  fuel: "연비",
  design: "디자인",
  family: "가족 반대",
  timing: "타이밍",
  other: "기타",
};

export const ALL_TAGS: TagId[] = ["price", "fuel", "design", "family", "timing", "other"];
