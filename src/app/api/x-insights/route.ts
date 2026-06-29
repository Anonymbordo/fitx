import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { buildXContext } from '@/lib/x-api'
import { Influencer } from '@/types'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase
      .from('profiles')
      .select('goal')
      .eq('id', user.id)
      .single()

    const { data: userInfluencers } = await supabase
      .from('user_influencers')
      .select('*, influencer:influencers(*)')
      .eq('user_id', user.id)
      .eq('is_active', true)

    const influencers: Influencer[] = (userInfluencers || [])
      .map((ui: { influencer: Influencer }) => ui.influencer)
      .filter(Boolean)

    const { insights } = await buildXContext(influencers, profile?.goal || 'bulk')

    return NextResponse.json({ insights })
  } catch (error) {
    console.error('X insights error:', error)
    return NextResponse.json({ error: 'Failed to fetch insights' }, { status: 500 })
  }
}
