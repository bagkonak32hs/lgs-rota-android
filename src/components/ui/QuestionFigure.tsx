import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImageOff, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { QuestionCrop } from '@utils/lgsPageMap'
import { cn } from '@utils/cn'

const ZOOMS = [1, 1.5, 2, 3]

/** Çıkmış sorunun kesilmiş görseli: ekrana sığar, dokununca tam ekranda büyür. */
export function QuestionFigure({ crop, alt, className }: { crop: QuestionCrop; alt: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const wide = crop.width > 900

  if (failed) {
    return (
      <button type="button" onClick={() => setFailed(false)}
        className={cn('flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-(--border-default) bg-(--bg-subtle) px-4 py-8 text-sm font-semibold text-(--text-secondary)', className)}>
        <ImageOff size={22} />
        Soru görseli yüklenemedi. Tekrar denemek için dokun.
      </button>
    )
  }
  return (
    <>
      <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label={`${alt}, büyüt`}
        className={cn('group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-(--border-default) bg-white p-2 pb-9 shadow-sm transition-shadow hover:shadow-md sm:p-4 sm:pb-10', className)}>
        <img src={crop.url} alt={alt} width={crop.width} height={crop.height} decoding="async" onError={() => setFailed(true)}
          className={cn('mx-auto block h-auto w-full', !wide && 'max-w-[26rem]')} />
        <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors group-hover:bg-slate-900">
          <Maximize2 size={11} />
          {wide ? <><span className="sm:hidden">Okumak için büyüt</span><span className="max-sm:hidden">Büyüt</span></> : 'Büyüt'}
        </span>
      </button>
      {open && <Viewer crop={crop} alt={alt} startZoom={wide && window.innerWidth < 640 ? 2 : 0} onClose={() => { setOpen(false); opener.current?.focus() }} />}
    </>
  )
}

function Viewer({ crop, alt, startZoom, onClose }: { crop: QuestionCrop; alt: string; startZoom: number; onClose: () => void }) {
  const [zoom, setZoom] = useState(startZoom)
  const closer = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closer.current?.focus()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = before }
  }, [])

  const tool = 'flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30'
  return createPortal(
    // Tuşlar burada tutulur: arkadaki sayfa A-D ve ok tuşlarıyla cevap işaretlemesin
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[1070] flex flex-col bg-slate-950/95"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') onClose() }}>
      <div className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-white">{alt}</p>
        <button type="button" aria-label="Uzaklaştır" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)} className={tool}><ZoomOut size={18} /></button>
        <button type="button" aria-label="Yakınlaştır" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} className={tool}><ZoomIn size={18} /></button>
        <button ref={closer} type="button" aria-label="Kapat" onClick={onClose} className={tool}><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-auto overscroll-contain px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <img src={crop.url} alt={alt} width={crop.width} height={crop.height} className="mx-auto block h-auto max-w-none rounded-xl bg-white"
          style={{ width: `calc(min(100%, ${Math.round(crop.width * 0.75)}px) * ${ZOOMS[zoom]})` }} />
      </div>
    </div>,
    document.body,
  )
}
