// Цена: 12 399 000 so'm
export const som = (n: number) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`
export const DEMO_ID = 'p0035'
