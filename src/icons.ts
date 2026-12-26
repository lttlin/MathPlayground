// Original 24-unit line icons. Each is decorative within a named control.
const paths = {
  geometry: '<path d="M4 19h16L12 4 4 19Z"/><path d="M9 19v-3H6"/>',
  algebra: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18M12 3v18"/>',
  calculus: '<path d="M3 19h18M5 21V3M5 16c8 0 6-11 15-11"/><circle cx="13" cy="10" r="1.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  moon: '<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11m6-11v11"/>',
  reset: '<path d="M3.5 11a8.5 8.5 0 1 1 2 7M3.5 5v6H9"/>',
  pin: '<path d="M15 3l6 6-2.5.5-4 5 .5 3.5-9-9 3.5.5 5-4L15 3ZM10.5 13.5 3 21"/>',
  replace: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  restore: '<path d="M4 5v6h6M4 11a8 8 0 1 1 2 6M12 8v5l3 2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  link: '<path d="m10 13 4-4m-5.5 1.5-2 2a4.25 4.25 0 0 0 6 6l2-2m1-3 2-2a4.25 4.25 0 0 0-6-6l-2 2"/>',
  practice:
    '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="m15.5 5.5 3 3m-8.5 3 8-8a2.12 2.12 0 0 1 3 3l-8 8-4 1 1-4Z"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  grid: Array.from(
    { length: 9 },
    (_, i) =>
      `<circle cx="${5 + (i % 3) * 7}" cy="${5 + Math.floor(i / 3) * 7}" r="1.55" fill="currentColor" stroke="none"/>`,
  ).join(''),
  squares: '<rect x="3" y="11" width="10" height="10" rx="1"/><path d="M11 8V3h10v10h-5"/>',
  rearrange: '<path d="M3 8h16m-4-4 4 4-4 4m6 4H5m4-4-4 4 4 4"/>',
  sliders:
    '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  formula: '<path d="M20 5a4 4 0 0 0-7 1L9 18a4 4 0 0 1-6 2M6 10h12"/>',
  bulb: '<path d="M9 17h6c0-4 4-4 4-9A7 7 0 0 0 5 8c0 5 4 5 4 9Zm1 4h4m-2-4v-6m-2-2 2 2 2-2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  play: '<path fill="currentColor" d="M6 4v16l13-8Z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  check: '<path d="m5 12 5 5L20 6"/>',
}
export type Icon = keyof typeof paths
export const icon = (name: Icon, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
