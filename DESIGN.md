# LGS Rota — Tasarım Sistemi (`DESIGN.md`)

Bu belge, **LGS Rota** uygulamasının tüm arayüzlerinde tutarlılığı garanti eden token tabanlı görsel dili tanımlar.

## 1. Renk Sistemi ve Tema Eşitliği
- **Marka Vurgusu:** Indigo (`--color-primary-500: #6366f1`) ve Mor (`--color-secondary-500: #d946ef`).
- **Açık / Koyu Tema:** Tüm yüzeyler (`--bg-base`, `--bg-surface`, `--bg-surface-raised`, `--surface-glass`) ve metinler (`--text-primary`, `--text-secondary`, `--text-muted`) **WCAG 2.1 AA** kontrast oranını (≥ 4.5:1) koruyacak şekilde tanımlıdır ([tokens.css](src/styles/tokens.css)).
- **Sabit Ders Renkleri** (`src/core/constants/subjects.ts` + `SubjectIcon.tsx`):
  - Matematik: `#6366f1` (Indigo)
  - Türkçe: `#ec4899` (Pembe)
  - Fen Bilimleri: `#10b981` (Zümrüt)
  - T.C. İnkılap Tarihi: `#f59e0b` (Amber)
  - Din Kültürü: `#8b5cf6` (Menekşe)
  - İngilizce: `#0ea5e9` (Gökyüzü Mavisi)

## 2. Tipografi Ölçeği
- **Başlıklar (`--font-display`):** `Sora` (700–900), sıkı harf aralığı (`-0.025em`).
- **Gövde (`--font-sans`):** `Plus Jakarta Sans` (400–700), `16px` taban, `1.6` satır yüksekliği.
- **Sayısal Veriler:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) ile sayaç ve süre kaymaları engellenir.
- **Matematik:** KaTeX (`MathText.tsx`).
- **Disleksi Dostu Mod:** `Lexend` fontu, artırılmış harf (`0.03em`) ve kelime (`0.12em`) aralığı (`[data-font="dyslexic"]`).

## 3. Boşluk Izgarası (4 / 8 px) ve Köşe Yarıçapı
- Tüm boşluklar 4px katlarına (`--space-1` = 4px … `--space-16` = 64px) dayanır.
- Kartlar: `--radius-xl` (`20px`) veya `rounded-2xl` (`16px`).
- Butonlar / Çipler: `rounded-xl` (`12px`) / `rounded-lg` (`8px`).
- Maksimum içerik genişliği: masaüstünde `1200px` (`max-w-[1200px]`), okuma odaklı testlerde `768px` (`max-w-3xl`).

## 4. Yükselti (Elevation) ve Hareket
- **Kart Derinliği:** `--shadow-card` ve `--shadow-card-hover` ile 1px iç üst parlama (`--highlight-inset`).
- **Cam Yüzeyler:** `--surface-glass` + `backdrop-blur-xl` + `--border-glass`.
- **Hareket:** `--transition-fast` (150ms), `--transition-base` (250ms), `--transition-slow` (400ms); `prefers-reduced-motion: reduce` altında tüm animasyonlar otomatik kısaltılır.

## 5. Erişilebilirlik
- Tüm ikon butonlarında `aria-label` zorunludur.
- Odak halkaları `:focus-visible` ile 2px Indigo çerçeve gösterir (TV modunda 4px).
- Mobil (360–430px): Alt sekme çubuğu (`BottomNav`); Masaüstü (≥1024px): Sabit sol kenar çubuğu (`Sidebar`).
