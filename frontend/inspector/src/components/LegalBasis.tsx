import { useId } from 'react'
import { baseLang, displayUzbek } from '../../../shared/uzbek'
import { pickLocalized, type LegalBasisEntry, type Severity } from '../api/types'
import type { Lang } from '../i18n/translations'
import { legalCopy } from '../i18n/legal'
import './LegalBasis.css'

function sourceUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'lex.uz' ? url.href : null
  } catch { return null }
}

export function LegalBasis({ entries, severity, lang }: { entries?: LegalBasisEntry[]; severity: Severity; lang: Lang }) {
  const t = legalCopy(lang)
  const titleId = useId()
  // В режиме ÖZ официальный узбекский текст показываем новым алфавитом (источник на lex.uz не меняется).
  const src = (value: string) => displayUzbek(value, lang)
  return <section className="fp-legal" aria-labelledby={titleId}>
    <h2 id={titleId} className="fp-section-tag">{t.title}</h2>
    <p className="fp-legal-disclaimer">{t.disclaimer}</p>
    {!entries?.length && <p className="fp-legal-note">{t.empty}</p>}
    {entries?.map((entry, index) => {
      const proposal = entry.status === 'proposal'
      const signal = entry.status === 'signal_basis' || severity === 'SIGNAL'
      const kind = proposal ? 'proposal' : signal ? 'signal' : 'fact'
      const href = sourceUrl(entry.lex_url)
      const translatedAct = baseLang(lang) !== 'uz' ? entry.act_i18n?.[baseLang(lang)] : undefined
      return <article className={`fp-legal-entry fp-legal-entry--${kind}`} key={`${entry.act_no}-${entry.article}-${index}`}>
        <p className="fp-legal-badge">{t[kind]}</p>
        <p className="fp-legal-note">{proposal ? t.proposalNote : signal ? t.signalNote : t.factNote}</p>
        {/* Слова источника не меняются; в режиме ÖZ меняется только алфавит. */}
        <h3 lang={proposal ? undefined : 'uz-Latn'}>{proposal ? pickLocalized(entry.act_i18n, entry.act, lang) : src(entry.act)}</h3>
        {!proposal && translatedAct && translatedAct !== entry.act && <p className="fp-legal-translation">{translatedAct}</p>}
        <p className="fp-legal-meta" lang="uz-Latn">{src([entry.act_no, entry.date].filter(Boolean).join(' · '))}</p>
        {!proposal && <p className="fp-legal-article" lang={entry.article ? 'uz-Latn' : undefined}>{entry.article ? src(entry.article) : t.noArticle}</p>}
        <p className="fp-legal-definition">{pickLocalized(entry.definition_i18n, entry.definition_uz, lang)}</p>
        {entry.quote_uz && <div className="fp-legal-quotation">
          <p className="fp-legal-quote-label">{t.quote}</p>
          <blockquote lang="uz-Latn" cite={href || undefined}>{src(entry.quote_uz)}</blockquote>
        </div>}
        {!proposal && entry.source_location && <p className="fp-legal-meta" lang="uz-Latn">{src(entry.source_location)}</p>}
        {entry.source_version && <p className="fp-legal-meta">{t.version}: {entry.source_version}</p>}
        {href && <a className="fp-legal-source" href={href} target="_blank" rel="noopener noreferrer">{proposal ? t.reference : t.source}<span aria-hidden="true"> ↗</span></a>}
      </article>
    })}
  </section>
}
