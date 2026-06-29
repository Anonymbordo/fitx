export type Goal = 'bulk' | 'cut' | 'recomp' | 'strength' | 'endurance'

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced'

export interface UserProfile {
  id: string
  email: string
  name: string
  height_cm: number
  weight_kg: number
  age: number
  goal: Goal
  fitness_level: FitnessLevel
  goal_description: string // e.g. "hulk gibi görünmek istiyorum"
  target_weight_kg?: number
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
  created_at: string
}

export interface Influencer {
  id: string
  x_handle: string
  name: string
  category: 'science' | 'strength' | 'volume' | 'aesthetics' | 'nutrition' | 'mindset'
  avatar_url?: string
  follower_count?: number
  description: string
  tags: string[]
  match_goals: Goal[]
}

export interface UserInfluencer {
  user_id: string
  influencer_id: string
  influencer: Influencer
  weight_score: number // 1-10, how much this influencer influences the plan
  is_active: boolean
}

export interface Exercise {
  id: string
  name: string
  sets: number
  reps: string // e.g. "8-12" or "AMRAP"
  rest_seconds: number
  notes?: string
  completed?: boolean
  weight_kg?: number
}

export interface WorkoutPlan {
  id: string
  user_id: string
  date: string
  muscle_groups: string[]
  exercises: Exercise[]
  estimated_duration_minutes: number
  inspired_by: string[] // influencer handles
  ai_tip: string
  completed: boolean
}

export interface Meal {
  id: string
  name: string
  time: string
  foods: FoodItem[]
  total_calories: number
  total_protein: number
  total_carbs: number
  total_fat: number
}

export interface FoodItem {
  id: string
  name: string
  amount_g: number
  calories: number
  protein: number
  carbs: number
  fat: number
  logged?: boolean
}

export interface NutritionPlan {
  id: string
  user_id: string
  date: string
  target_calories: number
  target_protein: number
  target_carbs: number
  target_fat: number
  meals: Meal[]
  ai_tip: string
}

export interface FoodLog {
  id: string
  user_id: string
  date: string
  food_name: string
  amount_g: number
  calories: number
  protein: number
  carbs: number
  fat: number
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  logged_at: string
}

export interface DailyProgress {
  date: string
  weight_kg?: number
  calories_consumed: number
  protein_consumed: number
  carbs_consumed: number
  fat_consumed: number
  water_ml: number
  workout_completed: boolean
}

export interface XInsight {
  handle: string
  name: string
  tweet_text: string
  relevance_score: number
  category: string
  fetched_at: string
}

export interface GeneratedPlan {
  workout: WorkoutPlan
  nutrition: NutritionPlan
  x_insights: XInsight[]
  weekly_summary?: string
}
