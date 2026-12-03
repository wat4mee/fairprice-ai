import { displayUzbek } from '../../../shared/uzbek'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InspectorBundle } from '../api/client'
import { buildInspectorCases } from '../api/mappers'
import type { LegalBasisEntry } from '../api/types'
import { LegalBasis } from '../components/LegalBasis'
import { CaseDossier } from '../components/CaseDossier'
import { legalCopy } from '../i18n/legal'
import { TRANSLATIONS, type Lang } from '../i18n/translations'

vi.mock('../components/PriceHistoryChart', () => ({ PriceHistoryChart: () => <div>Chart fixture</div> }))
afterEach(cleanup)

const entry: LegalBasisEntry = {
  act: 'Raqobat toʻgʻrisida', act_no: 'O‘RQ-850', date: '03.07.2023',
  lex_url: 'https://lex.uz/docs/-6518381', article: '2-modda',
  quote_uz: 'Raqobat toʻgʻrisidagi qonunchilik ushbu Qonun va boshqa qonunchilik hujjatlaridan iboratdir.',
  definition_uz: 'Tekshirish uchun huquqiy manba.',
  definition_i18n: { uz: 'Tekshirish uchun huquqiy manba.', ru: 'Правовой источник для проверки.', en: 'Legal source for review.' },
  status: 'signal_basis', source_version: '2026-12-03',
}
const proposal: LegalBasisEntry = {
  act: 'Loyiha taklifi', act_no: null, date: null, article: null, quote_uz: null,
  lex_url: 'https://lex.uz/docs/-4704?ONDATE=23.01.2025',
  definition_uz: 'Xabarnoma muddati loyiha taklifi.', status: 'proposal',
}

describe('Legal basis', () => {
  it.each<Lang>(['uz', 'ru', 'en', 'uz-new'])('localizes explanations and warnings in %s while showing the source wording (new alphabet only in ÖZ)', lang => {
    render(<LegalBasis entries={[entry]} severity="SIGNAL" lang={lang} />)
    const t = legalCopy(lang)
    expect(screen.getByRole('heading', { name: t.title })).toBeVisible()
    expect(screen.getByText(t.disclaimer)).toBeVisible()
    expect(screen.getByText(t.signalNote)).toBeVisible()
    const shown = (value: string) => displayUzbek(value, lang)            // faqat ÖZ rejimida alifbo almashadi
    expect(screen.getByText(shown(entry.quote_uz!))).toHaveAttribute('lang', 'uz-Latn')
    expect(document.querySelector('blockquote')?.textContent).toBe(shown(entry.quote_uz!))
    expect(screen.getByText(shown(entry.act))).toBeVisible()
    expect(screen.getByText(shown(entry.article!))).toBeVisible()
    if (lang === 'uz-new') expect(document.querySelector('blockquote')?.textContent).not.toContain('ʻ')
    expect(screen.getByRole('link')).toHaveAttribute('href', entry.lex_url)
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer')
    if (lang === 'ru') expect(screen.getByText(entry.definition_i18n!.ru)).toBeVisible()
    if (lang === 'en') expect(screen.getByText(entry.definition_i18n!.en)).toBeVisible()
  })

  it('labels a notice proposal independently of the legacy FACT severity and does not invent an article or quote', () => {
    const rendered = render(<LegalBasis entries={[proposal]} severity="FACT" lang="uz" />)
    expect(screen.getByText('Taklif etilgan qoida, amaldagi norma emas.')).toBeVisible()
    expect(screen.getByRole('link', { name: /ma’lumot uchun havola/ })).toBeVisible()
    expect(document.querySelector('blockquote')).toBeNull()
    expect(document.querySelector('.fp-legal-article')).toBeNull()
    expect(screen.queryByText(legalCopy('uz').fact)).not.toBeInTheDocument()
    rendered.rerender(<LegalBasis entries={[{ ...proposal, act_i18n: { uz: proposal.act, ru: 'Предложение проекта', en: 'Project proposal' } }]} severity="FACT" lang="en" />)
    expect(screen.getByRole('heading', { name: 'Project proposal' })).toBeVisible()
    expect(screen.getByText(legalCopy('en').proposalNote)).toBeVisible()
    expect(screen.queryByText(proposal.act)).not.toBeInTheDocument()
  })

  it('distinguishes a fact basis from a proven legal violation and never upgrades a SIGNAL case', () => {
    const rendered = render(<LegalBasis entries={[{ ...entry, status: 'fact_basis' }]} severity="FACT" lang="en" />)
    expect(screen.getByText(legalCopy('en').factNote)).toBeVisible()
    expect(screen.queryByText(legalCopy('en').signalNote)).not.toBeInTheDocument()
    rendered.rerender(<LegalBasis entries={[{ ...entry, status: 'fact_basis' }]} severity="SIGNAL" lang="en" />)
    expect(screen.getByText(legalCopy('en').signalNote)).toBeVisible()
  })

  it('supports older API responses and omits unsafe source links', () => {
    const rendered = render(<LegalBasis severity="SIGNAL" lang="en" />)
    expect(screen.getByText(legalCopy('en').empty)).toBeVisible()
    rendered.rerender(<LegalBasis entries={[{ ...entry, lex_url: 'https://lex.uz.example.com/pretend' }]} severity="SIGNAL" lang="en" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText(entry.quote_uz!)).toBeVisible()
  })

  it('keeps the API legal field through the mapper and renders it immediately before the decision block', () => {
    const bundle: InspectorBundle = {
      meta: { source: 'demo', now: '2026-12-03', history_days: 30, stores: [], marketplaces: [] },
      violations: [{ id: 'legal-fixture', kind: 'SYNC_INCREASE', severity: 'SIGNAL', store_id: 'demo', store_name: 'Demo', product_id: null, product_name: null, summary_uz: '', evidence: {}, legal: [entry] }],
      products: [], productDetails: {}, notices: [],
      commissions: { source: 'demo', marketplaces: [], history: {}, notices: [] },
      index: { score: 0, offers: 0, clean_offers: 0, formula: '', source: 'demo' },
    }
    const selectedCase = buildInspectorCases(bundle, 'uz-new')[0]
    expect(selectedCase.legal).toEqual([entry])
    render(<CaseDossier selectedCase={selectedCase} onDecision={vi.fn()} submittingId={null} feedbackMsg={null} lang="en" t={TRANSLATIONS.en} />)
    const section = screen.getByRole('region', { name: 'Legal basis' })
    expect(within(section).getByText(entry.quote_uz!)).toBeVisible()
    expect(section.nextElementSibling).toHaveClass('fp-decision-block')
  })
})
