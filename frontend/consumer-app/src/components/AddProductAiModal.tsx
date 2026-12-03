import { ChangeEvent, FormEvent, RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import {
  AI_PRESETS,
  findSimilarProduct,
  parseLocalProductDraft,
  type ShowcaseCategory,
  type ShowcaseProduct,
} from '../sellerShowcaseData'

export interface ModalDraftSubmission {
  id?: string
  name: string
  category: ShowcaseCategory
  pack: string
  price: number
  stock: number
  previewImageUrl?: string
  mode: 'draft' | 'published_session'
}

interface AddProductAiModalProps {
  open: boolean
  products: readonly ShowcaseProduct[]
  editingProduct?: ShowcaseProduct | null
  triggerRef?: RefObject<HTMLElement | null>
  onClose: () => void
  onSubmit: (submission: ModalDraftSubmission) => void
}

export default function AddProductAiModal({
  open,
  products,
  editingProduct,
  triggerRef,
  onClose,
  onSubmit,
}: AddProductAiModalProps) {
  const { t, lang, money, tr, text } = useI18n()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [description, setDescription] = useState('')
  const [name, setName] = useState('')
  const [category, setCategory] = useState<ShowcaseCategory>('food')
  const [pack, setPack] = useState('')
  const [priceInput, setPriceInput] = useState('')
  const [stockInput, setStockInput] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined)
  const [errorKey, setErrorKey] = useState<string | null>(null)

  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const firstInputRef = useRef<HTMLTextAreaElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const wasOpen = useRef(false)
  const createdUrlRef = useRef<string | null>(null)

  const revokePreview = () => {
    if (createdUrlRef.current) {
      URL.revokeObjectURL(createdUrlRef.current)
      createdUrlRef.current = null
    }
  }

  useEffect(() => {
    if (open) {
      wasOpen.current = true
      setErrorKey(null)
      if (editingProduct) {
        setStep(2)
        setName(tr(editingProduct.name) || editingProduct.name.uz)
        setCategory(editingProduct.category)
        setPack(tr(editingProduct.pack) || editingProduct.pack.uz)
        setPriceInput(String(editingProduct.price))
        setStockInput(String(editingProduct.stock))
        setPreviewUrl(editingProduct.previewImageUrl)
        setDescription('')
      } else {
        setStep(1)
        setDescription('')
        setName('')
        setCategory('food')
        setPack(lang === 'uz' ? '1 dona' : lang === 'ru' ? '1 шт.' : '1 pc')
        setPriceInput('')
        setStockInput('15')
        setPreviewUrl(undefined)
      }
      requestAnimationFrame(() => {
        if (editingProduct) nameInputRef.current?.focus()
        else firstInputRef.current?.focus() || closeBtnRef.current?.focus()
      })
    } else if (wasOpen.current) {
      wasOpen.current = false
      revokePreview()
      requestAnimationFrame(() => {
        triggerRef?.current?.focus()
      })
    }
  }, [open, editingProduct, lang, triggerRef])

  useEffect(() => () => revokePreview(), [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const match = useMemo(
    () => findSimilarProduct(name, products, lang, editingProduct?.id),
    [name, products, lang, editingProduct?.id],
  )

  if (!open) return null

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    revokePreview()
    const nextUrl = URL.createObjectURL(file)
    createdUrlRef.current = nextUrl
    setPreviewUrl(nextUrl)
    if (!description.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
      if (cleanName) {
        setDescription(cleanName)
      }
    }
  }

  const handleParseStep1 = (event: FormEvent) => {
    event.preventDefault()
    const source = description.trim() || tr(AI_PRESETS[0].description)
    const parsed = parseLocalProductDraft(source, lang)
    setName(text(parsed.name))
    setCategory(parsed.category)
    setPack(text(parsed.pack))
    setPriceInput(String(parsed.price))
    setStockInput(String(parsed.stock))
    setErrorKey(null)
    setStep(2)
    requestAnimationFrame(() => nameInputRef.current?.focus())
  }

  const validateFields = (): { price: number; stock: number } | null => {
    const cleanPrice = Number(priceInput.replace(/\s+/g, ''))
    const cleanStock = Number(stockInput.replace(/\s+/g, ''))
    if (
      !name.trim() ||
      !pack.trim() ||
      !Number.isFinite(cleanPrice) ||
      cleanPrice <= 0 ||
      !Number.isFinite(cleanStock) ||
      cleanStock < 0
    ) {
      setErrorKey('sd.ai.validationError')
      return null
    }
    setErrorKey(null)
    return { price: Math.round(cleanPrice), stock: Math.round(cleanStock) }
  }

  const submitWithMode = (mode: 'draft' | 'published_session') => {
    const valid = validateFields()
    if (!valid) return
    // Сохраняем imageUrl только вне revokePreview если он передаётся в сессию (в test/browser)
    createdUrlRef.current = null
    onSubmit({
      id: editingProduct?.id,
      name: name.trim(),
      category,
      pack: pack.trim(),
      price: valid.price,
      stock: valid.stock,
      previewImageUrl: previewUrl,
      mode,
    })
  }

  const categoryLabel = (cat: ShowcaseCategory) => t(`cat.${cat}`)

  return (
    <div
      className="sd-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="sd-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sd-ai-dialog-title"
      >
        <div className="sd-modal-head">
          <div>
            <p className="sd-eyebrow">{t('sd.brandEyebrow')}</p>
            <h2 id="sd-ai-dialog-title">
              {editingProduct ? t('sd.ai.editTitle') : t('sd.ai.title')}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="sd-icon-close"
            aria-label={t('sd.ai.close')}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <ol className="sd-stepper" aria-label={t('sd.ai.title')}>
          <li className={step === 1 ? 'is-current' : step > 1 ? 'is-done' : ''}>{t('sd.ai.step1')}</li>
          <li className={step === 2 ? 'is-current' : step > 2 ? 'is-done' : ''}>{t('sd.ai.step2')}</li>
          <li className={step === 3 ? 'is-current' : ''}>{t('sd.ai.step3')}</li>
        </ol>

        <p className="sd-local-note">{t('sd.ai.honestNote')}</p>

        {step === 1 && (
          <form className="sd-modal-body" onSubmit={handleParseStep1}>
            <div className="sd-presets">
              <span className="sd-presets-label">{t('sd.ai.presetsLabel')}</span>
              <div className="sd-preset-list">
                {AI_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="sd-preset-btn"
                    onClick={() => setDescription(tr(preset.description))}
                  >
                    {tr(preset.label)}
                  </button>
                ))}
              </div>
            </div>

            <label className="field-label" htmlFor="sd-ai-desc">
              {t('sd.ai.descLabel')}
            </label>
            <textarea
              id="sd-ai-desc"
              ref={firstInputRef}
              rows={3}
              className="sd-input sd-textarea"
              value={description}
              placeholder={t('sd.ai.descPlaceholder')}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="sd-photo-row">
              <div>
                <label className="field-label" htmlFor="sd-ai-photo">
                  {t('sd.ai.photoLabel')}
                </label>
                <input
                  id="sd-ai-photo"
                  type="file"
                  accept="image/*"
                  className="sd-file-input"
                  onChange={handlePhotoChange}
                />
                <small className="muted">{t('sd.ai.photoHint')}</small>
              </div>
              {previewUrl && (
                <img src={previewUrl} alt={name || 'Preview'} className="sd-photo-preview" />
              )}
            </div>

            <div className="sd-modal-foot">
              <button type="button" className="btn" onClick={onClose}>
                {t('sd.ai.close')}
              </button>
              <button type="submit" className="sd-btn-primary">
                {t('sd.ai.analyzeNext')}
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="sd-modal-body">
            {match && (
              <div className="sd-match-alert" role="status">
                <strong>{t('sd.ai.matchTitle')}</strong>
                <p>
                  {t('sd.ai.matchBody', {
                    title: match.matchedTitle,
                    price: money(match.product.price),
                    pack: tr(match.product.pack),
                  })}
                </p>
              </div>
            )}

            <div className="sd-form-grid">
              <div className="sd-form-span2">
                <label className="field-label" htmlFor="sd-field-name">
                  {t('sd.ai.nameLabel')}
                </label>
                <input
                  id="sd-field-name"
                  ref={nameInputRef}
                  type="text"
                  className="sd-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="sd-field-cat">
                  {t('sd.ai.categoryLabel')}
                </label>
                <select
                  id="sd-field-cat"
                  className="sd-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ShowcaseCategory)}
                >
                  <option value="food">{t('cat.food')}</option>
                  <option value="electronics">{t('cat.electronics')}</option>
                  <option value="medicine">{t('cat.medicine')}</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="sd-field-pack">
                  {t('sd.ai.packLabel')}
                </label>
                <input
                  id="sd-field-pack"
                  type="text"
                  className="sd-input"
                  value={pack}
                  onChange={(e) => setPack(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="sd-field-price">
                  {t('sd.ai.priceLabel')}
                </label>
                <input
                  id="sd-field-price"
                  type="number"
                  min={1}
                  step={100}
                  className="sd-input"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="sd-field-stock">
                  {t('sd.ai.stockLabel')}
                </label>
                <input
                  id="sd-field-stock"
                  type="number"
                  min={0}
                  step={1}
                  className="sd-input"
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                />
              </div>
            </div>

            {errorKey && (
              <p className="sd-error-text" role="alert">
                {t(errorKey as never)}
              </p>
            )}

            <div className="sd-modal-foot sd-modal-foot-split">
              {!editingProduct ? (
                <button type="button" className="btn" onClick={() => setStep(1)}>
                  {t('sd.ai.back')}
                </button>
              ) : (
                <span />
              )}
              <div className="sd-modal-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => submitWithMode('draft')}
                >
                  {t('sd.ai.saveDraft')}
                </button>
                <button
                  type="button"
                  className="sd-btn-primary"
                  onClick={() => {
                    if (validateFields()) setStep(3)
                  }}
                >
                  {t('sd.ai.next')}
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="sd-modal-body">
            {match && (
              <div className="sd-match-alert" role="status">
                <strong>{t('sd.ai.matchTitle')}</strong>
                <p>
                  {t('sd.ai.matchBody', {
                    title: match.matchedTitle,
                    price: money(match.product.price),
                    pack: tr(match.product.pack),
                  })}
                </p>
              </div>
            )}

            <div className="sd-confirm-card">
              {previewUrl && (
                <img src={previewUrl} alt={name} className="sd-photo-preview" />
              )}
              <dl className="sd-confirm-grid">
                <div>
                  <dt>{t('sd.ai.nameLabel')}</dt>
                  <dd>{name}</dd>
                </div>
                <div>
                  <dt>{t('sd.ai.categoryLabel')}</dt>
                  <dd>{categoryLabel(category)}</dd>
                </div>
                <div>
                  <dt>{t('sd.ai.packLabel')}</dt>
                  <dd>{pack}</dd>
                </div>
                <div>
                  <dt>{t('sd.ai.priceLabel')}</dt>
                  <dd>{money(Number(priceInput))}</dd>
                </div>
                <div>
                  <dt>{t('sd.ai.stockLabel')}</dt>
                  <dd>
                    {stockInput} {t('sd.kpi.unitsSuffix')}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="sd-local-note">{t('sd.ai.confirmNote')}</p>

            <div className="sd-modal-foot sd-modal-foot-split">
              <button type="button" className="btn" onClick={() => setStep(2)}>
                {t('sd.ai.editBack')}
              </button>
              <div className="sd-modal-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => submitWithMode('draft')}
                >
                  {t('sd.ai.saveDraft')}
                </button>
                <button
                  type="button"
                  className="sd-btn-primary"
                  onClick={() => submitWithMode('published_session')}
                >
                  {t('sd.ai.publishSession')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
