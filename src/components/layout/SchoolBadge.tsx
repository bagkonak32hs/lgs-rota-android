import { useStudentStore } from '@app/stores/studentStore'
import { unreadSchoolRefs, useNotificationStore } from '@app/stores/notificationStore'

/** Menüdeki Okulum satırında okunmamış okul bildirimi sayısı */
export function SchoolBadge() {
  const studentId = useStudentStore((s) => s.profile?.id)
  const count = useNotificationStore((s) => unreadSchoolRefs(s.notifications, studentId).length)
  if (count === 0) return null
  return (
    <span aria-label={`${count} yeni okul bildirimi`}
      className="relative z-10 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black tabular-nums text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}
