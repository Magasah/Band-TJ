export function clubPhotos(club) {
  if (!club) return [];
  if (Array.isArray(club.photos) && club.photos.length) return club.photos.slice(0, 4);
  if (club.photo) return [club.photo];
  return [];
}

/** Resolve API-relative upload paths and external URLs for <img src>. */
export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/static/')) {
    return `/api${url}`;
  }
  return url;
}

export function clubCover(club) {
  const photos = clubPhotos(club);
  return resolveMediaUrl(photos[0] || null);
}

export function categoryIcon(category) {
  return category === 'football' ? '⚽️' : '🕹';
}
