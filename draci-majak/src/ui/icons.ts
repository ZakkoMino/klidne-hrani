const s = (p: string, v = 24) => `<svg viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const I = {
  play: s('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'), pause: s('<path d="M8 5v14M16 5v14" stroke-width="4"/>'), close: s('<path d="M6 6l12 12M18 6L6 18" stroke-width="3"/>'),
  back: s('<path d="M15 5l-7 7 7 7" stroke-width="3.2"/>'), next: s('<path d="M9 5l7 7-7 7" stroke-width="3.2"/>'), map: s('<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/>'),
  book: s('<path d="M4 5.5C6.5 4 9.500 4 12 6c2.500-2 5.500-2 8-.5V19c-2.500-1.500-5.500-1.500-8 .5-2.500-2-5.500-2-8-.5zM12 6v13.500"/>'), bag: s('<path d="M5 9h14l-1 11H6zM8.500 9V7a3.500 3.500 0 017 0v2"/>'),
  glass: s('<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>'), lock: s('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  sound: s('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>'), check: s('<path d="M5 12.500l4.500 4.500L19 7.500" stroke-width="3.600"/>'), home: s('<path d="M4 11.500L12 4l8 7.500V20h-5.500v-5h-5v5H4z"/>'),
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>',
  pearl: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="pg" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#ffe3f0"/><stop offset="1" stop-color="#c39ad6"/></radialGradient></defs><circle cx="12" cy="12" r="10" fill="url(#pg)"/><circle cx="8.500" cy="8" r="2.400" fill="#fff"/></svg>',
  wind: s('<path d="M3 9h10a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h7a2.500 2.500 0 11-2.500 2.500"/>'), bolt: s('<path d="M13 2L5 13.500h6L10 22l9-12.500h-6.500z" fill="currentColor"/>'),
};
