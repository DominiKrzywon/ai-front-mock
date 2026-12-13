import type { AdminPageResult } from "@typings/admin";

export function firstPage<T>(items: readonly T[], pageSize: number): AdminPageResult<T> {
  return {
    content: items.slice(0, pageSize),
    pageNumber: 0,
    pageSize,
    totalElements: items.length,
    totalPages: Math.ceil(items.length / pageSize),
  };
}
