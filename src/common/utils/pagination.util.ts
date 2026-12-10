
export function getPagination(page: number, limit: number) {
  const skip = (page - 1) * limit;

  return {
    skip,
    take: limit,
  };
}

export function getPaginationMetadata(
  page: number,
  limit: number,
  totalRecords: number,
) {
  return {
    page,
    limit,
    totalRecords,
    totalPages: Math.ceil(totalRecords / limit),
  };
}
