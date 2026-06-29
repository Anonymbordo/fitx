'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DEMO_USER_KEY } from '@/lib/demo'
import { Dumbbell } from 'lucide-react'

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const supabase = createClient()

      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name } }
        })
        if (error) setMessage(error.message)
        else {
          setMessage('Hesabın oluşturuldu! Email onayı gerekmeyebilir, devam edebilirsin.')
          setTimeout(() => window.location.href = '/onboarding', 1500)
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setMessage(error.message)
        else window.location.href = '/dashboard'
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Giriş işlemi başarısız oldu.')
    } finally {
      setLoading(false)
    }
  }

  function continueWithDemoUser() {
    localStorage.setItem(DEMO_USER_KEY, 'true')
    window.location.href = '/dashboard'
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-10 justify-center">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-black" />
          </div>
          <span className="text-xl font-semibold tracking-tight">FitX</span>
        </div>

        <div className="flex mb-6 bg-zinc-900 rounded-xl p-1">
          <button onClick={() => setMode('signup')}
            className={`flex-1 py-2 text-sm rounded-lg transition-colors font-medium ${
              mode === 'signup' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}>
            Kayıt ol
          </button>
          <button onClick={() => setMode('login')}
            className={`flex-1 py-2 text-sm rounded-lg transition-colors font-medium ${
              mode === 'login' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}>
            Giriş yap
          </button>
        </div>

        <form onSubmit={handleAuth} className="space-y-3">
          {mode === 'signup' && (
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="Adın" required
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />
          )}
          <input value={email} onChange={e => setEmail(e.target.value)}
            placeholder="Email" type="email" required
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />
          <input value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Şifre" type="password" required minLength={6}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />

          {message && (
            <p className="text-xs text-zinc-400 bg-zinc-900 rounded-lg px-3 py-2">{message}</p>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-white text-black font-medium py-3 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50">
            {loading ? 'Yükleniyor...' : mode === 'signup' ? 'Hesap oluştur' : 'Giriş yap'}
          </button>

          <button type="button" onClick={continueWithDemoUser}
            className="w-full border border-zinc-800 text-zinc-300 font-medium py-3 rounded-xl hover:border-zinc-600 hover:text-white transition-colors">
            Demo kullanıcı ile devam et
          </button>
        </form>

        <p className="text-xs text-zinc-500 text-center mt-5">
          AI destekli kişisel fitness koçun. X'teki en iyi sporculara göre plan oluşturur.
        </p>
      </div>
    </div>
  )
}
