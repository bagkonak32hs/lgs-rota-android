import { FileSpreadsheet, Printer } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { downloadReport, printReport, type Report } from './report'

export function ReportButtons({ build }: { build: () => Report }) {
  return (
    <>
      <Button size="sm" variant="secondary" leftIcon={<FileSpreadsheet size={14} />} onClick={() => downloadReport(build())}>Excel</Button>
      <Button size="sm" variant="secondary" leftIcon={<Printer size={14} />} onClick={() => printReport(build())}>PDF / Yazdır</Button>
    </>
  )
}
