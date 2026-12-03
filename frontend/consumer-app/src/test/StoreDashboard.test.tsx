import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { LangProvider } from '../i18n'
import StoreDashboard from '../pages/StoreDashboard'
import { SESSION_STORAGE_KEY } from '../sellerShowcaseData'

function renderDashboard(lang: 'uz' | 'ru' | 'en' = 'ru') {
  localStorage.setItem('lang', lang)
  return render(
    <LangProvider>
      <MemoryRouter basename="/app" initialEntries={['/app/store-dashboard']}>
        <StoreDashboard />
      </MemoryRouter>
    </LangProvider>,
  )
}

function renderAppAtStoreDashboard(lang: 'uz' | 'ru' | 'en' = 'ru') {
  localStorage.setItem('lang', lang)
  return render(
    <LangProvider>
      <MemoryRouter basename="/app" initialEntries={['/app/store-dashboard']}>
        <App />
      </MemoryRouter>
    </LangProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  window.scrollTo = vi.fn()
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('StoreDashboard jury showcase', () => {
  it('renders reconciled 30d KPI metrics, 8%->9% commission tile, and zero fetch calls', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderDashboard('ru')

    expect(screen.getByRole('heading', { name: 'Кабинет магазина' })).toBeInTheDocument()
    expect(screen.getByText('24 800 000 сум')).toBeInTheDocument()
    expect(screen.getAllByText('348 шт.').length).toBeGreaterThan(0)
    expect(screen.getByText('1 984 000 сум')).toBeInTheDocument()
    expect(screen.getByText('22 816 000 сум')).toBeInTheDocument()
    expect(screen.getByText('После комиссии')).toBeInTheDocument()
    expect(screen.queryByText(/прибыль/i)).not.toBeInTheDocument()
    expect(screen.getByText('15 декабря 2026', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('8%')).toBeInTheDocument()
    expect(screen.getByText('9%')).toBeInTheDocument()

    // Переключение периода пересчитывает показатели из тех же бакетов
    fireEvent.click(screen.getByRole('button', { name: '15 дней' }))
    expect(screen.queryByText('24 800 000 сум')).not.toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('filters table between All, With sales, and No sales cleanly', () => {
    renderDashboard('ru')
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(9) // 1 header + 8 items

    fireEvent.click(screen.getByRole('button', { name: 'С продажами' }))
    expect(within(table).getAllByRole('row')).toHaveLength(7) // 1 header + 6 items

    fireEvent.click(screen.getByRole('button', { name: 'Без продаж' }))
    expect(within(table).getAllByRole('row')).toHaveLength(3) // 1 header + 2 items
    expect(within(table).getByText('Зелёный чай «Chorsu»')).toBeInTheDocument()
    expect(within(table).getByText('Витамин C «FarmaVita»')).toBeInTheDocument()
  })

  it('supports Escape close + focus return, duplicate warning, draft edit, and session publish without network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderDashboard('ru')

    const addBtn = screen.getByRole('button', { name: /\+ Добавить товар с ИИ/i })
    fireEvent.click(addBtn)

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Добавить товар с ИИ')).toBeInTheDocument()

    // Escape закрывает модалку и возвращает фокус на кнопку открытия
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(document.activeElement).toBe(addBtn)
    })

    // Повторное открытие -> пресет 1 -> шаг 2 с совпадением похожей карточки -> сохранение черновика
    fireEvent.click(addBtn)
    const d2 = await screen.findByRole('dialog')
    fireEvent.click(within(d2).getByRole('button', { name: /Пример 1/i }))
    fireEvent.click(within(d2).getByRole('button', { name: 'Распознать локально' }))

    expect(within(d2).getByText('В каталоге есть похожая карточка')).toBeInTheDocument()
    expect(within(d2).getByLabelText('Цена (сум)')).toHaveValue(23500)
    expect(within(d2).getByLabelText('Фасовка')).toHaveValue('1 л')
    fireEvent.click(within(d2).getByRole('button', { name: 'Сохранить черновик' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Черновик')).toBeInTheDocument()

    // Редактируем черновик и публикуем только в сессии
    fireEvent.click(screen.getByRole('button', { name: 'Редактировать' }))
    const d3 = await screen.findByRole('dialog')
    fireEvent.change(within(d3).getByLabelText('Цена (сум)'), { target: { value: '24900' } })
    fireEvent.click(within(d3).getByRole('button', { name: 'Далее' }))
    fireEvent.click(within(d3).getByRole('button', { name: 'Подтвердить и опубликовать' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Опубликовано (в сессии)')).toBeInTheDocument()
    expect(screen.getByText('24 900 сум')).toBeInTheDocument()
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toContain('published_session')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('keeps Store Dashboard next to Inspector in workspaces across RU/UZ/EN and keeps /seller route', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }))
    renderAppAtStoreDashboard('ru')

    await screen.findByRole('heading', { name: 'Кабинет магазина' })
    fireEvent.click(screen.getByRole('button', { name: 'Кабинеты' }))
    const nav = screen.getByRole('navigation', { name: 'Кабинеты' })
    const navLinks = within(nav).getAllByRole('link')
    const storeIdx = navLinks.findIndex((el) => el.getAttribute('href') === '/app/store-dashboard')
    const inspIdx = navLinks.findIndex((el) => el.getAttribute('href') === '/regulator/')
    expect(storeIdx).toBeGreaterThan(-1)
    expect(inspIdx).toBe(storeIdx + 1)
    expect(navLinks.some((el) => el.getAttribute('href') === '/app/seller')).toBe(true)

    fireEvent.pointerDown(document.querySelector('.language-picker summary')!)
    fireEvent.click(document.querySelector('.language-picker summary')!)
    fireEvent.click(screen.getByRole('button', { name: /O’Z · O‘zbekcha/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Kabinetlar' }))
    expect(screen.getByRole('link', { name: /Do‘kon kabineti/ })).toHaveAttribute('href', '/app/store-dashboard')

    fireEvent.pointerDown(document.querySelector('.language-picker summary')!)
    fireEvent.click(document.querySelector('.language-picker summary')!)
    fireEvent.click(screen.getByRole('button', { name: /EN · English/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Workspaces' }))
    expect(screen.getByRole('link', { name: /Store dashboard/ })).toHaveAttribute('href', '/app/store-dashboard')
  })
})
