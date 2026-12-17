import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const esbuild = require(path.resolve(process.cwd(), 'node_modules/esbuild'))

const DATA_FILES = [
  'src/data/lgsRealQuestions.ts',
  'src/data/lgsQuestions.ts',
  'src/data/sampleQuestions.ts',
]

const VISUAL_REF_RE = /\b(şekil\s*[Iİ1-9]|grafik(?:te|ten|teki)?|tablo(?:da|dan|daki)?|yukarıdaki\s+(?:şekil|grafik|tablo|görsel|resim|harita|kutu)|aşağıdaki\s+(?:şekil|grafik|tablo|görsel|resim|harita))/i
const GARBLED_MATH_RE = /([a-zA-Z0-9]\s*!\s*0|\$[a-zA-Z]|\(an\)m|[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F])|(?:\b\d{2,4}\s+\d{2,4}\s+\d{2,4}\s+\d{2,4}\s+\d{2,4}\b)/
const MERGED_QUESTION_RE = /(?:^\s*\d+\.\s+.+\?\s+\d+\.\s+)|(?:hangisidir\?\s+[A-D]\)\s+.+hangisidir\?)/i

async function loadQuestionsFromTs(relPath) {
  const absPath = path.resolve(process.cwd(), relPath)
  if (!fs.existsSync(absPath)) return []
  const outFile = path.join(os.tmpdir(), `val-${path.basename(relPath, '.ts')}-${Date.now()}.mjs`)
  await esbuild.build({
    entryPoints: [absPath],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    tsconfig: path.resolve(process.cwd(), 'tsconfig.app.json'),
    logLevel: 'silent',
  })
  const mod = await import(pathToFileURL(outFile).href)
  fs.unlinkSync(outFile)

  const questions = []
  for (const val of Object.values(mod)) {
    if (Array.isArray(val)) {
      for (const item of val) {
        if (item && typeof item === 'object' && 'id' in item && 'content' in item) {
          questions.push(item)
        }
      }
    }
  }
  return questions
}

function validateQuestion(q, sourceFile) {
  const issues = []
  const text = q.content?.text ?? ''
  const options = Array.isArray(q.options) ? q.options : []
  const hasImages =
    (Array.isArray(q.images) && q.images.length > 0) ||
    (Array.isArray(q.content?.imageIds) && q.content.imageIds.length > 0) ||
    Boolean(q.content?.tableData?.length) ||
    Boolean(q.content?.graphData)

  if (!text.trim() || text.trim().length < 10) {
    issues.push('empty_or_too_short_stem')
  }
  if (GARBLED_MATH_RE.test(text) || options.some((o) => GARBLED_MATH_RE.test(o.text ?? ''))) {
    issues.push('garbled_math_or_characters')
  }
  if (MERGED_QUESTION_RE.test(text)) {
    issues.push('merged_question_text')
  }
  if (VISUAL_REF_RE.test(text) && !hasImages) {
    issues.push('missing_visual_reference')
  }
  if (options.length !== 4) {
    issues.push(`invalid_option_count_${options.length}`)
  }
  const labels = new Set(options.map((o) => o.label || o.id))
  const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer
  if (!correct || !labels.has(correct)) {
    issues.push('inconsistent_answer_key')
  }

  return issues.length > 0
    ? { id: q.id, sourceFile, subjectCode: q.subjectCode, topicId: q.topicId, issues }
    : null
}

async function main() {
  const writeQuarantine = process.argv.includes('--write-quarantine')
  let total = 0
  const flagged = []
  const issueCounts = {}

  for (const file of DATA_FILES) {
    const qs = await loadQuestionsFromTs(file)
    total += qs.length
    for (const q of qs) {
      const res = validateQuestion(q, file)
      if (res) {
        flagged.push(res)
        for (const iss of res.issues) {
          issueCounts[iss] = (issueCounts[iss] ?? 0) + 1
        }
      }
    }
  }

  console.log(`\n=== Soru Doğrulama Raporu ===`)
  console.log(`Toplam taranan soru : ${total}`)
  console.log(`Sorunlu (karantina) : ${flagged.length}`)
  console.log(`Temiz               : ${total - flagged.length}`)
  console.log(`\nSorun Dağılımı:`)
  for (const [k, v] of Object.entries(issueCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${k}: ${v}`)
  }

  if (writeQuarantine) {
    const outPath = path.resolve(process.cwd(), 'src/data/quarantinedQuestions.json')
    const payload = {
      generatedAt: new Date().toISOString(),
      totalScanned: total,
      quarantinedCount: flagged.length,
      reasonsById: Object.fromEntries(flagged.map((f) => [f.id, f.issues])),
    }
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8')
    console.log(`\nKarantina listesi yazıldı: ${outPath}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
