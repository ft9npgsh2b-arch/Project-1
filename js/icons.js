// ============================================================
// ТОНКИЕ ЛИНЕЙНЫЕ ИКОНКИ для фильтров
// Каждая иконка — маленький SVG 32×32. Цвет берётся от текста (currentColor),
// поэтому у выбранной кнопки иконка автоматически меняет цвет.
// ============================================================

const ICON_PATHS = {
  // Сложность: 1, 2 или 3 лепестка-капельки
  easy:   '<path d="M16 6c4 5 4 10 0 13-4-3-4-8 0-13Z"/><path d="M9 26h14" />',
  medium: '<path d="M11 7c3 4 3 8 0 11-3-3-3-7 0-11Z"/><path d="M21 7c3 4 3 8 0 11-3-3-3-7 0-11Z"/><path d="M8 26h16"/>',
  hard:   '<path d="M8 8c3 4 3 8 0 11-3-3-3-7 0-11Z"/><path d="M16 6c3 4 3 8 0 11-3-3-3-7 0-11Z"/><path d="M24 8c3 4 3 8 0 11-3-3-3-7 0-11Z"/><path d="M6 26h20"/>',

  // Когда
  breakfast: '<path d="M7 15h15v3a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7Z"/><path d="M22 16h2a3 3 0 0 1 0 6h-3"/><path d="M11 11c0-2 2-2 2-4M15 11c0-2 2-2 2-4"/>',
  lunch:     '<circle cx="16" cy="16" r="5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M7.5 24.5l2-2M22.5 9.5l2-2"/>',
  dinner:    '<path d="M20 6a10 10 0 1 0 6 15A8 8 0 0 1 20 6Z"/><path d="M24 8v4M22 10h4"/>',
  snack:     '<path d="M16 11c-3-2-9-1-9 6 0 5 4 10 6 10 1 0 2-1 3-1s2 1 3 1c2 0 6-5 6-10 0-7-6-8-9-6Z"/><path d="M16 11c0-3 1-5 3-6"/><path d="M17 8c2-2 5-2 6 0-2 2-4 2-6 0Z"/>',
  festive:   '<path d="M7 27h18M8 27V18h16v9M8 22c3 2 5-2 8 0s5-2 8 0"/><path d="M16 18v-5"/><path d="M16 9c1.5 1.5 1.5 3 0 4-1.5-1-1.5-2.5 0-4Z"/>',

  // Как готовить
  pot:         '<path d="M6 13h20v9a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5Z"/><path d="M3 13h3M26 13h3M13 10h6M16 8v2"/><path d="M12 5c0-1.5 1-1.5 1-3M18 5c0-1.5 1-1.5 1-3"/>',
  pan:         '<ellipse cx="13" cy="17" rx="10" ry="5"/><path d="M13 22c-5 0-10-2-10-5M23 17h7"/><path d="M10 9c0-2 2-2 2-4M15 9c0-2 2-2 2-4"/>',
  oven:        '<rect x="5" y="5" width="22" height="22" rx="3"/><path d="M5 11h22"/><rect x="9" y="15" width="14" height="8" rx="1.5"/><circle cx="10" cy="8" r="1"/><circle cx="15" cy="8" r="1"/><circle cx="22" cy="8" r="1"/>',
  multicooker: '<path d="M6 14a10 6 0 0 1 20 0v8a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5Z"/><path d="M6 15h20"/><rect x="12" y="19" width="8" height="4" rx="1"/><path d="M14 8h4"/>',
  grill:       '<path d="M6 14h20a10 10 0 0 1-20 0Z"/><path d="M10 9l12 0M9 6c1 1 1 2 0 3M16 5c1 1 1 2 0 3M23 6c1 1 1 2 0 3"/><path d="M11 23l-3 5M21 23l3 5"/>',
  steam:       '<path d="M5 18h22v4a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5Z"/><path d="M5 18h22M9 21h14" stroke-dasharray="1.5 2"/><path d="M11 14c-2-2 2-3 0-6M16 14c-2-2 2-3 0-6M21 14c-2-2 2-3 0-6"/>',
  microwave:   '<rect x="4" y="7" width="24" height="18" rx="2.5"/><rect x="7" y="10" width="13" height="12" rx="1"/><path d="M24 11v1M24 15v1M24 19h0"/><path d="M10 15c1.5-1 3 1 4.5 0s3 1 3.5 0"/>',
  nocook:      '<path d="M5 15h22a11 11 0 0 1-22 0Z"/><path d="M16 15c0-5 3-8 8-9-1 5-4 8-8 9Z"/><path d="M16 15c-1-3-3-5-6-5 0 3 2 5 6 5Z"/>',

  // Время
  fast: '<circle cx="16" cy="17" r="10"/><path d="M16 17V11M13 4h6"/><path d="M16 17a0 0 0 0 0 0 0L16 7a10 10 0 0 1 8.7 5Z" fill="currentColor" opacity=".25" stroke="none"/>',
  hour: '<circle cx="16" cy="17" r="10"/><path d="M16 17V9M16 17h5M13 4h6"/>',
  long: '<circle cx="16" cy="17" r="10"/><path d="M16 17v-7M16 17l5 4M13 4h6"/><path d="M26 9l2-2"/>',

  // Служебные
  filter: '<path d="M5 8h22M9 16h14M13 24h6"/>',
  reset:  '<path d="M8 12a9 9 0 1 1-1 8"/><path d="M8 5v7h7"/>'
};

function icon(name, size = 26) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
}
