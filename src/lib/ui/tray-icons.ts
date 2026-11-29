// Small flat pictures for the tray cards, in the palette of the 3D models (decoration: the card's text names the
// tool). An experiment names the picture of each card, or gives its own picture as an SVG string (kept in its own
// folder: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">…</svg>'); an unknown name gets the plain
// paper square.
export const TRAY_ICONS: Record<string, string> = {
  pot: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 13h16l-2 14H10z" fill="#cf8a5c"/><path d="M7 11h18v3H7z" fill="#a8653f"/><path d="M16 11V5m0 3c-3-3-6-1-6-1s2 3 6 1m0-2c3-3 6-1 6-1s-2 3-6 1" stroke="#3f7d62" stroke-width="1.6" fill="#74a857"/></svg>',
  can: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 12h12v14H8z" fill="#63bfb4"/><path d="M20 16l8-6" stroke="#63bfb4" stroke-width="2.4"/><path d="M10 12a4 4 0 0 1 8 0" fill="none" stroke="#2e8f9c" stroke-width="2"/></svg>',
  gravel: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 13h16l-2 14H10z" fill="#cf8a5c"/><circle cx="12" cy="11" r="2.2" fill="#a3929b"/><circle cx="16.5" cy="10.5" r="2.4" fill="#857a8c"/><circle cx="21" cy="11.2" r="2" fill="#a3929b"/></svg>',
  black: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 7h18v20H7z" fill="#353b42"/><path d="M5 26h22v2H5z" fill="#22303c"/></svg>',
  clear: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 7h18v20H7z" fill="#e6f3f3" stroke="#bfae8e" stroke-width="2"/></svg>',
  paper: '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 6h18v20H7z" fill="#fffaf0" stroke="#8a7660" stroke-width="1.5"/><path d="M7 6l18 20" stroke="#ecd3a0" stroke-width="1.5"/></svg>',
};

export const trayIcon = (name: string) => (name.startsWith('<svg') ? name : (TRAY_ICONS[name] ?? TRAY_ICONS.paper));
