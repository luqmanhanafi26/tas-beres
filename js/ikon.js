/* ikon.js — ikon garis SVG inline (tanpa font ikon/CDN). ic('nama', 'sm'|'lg') → string <svg>. */
var IKON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  checklist: '<path d="M4 6l2 2 3-3M4 13l2 2 3-3M4 20l2 2 3-3" transform="translate(0 -2)"/><path d="M12 6h8M12 13h8M12 20h8" transform="translate(0 -2)"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  family: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6"/><path d="M14 20c0-2.6 1.4-4.6 3-4.6s3.5 2 3.5 4.6"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  dashboard: '<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/>',
  send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M16 15h2"/><path d="M6 6l9-3 1 3"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  bag: '<path d="M6 8h12l1 12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M8 13h8"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/>',
  chat: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10l2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5 10 17 19 7"/>',
  checkc: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', circle: '<circle cx="12" cy="12" r="9"/>',
  cek: '<path d="M5 12.5l4.2 4.2L19 7"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  useradd: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7"/><path d="M19 8v6M16 11h6"/>',
  school: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  shirt: '<path d="M8 4l4 2 4-2 5 4-3 3-2-1v10H8V10l-2 1-3-3z"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>', alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', bar: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9c0 3 3 6 6 6l1.2-1.6-2-1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>', qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>'
};
function ic(n, uk) { return '<svg class="i' + (uk ? ' ' + uk : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || IKON.circle) + '</svg>'; }

/* Revisi 3: 8 karakter lucu pastel (SVG inline, tanpa CDN) untuk profil & checklist pengasuh anak. */
var KARAKTER = [
  { id: 'beruang', nama: 'Beruang', bg: '#FFE7CC', svg: '<circle cx="17" cy="19" r="9" fill="#C98A55"/><circle cx="17" cy="19" r="5" fill="#F3C394"/><circle cx="47" cy="19" r="9" fill="#C98A55"/><circle cx="47" cy="19" r="5" fill="#F3C394"/><circle cx="32" cy="35" r="21" fill="#D99B66"/><ellipse cx="32" cy="41" rx="10" ry="7.5" fill="#FFF0DC"/><circle cx="24" cy="33" r="2.8" fill="#2A1F1D"/><circle cx="23.2" cy="32" r="1" fill="#fff"/><circle cx="40" cy="33" r="2.8" fill="#2A1F1D"/><circle cx="39.2" cy="32" r="1" fill="#fff"/><ellipse cx="18.5" cy="39" rx="3.5" ry="2.2" fill="#FF9EB5" opacity=".75"/><ellipse cx="45.5" cy="39" rx="3.5" ry="2.2" fill="#FF9EB5" opacity=".75"/><ellipse cx="32" cy="38.5" rx="3.2" ry="2.2" fill="#5A3628"/><path d="M29 42.5q3 3 6 0" fill="none" stroke="#5A3628" stroke-width="2" stroke-linecap="round"/>' },
  { id: 'kelinci', nama: 'Kelinci', bg: '#FFE1EE', svg: '<ellipse cx="22" cy="17" rx="5.5" ry="13" transform="rotate(-10 22 17)" fill="#FFFDF9" stroke="#F0D7E2" stroke-width="1.5"/><ellipse cx="22" cy="18" rx="3" ry="8.5" transform="rotate(-10 22 18)" fill="#FFB3CC"/><ellipse cx="42" cy="17" rx="5.5" ry="13" transform="rotate(10 42 17)" fill="#FFFDF9" stroke="#F0D7E2" stroke-width="1.5"/><ellipse cx="42" cy="18" rx="3" ry="8.5" transform="rotate(10 42 18)" fill="#FFB3CC"/><circle cx="32" cy="39" r="19" fill="#FFFDF9" stroke="#F0D7E2" stroke-width="1.5"/><circle cx="25" cy="37" r="2.8" fill="#2B213A"/><circle cx="24.2" cy="36" r="1" fill="#fff"/><circle cx="39" cy="37" r="2.8" fill="#2B213A"/><circle cx="38.2" cy="36" r="1" fill="#fff"/><ellipse cx="19.5" cy="42" rx="3.8" ry="2.2" fill="#FF9EB8" opacity=".8"/><ellipse cx="44.5" cy="42" rx="3.8" ry="2.2" fill="#FF9EB8" opacity=".8"/><path d="M30.2 41.2h3.6l-1.8 2.2z" fill="#FF7EA3"/><path d="M28.5 44.5q1.7 2.2 3.5 0q1.8 2.2 3.5 0" fill="none" stroke="#7A4C63" stroke-width="1.8" stroke-linecap="round"/>' },
  { id: 'kucing', nama: 'Kucing', bg: '#FFF0D6', svg: '<path d="M13 30L16 12l12 9z" fill="#FFAD66"/><path d="M16 26l2-9 7 6z" fill="#FFD6DF"/><path d="M51 30L48 12l-12 9z" fill="#FFAD66"/><path d="M48 26l-2-9-7 6z" fill="#FFD6DF"/><ellipse cx="32" cy="37" rx="20.5" ry="18.5" fill="#FFBC7D"/><path d="M29 19v6M32 18.5v7M35 19v6" stroke="#E2843C" stroke-width="2.2" stroke-linecap="round"/><circle cx="24" cy="36" r="2.8" fill="#2A1F1D"/><circle cx="23.2" cy="35" r="1" fill="#fff"/><circle cx="40" cy="36" r="2.8" fill="#2A1F1D"/><circle cx="39.2" cy="35" r="1" fill="#fff"/><ellipse cx="18.5" cy="41.5" rx="3.4" ry="2" fill="#FF8FA8" opacity=".75"/><ellipse cx="45.5" cy="41.5" rx="3.4" ry="2" fill="#FF8FA8" opacity=".75"/><path d="M11 38h7M11 42h6.5M46 38h7M46.5 42H53" stroke="#A66033" stroke-width="1.6" stroke-linecap="round"/><path d="M30.2 40h3.6l-1.8 2z" fill="#E86D84"/><path d="M28 43.2q2 2.4 4 0q2 2.4 4 0" fill="none" stroke="#6B3E26" stroke-width="1.8" stroke-linecap="round"/>' },
  { id: 'dino', nama: 'Dino', bg: '#DAF5E6', svg: '<circle cx="23" cy="16" r="4.5" fill="#F9C74F"/><circle cx="32" cy="13" r="5" fill="#F9C74F"/><circle cx="41" cy="16" r="4.5" fill="#F9C74F"/><ellipse cx="32" cy="37" rx="21" ry="19" fill="#63C795"/><ellipse cx="32" cy="45" rx="13" ry="9" fill="#C9F2DA"/><circle cx="23.5" cy="34" r="3" fill="#1C3328"/><circle cx="22.6" cy="33" r="1.1" fill="#fff"/><circle cx="40.5" cy="34" r="3" fill="#1C3328"/><circle cx="39.6" cy="33" r="1.1" fill="#fff"/><ellipse cx="17.5" cy="39.5" rx="3.6" ry="2.1" fill="#FF9EB5" opacity=".75"/><ellipse cx="46.5" cy="39.5" rx="3.6" ry="2.1" fill="#FF9EB5" opacity=".75"/><circle cx="29.5" cy="38.5" r="1.1" fill="#2A7A55"/><circle cx="34.5" cy="38.5" r="1.1" fill="#2A7A55"/><path d="M26.5 43q5.5 4.5 11 0" fill="none" stroke="#1C4D36" stroke-width="2.1" stroke-linecap="round"/>' },
  { id: 'rubah', nama: 'Rubah', bg: '#FFE6DC', svg: '<path d="M13 31L15 11l13 10z" fill="#F2794B"/><path d="M16 26l1.5-9.5 7 6z" fill="#FFF3E8"/><path d="M51 31L49 11l-13 10z" fill="#F2794B"/><path d="M48 26l-1.5-9.5-7 6z" fill="#FFF3E8"/><ellipse cx="32" cy="37" rx="21" ry="18.5" fill="#F68A5C"/><path d="M12 39q10-4 20 5q10-9 20-5q-2 16-20 16.5Q14 55 12 39z" fill="#FFF7F0"/><circle cx="23.5" cy="35" r="2.7" fill="#2A1F1D"/><circle cx="22.7" cy="34" r="1" fill="#fff"/><circle cx="40.5" cy="35" r="2.7" fill="#2A1F1D"/><circle cx="39.7" cy="34" r="1" fill="#fff"/><ellipse cx="18" cy="41" rx="3.3" ry="2" fill="#FF9EB5" opacity=".7"/><ellipse cx="46" cy="41" rx="3.3" ry="2" fill="#FF9EB5" opacity=".7"/><ellipse cx="32" cy="41.5" rx="3" ry="2" fill="#3B231E"/><path d="M28.5 45.2q3.5 3 7 0" fill="none" stroke="#3B231E" stroke-width="1.9" stroke-linecap="round"/>' },
  { id: 'panda', nama: 'Panda', bg: '#E6EEFF', svg: '<circle cx="16" cy="19" r="8.5" fill="#2E3247"/><circle cx="48" cy="19" r="8.5" fill="#2E3247"/><ellipse cx="32" cy="36" rx="21" ry="19.5" fill="#FFFFFF" stroke="#DCE2F2" stroke-width="1.5"/><ellipse cx="22.5" cy="35" rx="6.2" ry="7.2" transform="rotate(-14 22.5 35)" fill="#2E3247"/><ellipse cx="41.5" cy="35" rx="6.2" ry="7.2" transform="rotate(14 41.5 35)" fill="#2E3247"/><circle cx="23" cy="34.5" r="2.3" fill="#fff"/><circle cx="23.4" cy="34.8" r="1.2" fill="#1E1B4B"/><circle cx="41" cy="34.5" r="2.3" fill="#fff"/><circle cx="40.6" cy="34.8" r="1.2" fill="#1E1B4B"/><ellipse cx="16.5" cy="42.5" rx="3.5" ry="2" fill="#FF9EB5" opacity=".8"/><ellipse cx="47.5" cy="42.5" rx="3.5" ry="2" fill="#FF9EB5" opacity=".8"/><ellipse cx="32" cy="40.5" rx="3.2" ry="2.2" fill="#2E3247"/><path d="M28.5 44.5q3.5 3 7 0" fill="none" stroke="#2E3247" stroke-width="2" stroke-linecap="round"/>' },
  { id: 'ayam', nama: 'Piyo', bg: '#FFF5CC', svg: '<path d="M32 10c-2 4-5 5-5 8h10c0-3-3-4-5-8z" fill="#FFD84D"/><path d="M35 12c2 2.5 5 3 5 6h-5z" fill="#FFC83D"/><circle cx="32" cy="37" r="20" fill="#FFE066"/><ellipse cx="13.5" cy="40" rx="5" ry="7.5" transform="rotate(18 13.5 40)" fill="#FFD23F"/><ellipse cx="50.5" cy="40" rx="5" ry="7.5" transform="rotate(-18 50.5 40)" fill="#FFD23F"/><circle cx="24" cy="34.5" r="2.9" fill="#2A2118"/><circle cx="23.2" cy="33.5" r="1" fill="#fff"/><circle cx="40" cy="34.5" r="2.9" fill="#2A2118"/><circle cx="39.2" cy="33.5" r="1" fill="#fff"/><ellipse cx="18.5" cy="40" rx="3.6" ry="2.2" fill="#FF9580" opacity=".75"/><ellipse cx="45.5" cy="40" rx="3.6" ry="2.2" fill="#FF9580" opacity=".75"/><path d="M27.5 39.5q4.5-2.5 9 0l-4.5 5.5z" fill="#FF8C38"/>' },
  { id: 'koala', nama: 'Koala', bg: '#EFEAFF', svg: '<circle cx="14" cy="28" r="10.5" fill="#9FA8C7"/><circle cx="14" cy="28" r="6" fill="#F6DCE8"/><circle cx="50" cy="28" r="10.5" fill="#9FA8C7"/><circle cx="50" cy="28" r="6" fill="#F6DCE8"/><ellipse cx="32" cy="36" rx="19.5" ry="18.5" fill="#B5BED9"/><circle cx="23" cy="34.5" r="2.6" fill="#24273A"/><circle cx="22.2" cy="33.5" r="1" fill="#fff"/><circle cx="41" cy="34.5" r="2.6" fill="#24273A"/><circle cx="40.2" cy="33.5" r="1" fill="#fff"/><ellipse cx="18.5" cy="40.5" rx="3.4" ry="2" fill="#FF9EB5" opacity=".75"/><ellipse cx="45.5" cy="40.5" rx="3.4" ry="2" fill="#FF9EB5" opacity=".75"/><ellipse cx="32" cy="38.5" rx="4.4" ry="5.8" fill="#4E5570"/><path d="M29 46.5q3 2.6 6 0" fill="none" stroke="#4E5570" stroke-width="1.9" stroke-linecap="round"/>' }
];
function karakterInfo(id) {
  for (var i = 0; i < KARAKTER.length; i++) if (KARAKTER[i].id === id) return KARAKTER[i];
  return KARAKTER[0];
}
function karakterSvg(id) {
  var k = karakterInfo(id);
  return '<svg class="kar-svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="20" fill="' + k.bg + '"/>' + k.svg + '</svg>';
}
/** Avatar anak: bila ada foto, tampilkan foto + lencana karakter lucu di sudut; bila belum ada foto, tampilkan karakter lucu penuh. */
function avatarAnak(a, uk) {
  a = a || {};
  var k = karakterInfo(a.karakter), cls = 'av-anak' + (uk ? ' ' + uk : '');
  if (a.foto) {
    return '<span class="' + cls + ' ada-foto"><img src="' + a.foto + '" alt="' + (typeof esc === 'function' ? esc(a.nama || '') : '') + '"><span class="av-lencana" title="' + k.nama + '">' + karakterSvg(k.id) + '</span></span>';
  }
  return '<span class="' + cls + '" title="' + k.nama + '">' + karakterSvg(k.id) + '</span>';
}
