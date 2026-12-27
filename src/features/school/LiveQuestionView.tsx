import { useState } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import { QuestionFigure } from '@components/ui/QuestionFigure'
import { cn } from '@utils/cn'
import { getPageCrop } from '@utils/lgsPageMap'
import { isPage } from './live'
import type { LiveQuestion } from './liveApi'
import { LETTERS, QuestionView, useFileUrls } from './QuestionView'

/** Soru görsellerinin adresleri: LGS sayfaları sitenin kendi dosyasıdır, okul görselleri geçici adres ister. */
export function useLiveImages(paths: Array<string | null>): (path: string | null) => string | undefined {
  const urls = useFileUrls(paths.filter((p) => !isPage(p)))
  return (path) => (path === null ? undefined : isPage(path) ? path : urls[path])
}

/** Çıkmış LGS sorusu asıl sayfasıyla ve harf düğmeleriyle, okulun sorusu her zamanki biçimiyle gösterilir. */
export function LiveQuestionView({ question, imageUrl, selected, onSelect, correct, solution }: {
  question: LiveQuestion
  imageUrl?: string
  selected?: number | null
  onSelect?: (index: number) => void
  correct?: number
  solution?: string | null
}) {
  const [zoom, setZoom] = useState(false)
  if (!isPage(question.image_path)) {
    return <QuestionView question={question} imageUrl={imageUrl} selected={selected} onSelect={onSelect} correct={correct} solution={solution} />
  }
  const crop = getPageCrop(question)
  return (
    <div className="space-y-3.5">
      {crop ? (
        <>
          <p className="font-bold text-(--text-primary)">{question.body}</p>
          <QuestionFigure key={crop.url} crop={crop} alt={question.body} />
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="font-bold text-(--text-primary)">Sayfadaki {question.body.match(/(\d+)\. soru/)?.[1]}. soruyu çöz <span className="block text-xs font-normal text-(--text-muted)">{question.body}</span></p>
            <button type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-(--border-default) px-3 text-sm font-semibold text-(--text-primary)">
              {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}{zoom ? 'Küçült' : 'Büyüt'}
            </button>
          </div>
          <div className="max-h-[75vh] overflow-auto rounded-xl border border-(--border-default) bg-white">
            <img src={imageUrl} alt={`${question.body} sınav sayfası`} className={cn('h-auto max-w-none', zoom ? 'w-[220%] sm:w-[160%]' : 'w-full')} />
          </div>
        </>
      )}
      <div className="grid grid-cols-4 gap-2">
        {question.options.map((_, i) => {
          const isRight = correct === i
          const isWrong = correct !== undefined && selected === i && !isRight
          return (
            <button key={i} type="button" disabled={!onSelect} aria-pressed={onSelect ? selected === i : undefined} onClick={() => onSelect?.(i)}
              aria-label={`${LETTERS[i]} şıkkı${isRight ? ', doğru cevap' : isWrong ? ', yanlış cevap' : ''}`}
              className={cn('min-h-12 rounded-xl border text-base font-black text-(--text-primary)',
                isRight ? 'border-emerald-500 bg-emerald-500/20' : isWrong ? 'border-rose-500 bg-rose-500/20'
                  : selected === i ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-(--border-default)', onSelect && 'hover:border-indigo-400')}>
              {LETTERS[i]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
