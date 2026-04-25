'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const QUICK_QUESTIONS = [
  'How does this platform work?',
  'How do I earn XP?',
  'What is the Knowledge Graph?',
  'What are streaks?',
  'How do I switch learning modes?',
  'What are badges?',
];

const BOT_ANSWERS: Record<string, string> = {
  'How does this platform work?': 'Adaptive Learn is a chat-based AI tutor. It teaches you any topic and adjusts to your pace, style, and comprehension level automatically.',
  'How do I earn XP?': 'You earn XP by interacting with the tutor! Teaching earns 10 XP, quizzes earn 30 XP, and challenges earn up to 50 XP.',
  'What is the Knowledge Graph?': 'The Knowledge Graph shows all the concepts you\'ve studied, colored by mastery level. Green = mastered, orange = in progress.',
  'What are streaks?': 'Streaks track how many consecutive days you learn. Maintaining a streak earns you bonus XP and special badges!',
  'How do I switch learning modes?': 'You can switch modes from the left sidebar in the chat window, or just say "quiz me", "challenge me", or "explain differently" in chat!',
  'What are badges?': 'Badges are achievements you unlock for milestones like maintaining a 3-day streak, mastering 5 concepts, or earning 100 XP. Check them in the Dashboard!',
};

export default function HelpBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'bot' | 'user'; content: string }[]>([
    { role: 'bot', content: "Hi! I'm your portal guide 🧠\n\nNeed help navigating Adaptive Learn? Pick a question or type your own!" }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = (text?: string) => {
    const msg = text || inputValue;
    if (!msg.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const answer = BOT_ANSWERS[msg] || "I'm not sure about that yet — but you can ask the main tutor or check the Dashboard for more info!";
      setMessages(prev => [...prev, { role: 'bot', content: answer }]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <>
      {/* FAB */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 w-14 h-14 bg-[var(--accent-purple)] text-white rounded-2xl shadow-[0_4px_20px_rgba(147,51,234,0.4)] flex items-center justify-center hover:brightness-110 transition-all z-50"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-6 right-6 w-[360px] h-[520px] flex flex-col rounded-3xl shadow-2xl border border-[var(--border-light)] overflow-hidden z-50 bg-[var(--bg-secondary)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-light)]"
              style={{ background: 'linear-gradient(135deg, #3b2866, #22183b)' }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[var(--accent-purple)] flex items-center justify-center text-base">🧠</div>
                <div>
                  <div className="text-sm font-semibold text-white">Portal Guide</div>
                  <div className="text-[10px] text-purple-300">Always here to help</div>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-purple)] text-white rounded-br-sm'
                      : 'bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-bl-sm border border-[var(--border-light)]'
                  }`}>
                    {msg.content}
                  </div>
                </motion.div>
              ))}
              {isTyping && (
                <div className="flex gap-1.5 items-center px-4 py-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-sparkle)] animate-bounce" />
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-sparkle)] animate-bounce delay-100" />
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-sparkle)] animate-bounce delay-200" />
                </div>
              )}
            </div>

            {/* Quick Questions */}
            <div className="px-3 py-2 border-t border-[var(--border-light)] flex gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_QUESTIONS.slice(0, 3).map(q => (
                <button key={q} onClick={() => handleSend(q)}
                  className="flex-shrink-0 text-[11px] px-3 py-1 rounded-full bg-[var(--accent-purple-light)] text-[var(--accent-sparkle)] border border-[var(--border-light)] hover:brightness-110 transition-all whitespace-nowrap">
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="p-3 border-t border-[var(--border-light)] bg-[var(--bg-primary)]">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="relative flex items-center gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  placeholder="Ask about the platform..."
                  className="flex-1 bg-[var(--bg-secondary)] border border-[var(--border-light)] outline-none rounded-full px-4 py-2.5 text-[13px] text-[var(--text-primary)] placeholder-[var(--text-secondary)]"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim()}
                  className="p-2 rounded-full bg-[var(--accent-purple)] text-white disabled:opacity-30 hover:brightness-110 transition-all"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
