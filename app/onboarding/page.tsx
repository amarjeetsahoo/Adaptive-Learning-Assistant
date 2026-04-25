'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import type { LearnerStyle, LearnerPace } from '@/store/useStore';
import { motion, AnimatePresence } from 'framer-motion';

const STEPS = [
  { id: 'name',       q: "What should I call you?",                          options: null },
  { id: 'goals',      q: "What are you trying to learn?",                    options: null },
  { id: 'background', q: "What's your current experience level with this?",  options: null },
  { id: 'style',      q: "How do you prefer to absorb new information?",     options: ['Show examples', 'Draw analogies', 'Start abstract', 'Tell a story'] },
  { id: 'pace',       q: "How fast would you like to move?",                 options: ['Quick overview', 'Balanced', 'Deep dive'] },
];

const STYLE_MAP: Record<string, LearnerStyle> = {
  'Show examples': 'example-driven', 'Draw analogies': 'story-driven',
  'Start abstract': 'abstract', 'Tell a story': 'story-driven',
};
const PACE_MAP: Record<string, LearnerPace> = {
  'Quick overview': 'quick', 'Balanced': 'balanced', 'Deep dive': 'deep',
};

export default function Onboarding() {
  const router = useRouter();
  const profile = useStore(s => s.profile);
  const updateProfile = useStore(s => s.updateProfile);
  const completeOnboarding = useStore(s => s.completeOnboarding);

  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState('');
  const [log, setLog] = useState<{ role: 'bot' | 'user'; text: string }[]>([
    { role: 'bot', text: STEPS[0].q }
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hydration guard
  useEffect(() => { setMounted(true); }, []);

  // If already onboarded, go to dashboard
  useEffect(() => {
    if (mounted && profile?.onboardingComplete) router.push('/dashboard');
  }, [mounted, profile, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log]);

  const next = (val: string) => {
    if (!val.trim()) return;
    const current = STEPS[step];
    if (current.id === 'name') updateProfile({ name: val });
    if (current.id === 'goals') updateProfile({ goals: val });
    if (current.id === 'background') updateProfile({ background: val });
    if (current.id === 'style') updateProfile({ learningStyle: STYLE_MAP[val] || 'example-driven' });
    if (current.id === 'pace') updateProfile({ pace: PACE_MAP[val] || 'balanced' });

    setLog(prev => [...prev, { role: 'user', text: val }]);
    setInput('');

    if (step < STEPS.length - 1) {
      setTimeout(() => {
        setLog(prev => [...prev, { role: 'bot', text: STEPS[step + 1].q }]);
        setStep(s => s + 1);
        setTimeout(() => inputRef.current?.focus(), 80);
      }, 450);
    } else {
      setTimeout(() => {
        completeOnboarding();
        router.push('/dashboard');
      }, 700);
    }
  };

  // Wait for hydration
  if (!mounted) return null;
  // Don't flash if already done
  if (profile?.onboardingComplete) return null;

  const currentStep = STEPS[step];

  return (
    <div className="flex h-screen bg-[#0d0d12] text-[#d4d4e8] overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Progress sidebar */}
      <div className="w-[200px] flex-shrink-0 border-r border-[rgba(255,255,255,0.05)] flex flex-col px-6 py-8 max-md:hidden">
        <span className="text-[10px] text-[#3d3d52] uppercase tracking-widest mb-8">Setup</span>
        <div className="flex flex-col gap-4">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2.5">
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors ${
                i < step ? 'bg-[#7c5cbf]' : i === step ? 'bg-[#9d7de0]' : 'bg-[#1c1c2a]'
              }`} />
              <span className={`text-[11px] capitalize transition-colors ${i <= step ? 'text-[#6b6b82]' : 'text-[#3d3d52]'}`}>
                {s.id}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full">
        <div className="flex-1 overflow-y-auto px-6 pt-10 pb-4 flex flex-col gap-6">
          <AnimatePresence initial={false}>
            {log.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'bot' ? (
                  <div className="flex gap-3 max-w-[90%]">
                    <div className="w-5 h-5 rounded-full bg-[#1c1c2a] border border-[rgba(124,92,191,0.25)] flex-shrink-0 mt-1 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#7c5cbf]" />
                    </div>
                    <p className="text-sm leading-relaxed text-[#d4d4e8] pt-0.5">{msg.text}</p>
                  </div>
                ) : (
                  <div className="bg-[#1c1c2a] border border-[rgba(255,255,255,0.06)] text-[#d4d4e8] px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm max-w-[78%]">
                    {msg.text}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-6 pb-8 pt-2 flex-shrink-0">
          {currentStep.options ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-2">
              {currentStep.options.map(opt => (
                <button
                  key={opt}
                  onClick={() => next(opt)}
                  className="px-4 py-2 text-sm rounded-xl bg-[#13131a] border border-[rgba(255,255,255,0.07)] text-[#6b6b82] hover:text-[#d4d4e8] hover:border-[rgba(124,92,191,0.4)] transition-all"
                >
                  {opt}
                </button>
              ))}
            </motion.div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); next(input); }} className="flex items-center gap-2 bg-[#13131a] border border-[rgba(255,255,255,0.07)] rounded-xl px-3 py-2">
              <input
                ref={inputRef}
                autoFocus
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type your answer…"
                className="flex-1 bg-transparent border-none outline-none text-sm px-2 py-2 text-white placeholder-[#6b6b82]"
              />
              {input.trim() && (
                <button type="submit" className="p-1.5 rounded-lg text-[#7c5cbf] hover:text-[#9d7de0] transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
