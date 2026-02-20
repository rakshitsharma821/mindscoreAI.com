export function analyzeMessage(message) {
  const raw = (message || "").toString();
  const normalized = raw.toLowerCase().trim();

  const negativeWords = ["sad", "anxious", "stress", "stressed", "depressed", "tired", "worried", "panic"];
  const positiveWords = ["good", "great", "better", "happy", "calm", "fine", "awesome", "excited"];
  const greetingWords = ["hello", "hi", "hey", "yo", "hola"];
  const gratitudeWords = ["thanks", "thank you", "thx"];
  const safetyWords = ["suicide", "self harm", "kill myself", "end my life", "die"];

  const isQuestion = normalized.includes("?");
  const isGreeting = greetingWords.some((w) => normalized === w || normalized.startsWith(`${w} `));
  const isGratitude = gratitudeWords.some((w) => normalized.includes(w));
  const safetyRisk = safetyWords.some((w) => normalized.includes(w));
  const negativeHits = negativeWords.filter((w) => normalized.includes(w)).length;
  const positiveHits = positiveWords.filter((w) => normalized.includes(w)).length;

  const sentiment = safetyRisk ? "high_risk" : negativeHits > positiveHits ? "negative" : positiveHits > 0 ? "positive" : "neutral";
  const tags = [];
  if (isGreeting) tags.push("greeting");
  if (isQuestion) tags.push("question");
  if (isGratitude) tags.push("gratitude");
  if (negativeHits > 0) tags.push("negative_emotion");
  if (positiveHits > 0) tags.push("positive_emotion");
  if (safetyRisk) tags.push("safety_risk");

  let analysis = "I hear you. Tell me a bit more about what is on your mind right now.";

  if (safetyRisk) {
    analysis =
      "I'm really glad you shared this. You deserve immediate support. If you are in danger right now, call emergency services now. " +
      "If you are in the US or Canada, call or text 988 for immediate crisis support.";
  } else if (isGreeting) {
    analysis = "Hey, good to see you here. How has your day been so far?";
  } else if (isGratitude) {
    analysis = "You're welcome. I'm here with you. What would you like to talk through next?";
  } else if (isQuestion && negativeHits > 0) {
    analysis = "That sounds heavy. Start with one small step: take 3 slow breaths and tell me what feels hardest right now.";
  } else if (isQuestion && positiveHits > 0) {
    analysis = "Great question. Build on what is working today and keep your routine consistent.";
  } else if (negativeHits >= 2) {
    analysis = "I can hear a lot of pressure in this. You are not alone. Let's break this into one manageable step for the next 10 minutes.";
  } else if (negativeHits === 1) {
    analysis = "That sounds difficult. If you want, share what triggered this feeling and we can map a calm next step.";
  } else if (positiveHits >= 2) {
    analysis = "That is great progress. Hold this momentum with hydration, a short walk, and one focused task.";
  } else if (positiveHits === 1) {
    analysis = "Good to hear that. What helped most today?";
  } else if (raw.trim().length <= 4) {
    analysis = "I got that. Could you share a little more so I can respond better?";
  }

  return { sentiment, analysis, tags };
}

