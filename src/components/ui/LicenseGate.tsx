import { useNavigate } from 'react-router-dom'
import { Shield, ArrowRight, Lock } from 'lucide-react'
import type { FeatureSet } from '@core/types'
import { useLicense } from '@hooks/useLicense'
import { isNativeAndroid } from '@platform/index'

type BooleanFeature = {
  [K in keyof FeatureSet]: FeatureSet[K] extends boolean ? K : never
}[keyof FeatureSet]

interface Props {
  feature: BooleanFeature
  featureName?: string
  children: React.ReactNode
}

export function LicenseGate({ feature, featureName, children }: Props) {
  const navigate = useNavigate()
  const { features } = useLicense()
  const nativeAndroid = isNativeAndroid()

  if (features[feature]) return <>{children}</>

  return (
    <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
      <div className="w-20 h-20 rounded-3xl bg-indigo-500/10 flex items-center justify-center mb-6 relative">
        <Shield size={32} className="text-indigo-400" />
        <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center">
          <Lock size={12} className="text-[var(--text-muted)]" />
        </div>
      </div>

      <h2 className="text-2xl font-black text-[var(--text-primary)] mb-2">
        {nativeAndroid ? 'Premium Abonelik Gerekli' : 'Premium Lisans Gerekli'}
      </h2>
      <p className="text-[var(--text-muted)] text-sm max-w-xs mb-8 leading-relaxed">
        <span className="font-semibold text-[var(--text-secondary)]">{featureName ?? 'Bu özellik'}</span>,
        {nativeAndroid
          ? ' Premium veya Pro aboneliği kapsamındadır. Aboneliğini başlat ve tüm içeriğe anında eriş.'
          : ' Premium lisansın kapsamındadır. Lisansını aktive et ve tüm içeriğe anında eriş.'}
      </p>

      <button
        onClick={() => navigate(nativeAndroid ? '/subscribe' : '/license')}
        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-primary-600)] text-white font-bold text-sm hover:bg-[var(--color-primary-700)] transition-colors"
      >
        {nativeAndroid ? "Premium'a Geç" : 'Lisans Sayfasına Git'} <ArrowRight size={15} />
      </button>

      <p className="text-xs text-[var(--text-faint)] mt-4">
        {nativeAndroid
          ? 'Google Play üzerinden dilediğin zaman iptal edebilirsin'
          : 'Lisans anahtarın yoksa öğretmeninden veya velinden alabilirsin'}
      </p>
    </div>
  )
}
