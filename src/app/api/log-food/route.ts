import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// POST - log a food item (AI parses natural language input)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { food_input, meal_type, date } = await request.json()

    // Use AI to parse natural language food input to nutritional data
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: 'Besin değerlerini hesapla. Sadece JSON döndür, başka hiçbir şey yazma.',
      messages: [{
        role: 'user',
        content: `Bu yiyecek için besin değerlerini hesapla: "${food_input}"
        
JSON formatı:
{
  "food_name": "string (Türkçe isim)",
  "amount_g": number,
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number
}`
      }]
    })

    const content = response.content[0]
    if (content.type !== 'text') throw new Error('AI response error')

    const jsonText = content.text.replace(/```json\n?|\n?```/g, '').trim()
    const nutritionData = JSON.parse(jsonText)

    // Save to food_logs
    const { data: log, error } = await supabase
      .from('food_logs')
      .insert({
        user_id: user.id,
        date: date || new Date().toISOString().split('T')[0],
        meal_type: meal_type || 'snack',
        ...nutritionData,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(log)
  } catch (error) {
    console.error('Food log error:', error)
    return NextResponse.json({ error: 'Failed to log food' }, { status: 500 })
  }
}

// GET - get today's food logs
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    const { data: logs, error } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .order('logged_at', { ascending: true })

    if (error) throw error

    // Calculate totals
    const totals = (logs || []).reduce(
      (acc, log) => ({
        calories: acc.calories + log.calories,
        protein: acc.protein + log.protein,
        carbs: acc.carbs + log.carbs,
        fat: acc.fat + log.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    )

    return NextResponse.json({ logs, totals })
  } catch (error) {
    console.error('Get food logs error:', error)
    return NextResponse.json({ error: 'Failed to get food logs' }, { status: 500 })
  }
}
