// Free Unsplash photos. If one fails to load, <Img> falls back to a gradient.
const u = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMAGES = {
  hero: u('photo-1523050854058-8df90110c9f1', 1800),
  campus: u('photo-1562774053-701939374585', 1400),
  students: u('photo-1522202176988-66273c2fd55f', 1400),
  lecture: u('photo-1524178232363-1fb2b075b655', 1400),
  library: u('photo-1541339907198-e08756dedf3f', 1400),
  classroom: u('photo-1509062522246-3755977927d7', 1400),
  authStudent: u('photo-1427504494785-3a9ca7044f45', 1400),
  authAdmin: u('photo-1454165804606-c3d57bc86b40', 1400),
  cta: u('photo-1541339907198-e08756dedf3f', 1800),
};

// Course card photo picked from the course name/code, so each card looks different.
const COURSE_POOL = [
  { match: /(cs|comput|software|it\b|data|ai\b|bca|mca|b\.?tech)/i, src: u('photo-1517694712202-14dd9538aa97', 800) },
  { match: /(eng|mech|civil|electr|ece|eee)/i, src: u('photo-1581092160562-40aa08e78837', 800) },
  { match: /(sci|phys|chem|bio|lab)/i, src: u('photo-1532094349884-543bc11b234d', 800) },
  { match: /(com|bba|mba|business|manage|finance|account)/i, src: u('photo-1460925895917-afdab827c52f', 800) },
  { match: /(med|nurs|pharm|health)/i, src: u('photo-1576091160399-112ba8d25d1d', 800) },
];
const FALLBACK_POOL = [
  u('photo-1523050854058-8df90110c9f1', 800),
  u('photo-1522202176988-66273c2fd55f', 800),
  u('photo-1524178232363-1fb2b075b655', 800),
  u('photo-1509062522246-3755977927d7', 800),
];

export function courseImage(course) {
  const key = `${course?.name || ''} ${course?.code || ''}`;
  const hit = COURSE_POOL.find((p) => p.match.test(key));
  if (hit) return hit.src;
  const n = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
  return FALLBACK_POOL[n % FALLBACK_POOL.length];
}
