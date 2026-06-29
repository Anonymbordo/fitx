import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateDailyPlan } from '@/lib/ai'
import { UserProfile, Influencer } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { date } = await request.json()
    const targetDate = date || new Date().toISOString().split('T')[0]

    // Check if plan already exists for today
    const { data: existing } = await supabase
      .from('daily_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', targetDate)
      .single()

    if (existing) {
      return NextResponse.json({
        workout: existing.workout_json,
        nutrition: existing.nutrition_json,
        x_insights: existing.x_insights_json,
      })
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Get user's active influencers
    const { data: userInfluencers } = await supabase
      .from('user_influencers')
      .select('*, influencer:influencers(*)')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('weight_score', { ascending: false })

    const influencers: Influencer[] = (userInfluencers || [])
      .map((ui: { influencer: Influencer }) => ui.influencer)
      .filter(Boolean)

    // Generate plan with AI + X context
    const plan = await generateDailyPlan(
      profile as UserProfile,
      influencers,
      targetDate
    )

    // Save to database
    const { error: saveError } = await supabase
      .from('daily_plans')
      .upsert({
        user_id: user.id,
        date: targetDate,
        workout_json: plan.workout,
        nutrition_json: plan.nutrition,
        x_insights_json: plan.x_insights,
        ai_generated_at: new Date().toISOString(),
      })

    if (saveError) {
      console.error('Failed to save plan:', saveError)
    }

    return NextResponse.json(plan)
  } catch (error) {
    console.error('Generate plan error:', error)
    return NextResponse.json(
      { error: 'Failed to generate plan' },
      { status: 500 }
    )
  }
}
