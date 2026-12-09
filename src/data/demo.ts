const BASE = import.meta.env.BASE_URL;

export const DEMO_PHOTO_FILES = [
  'portrait-1.jpg',
  'portrait-2.jpg',
  'portrait-3.jpg',
  'portrait-4.jpg',
  'portrait-5.jpg',
  'portrait-6.jpg',
];

export const DEMO_PHOTO_URLS = DEMO_PHOTO_FILES.map((file) => `${BASE}demo/${file}`);

export const DEMO_PHOTO_CREDIT = 'Foto contoh: Lorem Picsum (Unsplash).';
