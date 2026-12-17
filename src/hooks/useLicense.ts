import { useEffect, useState } from 'react'
import { useStudentStore } from '@app/stores/studentStore'
import { licenseEngine, FREE_FEATURES, type LicenseStatus } from '@engines/license/LicenseEngine'

const DEFAULT_STATUS: LicenseStatus = { valid: false, license: null, features: FREE_FEATURES }

export function useLicense(): LicenseStatus {
  const profileId = useStudentStore((s) => s.profile?.id)
  const [status, setStatus] = useState<LicenseStatus>(DEFAULT_STATUS)

  useEffect(() => {
    if (!profileId) return
    licenseEngine.getStatus(profileId).then(setStatus)
  }, [profileId])

  return status
}
