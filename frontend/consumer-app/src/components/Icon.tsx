const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Zm6 11v-8h6v8',
  grid: 'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 0h7v7h-7v-7Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'm6 6 12 12M6 18 18 6',
  chevron: 'm6 9 6 6 6-6',
  basket: 'M3 9h18l-2 12H5L3 9ZM7 9l5-7 5 7M9 13v4m6-4v4',
  alert: 'M12 3 2 21h20L12 3Zm0 6v5m0 3v.5',
  minus: 'M5 12h14',
  store: 'M3 10v11h18V10M2 10l2-7h16l2 7M2 10a3.3 3.3 0 0 0 5 2 3.3 3.3 0 0 0 5 0 3.3 3.3 0 0 0 5 0 3.3 3.3 0 0 0 5-2M9 21v-6h6v6',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
  check: 'm5 12 4 4L19 6',
  chat: 'M21 11a9 9 0 0 1-9 9H3l2-5A9 9 0 1 1 21 11ZM8 10h8M8 14h5',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  food: 'M3 9h18l-2 12H5L3 9Zm4 0 5-6 5 6M9 13v4m6-4v4',
  electronics: 'M4 3h16v13H4V3ZM2 20h20M9 16v4m6-4v4',
  medicine: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
  shield: 'M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4ZM8 12l3 3 5-6',
  chart: 'M3 3v18h18M7 15l4-5 4 3 6-8',
  spark: 'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z',
  compare: 'M5 4h14M5 20h14M8 1v6m8 10v6M5 4 1 13h8L5 4Zm14 0-4 9h8l-4-9Z',
} as const

export default function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
