export function firstPage<T>(items: readonly T[], pageSize: number) {
  return {
    content: items.slice(0, pageSize),
    pageNumber: 0,
    pageSize,
    totalElements: items.length,
    totalPages: Math.ceil(items.length / pageSize),
  };
}
