import { supabase } from '@storage/supabase/client'
import { downloadFile } from '@platform/index'
import { rpc, toSchoolError } from './schoolApi'

/** Okul modülü 4: personel profili, geçici şifre, soru bankası, testler ve mesajlar. */

export interface StaffProfile {
  display_name: string
  title: string | null
  phone: string | null
  bio: string | null
  avatar: string | null
}

export interface StaffContact {
  user_id: string
  email: string
  title: string | null
  phone: string | null
  avatar: string | null
}

export interface QuestionContent {
  body: string
  image_path: string | null
  image_width: number
  image_position: 'top' | 'bottom'
  table_data: string[][] | null
  options: string[]
}

export interface QuestionInput extends QuestionContent {
  grade: number
  subject_code: string
  topic: string
  correct: number
  solution: string
}

export interface SchoolQuestion extends QuestionContent {
  id: string
  author_name: string
  grade: number
  subject_code: string
  topic: string | null
  correct: number
  solution: string | null
  created_at: string
  can_edit: boolean
  test_count: number
}

export interface SchoolTest {
  id: string
  title: string
  class_name: string
  question_count: number
  due_at: string
  created_at: string
  student_count: number
  done_count: number
}

export interface SchoolTestReportRow {
  record_id: string
  full_name: string
  correct: number | null
  wrong: number | null
  empty: number | null
  submitted_at: string | null
  is_late: boolean
}

export interface StudentTest {
  id: string
  title: string
  question_count: number
  due_at: string
  correct: number | null
  wrong: number | null
  empty: number | null
  submitted_at: string | null
}

export interface OpenTest {
  id: string
  title: string
  due_at: string
  result: { answers: Array<number | null>; correct: number; wrong: number; empty: number } | null
  /** correct ve solution yalnızca test gönderildikten sonra gelir */
  questions: Array<QuestionContent & { id: string; correct?: number; solution?: string | null }>
}

export interface ChatPeer {
  /** null: tüm personel */
  peer_id: string | null
  name: string
  role: 'manager' | 'teacher' | null
  title: string | null
  avatar: string | null
  last_body: string | null
  last_at: string | null
  unread: number
}

export interface ChatMessage {
  id: string
  sender_name: string
  is_mine: boolean
  body: string | null
  file_path: string | null
  file_name: string | null
  file_size: number | null
  created_at: string
}

const files = () => supabase.storage.from('school-files')

const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
  zip: 'application/zip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const FILE_ACCEPT = Object.keys(FILE_TYPES).map((e) => `.${e}`).join(',')

const extension = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
export const isImageName = (name: string | null) => Boolean(name && FILE_TYPES[extension(name)]?.startsWith('image/'))

async function upload(school: string, kind: 'soru' | 'mesaj', blob: Blob, ext: string): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  const path = `${school}/${kind}/${session?.user.id}/${crypto.randomUUID()}.${ext}`
  const { error } = await files().upload(path, blob, { contentType: blob.type })
  if (error) throw new Error('Dosya yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.')
  return path
}

/** Dosya kaydı veritabanından zaten düştü; silinemeyen dosya kimseye görünmez, bu yüzden hata gösterilmez. */
export async function discard(path: string | null): Promise<void> {
  if (path) await files().remove([path]).catch(() => null)
}

function draw(source: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height)
  return canvas
}

async function readImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    throw new Error('Görsel okunamadı. JPG, PNG veya WebP dosyası seçin.')
  }
}

/** Büyük fotoğrafı ekrana yetecek boyuta indirir; hem yükleme hem öğrencinin interneti için. */
export async function shrinkImage(file: File, max = 1600): Promise<Blob> {
  const img = await readImage(file)
  const scale = Math.min(1, max / Math.max(img.width, img.height))
  const canvas = draw(img, 0, 0, img.width, img.height, Math.max(1, Math.round(img.width * scale)), Math.max(1, Math.round(img.height * scale)))
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85))
  // Bazı tarayıcılar WebP üretemez ve PNG döndürür
  const webp = await encode('image/webp')
  const blob = webp?.type === 'image/webp' ? webp : await encode('image/jpeg')
  if (!blob) throw new Error('Görsel işlenemedi')
  return blob
}

/** Ortadan kare kırpılmış küçük profil fotoğrafı (veri adresi olarak). */
export async function avatarDataUrl(file: File): Promise<string> {
  const img = await readImage(file)
  const side = Math.min(img.width, img.height)
  const canvas = draw(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 192, 192)
  const webp = canvas.toDataURL('image/webp', 0.8)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.8)
}

const URL_SECONDS = 3600
const urlCache = new Map<string, { url: string; expires: number }>()

/** Özel dosyalar için geçici adresler; süresi dolmayanlar yeniden istenmez. */
async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const now = Date.now()
  const missing = paths.filter((p) => (urlCache.get(p)?.expires ?? 0) < now)
  if (missing.length > 0) {
    const { data, error } = await files().createSignedUrls(missing, URL_SECONDS)
    if (error) throw toSchoolError({})
    for (const d of data) {
      if (d.path && d.signedUrl) urlCache.set(d.path, { url: d.signedUrl, expires: now + (URL_SECONDS - 300) * 1000 })
    }
  }
  return Object.fromEntries(paths.flatMap((p) => {
    const hit = urlCache.get(p)
    return hit ? [[p, hit.url]] : []
  }))
}

export const staffApi = {
  mustChangePassword: () => rpc<boolean>('school_must_change_password'),
  profile: () => rpc<StaffProfile | null>('school_my_profile'),
  saveProfile: (p: { name: string; title: string; phone: string; bio: string; avatar: string | null }) =>
    rpc<void>('school_save_profile', { p_name: p.name, p_title: p.title, p_phone: p.phone, p_bio: p.bio, p_avatar: p.avatar }),
  directory: (school: string) => rpc<StaffContact[]>('school_staff_directory', { p_school: school }),
  tempPassword: (school: string, user: string) =>
    rpc<{ password: string; email: string }>('school_admin_temp_password', { p_school: school, p_user: user }),

  questions: (school: string) => rpc<SchoolQuestion[]>('school_questions_list', { p_school: school }),
  /** Yeni görsel seçildiyse önce yükler; kayıt olmazsa yüklediğini geri siler. */
  async saveQuestion(school: string, old: { id: string; image_path: string | null } | null, q: QuestionInput, image: Blob | null): Promise<void> {
    const uploaded = image && await upload(school, 'soru', image, image.type === 'image/webp' ? 'webp' : 'jpg')
    const data = { ...q, image_path: uploaded ?? q.image_path }
    try {
      await rpc<string>('school_save_question', { p_school: school, p_id: old?.id ?? null, p_data: data })
    } catch (e) {
      await discard(uploaded)
      throw e
    }
    if (old && old.image_path !== data.image_path) await discard(old.image_path)
  },
  deleteQuestion: async (id: string) => discard(await rpc<string | null>('school_delete_question', { p_question: id })),

  tests: (school: string) => rpc<SchoolTest[]>('school_tests_list', { p_school: school }),
  createTest: (t: { classId: string; title: string; questionIds: string[]; dueAt: string }) =>
    rpc<string>('school_create_test', { p_class: t.classId, p_title: t.title, p_questions: t.questionIds, p_due: t.dueAt }),
  testReport: (id: string) => rpc<SchoolTestReportRow[]>('school_test_report', { p_test: id }),
  deleteTest: (id: string) => rpc<void>('school_delete_test', { p_test: id }),
  myTests: (student: string) => rpc<StudentTest[]>('school_my_tests', { p_student: student }),
  openTest: (id: string, student: string) => rpc<OpenTest>('school_test_open', { p_test: id, p_student: student }),
  submitTest: (id: string, student: string, answers: Array<number | null>) =>
    rpc<void>('school_test_submit', { p_test: id, p_student: student, p_answers: answers }),

  chatPeers: (school: string) => rpc<ChatPeer[]>('school_chat_list', { p_school: school }),
  chatMessages: (school: string, peer: string | null, before: string | null = null) =>
    rpc<ChatMessage[]>('school_chat_messages', { p_school: school, p_peer: peer, p_before: before }),
  chatRead: (school: string, peer: string | null) => rpc<void>('school_chat_read', { p_school: school, p_peer: peer }),
  async chatSend(school: string, peer: string | null, body: string, file: File | null): Promise<void> {
    let path: string | null = null
    if (file) {
      const ext = extension(file.name)
      if (!FILE_TYPES[ext]) throw new Error('Bu dosya türü gönderilemiyor. PDF, Word, Excel, PowerPoint, metin, ZIP veya görsel seçin.')
      if (file.size > MAX_FILE_BYTES) throw new Error('Dosya en fazla 10 MB olabilir')
      path = await upload(school, 'mesaj', new Blob([file], { type: FILE_TYPES[ext] }), ext)
    }
    try {
      await rpc<string>('school_chat_send', {
        p_school: school, p_peer: peer, p_body: body, p_file_path: path, p_file_name: file?.name.slice(-200) ?? null, p_file_size: file?.size ?? null,
      })
    } catch (e) {
      await discard(path)
      throw e
    }
  },
  chatDelete: async (id: string) => discard(await rpc<string | null>('school_chat_delete', { p_message: id })),

  signedUrls,
  async download(path: string, name: string): Promise<void> {
    const { data, error } = await files().createSignedUrl(path, 60)
    if (error) throw new Error('Dosya açılamadı')
    // Ad kütüphaneye verilirse iki kez kodlanıyor ve Türkçe harfler bozuluyor
    await downloadFile({ url: `${data.signedUrl}&download=${encodeURIComponent(name)}`, fileName: name })
  },
}
