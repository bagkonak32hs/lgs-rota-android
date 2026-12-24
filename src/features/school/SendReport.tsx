import { useState } from 'react'
import { Send } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { schoolApi } from './schoolApi'
import { Field, Heading, Notice, inputClass } from './ui'
import { useAction } from './useAsync'

export function SendReport({ classId }: { classId: string }) {
  const { busy, error, run } = useAction()
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSent(false)
    if (await run(() => schoolApi.sendClassReport(classId, note))) { setNote(''); setSent(true) }
  }
  return (
    <Card>
      <Heading>Sınıf raporunu yöneticiye ilet</Heading>
      <form onSubmit={submit} className="space-y-3">
        {error && <Notice kind="error">{error}</Notice>}
        {sent && <Notice kind="success">Rapor okul yöneticisine iletildi.</Notice>}
        <Field label="Notunuz (isteğe bağlı)">
          <textarea className={inputClass} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <p className="text-xs text-(--text-muted)">Öğrenci sonuçları, zayıf konular ve ödev durumu şu anki haliyle gönderilir.</p>
        <Button type="submit" size="sm" loading={busy} leftIcon={<Send size={14} />}>Yöneticiye ilet</Button>
      </form>
    </Card>
  )
}
