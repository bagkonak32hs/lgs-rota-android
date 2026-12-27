import { useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { FindingList } from './FindingList'
import { findings, MIN_ANSWERS } from './insights'
import { insightApi, type StudentInsight } from './insightApi'
import { ConfirmButton, Notice } from './ui'
import { useAction } from './useAsync'

/** Öğrencinin analiz paylaşımını açıp kapattığı ve öğretmeninin gördüğünün aynısını gördüğü kart. */
export function AnalysisCard({ studentId, analysis, onChanged }: { studentId: string; analysis: StudentInsight; onChanged: () => void }) {
  const [consent, setConsent] = useState(false)
  const { busy, error, run } = useAction()
  const change = (on: boolean) => void run(() => insightApi.setConsent(studentId, on)).then((ok) => {
    if (!ok) return
    setConsent(false)
    onChanged()
  })
  const list = analysis.facts ? findings(analysis.facts) : []
  return (
    <Card>
      <h3 className="mb-2 flex items-center gap-2 font-black text-(--text-primary)"><Lightbulb size={18} className="text-indigo-500" />Çalışma analizim</h3>
      {error && <div className="mb-3"><Notice kind="error">{error}</Notice></div>}
      {!analysis.facts ? (
        <div className="space-y-3">
          <p className="text-sm text-(--text-secondary)">
            Açarsan sistem çalışma verilerinden olası sebepler çıkarır (hangi konuda eksik var, sorular çok mu hızlı çözülüyor, çalışma ne zaman azaldı) ve sınıf öğretmenin ile okul yöneticin sana daha doğru yardım edebilir. Onların gördüğü analizi sen de burada görürsün.
          </p>
          <label className="flex items-start gap-2.5 text-sm text-(--text-secondary)">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-500" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Velimin onayı var: çalışma alışkanlıklarımdan (soru süreleri, çalışma günleri, ipucu kullanımı, konu ve deneme sonuçları) çıkarılan analiz, sınıf öğretmenim ve okul yöneticimle paylaşılabilir.</span>
          </label>
          <Button size="sm" loading={busy} disabled={!consent} onClick={() => change(true)}>Analizi aç</Button>
          <p className="text-xs text-(--text-muted)">İsteğe bağlıdır; açmasan da okul sayfan aynı şekilde çalışır. İstediğin zaman kapatabilirsin.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-(--text-muted)">Öğretmenin ve okul yöneticin bu analizi görüyor. Bunlar tahmindir, kesin hüküm değildir.</p>
          {list.length > 0 ? <FindingList list={list} /> : (
            <p className="text-sm text-(--text-primary)">{analysis.facts.answered < MIN_ANSWERS ? 'Analiz için biraz daha soru çözmen gerekiyor.' : 'Her şey yolunda görünüyor.'}</p>
          )}
          <ConfirmButton label="Analiz paylaşımını kapat" confirmLabel="Kapatılsın mı?" disabled={busy} onConfirm={() => change(false)} />
        </div>
      )}
    </Card>
  )
}
