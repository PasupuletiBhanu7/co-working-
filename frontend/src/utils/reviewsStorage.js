const STORAGE_KEY = 'spaceflow_verified_reviews';

export function getStoredReviews(spaceId = null) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return spaceId ? list.filter((r) => r.spaceId === spaceId) : list;
  } catch {
    return [];
  }
}

export function saveVerifiedReview(review) {
  const existing = getStoredReviews();
  const next = [
    {
      id: `rev_${Date.now()}`,
      verifiedBooking: true,
      createdAt: new Date().toISOString(),
      ...review,
    },
    ...existing,
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next[0];
}
