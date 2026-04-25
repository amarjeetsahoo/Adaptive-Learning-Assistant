import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';

export type LearnerStyle = 'visual' | 'example-driven' | 'abstract' | 'story-driven';
export type LearnerPace = 'quick' | 'balanced' | 'deep';

export interface LearnerProfile {
  id: string;
  name: string;
  goals: string;
  background: string;
  learningStyle: LearnerStyle;
  pace: LearnerPace;
  onboardingComplete: boolean;
  sessionsCompleted: number;
  totalXP: number;
  streakDays: number;
  lastActiveDate: string;
  badges: string[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  mode: 'teach' | 'quiz' | 'reexplain' | 'explore' | 'review' | 'onboarding' | 'challenge';
  timestamp: string;
  isStreaming?: boolean;
  suggestions?: string[]; // Quick-reply suggestions
  xpEarned?: number;
}

export interface ConceptNode {
  id: string;
  name: string;
  domain: string;
  masteryLevel: number; // 0–1
  masteryScore: number; // 0–100 (legacy)
  exposureCount: number;
  lastStudied: string;
  nextReview: string;
  prerequisites: string[];
  status: 'unknown' | 'introduced' | 'learning' | 'mastered';
}

export interface SessionLog {
  id: string;
  date: string;
  duration: number; // seconds
  messagesCount: number;
  xpEarned: number;
  conceptsStudied: string[];
}

interface AppState {
  profile: LearnerProfile | null;
  messages: Message[];
  knowledgeGraph: Record<string, ConceptNode>;
  sessionLogs: SessionLog[];
  sessionStart: string | null;

  // Actions
  updateProfile: (updates: Partial<LearnerProfile>) => void;
  addMessage: (msg: Omit<Message, 'id' | 'timestamp'>) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  clearMessages: () => void;
  completeOnboarding: () => void;
  updateConceptMastery: (conceptId: string, delta: number) => void;
  addXP: (amount: number) => void;
  checkAndUpdateStreak: () => void;
  logSession: (duration: number, xpEarned: number, concepts: string[]) => void;
  addOrUpdateConcept: (id: string, name: string, domain: string) => void;
}

const XP_THRESHOLDS = {
  teach: 10,
  quiz_correct: 30,
  quiz_wrong: 5,
  reexplain: 5,
  challenge: 50,
  streak_bonus: 20,
};

const BADGES: Record<string, { name: string; icon: string; xp: number }> = {
  first_session: { name: 'First Steps', icon: '🎯', xp: 0 },
  streak_3: { name: '3-Day Streak', icon: '🔥', xp: 50 },
  streak_7: { name: 'Week Warrior', icon: '⚡', xp: 150 },
  mastered_5: { name: 'Concept Master', icon: '🧠', xp: 100 },
  xp_100: { name: 'Rising Scholar', icon: '📚', xp: 100 },
  xp_500: { name: 'Knowledge Seeker', icon: '🔭', xp: 200 },
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: null,
      messages: [],
      knowledgeGraph: {},
      sessionLogs: [],
      sessionStart: null,

      updateProfile: (updates) =>
        set((state) => ({
          profile: state.profile ? { ...state.profile, ...updates } : {
            id: uuidv4(),
            name: '',
            goals: '',
            background: '',
            learningStyle: 'example-driven',
            pace: 'balanced',
            onboardingComplete: false,
            sessionsCompleted: 0,
            totalXP: 0,
            streakDays: 0,
            lastActiveDate: '',
            badges: [],
            ...updates,
          }
        })),

      addMessage: (msg) => {
        const newMessage: Message = {
          ...msg,
          id: uuidv4(),
          timestamp: new Date().toISOString(),
        };
        set((state) => ({
          messages: [...state.messages, newMessage],
          sessionStart: state.sessionStart ?? new Date().toISOString(),
        }));
      },

      updateMessage: (id, updates) =>
        set((state) => ({
          messages: state.messages.map((m) => (m.id === id ? { ...m, ...updates } : m)),
        })),

      clearMessages: () => set({ messages: [], sessionStart: null }),

      completeOnboarding: () => set((state) => ({
        profile: state.profile ? {
          ...state.profile,
          onboardingComplete: true,
          sessionsCompleted: 1,
          lastActiveDate: new Date().toDateString(),
          badges: ['first_session'],
        } : state.profile,
        messages: [],
        sessionStart: null,
      })),

      updateConceptMastery: (conceptId, delta) => set((state) => {
        const node = state.knowledgeGraph[conceptId];
        if (!node) return state;
        
        const newScore = Math.min(100, Math.max(0, node.masteryScore + delta));
        const newLevel = newScore / 100;
        let newStatus = node.status;
        if (newScore >= 80) newStatus = 'mastered';
        else if (newScore >= 50) newStatus = 'learning';
        else if (newScore > 0) newStatus = 'introduced';

        return {
          knowledgeGraph: {
            ...state.knowledgeGraph,
            [conceptId]: {
              ...node,
              masteryScore: newScore,
              masteryLevel: newLevel,
              status: newStatus,
              exposureCount: node.exposureCount + 1,
              lastStudied: new Date().toISOString(),
            }
          }
        };
      }),

      addOrUpdateConcept: (id, name, domain) => set((state) => {
        if (state.knowledgeGraph[id]) return state; // Already exists
        return {
          knowledgeGraph: {
            ...state.knowledgeGraph,
            [id]: {
              id,
              name,
              domain,
              masteryLevel: 0,
              masteryScore: 0,
              exposureCount: 0,
              lastStudied: '',
              nextReview: '',
              prerequisites: [],
              status: 'unknown',
            }
          }
        };
      }),

      addXP: (amount) => set((state) => {
        if (!state.profile) return state;
        const newXP = (state.profile.totalXP || 0) + amount;
        const newBadges = [...(state.profile.badges || [])];
        
        // Check badge thresholds
        if (newXP >= 100 && !newBadges.includes('xp_100')) newBadges.push('xp_100');
        if (newXP >= 500 && !newBadges.includes('xp_500')) newBadges.push('xp_500');
        
        // Check mastery badges
        const masteredCount = Object.values(state.knowledgeGraph).filter(c => c.status === 'mastered').length;
        if (masteredCount >= 5 && !newBadges.includes('mastered_5')) newBadges.push('mastered_5');

        return {
          profile: { ...state.profile, totalXP: newXP, badges: newBadges }
        };
      }),

      checkAndUpdateStreak: () => set((state) => {
        if (!state.profile) return state;
        const today = new Date().toDateString();
        const lastActive = state.profile.lastActiveDate;
        
        if (lastActive === today) return state; // Already checked today
        
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        const newStreak = lastActive === yesterday ? (state.profile.streakDays || 0) + 1 : 1;
        
        const newBadges = [...(state.profile.badges || [])];
        if (newStreak >= 3 && !newBadges.includes('streak_3')) newBadges.push('streak_3');
        if (newStreak >= 7 && !newBadges.includes('streak_7')) newBadges.push('streak_7');

        return {
          profile: {
            ...state.profile,
            streakDays: newStreak,
            lastActiveDate: today,
            badges: newBadges,
          }
        };
      }),

      logSession: (duration, xpEarned, concepts) => set((state) => ({
        sessionLogs: [
          ...(state.sessionLogs || []),
          {
            id: uuidv4(),
            date: new Date().toISOString(),
            duration,
            messagesCount: state.messages.length,
            xpEarned,
            conceptsStudied: concepts,
          }
        ],
        profile: state.profile ? {
          ...state.profile,
          sessionsCompleted: (state.profile.sessionsCompleted || 0) + 1,
        } : state.profile
      })),
    }),
    {
      name: 'adaptive-learning-storage',
    }
  )
);
