import { baseLang, newAlphabetDictionary, type UiLang } from '../../../shared/uzbek'

const uz = {
  title: 'Huquqiy asos',
  disclaimer: 'Yuridik maslahat emas, namoyish. Ma’lumotlar sintetik.',
  fact: 'FAKT uchun huquqiy manba',
  signal: 'SIGNAL uchun huquqiy manba',
  proposal: 'Taklif etilgan qoida',
  factNote: 'FAKT — tizim qayd etgan holat; bu yakuniy huquqiy xulosa emas. Qaror inspektorniki.',
  signalNote: 'Bu signal, qonun buzilishi isbotlanmagan; qaror inspektorniki.',
  proposalNote: 'Taklif etilgan qoida, amaldagi norma emas.',
  noArticle: 'Modda belgilanmagan',
  quote: 'Hujjatdan iqtibos · asl o‘zbekcha matn',
  source: 'Lex.uz’da manbani ochish',
  reference: 'Lex.uz’da ma’lumot uchun havola',
  version: 'Tekshirilgan tahrir / sana',
  empty: 'Ushbu holat uchun tekshirilgan huquqiy asos hali taqdim etilmagan.',
}
export type LegalCopy = typeof uz
const ru: LegalCopy = {
  title: 'Правовое основание',
  disclaimer: 'Не юридическая консультация, демонстрация. Данные синтетические.',
  fact: 'Правовой источник для ФАКТА',
  signal: 'Правовой источник для СИГНАЛА',
  proposal: 'Предлагаемое правило',
  factNote: 'ФАКТ — наблюдение системы, а не окончательный правовой вывод. Решение принимает инспектор.',
  signalNote: 'Это сигнал, нарушение закона не доказано; решение принимает инспектор.',
  proposalNote: 'Предлагаемое правило, не действующая норма.',
  noArticle: 'Статья не установлена',
  quote: 'Цитата из документа · оригинал на узбекском',
  source: 'Открыть источник на Lex.uz',
  reference: 'Справочная ссылка на Lex.uz',
  version: 'Проверенная редакция / дата',
  empty: 'Проверенное правовое основание для этого случая ещё не предоставлено.',
}
const en: LegalCopy = {
  title: 'Legal basis',
  disclaimer: 'Not legal advice; demonstration only. Data is synthetic.',
  fact: 'Legal source for a FACT',
  signal: 'Legal source for a SIGNAL',
  proposal: 'Proposed rule',
  factNote: 'FACT means an observation recorded by the system, not a final legal conclusion. The inspector decides.',
  signalNote: 'This is a signal, a legal violation has not been proven; the inspector decides.',
  proposalNote: 'Proposed rule, not an effective legal requirement.',
  noArticle: 'No article established',
  quote: 'Document quotation · original Uzbek text',
  source: 'Open source on Lex.uz',
  reference: 'Reference link on Lex.uz',
  version: 'Verified version / date',
  empty: 'A verified legal basis has not yet been provided for this case.',
}
const translations = { uz, ru, en }
const newUz = newAlphabetDictionary(uz)
export const legalCopy = (lang: UiLang): LegalCopy => lang === 'uz-new' ? newUz : translations[baseLang(lang)]
