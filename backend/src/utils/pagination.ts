export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export const parsePagination = (
  pageRaw?: unknown,
  limitRaw?: unknown
): PaginationParams => {
  const pageNum = Number(pageRaw);
  const limitNum = Number(limitRaw);

  const page = Number.isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1;
  const limit =
    Number.isFinite(limitNum) && limitNum >= 1
      ? Math.min(Math.floor(limitNum), 50)
      : 10;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};
