const LEGACY_ROLE_MAP = {
  pembeli: 'kud',
  kopdes: 'kud',
  kios: 'kud',
  logistik: 'kud'
};

export function normalizeRole(role) {
  if (typeof role !== 'string') return null;
  const normalized = role.trim().toLowerCase();
  return LEGACY_ROLE_MAP[normalized] || normalized;
}
