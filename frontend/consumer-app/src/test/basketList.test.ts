import { afterEach, describe, expect, it } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { addToBasket, clearBasket, reloadBasket, removeFromBasket, setQty, useBasket } from '../basketList'

afterEach(() => { clearBasket(); localStorage.clear() })
const stored = () => JSON.parse(localStorage.getItem('fp.basket') ?? '[]')

describe('basket list store', () => {
  it('adds, changes quantity, removes, clears and persists', () => {
    const { result } = renderHook(() => useBasket())
    act(() => { addToBasket('p1'); addToBasket('p1'); addToBasket('p2') })
    expect(result.current).toEqual([{ product_id: 'p1', qty: 2 }, { product_id: 'p2', qty: 1 }])
    expect(stored()).toEqual(result.current)
    act(() => setQty('p2', 5))
    expect(result.current[1].qty).toBe(5)
    act(() => removeFromBasket('p1'))
    expect(stored()).toEqual([{ product_id: 'p2', qty: 5 }])
    act(() => clearBasket())
    expect(result.current).toEqual([])
  })

  it('keeps qty within 1..20 and at most 12 products', () => {
    const { result } = renderHook(() => useBasket())
    act(() => { addToBasket('p1'); setQty('p1', 99) })
    expect(result.current[0].qty).toBe(20)
    expect(addToBasket('p1')).toBe(false)
    act(() => setQty('p1', 0))
    expect(result.current[0].qty).toBe(1)
    act(() => { for (let i = 2; i <= 12; i++) addToBasket(`p${i}`) })
    let added = true
    act(() => { added = addToBasket('p13') })
    expect(added).toBe(false)
    expect(result.current).toHaveLength(12)
  })

  it('ignores broken or foreign data in localStorage', () => {
    const { result } = renderHook(() => useBasket())
    localStorage.setItem('fp.basket', JSON.stringify([null, 'x', { product_id: 'p1', qty: 50 }, { product_id: 'p1', qty: 2 }, { qty: 1 }]))
    act(() => reloadBasket())
    expect(result.current).toEqual([{ product_id: 'p1', qty: 20 }])
    localStorage.setItem('fp.basket', '{oops')
    act(() => reloadBasket())
    expect(result.current).toEqual([])
  })
})
