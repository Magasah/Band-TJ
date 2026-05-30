export const AMENITIES_BY_CATEGORY = {
  cyberclub: [
    { id: 'vip', labelKey: 'amenities.vip' },
    { id: 'ps5', labelKey: 'amenities.ps5' },
    { id: 'pc', labelKey: 'amenities.pc' },
    { id: 'hookah', labelKey: 'amenities.hookah' },
    { id: 'bar', labelKey: 'amenities.bar' },
  ],
  football: [
    { id: 'natural_grass', labelKey: 'amenities.naturalGrass' },
    { id: 'artificial_turf', labelKey: 'amenities.artificialTurf' },
    { id: 'shower', labelKey: 'amenities.shower' },
    { id: 'lighting', labelKey: 'amenities.lighting' },
  ],
};

export const DEFAULT_MAP_CENTER = { lat: 38.5598, lng: 68.7870 };

export function amenitiesForCategory(category) {
  return AMENITIES_BY_CATEGORY[category] || AMENITIES_BY_CATEGORY.cyberclub;
}
