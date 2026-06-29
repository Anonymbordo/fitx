'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Goal, FitnessLevel } from '@/types'
import { Dumbbell, ChevronRight, ChevronLeft, Check } from 'lucide-react'

type Step = 'basics' | 'goal' | 'influencers' | 'done'

interface FormData {
  name: string
  age: string
  height_cm: string
  weight_kg: string
  target_weight_kg: string
  goal: Goal
  fitness_level: FitnessLevel
  goal_description: string
  activity_level: string
  selected_influencers: string[]
}

const GOALS = [
  { value: 'bulk', emoji: '💪', label: 'Kas kazan', desc: 'Hacim ve güç artışı' },
  { value: 'cut', emoji: '🔥', label: 'Yağ yak', desc: 'Vücut yağını azalt' },
  { value: 'recomp', emoji: '⚖️', label: 'Vücut rekomp', desc: 'Kas kaz + yağ yak' },
  { value: 'strength', emoji: '🏋️', label: 'Güçlen', desc: 'Maksimum güç geliştir' },
]

const INFLUENCERS = [
  { id: '1', handle: 'JeffNippard', name: 'Jeff Nippard', tags: ['bilim', 'hipertrofi'], emoji: '🔬' },
  { id: '2', handle: 'MikeIsraetel', name: 'Dr. Mike Israetel', tags: ['volüm', 'periodizasyon'], emoji: '📊' },
  { id: '3', handle: 'cbum', name: 'Chris Bumstead', tags: ['estetik', 'olympia'], emoji: '🏆' },
  { id: '4', handle: 'AlphaDestiny', name: 'Alex Leonidas', tags: ['güç', 'natural'], emoji: '⚡' },
  { id: '5', handle: 'layne_norton', name: 'Layne Norton', tags: ['beslenme', 'güç'], emoji: '🧬' },
  { id: '6', handle: 'NataschaNoel', name: 'Natacha Noël', tags: ['mindset', 'sağlık'], emoji: '🌱' },
]

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>('basics')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<FormData>({
    name: '', age: '', height_cm: '', weight_kg: '',
    target_weight_kg: '', goal: 'bulk', fitness_level: 'beginner',
    goal_description: '', activity_level: 'moderate', selected_influencers: [],
  })

  const steps: Step[] = ['basics', 'goal', 'influencers', 'done']
  const stepIndex = steps.indexOf(step)

  function update(key: keyof FormData, value: string | string[]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function toggleInfluencer(id: string) {
    setForm(prev => ({
      ...prev,
      selected_influencers: prev.selected_influencers.includes(id)
        ? prev.selected_influencers.filter(i => i !== id)
        : [...prev.selected_influencers, id],
    }))
  }

  async function save() {
    setSaving(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      await supabase.from('profiles').upsert({
        id: user.id,
        name: form.name,
        age: parseInt(form.age),
        height_cm: parseFloat(form.height_cm),
        weight_kg: parseFloat(form.weight_kg),
        target_weight_kg: form.target_weight_kg ? parseFloat(form.target_weight_kg) : null,
        goal: form.goal,
        fitness_level: form.fitness_level,
        goal_description: form.goal_description,
        activity_level: form.activity_level,
        onboarding_completed: true,
      })

      // Save influencer selections
      if (form.selected_influencers.length > 0) {
        const { data: influencers } = await supabase
          .from('influencers')
          .select('id, x_handle')

        const rows = (influencers || [])
          .filter(inf => form.selected_influencers.some(
            sel => INFLUENCERS.find(i => i.id === sel)?.handle === inf.x_handle
          ))
          .map(inf => ({ user_id: user.id, influencer_id: inf.id, weight_score: 7 }))

        if (rows.length > 0) {
          await supabase.from('user_influencers').upsert(rows)
        }
      }

      setStep('done')
    } catch (err) {
      console.error('Save error:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-black" />
          </div>
          <span className="text-xl font-semibold tracking-tight">FitX</span>
        </div>

        {/* Progress */}
        {step !== 'done' && (
          <div className="flex gap-1.5 mb-8">
            {['basics', 'goal', 'influencers'].map((s, i) => (
              <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${
                i <= stepIndex ? 'bg-white' : 'bg-zinc-800'
              }`} />
            ))}
          </div>
        )}

        {/* Steps */}
        {step === 'basics' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold mb-1">Merhaba! 👋</h1>
              <p className="text-zinc-400 text-sm">Seni tanıyalım, kişisel planını oluşturalım.</p>
            </div>

            <div className="space-y-3">
              <input value={form.name} onChange={e => update('name', e.target.value)}
                placeholder="Adın" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />

              <div className="grid grid-cols-3 gap-3">
                <input value={form.age} onChange={e => update('age', e.target.value)}
                  placeholder="Yaş" type="number" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />
                <input value={form.height_cm} onChange={e => update('height_cm', e.target.value)}
                  placeholder="Boy (cm)" type="number" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />
                <input value={form.weight_kg} onChange={e => update('weight_kg', e.target.value)}
                  placeholder="Kilo (kg)" type="number" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500" />
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-2">Aktivite seviyesi</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'sedentary', label: 'Hareketsiz' },
                    { value: 'moderate', label: 'Orta' },
                    { value: 'very_active', label: 'Çok aktif' },
                  ].map(opt => (
                    <button key={opt.value}
                      onClick={() => update('activity_level', opt.value)}
                      className={`py-2 rounded-lg text-sm transition-colors ${
                        form.activity_level === opt.value
                          ? 'bg-white text-black font-medium'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:border-zinc-600'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-2">Fitness seviyesi</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'beginner', label: 'Başlangıç' },
                    { value: 'intermediate', label: 'Orta' },
                    { value: 'advanced', label: 'İleri' },
                  ].map(opt => (
                    <button key={opt.value}
                      onClick={() => update('fitness_level', opt.value as FitnessLevel)}
                      className={`py-2 rounded-lg text-sm transition-colors ${
                        form.fitness_level === opt.value
                          ? 'bg-white text-black font-medium'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:border-zinc-600'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={() => setStep('goal')}
              disabled={!form.name || !form.age || !form.height_cm || !form.weight_kg}
              className="w-full flex items-center justify-center gap-2 bg-white text-black font-medium py-3 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-30">
              Devam et <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 'goal' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold mb-1">Hedefin ne? 🎯</h1>
              <p className="text-zinc-400 text-sm">Buna göre plan oluşturacağız.</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {GOALS.map(g => (
                <button key={g.value}
                  onClick={() => update('goal', g.value)}
                  className={`p-4 rounded-xl text-left transition-colors border ${
                    form.goal === g.value
                      ? 'bg-white text-black border-white'
                      : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
                  }`}>
                  <div className="text-2xl mb-2">{g.emoji}</div>
                  <div className="font-medium text-sm">{g.label}</div>
                  <div className={`text-xs mt-0.5 ${form.goal === g.value ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    {g.desc}
                  </div>
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-2">
                Hedefini kendi sözlerinle anlat (AI bunu kullanacak)
              </label>
              <textarea
                value={form.goal_description}
                onChange={e => update('goal_description', e.target.value)}
                placeholder="Örn: Hulk gibi görünmek istiyorum, özellikle omuzlarım ve sırtım gelişsin..."
                rows={3}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-600 placeholder-zinc-500 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep('basics')}
                className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-800 text-zinc-400 hover:border-zinc-600 transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setStep('influencers')}
                className="flex-1 flex items-center justify-center gap-2 bg-white text-black font-medium py-3 rounded-xl hover:bg-zinc-200 transition-colors">
                Devam et <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'influencers' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold mb-1">X kaynaklarını seç 𝕏</h1>
              <p className="text-zinc-400 text-sm">AI planını bu influencer'ların içeriklerinden besleyecek.</p>
            </div>

            <div className="space-y-2">
              {INFLUENCERS.map(inf => (
                <button key={inf.id}
                  onClick={() => toggleInfluencer(inf.id)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                    form.selected_influencers.includes(inf.id)
                      ? 'border-white bg-white/5'
                      : 'border-zinc-800 hover:border-zinc-600'
                  }`}>
                  <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-xl flex-shrink-0">
                    {inf.emoji}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{inf.name}</p>
                    <p className="text-xs text-zinc-500">@{inf.handle}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {inf.tags.map(tag => (
                      <span key={tag} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-md">{tag}</span>
                    ))}
                  </div>
                  {form.selected_influencers.includes(inf.id) && (
                    <Check className="w-4 h-4 text-white flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep('goal')}
                className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-800 text-zinc-400 hover:border-zinc-600 transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={save}
                disabled={saving || form.selected_influencers.length === 0}
                className="flex-1 flex items-center justify-center gap-2 bg-white text-black font-medium py-3 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-30">
                {saving ? 'Kaydediliyor...' : 'Planımı oluştur 🚀'}
              </button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="text-center space-y-5">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold mb-2">Hazırsın, {form.name}! 💪</h1>
              <p className="text-zinc-400 text-sm">Profilin oluşturuldu. AI koçun planını hazırlıyor.</p>
            </div>
            <button onClick={() => window.location.href = '/dashboard'}
              className="w-full bg-white text-black font-medium py-3 rounded-xl hover:bg-zinc-200 transition-colors">
              Dashboard'a git →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
