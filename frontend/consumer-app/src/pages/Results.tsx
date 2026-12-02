import { FormEvent, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getCategories, search } from '../api'
import { useI18n } from '../i18n'
import FamilyCard from '../components/FamilyCard'
import { State, useAsync } from '../components/ui'
import Icon from '../components/Icon'

export default function Results() {
  const { t, tr } = useI18n()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const category = sp.get('category') ?? ''
  const [text, setText] = useState(q)
  useEffect(() => setText(q), [q])
  const cats = useAsync(getCategories, [])
  const res = useAsync(() => search(q, category), [q, category])

  const submit = (e: FormEvent) => { e.preventDefault(); setSp({ q: text.trim(), ...(category && { category }) }) }
  const pick = (c: string) => setSp({ q, ...(c && { category: c }) })

  return (
    <>
      <div className="page-heading"><span><Icon name="search" size={24} /></span><h1>{t('search.title')}</h1></div>
      <label className="field-label" htmlFor="results-query">{t('search.placeholder')}</label>
      <form onSubmit={submit} className="search" role="search">
        <input id="results-query" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('home.placeholder')} />
        <button className="btn pri">{t('home.search')}</button>
      </form>
      <div className="chips" role="group" aria-label={t('home.categories')}>
        <button className={!category ? 'on' : ''} aria-pressed={!category} onClick={() => pick('')}>{t('search.all')}</button>
        {cats.data?.map((c) => (
          <button key={c.code} className={category === c.code ? 'on' : ''} aria-pressed={category === c.code} onClick={() => pick(c.code)}>{tr(c.name)}</button>
        ))}
      </div>
      {cats.error && <State loading={false} error={cats.error} onRetry={cats.reload} />}
      <State loading={res.loading} error={res.error} empty={res.data?.items.length === 0} onRetry={res.reload} />
      {res.data && res.data.items.length > 0 && <p className="muted count" role="status">{t('search.results', { n: res.data.total })}</p>}
      <div className="grid">
        {res.data?.items.map((p) => <FamilyCard key={p.id} p={p} />)}
      </div>
    </>
  )
}
