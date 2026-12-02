import type { Family } from './types'

// Основные продукты из обзора Миллий статистика қўмитаси, а не рейтинг продаж.
// Основание и правила подбора: ../RECOMMENDATIONS.md. Цены и наличие берём только из API.
const DAILY_BASES = ['Bread', 'Milk', 'Eggs', 'Sunflower oil', 'Rice', 'Flour', 'Sugar',
  'Pasta', 'Salt', 'Butter', 'Chicken', 'Beef', 'Buckwheat']

// Один вид продукта на карточку; порядок брендов сохраняет сортировку вызывающего кода.
export function dailySelection<T>(items: T[], family: (item: T) => Family, limit = 6): T[] {
  const selected: T[] = []
  for (const base of DAILY_BASES) {
    const item = items.find(row => family(row).category.code === 'food'
      && family(row).base.en.toLowerCase() === base.toLowerCase())
    if (item) selected.push(item)
    if (selected.length >= limit) break
  }
  return selected
}
