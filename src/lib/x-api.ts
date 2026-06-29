import { Influencer, XInsight } from '@/types'

const X_API_BASE = 'https://api.twitter.com/2'

// Fetch recent tweets from an influencer
export async function fetchInfluencerTweets(
  handle: string,
  maxResults = 20
): Promise<string[]> {
  const bearerToken = process.env.X_BEARER_TOKEN
  if (!bearerToken) throw new Error('X_BEARER_TOKEN not configured')

  try {
    // First get user ID by username
    const userRes = await fetch(
      `${X_API_BASE}/users/by/username/${handle}?user.fields=id,name`,
      { headers: { Authorization: `Bearer ${bearerToken}` } }
    )
    if (!userRes.ok) throw new Error(`X API error: ${userRes.status}`)
    const userData = await userRes.json()
    const userId = userData.data?.id
    if (!userId) return []

    // Fetch recent tweets
    const tweetsRes = await fetch(
      `${X_API_BASE}/users/${userId}/tweets?max_results=${maxResults}&tweet.fields=text,created_at,public_metrics&exclude=retweets,replies`,
      { headers: { Authorization: `Bearer ${bearerToken}` } }
    )
    if (!tweetsRes.ok) throw new Error(`X API tweets error: ${tweetsRes.status}`)
    const tweetsData = await tweetsRes.json()

    return (tweetsData.data || [])
      .map((t: { text: string }) => t.text)
      .filter((text: string) => text.length > 50) // filter out short tweets
  } catch (error) {
    console.error(`Failed to fetch tweets for @${handle}:`, error)
    return []
  }
}

// Build X context string for AI prompt injection
export async function buildXContext(
  influencers: Influencer[],
  goal: string
): Promise<{ context: string; insights: XInsight[] }> {
  const insights: XInsight[] = []
  const contextParts: string[] = []

  for (const influencer of influencers.slice(0, 3)) {
    const tweets = await fetchInfluencerTweets(influencer.x_handle, 15)

    if (tweets.length === 0) {
      // Fallback: use known best practices per influencer
      const fallback = getFallbackInsights(influencer, goal)
      insights.push(...fallback)
      contextParts.push(
        `@${influencer.x_handle} (${influencer.name}) - ${influencer.category}:\n` +
        fallback.map(f => `• ${f.tweet_text}`).join('\n')
      )
      continue
    }

    // Score tweet relevance to user's goal
    const relevant = tweets
      .filter(t => isRelevantToGoal(t, goal))
      .slice(0, 5)

    relevant.forEach(tweet => {
      insights.push({
        handle: influencer.x_handle,
        name: influencer.name,
        tweet_text: tweet.slice(0, 280),
        relevance_score: scoreRelevance(tweet, goal),
        category: influencer.category,
        fetched_at: new Date().toISOString(),
      })
    })

    if (relevant.length > 0) {
      contextParts.push(
        `@${influencer.x_handle} (${influencer.name}) en son paylaşımlardan:\n` +
        relevant.map(t => `• ${t.slice(0, 200)}`).join('\n')
      )
    }
  }

  const context = contextParts.length > 0
    ? `\n\n=== X'teki Fitness Uzmanlarından Güncel Bilgiler ===\n${contextParts.join('\n\n')}`
    : ''

  return { context, insights }
}

function isRelevantToGoal(tweet: string, goal: string): boolean {
  const keywords: Record<string, string[]> = {
    bulk: ['muscle', 'kas', 'protein', 'surplus', 'mass', 'gains', 'bulking', 'hipertrofi'],
    cut: ['cut', 'deficit', 'fat loss', 'yağ', 'diyet', 'lean', 'kilo'],
    strength: ['strength', 'güç', 'powerlifting', 'pr', 'deadlift', 'squat', 'bench'],
    recomp: ['recomp', 'lean', 'body fat', 'muscle', 'vücut'],
    endurance: ['cardio', 'endurance', 'dayanıklılık', 'run', 'aerobic'],
  }
  const lower = tweet.toLowerCase()
  return (keywords[goal] || []).some(kw => lower.includes(kw))
}

function scoreRelevance(tweet: string, goal: string): number {
  const lower = tweet.toLowerCase()
  const fitnessWords = ['protein', 'kas', 'antrenman', 'workout', 'sets', 'reps', 'volume', 'recovery']
  return fitnessWords.filter(w => lower.includes(w)).length / fitnessWords.length * 10
}

// Fallback insights when X API is not available or rate limited
function getFallbackInsights(influencer: Influencer, goal: string): XInsight[] {
  const fallbacks: Record<string, string[]> = {
    'JeffNippard': [
      'Progressive overload is the #1 driver of muscle growth. Track your lifts.',
      'You need 1.6–2.2g protein per kg bodyweight for optimal muscle building.',
      'Sleep 7-9 hours. GH release during sleep is critical for recovery and gains.',
    ],
    'MikeIsraetel': [
      'MEV (Minimum Effective Volume) for most muscle groups is 10 sets per week.',
      'Don\'t skip deload weeks. They help you push harder in subsequent mesocycles.',
      'Protein synthesis peaks ~24-48h after training. Frequency matters.',
    ],
    'cbum': [
      'Classic physique comes from balanced development. Don\'t neglect weak points.',
      'The pump is not just aesthetic — it signals blood flow and nutrient delivery.',
      'Consistency over intensity. Show up every day.',
    ],
    'AlphaDestiny': [
      'Natural athletes should prioritize strength. Size follows strength.',
      'Compound movements first — they give the most anabolic bang for your buck.',
      'Novice gains are real. Milk them for everything they\'re worth.',
    ],
    'layne_norton': [
      'Flexible dieting works. Hitting your macros matters more than food choices.',
      'Don\'t fear carbs. They fuel training performance directly.',
      'Calorie tracking is the most evidence-based weight management tool we have.',
    ],
    'NataschaNoel': [
      'Sustainable habits beat extreme diets every time.',
      'Listen to hunger cues. Eat when hungry, stop when satisfied.',
      'Exercise should feel empowering, not punishing.',
    ],
  }

  const tweets = fallbacks[influencer.x_handle] || ['Focus on progressive overload and consistent nutrition.']
  return tweets.map(tweet => ({
    handle: influencer.x_handle,
    name: influencer.name,
    tweet_text: tweet,
    relevance_score: 7,
    category: influencer.category,
    fetched_at: new Date().toISOString(),
  }))
}
