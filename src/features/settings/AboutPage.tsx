import { motion } from 'framer-motion'
import { Code2, Mail, ExternalLink } from 'lucide-react'
import { Card } from '@components/ui/Card'

const APP_VERSION = '1.0.0'
const BUILD_DATE = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function AboutPage() {
  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">Hakkında</h1>
      </motion.div>

      {/* App info */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.07 }}
        className="mt-6 text-center"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-4xl mx-auto shadow-lg">
          🎓
        </div>
        <h2 className="text-xl font-black text-(--text-primary) mt-4">LGS Rota</h2>
        <p className="text-(--text-muted) text-sm mt-1">LGS Hazırlık Platformu</p>
        <div className="flex items-center justify-center gap-3 mt-3">
          <span className="text-xs bg-(--bg-subtle) text-(--text-muted) px-3 py-1 rounded-full font-semibold">
            v{APP_VERSION}
          </span>
          <span className="text-xs bg-(--bg-subtle) text-(--text-muted) px-3 py-1 rounded-full font-semibold">
            {BUILD_DATE}
          </span>
        </div>
      </motion.div>

      {/* Stack */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="mt-6"
      >
        <Card variant="bordered">
          <p className="font-bold text-(--text-primary) mb-3">Teknoloji Yığını</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['⚛️', 'React 19', 'UI Framework'],
              ['📘', 'TypeScript', 'Dil'],
              ['⚡', 'Vite 8', 'Build Aracı'],
              ['🎨', 'Tailwind v4', 'Stil'],
              ['🗄️', 'Dexie.js', 'Çevrimdışı DB'],
              ['🎭', 'Framer Motion', 'Animasyon'],
              ['🏪', 'Zustand', 'State Yönetimi'],
              ['📊', 'Recharts', 'Grafikler'],
            ].map(([icon, name, role]) => (
              <div key={name} className="flex items-center gap-2 p-2 rounded-xl bg-(--bg-subtle)">
                <span className="text-lg">{icon}</span>
                <div>
                  <p className="text-xs font-bold text-(--text-primary)">{name}</p>
                  <p className="text-[10px] text-(--text-faint)">{role}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Curriculum */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-4"
      >
        <Card variant="bordered">
          <p className="font-bold text-(--text-primary) mb-2">Müfredat Kaynağı</p>
          <p className="text-sm text-(--text-muted) leading-relaxed">
            2026-2027 Milli Eğitim Bakanlığı (MEB) müfredatına göre hazırlanmıştır.
            LGS puanlama sistemi — Net = Doğru − Yanlış × 0,25 — MEB kılavuzuna uygundur.
          </p>
        </Card>
      </motion.div>

      {/* Links */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mt-4"
      >
        <Card variant="bordered">
          <div className="divide-y divide-(--border-subtle)">
            <LinkRow icon={<Mail size={15} />} label="Destek (destek@lgsrota.com.tr)" href="mailto:destek@lgsrota.com.tr" />
            <LinkRow icon={<Code2 size={15} />} label="GitHub" href="https://github.com/sinavkocum" />
            <LinkRow icon={<ExternalLink size={15} />} label="Gizlilik Politikası" href="#" />
          </div>
        </Card>
      </motion.div>

      {/* Legal */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6 pb-4"
      >
        <p className="text-[10px] text-(--text-faint) text-center leading-relaxed">
          © 2026 LGS Rota. Tüm hakları saklıdır.{'\n'}
          Bu uygulama MEB ile bağlantılı değildir.
        </p>
      </motion.div>
    </div>
  )
}

function LinkRow({ icon, label, href }: { icon: React.ReactNode; label: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 p-3 hover:bg-(--bg-subtle) transition-colors"
    >
      <div className="w-8 h-8 rounded-xl bg-(--bg-subtle) flex items-center justify-center text-(--text-muted)">
        {icon}
      </div>
      <p className="flex-1 text-sm font-semibold text-(--text-primary)">{label}</p>
      <ExternalLink size={12} className="text-(--text-faint)" />
    </a>
  )
}
