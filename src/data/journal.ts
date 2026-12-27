import looks from './journal-looks.json'
import guides from './journal-guide.json'
import { byId } from './catalog'

export interface Article {
  slug: string
  title: string
  seoTitle: string
  description: string
  topic: string
  cover: string
  productIds: string[]
  lead: string
  sections: {
    title: string
    paragraphs: string[]
    list?: string[]
    table?: { headers: string[], rows: string[][] }
  }[]
  faq: { question: string, answer: string }[]
  related: string[]
}

// The two edits share a single index. Keep links valid when an article changes.
const order = [
  'vinnyy-tsvet', 'chto-nadet-na-svadbu', 'ofisnaya-kapsula', 'bryuchnyy-kostyum',
  'yubka-maksi', 'plate-na-vypusknoy', 's-chem-nosit-zhilet', 'razmer-44-48',
  'kombinezon', 'gde-kupit-v-minske'
]
const position = (slug: string) => {
  const idx = order.indexOf(slug)
  return idx < 0 ? order.length : idx
}
export const articles: Article[] = [...looks, ...guides].sort((a,b) => position(a.slug) - position(b.slug))
const entries = new Map(articles.map(item => [item.slug, item]))
if (entries.size !== articles.length) throw Error('В журнале повторяется адрес статьи')
for (const article of articles) {
  const {slug, cover, productIds, related, sections} = article
  if (![cover, ...productIds].every(byId)) throw Error('Не найдена модель для статьи '+slug)
  if (related.some(key => !entries.has(key) || key === slug)) throw Error('Проверьте ссылки в статье '+slug)
  for (const {table} of sections) {
    if (table && table.rows.some(row => row.length !== table.headers.length)) throw Error('Проверьте таблицу в статье '+slug)
  }
}
export const journalBySlug = (slug: string) => entries.get(slug)!

const covers: Record<string, [string,string]> = {
  'vinnyy-tsvet': ['cover-wine','Винный брючный костюм MI.RA.CH. на фоне спелой вишни'],
  'ofisnaya-kapsula': ['cover-pear','Модель в белой рубашке и графитовых брюках опирается на большую зелёную грушу'],
  'chto-nadet-na-svadbu': ['cover-peach','Модель в платье цвета петроль с развевающимся шарфом рядом с половинкой персика'],
  'razmer-44-48': ['boutique-tailoring','Подгонка длины брюк на примерке в бутике MI.RA.CH.'],
  'plate-na-vypusknoy': ['cover-petrol','Платье с длинным шарфом цвета петроль в коллекции MI.RA.CH.'],
  'gde-kupit-v-minske': ['boutique-03','Белый цветок в зале бутика MI.RA.CH. в минском ТРЦ Galileo'],
}
export const journalCover = (article: Article) => covers[article.slug]?.[0] ?? byId(article.cover).photo
export const journalAlt = (article: Article) => covers[article.slug]?.[1] ?? byId(article.cover).photos[0].alt

export function readingTime({lead, sections, faq}: Article) {
  const copy = [lead, ...sections.flatMap(s => [
    s.title, ...s.paragraphs, ...(s.list ?? []), ...(s.table?.rows.flat() ?? [])
  ]), ...faq.flatMap(item => [item.question, item.answer])]
  return Math.max(1, Math.ceil(copy.join(' ').trim().split(/\s+/).length / 180)) + ' мин'
}
