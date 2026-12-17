import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@storage/supabase/client'
import { studentRepository } from '@storage/supabase'
import { studentService } from '@engines/student/StudentService'
import { getSetting } from '@storage/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()
  const handled = useRef(false)

  useEffect(() => {
    async function handleSignedIn(userId: string, email: string) {
      if (handled.current) return
      handled.current = true

      let student = await studentRepository.getByUserId(userId)

      // Email/password ile açılmış eski hesap olabilir
      if (!student && email) {
        const { data: appUser } = await (supabase as any)
          .from('app_users').select('id').eq('email', email.toLowerCase()).maybeSingle()
        if (appUser?.id) {
          student = await studentRepository.getByUserId(appUser.id)
          if (student) {
            await (supabase.from('students') as any).update({ user_id: userId }).eq('id', student.id)
          }
        }
      }

      if (student) {
        await studentService.loginStudent(student.id)
        const done = await getSetting<boolean>('onboardingCompleted', false)
        navigate(done ? '/home' : '/onboarding', { replace: true })
      } else {
        // Yeni Google kullanıcısı — profil tamamlama için AuthPage'e aktar
        try {
          sessionStorage.setItem('pendingOAuthUserId', userId)
          sessionStorage.setItem('pendingOAuthEmail', email)
        } catch { /* ignore */ }
        navigate('/login', { replace: true })
      }
    }

    // Supabase ?code= veya #access_token'ı otomatik işler (detectSessionInUrl: true)
    // SIGNED_IN event'ini dinle
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        handleSignedIn(session.user.id, session.user.email ?? '')
      }
    })

    // Eğer session zaten hazırsa (event erken fırladıysa)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        handleSignedIn(session.user.id, session.user.email ?? '')
      }
    })

    // 8 saniye içinde session gelmezse login'e dön
    const timeout = setTimeout(() => {
      if (!handled.current) navigate('/login', { replace: true })
    }, 8000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, [navigate])

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
      gap: 16,
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: '50%',
        border: '3px solid rgba(99,102,241,0.3)',
        borderTopColor: '#6366f1',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 600 }}>
        Google ile giriş yapılıyor...
      </p>
    </div>
  )
}
