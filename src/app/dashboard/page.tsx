'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DEMO_USER_KEY, demoFoodLogs, demoPlan, demoProfile } from '@/lib/demo'
import { GeneratedPlan, UserProfile, FoodLog } from '@/types'
import { Dumbbell, Flame, Droplets, Brain, RefreshCw, Plus, CheckCircle2, Circle } from 'lucide-react'

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [plan, setPlan] = useState<GeneratedPlan | null>(null)
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([])
  const [caloriesConsumed, setCaloriesConsumed] = useState(0)
  const [waterMl, setWaterMl] = useState(0)
  const [loading, setLoading] = useState(true)
  const [generatingPlan, setGeneratingPlan] = useState(false)
  const [foodInput, setFoodInput] = useState('')
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch')
  const [loggingFood, setLoggingFood] = useState(false)
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set())

  const today = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long'
  })
  const todayISO = new Date().toISOString().split('T')[0]

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    if (localStorage.getItem(DEMO_USER_KEY) === 'true') {
      setProfile(demoProfile)
      setPlan(demoPlan)
      setFoodLogs(demoFoodLogs)
      setCaloriesConsumed(demoFoodLogs.reduce((sum, log) => sum + log.calories, 0))
      setWaterMl(1250)
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/auth'; return }

      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (!profileData?.onboarding_completed) {
        window.location.href = '/onboarding'
        return
      }

      setProfile(profileData as UserProfile)

      // Load existing plan or generate new one
      const { data: existingPlan } = await supabase
        .from('daily_plans')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', todayISO)
        .single()

      if (existingPlan) {
        setPlan({
          workout: existingPlan.workout_json,
          nutrition: existingPlan.nutrition_json,
          x_insights: existingPlan.x_insights_json || [],
        })
      }

      // Load food logs
      const { data: logs } = await supabase
        .from('food_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', todayISO)

      setFoodLogs(logs || [])
      setCaloriesConsumed((logs || []).reduce((sum, l) => sum + l.calories, 0))

      // Load water progress
      const { data: progress } = await supabase
        .from('daily_progress')
        .select('water_ml')
        .eq('user_id', user.id)
        .eq('date', todayISO)
        .single()

      if (progress) setWaterMl(progress.water_ml)

    } catch (err) {
      console.error('Load error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function generatePlan() {
    setGeneratingPlan(true)
    if (localStorage.getItem(DEMO_USER_KEY) === 'true') {
      setPlan(demoPlan)
      setGeneratingPlan(false)
      return
    }

    try {
      // Delete existing plan first to regenerate
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('daily_plans').delete()
          .eq('user_id', user.id).eq('date', todayISO)
      }

      const res = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: todayISO }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setPlan(data)
    } catch (err) {
      console.error('Generate error:', err)
    } finally {
      setGeneratingPlan(false)
    }
  }

  async function logFood(e: React.FormEvent) {
    e.preventDefault()
    if (!foodInput.trim()) return
    setLoggingFood(true)
    if (localStorage.getItem(DEMO_USER_KEY) === 'true') {
      const calories = 320
      const log: FoodLog = {
        id: crypto.randomUUID(),
        user_id: demoProfile.id,
        date: todayISO,
        food_name: foodInput,
        amount_g: 150,
        calories,
        protein: 25,
        carbs: 28,
        fat: 8,
        meal_type: mealType,
        logged_at: new Date().toISOString(),
      }
      setFoodInput('')
      setCaloriesConsumed(prev => prev + calories)
      setFoodLogs(prev => [...prev, log])
      setLoggingFood(false)
      return
    }

    try {
      const res = await fetch('/api/log-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ food_input: foodInput, meal_type: mealType, date: todayISO }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setFoodInput('')
      setCaloriesConsumed(prev => prev + data.calories)
      setFoodLogs(prev => [...prev, data])
    } catch (err) {
      console.error('Log food error:', err)
    } finally {
      setLoggingFood(false)
    }
  }

  async function addWater(amount: number) {
    const newWater = waterMl + amount
    setWaterMl(newWater)
    if (localStorage.getItem(DEMO_USER_KEY) === 'true') return

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('daily_progress').upsert({
      user_id: user.id, date: todayISO, water_ml: newWater
    })
  }

  function toggleExercise(id: string) {
    setCompletedExercises(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const targetCalories = plan?.nutrition?.target_calories || 2400
  const targetProtein = plan?.nutrition?.target_protein || 150
  const calorieProgress = Math.min((caloriesConsumed / targetCalories) * 100, 100)
  const waterProgress = Math.min((waterMl / 3000) * 100, 100)
  const totalExercises = plan?.workout?.exercises?.length || 0
  const doneExercises = completedExercises.size

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          <p className="text-zinc-500 text-sm">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Sidebar */}
      <div className="flex h-screen">
        <aside className="w-56 bg-zinc-900 border-r border-zinc-800 flex flex-col py-5 fixed h-full">
          <div className="px-5 mb-6 flex items-center gap-2.5">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-black" />
            </div>
            <span className="font-semibold text-white text-base tracking-tight">FitX</span>
          </div>

          <nav className="flex-1 px-3 space-y-0.5">
            {[
              { icon: '⚡', label: 'Dashboard', active: true },
              { icon: '🏋️', label: 'Antrenman' },
              { icon: '🥗', label: 'Beslenme' },
              { icon: '📊', label: 'İlerleme' },
              { icon: '𝕏', label: 'X Kaynakları' },
              { icon: '🤖', label: 'AI Koç' },
            ].map(item => (
              <button key={item.label}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  item.active
                    ? 'bg-white/10 text-white font-medium'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}>
                <span className="text-base">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="px-5 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-semibold">
                {profile?.name?.slice(0, 2).toUpperCase() || 'AK'}
              </div>
              <div>
                <p className="text-sm font-medium text-white">{profile?.name}</p>
                <p className="text-xs text-zinc-500">{profile?.weight_kg}kg · {profile?.height_cm}cm</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="ml-56 flex-1 overflow-y-auto">
          {/* Topbar */}
          <div className="sticky top-0 z-10 bg-zinc-950/80 backdrop-blur border-b border-zinc-800 px-6 py-3.5 flex items-center justify-between">
            <div>
              <h1 className="font-semibold text-white">Dashboard</h1>
              <p className="text-xs text-zinc-500">{today}</p>
            </div>
            <button
              onClick={generatePlan}
              disabled={generatingPlan}
              className="flex items-center gap-2 bg-white text-black text-sm font-medium px-4 py-2 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${generatingPlan ? 'animate-spin' : ''}`} />
              {generatingPlan ? 'Plan oluşturuluyor...' : 'Yeni plan oluştur'}
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* AI Tip from X */}
            {plan?.workout?.ai_tip && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex gap-3">
                <div className="w-8 h-8 bg-zinc-700 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Brain className="w-4 h-4 text-zinc-300" />
                </div>
                <div>
                  <p className="text-xs text-zinc-500 mb-1">
                    {plan.x_insights?.[0] ? `@${plan.x_insights[0].handle} ilhamıyla` : 'AI Koç'}
                  </p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{plan.workout.ai_tip}</p>
                </div>
              </div>
            )}

            {/* Metrics row */}
            <div className="grid grid-cols-3 gap-3">
              {/* Calories */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Flame className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs text-zinc-400">Kalori</span>
                </div>
                <p className="text-2xl font-semibold">{Math.round(caloriesConsumed)}</p>
                <p className="text-xs text-zinc-500 mt-0.5">/ {targetCalories} kcal</p>
                <div className="mt-3 h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all" style={{ width: `${calorieProgress}%` }} />
                </div>
              </div>

              {/* Workout */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Dumbbell className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs text-zinc-400">Antrenman</span>
                </div>
                <p className="text-2xl font-semibold">{doneExercises}/{totalExercises}</p>
                <p className="text-xs text-zinc-500 mt-0.5">egzersiz</p>
                <div className="mt-3 h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all"
                    style={{ width: totalExercises ? `${(doneExercises / totalExercises) * 100}%` : '0%' }} />
                </div>
              </div>

              {/* Water */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Droplets className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs text-zinc-400">Su</span>
                </div>
                <p className="text-2xl font-semibold">{(waterMl / 1000).toFixed(1)}</p>
                <p className="text-xs text-zinc-500 mt-0.5">/ 3.0 L</p>
                <div className="mt-3 h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all" style={{ width: `${waterProgress}%` }} />
                </div>
                <div className="flex gap-1.5 mt-2">
                  {[250, 500].map(ml => (
                    <button key={ml} onClick={() => addWater(ml)}
                      className="text-xs text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500 rounded px-2 py-0.5 transition-colors">
                      +{ml}ml
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              {/* Workout plan */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-medium text-zinc-300">
                    {plan?.workout?.muscle_groups?.join(' + ') || 'Antrenman'}
                  </h2>
                  <span className="text-xs text-zinc-500">
                    {plan?.workout?.estimated_duration_minutes || '—'} dk
                  </span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                  {plan?.workout?.exercises?.length ? (
                    plan.workout.exercises.map((ex, i) => (
                      <button key={ex.id}
                        onClick={() => toggleExercise(ex.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-800/50 ${
                          i < plan.workout.exercises.length - 1 ? 'border-b border-zinc-800' : ''
                        }`}>
                        <span className="w-5 h-5 flex-shrink-0">
                          {completedExercises.has(ex.id)
                            ? <CheckCircle2 className="w-5 h-5 text-white" />
                            : <Circle className="w-5 h-5 text-zinc-600" />
                          }
                        </span>
                        <span className={`flex-1 text-sm ${completedExercises.has(ex.id) ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                          {ex.name}
                        </span>
                        <span className="text-xs text-zinc-500">{ex.sets}×{ex.reps}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center">
                      <p className="text-sm text-zinc-500">Plan henüz oluşturulmadı</p>
                      <button onClick={generatePlan}
                        className="mt-2 text-xs text-white underline">Plan oluştur</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Nutrition + Food log */}
              <div className="space-y-4">
                {/* Macros */}
                {plan?.nutrition && (
                  <div>
                    <h2 className="text-sm font-medium text-zinc-300 mb-3">Makrolar</h2>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        {[
                          { label: 'Protein', value: `${targetProtein}g`, color: 'bg-white' },
                          { label: 'Karb', value: `${plan.nutrition.target_carbs}g`, color: 'bg-zinc-500' },
                          { label: 'Yağ', value: `${plan.nutrition.target_fat}g`, color: 'bg-zinc-600' },
                        ].map(m => (
                          <div key={m.label} className="text-center">
                            <p className="text-base font-semibold">{m.value}</p>
                            <p className="text-xs text-zinc-500 mt-0.5">{m.label}</p>
                          </div>
                        ))}
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800 flex overflow-hidden">
                        <div className="h-full bg-white" style={{ width: '35%' }} />
                        <div className="h-full bg-zinc-500" style={{ width: '41%' }} />
                        <div className="h-full bg-zinc-600" style={{ width: '24%' }} />
                      </div>
                      {plan.nutrition.ai_tip && (
                        <p className="text-xs text-zinc-500 mt-3 leading-relaxed">{plan.nutrition.ai_tip}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Food logger */}
                <div>
                  <h2 className="text-sm font-medium text-zinc-300 mb-3">Yemek ekle</h2>
                  <form onSubmit={logFood} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                    <input
                      value={foodInput}
                      onChange={e => setFoodInput(e.target.value)}
                      placeholder="Örn: 150g tavuk göğsü"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                    />
                    <div className="flex gap-2 mt-2">
                      <select
                        value={mealType}
                        onChange={e => setMealType(e.target.value as typeof mealType)}
                        className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-300 focus:outline-none">
                        <option value="breakfast">Kahvaltı</option>
                        <option value="lunch">Öğle</option>
                        <option value="dinner">Akşam</option>
                        <option value="snack">Ara öğün</option>
                      </select>
                      <button type="submit" disabled={loggingFood}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-white text-black text-xs font-medium py-1.5 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50">
                        <Plus className="w-3.5 h-3.5" />
                        {loggingFood ? 'Ekleniyor...' : 'Ekle'}
                      </button>
                    </div>
                  </form>

                  {/* Recent food logs */}
                  {foodLogs.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {foodLogs.slice(-4).map(log => (
                        <div key={log.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800">
                          <span className="text-xs text-zinc-300">{log.food_name}</span>
                          <span className="text-xs text-zinc-500">{Math.round(log.calories)} kcal</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* X Insights */}
            {plan?.x_insights && plan.x_insights.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-zinc-300 mb-3">X'ten içgörüler</h2>
                <div className="grid grid-cols-3 gap-3">
                  {plan.x_insights.slice(0, 3).map((insight, i) => (
                    <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-semibold">
                          {insight.name.slice(0, 1)}
                        </div>
                        <span className="text-xs text-zinc-400">@{insight.handle}</span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">{insight.tweet_text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
