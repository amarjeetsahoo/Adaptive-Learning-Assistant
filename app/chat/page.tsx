'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';

const KnowledgeGraphViz = dynamic(() => import('@/components/KnowledgeGraphViz'), { ssr: false });

const MODE_LABELS: Record<string, string> = {
  teach: 'Teaching',
  quiz: 'Quiz',
  reexplain: 'Clarifying',
  challenge: 'Challenge',
  explore: 'Exploring',
};

function XPToast({ xp, onDone }: { xp: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="fixed bottom-24 right-6 z-50 bg-[#1c1c2a] border border-[rgba(255,255,255,0.1)] text-[#9d7de0] px-4 py-2 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium"
    >
      <span className="text-xs opacity-70">+{xp} xp</span>
    </motion.div>
  );
}

export default function ChatPage() {
  const router = useRouter();
  const profile = useStore(s => s.profile);
  const messages = useStore(s => s.messages);
  const addMessage = useStore(s => s.addMessage);
  const updateConceptMastery = useStore(s => s.updateConceptMastery);
  const addOrUpdateConcept = useStore(s => s.addOrUpdateConcept);
  const addXP = useStore(s => s.addXP);
  const checkAndUpdateStreak = useStore(s => s.checkAndUpdateStreak);

  const [mounted, setMounted] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentConcept, setCurrentConcept] = useState('fundamentals');
  const [currentMode, setCurrentMode] = useState('teach');
  const [xpToast, setXpToast] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(['Start with basics', 'Quiz me', 'Give an example', 'Challenge me']);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hydration guard
  useEffect(() => { setMounted(true); }, []);

  // Redirect if not onboarded, only after hydration
  useEffect(() => {
    if (!mounted) return;
    if (!profile?.onboardingComplete) {
      router.push('/onboarding');
      return;
    }
    checkAndUpdateStreak();
    addOrUpdateConcept('fundamentals', 'Core Fundamentals', profile.goals);
  }, [mounted, profile?.onboardingComplete]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const send = async (textOverride?: string) => {
    const text = textOverride || input;
    if (!text.trim() || isTyping) return;
    setInput('');
    setSuggestions([]);
    addMessage({ role: 'user', content: text, mode: currentMode as any });
    setIsTyping(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, { role: 'user', content: text }], profile, mode: currentMode, currentConcept }),
      });
      const data = await res.json();
      setCurrentMode(data.mode);
      if (data.nextConcept) setCurrentConcept(data.nextConcept);
      data.conceptsToAdd?.forEach((c: any) => addOrUpdateConcept(c.id, c.name, profile?.goals || ''));
      data.masteryUpdates?.forEach((u: any) => updateConceptMastery(u.conceptId, u.delta));
      if (data.xpEarned > 0) { addXP(data.xpEarned); setXpToast(data.xpEarned); }
      addMessage({ role: 'assistant', content: data.response, mode: data.mode, suggestions: data.suggestions, xpEarned: data.xpEarned });
      setSuggestions(data.suggestions || []);
      setTimeout(() => inputRef.current?.focus(), 80);
    } catch {
      addMessage({ role: 'assistant', content: 'Something went wrong. Please try again.', mode: 'teach' });
    } finally {
      setIsTyping(false);
    }
  };

  // Wait for hydration
  if (!mounted) return null;
  if (!profile?.onboardingComplete) return null;

  const isChatEmpty = messages.length === 0;
  const xp = profile.totalXP || 0;

  return (
    <div className="flex h-screen w-full bg-[#0d0d12] text-[#d4d4e8] overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>

      <AnimatePresence>
        {xpToast && <XPToast xp={xpToast} onDone={() => setXpToast(null)} />}
      </AnimatePresence>

      {/* ─── Sidebar ─── */}
      <aside className="w-[240px] flex-shrink-0 flex flex-col h-full bg-[#0d0d12] border-r border-[rgba(255,255,255,0.05)] max-md:hidden">
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <span className="text-xs font-medium tracking-widest uppercase text-[#3d3d52]">Learn</span>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-[11px] text-[#6b6b82] hover:text-[#9d7de0] transition-colors"
          >
            Dashboard →
          </button>
        </div>

        <div className="mx-4 mb-5 px-3 py-2 bg-[#13131a] rounded-lg border border-[rgba(255,255,255,0.06)] flex items-center justify-between">
          <span className="text-[11px] text-[#6b6b82]">{xp} xp</span>
          <span className="text-[11px] text-[#6b6b82]">🔥 {profile.streakDays || 0}d</span>
        </div>

        <div className="px-4 mb-5">
          <p className="text-[10px] text-[#3d3d52] uppercase tracking-widest mb-2">Mode</p>
          <div className="flex flex-col gap-1">
            {(['teach', 'quiz', 'reexplain', 'challenge'] as const).map(m => (
              <button
                key={m}
                onClick={() => setCurrentMode(m)}
                className={`text-left px-3 py-2 rounded-lg text-[12px] font-medium transition-all capitalize ${
                  currentMode === m
                    ? 'bg-[#1c1c2a] text-[#9d7de0] border border-[rgba(124,92,191,0.3)]'
                    : 'text-[#6b6b82] hover:text-[#d4d4e8] hover:bg-[#13131a]'
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 mb-2">
          <p className="text-[10px] text-[#3d3d52] uppercase tracking-widest mb-2">Concepts</p>
        </div>
        <div className="flex-1 min-h-0 mx-4 mb-4 rounded-xl overflow-hidden border border-[rgba(255,255,255,0.05)] bg-[#13131a]">
          <KnowledgeGraphViz />
        </div>
      </aside>

      {/* ─── Chat ─── */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        <header className="h-[52px] flex items-center justify-between px-5 border-b border-[rgba(255,255,255,0.05)] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-medium text-[#d4d4e8] truncate max-w-[180px]">{profile.goals}</span>
            <span className="text-[10px] text-[#6b6b82] uppercase tracking-wider">{MODE_LABELS[currentMode] || currentMode}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#3d3d52] hidden md:block">{xp} xp</span>
            <div className="w-7 h-7 rounded-full bg-[#1c1c2a] border border-[rgba(255,255,255,0.08)] text-[#9d7de0] flex items-center justify-center text-xs font-semibold">
              {profile.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {isChatEmpty ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 pb-16">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-xl text-center">
              <p className="text-2xl font-semibold text-[#d4d4e8] mb-2">Hi, {profile.name}</p>
              <p className="text-sm text-[#6b6b82] mb-8 leading-relaxed">
                Ready to learn <span className="text-[#9d7de0]">{profile.goals}</span>?<br />
                I'll adapt to your pace and style as we go.
              </p>
              <div className="flex items-center gap-2 bg-[#13131a] border border-[rgba(255,255,255,0.07)] rounded-xl px-3 py-2 mb-5 w-full">
                <input
                  type="text" value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') send(); }}
                  placeholder="Ask me anything to get started..."
                  className="flex-1 bg-transparent outline-none border-none text-sm px-2 py-2 text-white placeholder-[#6b6b82]"
                  autoFocus
                />
                {input.trim() && (
                  <button onClick={() => send()} className="p-1.5 rounded-lg text-[#7c5cbf] hover:text-[#9d7de0] transition-colors">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {suggestions.map(s => (
                  <button key={s} onClick={() => send(s)}
                    className="px-4 py-1.5 text-sm rounded-full bg-[#13131a] border border-[rgba(255,255,255,0.07)] text-[#6b6b82] hover:text-[#d4d4e8] hover:border-[rgba(124,92,191,0.3)] transition-all">
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto flex justify-center pt-8 pb-4">
              <div className="w-full max-w-2xl px-5 flex flex-col gap-7">
                <AnimatePresence initial={false}>
                  {messages.map(msg => (
                    <motion.div key={msg.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {msg.role === 'user' ? (
                        <div className="bg-[#1c1c2a] text-[#d4d4e8] px-4 py-2.5 rounded-2xl rounded-tr-sm max-w-[78%] text-sm leading-relaxed border border-[rgba(255,255,255,0.06)]">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="flex gap-3 max-w-[90%]">
                          <div className="w-5 h-5 rounded-full bg-[#1c1c2a] border border-[rgba(124,92,191,0.25)] flex-shrink-0 mt-1.5 flex items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#7c5cbf]" />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <div className="text-sm leading-relaxed text-[#d4d4e8] whitespace-pre-wrap">{msg.content}</div>
                            {msg.xpEarned && msg.xpEarned > 0 ? <span className="text-[11px] text-[#3d3d52]">+{msg.xpEarned} xp</span> : null}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                {isTyping && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#1c1c2a] border border-[rgba(124,92,191,0.25)] flex-shrink-0 mt-1.5 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#7c5cbf] animate-pulse" />
                    </div>
                    <div className="flex gap-1 items-center pt-1.5">
                      <div className="w-1 h-1 rounded-full bg-[#3d3d52] animate-bounce" />
                      <div className="w-1 h-1 rounded-full bg-[#3d3d52] animate-bounce" style={{ animationDelay: '0.15s' }} />
                      <div className="w-1 h-1 rounded-full bg-[#3d3d52] animate-bounce" style={{ animationDelay: '0.3s' }} />
                    </div>
                  </motion.div>
                )}
                <div ref={bottomRef} />
              </div>
            </div>

            {suggestions.length > 0 && !isTyping && (
              <div className="flex justify-center px-5 pb-3">
                <div className="flex flex-wrap gap-1.5 max-w-2xl w-full">
                  {suggestions.map(s => (
                    <button key={s} onClick={() => send(s)}
                      className="px-4 py-1.5 text-sm rounded-full bg-[#13131a] border border-[rgba(255,255,255,0.07)] text-[#6b6b82] hover:text-[#d4d4e8] hover:border-[rgba(124,92,191,0.3)] transition-all">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="w-full flex flex-col items-center pb-5 pt-1 flex-shrink-0">
              <form onSubmit={e => { e.preventDefault(); send(); }} className="w-full max-w-2xl px-5">
                <div className="flex items-center gap-2 bg-[#13131a] border border-[rgba(255,255,255,0.07)] rounded-xl px-3 py-2">
                  <input ref={inputRef} type="text" value={input} onChange={e => setInput(e.target.value)}
                    placeholder="Reply, ask a question, or say 'quiz me'…"
                    className="flex-1 bg-transparent border-none outline-none text-sm px-2 py-2 text-white placeholder-[#6b6b82]"
                    autoFocus
                  />
                  <button type="submit" disabled={!input.trim() || isTyping}
                    className="p-1.5 rounded-lg text-[#7c5cbf] hover:text-[#9d7de0] disabled:opacity-25 transition-colors">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  </button>
                </div>
                <p className="text-center text-[10px] text-[#3d3d52] mt-2">
                  Say "quiz me", "challenge me", or "explain differently" to switch modes
                </p>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
