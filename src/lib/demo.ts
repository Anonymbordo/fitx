import { FoodLog, GeneratedPlan, UserProfile } from '@/types'

export const DEMO_USER_KEY = 'fitx_demo_user'

export const demoProfile: UserProfile = {
  id: 'demo-user',
  email: 'demo@fitx.local',
  name: 'Murat Demo',
  height_cm: 178,
  weight_kg: 82,
  age: 27,
  goal: 'recomp',
  fitness_level: 'intermediate',
  goal_description: 'Kas kazanırken bel çevresini inceltmek ve daha atletik görünmek istiyorum.',
  target_weight_kg: 80,
  activity_level: 'moderate',
  created_at: new Date().toISOString(),
}

export const demoPlan: GeneratedPlan = {
  workout: {
    id: 'demo-workout',
    user_id: demoProfile.id,
    date: new Date().toISOString().split('T')[0],
    muscle_groups: ['Göğüs', 'Sırt', 'Omuz'],
    estimated_duration_minutes: 58,
    inspired_by: ['JeffNippard', 'MikeIsraetel'],
    ai_tip: 'Bugün ana odak kontrollü tekrar ve tam hareket açıklığı. İlk iki sette 2 tekrar rezerv bırak, son sette zorlan ama formu bozma.',
    completed: false,
    exercises: [
      { id: 'bench', name: 'Incline dumbbell press', sets: 4, reps: '8-10', rest_seconds: 120, notes: 'Dirsekleri hafif içerde tut.' },
      { id: 'row', name: 'Chest-supported row', sets: 4, reps: '10-12', rest_seconds: 90, notes: 'Üstte 1 saniye sık.' },
      { id: 'pulldown', name: 'Lat pulldown', sets: 3, reps: '10-12', rest_seconds: 90 },
      { id: 'lateral', name: 'Cable lateral raise', sets: 3, reps: '12-15', rest_seconds: 60 },
      { id: 'pushup', name: 'Tempo push-up', sets: 2, reps: 'AMRAP', rest_seconds: 75 },
    ],
  },
  nutrition: {
    id: 'demo-nutrition',
    user_id: demoProfile.id,
    date: new Date().toISOString().split('T')[0],
    target_calories: 2350,
    target_protein: 165,
    target_carbs: 240,
    target_fat: 70,
    ai_tip: 'Proteinini güne yay. Antrenman öncesi karbonhidratı biraz öne çekersen performans daha stabil olur.',
    meals: [],
  },
  x_insights: [
    {
      handle: 'JeffNippard',
      name: 'Jeff Nippard',
      tweet_text: 'Hipertrofi için yük kadar tekrar kalitesi de önemli. Kontrollü eksantrik ve tutarlı progresyon bugünün ana fikri.',
      relevance_score: 9,
      category: 'science',
      fetched_at: new Date().toISOString(),
    },
    {
      handle: 'MikeIsraetel',
      name: 'Dr. Mike Israetel',
      tweet_text: 'Setleri körlemesine artırma; performans düşüyorsa toparlanmayı da planın parçası say.',
      relevance_score: 8,
      category: 'volume',
      fetched_at: new Date().toISOString(),
    },
    {
      handle: 'layne_norton',
      name: 'Layne Norton',
      tweet_text: 'Kalori hedefini haftalık ortalamayla değerlendir. Tek bir öğün tüm planı bozmaz.',
      relevance_score: 7,
      category: 'nutrition',
      fetched_at: new Date().toISOString(),
    },
  ],
}

export const demoFoodLogs: FoodLog[] = [
  {
    id: 'demo-food-1',
    user_id: demoProfile.id,
    date: new Date().toISOString().split('T')[0],
    food_name: 'Yulaf, whey ve muz',
    amount_g: 320,
    calories: 520,
    protein: 42,
    carbs: 72,
    fat: 10,
    meal_type: 'breakfast',
    logged_at: new Date().toISOString(),
  },
  {
    id: 'demo-food-2',
    user_id: demoProfile.id,
    date: new Date().toISOString().split('T')[0],
    food_name: 'Tavuk pilav',
    amount_g: 420,
    calories: 690,
    protein: 55,
    carbs: 82,
    fat: 14,
    meal_type: 'lunch',
    logged_at: new Date().toISOString(),
  },
]
