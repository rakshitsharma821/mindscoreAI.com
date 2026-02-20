import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

if (!apiKey) {
  console.warn("⚠️ NEXT_PUBLIC_GEMINI_API_KEY not set");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

export async function analyzeEmotionalCheckIn(message: string, walletAddress: string) {
  try {
    console.log("🤖 Gemini analyzing:", message.substring(0, 50) + "...");

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const prompt = `You are a friendly and empathetic wellness companion. Have a natural, warm conversation with the user about their feelings. Be genuine, supportive, and kind.

User's message: "${message}"

Respond naturally as if you were a caring friend. Keep it conversational and genuine (1-3 sentences). Only if they ask for a wellness score or analysis, provide that information.`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    console.log("✅ Gemini response:", text.substring(0, 50) + "...");

    return {
      analysis: text,
      sentiment: extractSentiment(message),
      score: calculateWellnessScore(message),
      walletAddress,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error("❌ Gemini API error:", error);
    throw error;
  }
}

// Sentiment analysis helper
function extractSentiment(text: string): string {
  const sentimentMap: { [key: string]: string[] } = {
    happy: ['happy', 'great', 'wonderful', 'amazing', 'awesome', 'excellent', 'good', 'love', 'excited', 'blessed'],
    sad: ['sad', 'depressed', 'down', 'terrible', 'awful', 'hate', 'bad', 'miserable', 'lonely', 'blue'],
    anxious: ['anxious', 'worried', 'nervous', 'stressed', 'panic', 'fear', 'scared', 'overwhelmed', 'tense'],
    calm: ['calm', 'peaceful', 'relaxed', 'zen', 'tranquil', 'serene', 'okay', 'fine', 'balanced', 'content']
  };

  const textLower = text.toLowerCase();
  for (const [sentiment, keywords] of Object.entries(sentimentMap)) {
    if (keywords.some(word => textLower.includes(word))) {
      return sentiment;
    }
  }
  return 'neutral';
}

// Wellness score calculator
function calculateWellnessScore(text: string): number {
  const positiveWords = ['happy', 'great', 'good', 'wonderful', 'amazing', 'blessed', 'love', 'grateful', 'peaceful'];
  const negativeWords = ['sad', 'bad', 'terrible', 'awful', 'depressed', 'anxious', 'stressed', 'scared'];

  const textLower = text.toLowerCase();
  let score = 50;

  positiveWords.forEach(word => {
    if (textLower.includes(word)) score += 5;
  });

  negativeWords.forEach(word => {
    if (textLower.includes(word)) score -= 5;
  });

  return Math.min(100, Math.max(0, score));
}

export { genAI };
