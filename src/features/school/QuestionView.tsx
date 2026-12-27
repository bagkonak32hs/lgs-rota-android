import { Check, X } from 'lucide-react'
import { MathText } from '@components/ui/MathText'
import { cn } from '@utils/cn'
import { staffApi, type QuestionContent } from './staffApi'
import { useAsync } from './useAsync'

export const LETTERS = ['A', 'B', 'C', 'D', 'E']

/** Özel alandaki dosyaların geçici adresleri. */
export function useFileUrls(paths: Array<string | null>): Record<string, string> {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))].sort()
  return useAsync(() => (wanted.length ? staffApi.signedUrls(wanted) : Promise.resolve({})), wanted.join('|')).data ?? {}
}

function QuestionTable({ rows }: { rows: string[][] }) {
  const [head, ...body] = rows
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm text-(--text-primary)">
        <thead>
          <tr>{head.map((c, i) => <th key={i} className="border border-(--border-default) bg-(--bg-subtle) px-3 py-2 text-left font-bold"><MathText text={c} /></th>)}</tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="border border-(--border-default) px-3 py-2"><MathText text={c} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Soruyu öğrencinin göreceği biçimde gösterir. onSelect yoksa şıklar tıklanamaz; correct verilirse doğru şık işaretlenir. */
export function QuestionView({ question, imageUrl, selected, onSelect, correct, solution }: {
  question: QuestionContent
  imageUrl?: string
  selected?: number | null
  onSelect?: (index: number) => void
  correct?: number
  solution?: string | null
}) {
  const image = (question.image_path || imageUrl) && (
    imageUrl
      // Telefonda küçük ayarlanan görsel de okunabilir kalsın
      ? <img src={imageUrl} alt="Soru görseli" style={{ width: `${question.image_width}%` }} className="mx-auto h-auto max-w-full min-w-[min(100%,14rem)] rounded-xl bg-white" />
      : <div className="mx-auto h-40 w-full animate-pulse rounded-xl bg-(--bg-muted)" />
  )
  return (
    <div className="min-w-0 space-y-3.5">
      {question.image_position === 'top' && image}
      <div className="text-[15px] leading-relaxed font-medium break-words whitespace-pre-wrap text-(--text-primary)"><MathText text={question.body} /></div>
      {question.table_data && <QuestionTable rows={question.table_data} />}
      {question.image_position === 'bottom' && image}
      <ul className="space-y-2">
        {question.options.map((o, i) => {
          const isRight = correct === i
          const isWrong = correct !== undefined && selected === i && !isRight
          return (
            <li key={i}>
              <button type="button" disabled={!onSelect} aria-pressed={onSelect ? selected === i : undefined} onClick={() => onSelect?.(i)}
                className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left text-sm text-(--text-primary)',
                  isRight ? 'border-emerald-500 bg-emerald-500/10' : isWrong ? 'border-rose-500 bg-rose-500/10'
                    : selected === i ? 'border-indigo-500 bg-indigo-500/10' : 'border-(--border-default)',
                  onSelect && 'hover:border-indigo-400')}>
                <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black',
                  selected === i && correct === undefined ? 'bg-indigo-600 text-white' : 'bg-(--bg-muted)')}>{LETTERS[i]}</span>
                <span className="min-w-0 flex-1 break-words"><MathText text={o} /></span>
                {isRight && <Check size={17} className="shrink-0 text-emerald-500" aria-label="Doğru cevap" />}
                {isWrong && <X size={17} className="shrink-0 text-rose-500" aria-label="Yanlış cevap" />}
              </button>
            </li>
          )
        })}
      </ul>
      {solution && (
        <div className="rounded-xl bg-(--bg-subtle) p-3.5 text-sm text-(--text-secondary)">
          <p className="mb-1 font-bold text-(--text-primary)">Çözüm</p>
          <div className="break-words whitespace-pre-wrap"><MathText text={solution} /></div>
        </div>
      )}
    </div>
  )
}
