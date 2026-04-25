import { NextResponse } from 'next/server';

const SUGGESTIONS: Record<string, string[]> = {
  teach: ["Got it, what's next?", "Can you give an example?", "I don't understand this", "Explain it differently"],
  quiz: ["Let me think...", "I know this!", "Give me a hint", "Skip this question"],
  reexplain: ["That makes sense now!", "Still confused", "Show me a visual", "Try a different analogy"],
  challenge: ["Accept the challenge!", "Make it easier", "What's the reward?", "Skip challenge"],
};

// Concept bank seeded at startup based on goals
const CONCEPT_SEEDS: Record<string, { id: string; name: string }[]> = {
  default: [
    { id: 'fundamentals', name: 'Core Fundamentals' },
    { id: 'key-concepts', name: 'Key Concepts' },
    { id: 'practical-application', name: 'Practical Application' },
    { id: 'advanced-topics', name: 'Advanced Topics' },
    { id: 'expert-mastery', name: 'Expert Mastery' },
  ]
};

function detectDifficulty(msg: string): 'easy' | 'medium' | 'hard' {
  const hard = ['quantum', 'derivative', 'gradient', 'backprop', 'recursion', 'concurrent', 'eigenvector'];
  const easy = ['hello', 'hi', 'what is', 'simple', 'basic', 'start'];
  const lower = msg.toLowerCase();
  if (hard.some(w => lower.includes(w))) return 'hard';
  if (easy.some(w => lower.includes(w))) return 'easy';
  return 'medium';
}

function detectSentiment(msg: string): 'positive' | 'negative' | 'neutral' {
  const positive = ["understand", "got it", "great", "yes", "correct", "perfect", "nice", "awesome"];
  const negative = ["don't understand", "confused", "hard", "what", "wrong", "don't know", "lost"];
  const lower = msg.toLowerCase();
  if (positive.some(w => lower.includes(w))) return 'positive';
  if (negative.some(w => lower.includes(w))) return 'negative';
  return 'neutral';
}

export async function POST(req: Request) {
  const { messages, profile, mode, currentConcept } = await req.json();

  // Simulate AI thinking delay (adaptive to difficulty)
  await new Promise(resolve => setTimeout(resolve, 1200));

  const lastUserMsg = messages[messages.length - 1]?.content || '';
  const lower = lastUserMsg.toLowerCase();
  const sentiment = detectSentiment(lastUserMsg);
  const difficulty = detectDifficulty(lastUserMsg);

  let responseMode: string = mode || 'teach';
  let responseContent = '';
  let masteryDelta = 0;
  let newConcept = currentConcept;
  let xpEarned = 0;
  let suggestions: string[] = [];
  const conceptsToAdd: { id: string; name: string }[] = [];

  // ─── Core Adaptive Logic ─────────────────────────────────
  if (lower.includes("challenge") || lower.includes("test me hard")) {
    responseMode = 'challenge';
    responseContent = `🔥 Challenge Mode Activated!\n\nHere's a hard one: You've been learning about ${profile.goals}. Now, design a system that uses these concepts to solve a real-world problem. What would your architecture look like, and what are the key tradeoffs?\n\nTake your time — this is worth 50 XP!`;
    masteryDelta = 0;
    xpEarned = 0; // Awarded on completion
    suggestions = SUGGESTIONS.challenge;

  } else if (sentiment === 'negative' || lower.includes('confused') || lower.includes("don't understand") || lower.includes("explain")) {
    responseMode = 'reexplain';
    const analogies = {
      'visual': `Think of it as a map 🗺️. The concept is like a city with districts — each part connects to a bigger picture.`,
      'story-driven': `Let me tell you a story. Imagine you're a chef who needs to create a recipe...`,
      'example-driven': `Let me give you a concrete example:\n\nIf you had a real system, here's exactly what would happen step-by-step:\n1. First, the input arrives...\n2. Then it gets processed...\n3. Finally, the output is produced.`,
      'abstract': `At its core, this is about reducing complexity. The formal definition is: a transformation function T maps input space X to output space Y, preserving structure.`,
    };
    responseContent = `I see that's a bit confusing — let me reframe this.\n\n${analogies[profile.learningStyle as keyof typeof analogies] || analogies['example-driven']}\n\nDoes that perspective make it clearer?`;
    masteryDelta = -5;
    xpEarned = 5;
    suggestions = SUGGESTIONS.reexplain;

  } else if (lower.includes('quiz') || lower.includes('test') || lower.includes('ready')) {
    responseMode = 'quiz';
    const quizzes: Record<string, string> = {
      quick: `Quick check: In one sentence, what is the core purpose of ${currentConcept?.replace(/-/g, ' ')}?`,
      balanced: `Let's test your understanding:\n\n**Question:** Explain how ${currentConcept?.replace(/-/g, ' ')} works and give one real-world example where it's used.`,
      deep: `Deep dive quiz:\n\n**Question:** Compare and contrast two different approaches to ${currentConcept?.replace(/-/g, ' ')}. What are the tradeoffs, and when would you choose each?`,
    };
    responseContent = quizzes[profile.pace] || quizzes.balanced;
    masteryDelta = 10;
    xpEarned = 10;
    suggestions = SUGGESTIONS.quiz;

  } else if (mode === 'quiz' && lastUserMsg.length > 15) {
    // User answered a quiz — evaluate
    if (sentiment === 'positive' || lastUserMsg.length > 60) {
      responseMode = 'teach';
      const feedback = difficulty === 'hard'
        ? `Impressive! That's expert-level thinking. You've clearly internalized the concept.`
        : `Spot on! Great understanding.`;
      responseContent = `✅ ${feedback}\n\n**+30 XP earned!** You've demonstrated solid mastery of ${currentConcept?.replace(/-/g, ' ')}.\n\nShall we tackle the next concept, or do you want to go deeper?`;
      masteryDelta = 40;
      xpEarned = 30;
      newConcept = 'advanced-topics';
      conceptsToAdd.push({ id: 'advanced-topics', name: 'Advanced Topics' });
    } else {
      responseMode = 'reexplain';
      responseContent = `Not quite, but you're on the right track! Let me fill in the gaps.\n\nThe key insight you might be missing is how the parts relate to each other. Let's revisit with a fresh angle.`;
      masteryDelta = -10;
      xpEarned = 5;
    }
    suggestions = SUGGESTIONS.teach;

  } else if (lower.includes('next') || lower.includes('continue') || lower.includes('move on') || sentiment === 'positive') {
    responseMode = 'teach';
    const concepts = ['fundamentals', 'key-concepts', 'practical-application', 'advanced-topics', 'expert-mastery'];
    const currentIdx = concepts.indexOf(currentConcept);
    const nextConcept = concepts[Math.min(currentIdx + 1, concepts.length - 1)];
    newConcept = nextConcept;
    
    responseContent = `**+${xpEarned + 10} XP!** Moving to the next level.\n\nNow let's explore: **${nextConcept.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}**\n\nFor a ${profile.pace} learner like you who prefers ${profile.learningStyle} style:\n\nThis builds directly on what you just learned. The key connection is how the previous concept lays the groundwork for this one.\n\nWhat's your initial intuition about how this might work?`;
    masteryDelta = 15;
    xpEarned = 10;
    conceptsToAdd.push({ id: nextConcept, name: nextConcept.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) });
    suggestions = SUGGESTIONS.teach;

  } else {
    // Default: Contextual teaching response
    responseMode = 'teach';
    const intros: Record<string, string> = {
      quick: `Quick overview: ${profile.goals} at its core involves understanding patterns and applying them. Here's the essential idea...`,
      balanced: `Let's build your understanding of **${profile.goals}** step by step.\n\nWe'll start with the concept of **${currentConcept?.replace(/-/g, ' ')}**. This is foundational because...`,
      deep: `Let's do a deep dive into **${profile.goals}**.\n\n**Context:** Before we explore ${currentConcept?.replace(/-/g, ' ')}, it's worth understanding why this matters in the broader landscape.\n\n**The Core Idea:** ...`,
    };
    responseContent = intros[profile.pace] || intros.balanced;
    responseContent += `\n\nBased on your ${profile.learningStyle} learning style, I'll make sure to ${
      profile.learningStyle === 'visual' ? 'use diagrams and spatial metaphors' :
      profile.learningStyle === 'example-driven' ? 'ground everything in concrete examples' :
      profile.learningStyle === 'story-driven' ? 'weave concepts into a narrative' :
      'build from formal definitions'
    }.\n\nWhat are your initial thoughts on this? Feel free to ask questions or signal if you want to go faster or slower.`;
    masteryDelta = 10;
    xpEarned = 10;
    suggestions = SUGGESTIONS.teach;
  }

  // Ensure current concept exists in graph
  conceptsToAdd.push({ id: currentConcept || 'fundamentals', name: currentConcept?.replace(/-/g, ' ') || 'Fundamentals' });

  return NextResponse.json({
    response: responseContent,
    mode: responseMode,
    masteryUpdates: [
      { conceptId: currentConcept || 'fundamentals', delta: masteryDelta }
    ],
    nextConcept: newConcept,
    xpEarned,
    suggestions,
    conceptsToAdd,
  });
}
