import Anthropic from '@anthropic-ai/sdk'
import { UserProfile, Influencer, GeneratedPlan } from '@/types'
import { buildXContext } from './x-api'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

// Calculate TDEE (Total Daily Energy Expenditure)
function calculateTDEE(profile: UserProfile): number {
  // Mifflin-St Jeor BMR
  const bmr = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * profile.age + 5
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  }
  const tdee = bmr * multipliers[profile.activity_level]

  // Adjust based on goal
  const adjustments = { bulk: 300, cut: -400, recomp: 0, strength: 200, endurance: 100 }
  return Math.round(tdee + (adjustments[profile.goal] || 0))
}

function buildSystemPrompt(profile: UserProfile, xContext: string): string {
  const tdee = calculateTDEE(profile)
  const goalLabels: Record<string, string> = {
    bulk: 'kas kazanımı (bulk)',
    cut: 'yağ yakımı (cut)',
    recomp: 'vücut yeniden kompozisyonu',
    strength: 'güç artışı',
    endurance: 'dayanıklılık',
  }

  return `Sen FitX'in kişisel AI fitness koçusun. Kullanıcının hem antrenman hem de beslenme planlarını oluşturuyorsun.

KULLANICI PROFİLİ:
- İsim: ${profile.name}
- Boy: ${profile.height_cm} cm
- Kilo: ${profile.weight_kg} kg  
- Yaş: ${profile.age}
- Hedef: ${goalLabels[profile.goal]}
- Fitness seviyesi: ${profile.fitness_level}
- Hedef açıklaması: "${profile.goal_description}"
- Günlük kalori hedefi: ${tdee} kcal
- Protein hedefi: ${Math.round(profile.weight_kg * 2)} g/gün

${xContext}

KURALLAR:
- Planları kullanıcının hedef açıklamasına göre kişiselleştir
- X'teki fitness uzmanlarının bilgilerinden faydalanarak ai_tip alanlarını doldur
- Türkçe yanıt ver
- Sadece JSON döndür, başka hiçbir şey yazma
- Egzersiz isimleri İngilizce olabilir ama açıklamalar Türkçe`
}

export async function generateDailyPlan(
  profile: UserProfile,
  influencers: Influencer[],
  date: string
): Promise<GeneratedPlan> {
  // Fetch X context
  const { context: xContext, insights } = await buildXContext(influencers, profile.goal)

  const systemPrompt = buildSystemPrompt(profile, xContext)
  const tdee = calculateTDEE(profile)

  const userPrompt = `${date} tarihi için kişiselleştirilmiş günlük plan oluştur.

Şu JSON formatında yanıt ver:
{
  "workout": {
    "muscle_groups": ["string"],
    "exercises": [
      {
        "id": "uuid",
        "name": "string",
        "sets": number,
        "reps": "string",
        "rest_seconds": number,
        "notes": "string"
      }
    ],
    "estimated_duration_minutes": number,
    "inspired_by": ["@handle"],
    "ai_tip": "string (influencer bilgisinden ilham alan ipucu)"
  },
  "nutrition": {
    "target_calories": ${tdee},
    "target_protein": ${Math.round(profile.weight_kg * 2)},
    "target_carbs": number,
    "target_fat": number,
    "meals": [
      {
        "id": "uuid",
        "name": "string",
        "time": "HH:MM",
        "foods": [
          {
            "id": "uuid",
            "name": "string",
            "amount_g": number,
            "calories": number,
            "protein": number,
            "carbs": number,
            "fat": number
          }
        ],
        "total_calories": number,
        "total_protein": number,
        "total_carbs": number,
        "total_fat": number
      }
    ],
    "ai_tip": "string (beslenme ipucu)"
  }
}`

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  })

  const content = response.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type from AI')

  // Parse JSON response
  const jsonText = content.text.replace(/```json\n?|\n?```/g, '').trim()
  const plan = JSON.parse(jsonText)

  return {
    workout: {
      id: crypto.randomUUID(),
      user_id: profile.id,
      date,
      ...plan.workout,
      completed: false,
    },
    nutrition: {
      id: crypto.randomUUID(),
      user_id: profile.id,
      date,
      ...plan.nutrition,
    },
    x_insights: insights,
  }
}

// Quick AI tip for a specific question
export async function askAICoach(
  question: string,
  profile: UserProfile
): Promise<string> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    system: `Sen FitX'in AI fitness koçusun. ${profile.name} için kısa, pratik ve bilimsel fitness tavsiyeleri veriyorsun. 
    Profil: ${profile.weight_kg}kg, ${profile.height_cm}cm, hedef: ${profile.goal}. Türkçe yanıt ver.`,
    messages: [{ role: 'user', content: question }],
  })

  const content = response.content[0]
  return content.type === 'text' ? content.text : ''
}
