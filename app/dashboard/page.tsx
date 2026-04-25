'use client';

import { useStore } from '@/store/useStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';

/* ─── Level system ─── */
const LEVELS = [
  { level: 1, name: 'Novice',      min: 0,    max: 100  },
  { level: 2, name: 'Apprentice',  min: 100,  max: 300  },
  { level: 3, name: 'Scholar',     min: 300,  max: 600  },
  { level: 4, name: 'Expert',      min: 600,  max: 1000 },
  { level: 5, name: 'Master',      min: 1000, max: Infinity },
];
function getLevelInfo(xp: number) {
  return LEVELS.find(l => xp >= l.min && xp < l.max) || LEVELS[0];
}

/* ─── Badge registry ─── */
const BADGE_INFO: Record<string, { icon: string; label: string; desc: string }> = {
  first_session: { icon: '🎯', label: 'First Steps',      desc: 'Completed onboarding' },
  streak_3:      { icon: '🔥', label: '3-Day Streak',     desc: '3 consecutive days' },
  streak_7:      { icon: '⚡', label: 'Week Warrior',     desc: '7 consecutive days' },
  mastered_5:    { icon: '🧠', label: 'Concept Master',   desc: 'Mastered 5 concepts' },
  xp_100:        { icon: '📚', label: 'Rising Scholar',   desc: 'Earned 100 XP' },
  xp_500:        { icon: '🔭', label: 'Knowledge Seeker', desc: 'Earned 500 XP' },
};

/* ─── Tiny bar chart component ─── */
function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="w-full h-1 rounded-full bg-[rgba(255,255,255,0.04)] overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

/* ─── Status dot ─── */
function StatusDot({ status }: { status: string }) {
  const color = status === 'mastered' ? '#34d399' : status === 'learning' ? '#fb923c' : status === 'introduced' ? '#60a5fa' : '#3d3d52';
  return <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />;
}

export default function DashboardPage() {
  const router = useRouter();
  const profile = useStore(s => s.profile);
  const knowledgeGraph = useStore(s => s.knowledgeGraph);
  const sessionLogs = useStore(s => s.sessionLogs);
  const messages = useStore(s => s.messages);
  const checkAndUpdateStreak = useStore(s => s.checkAndUpdateStreak);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      if (!profile?.onboardingComplete) router.push('/onboarding');
      else checkAndUpdateStreak();
    }
  }, [profile, router, mounted, checkAndUpdateStreak]);

  /* ─── Derived data ─── */
  const concepts = useMemo(() => Object.values(knowledgeGraph), [knowledgeGraph]);
  const masteredCount = concepts.filter(c => c.status === 'mastered').length;
  const learningCount = concepts.filter(c => c.status === 'learning').length;
  const introducedCount = concepts.filter(c => c.status === 'introduced').length;
  const unknownCount = concepts.filter(c => c.status === 'unknown').length;
  const totalConcepts = concepts.length;

  const reviewQueue = useMemo(() =>
    concepts
      .filter(c => c.masteryScore < 80)
      .sort((a, b) => a.masteryScore - b.masteryScore),
    [concepts]
  );

  const xp = profile?.totalXP || 0;
  const levelInfo = getLevelInfo(xp);
  const xpInLevel = xp - levelInfo.min;
  const xpNeeded = levelInfo.max === Infinity ? 1 : levelInfo.max - levelInfo.min;
  const xpPct = levelInfo.max === Infinity ? 100 : (xpInLevel / xpNeeded) * 100;

  const avgMastery = totalConcepts > 0
    ? Math.round(concepts.reduce((a, c) => a + c.masteryScore, 0) / totalConcepts)
    : 0;

  const totalMessages = messages.length;
  const userMessages = messages.filter(m => m.role === 'user').length;
  const aiMessages = messages.filter(m => m.role === 'assistant').length;

  const totalSessionTime = sessionLogs.reduce((a, s) => a + (s.duration || 0), 0);
  const formattedTime = totalSessionTime >= 3600
    ? `${Math.floor(totalSessionTime / 3600)}h ${Math.floor((totalSessionTime % 3600) / 60)}m`
    : totalSessionTime >= 60
      ? `${Math.floor(totalSessionTime / 60)}m`
      : `${totalSessionTime}s`;

  const earnedBadges = profile?.badges || [];
  const earnedCount = earnedBadges.length;
  const totalBadges = Object.keys(BADGE_INFO).length;

  // Learning style label
  const styleLabel = profile?.learningStyle === 'example-driven' ? 'Example-driven'
    : profile?.learningStyle === 'story-driven' ? 'Story-driven'
    : profile?.learningStyle === 'abstract' ? 'Abstract'
    : profile?.learningStyle === 'visual' ? 'Visual' : '—';

  const paceLabel = profile?.pace === 'quick' ? 'Quick' : profile?.pace === 'deep' ? 'Deep dive' : 'Balanced';

  if (!mounted || !profile) return null;

  return (
    <div className="min-h-screen bg-[#0d0d12] text-[#d4d4e8]" style={{ fontFamily: 'Inter, sans-serif' }}>

      {/* ─── Top bar ─── */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-6 h-[52px] bg-[#0d0d12] border-b border-[rgba(255,255,255,0.05)]">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-[#3d3d52] hover:text-[#6b6b82] transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <h1 className="text-sm font-medium text-[#d4d4e8]">Dashboard</h1>
        </div>
        <button
          onClick={() => router.push('/chat')}
          className="px-4 py-1.5 text-xs font-medium text-[#9d7de0] bg-[#1c1c2a] border border-[rgba(124,92,191,0.3)] rounded-lg hover:border-[rgba(124,92,191,0.6)] transition-all"
        >
          Continue Learning →
        </button>
      </header>

      <div className="max-w-5xl mx-auto px-5 py-8">

        {/* ─── Row 1: Profile + XP + Streak ─── */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-6">

          {/* Profile + Level */}
          <div className="md:col-span-7 bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#1c1c2a] border border-[rgba(124,92,191,0.3)] text-[#9d7de0] flex items-center justify-center text-sm font-semibold">
                  {profile.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#d4d4e8]">{profile.name}</p>
                  <p className="text-[11px] text-[#3d3d52]">Learning {profile.goals}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-lg font-semibold text-[#d4d4e8]">{xp}</span>
                <span className="text-xs text-[#3d3d52] ml-1">xp</span>
              </div>
            </div>

            {/* Level progress */}
            <div className="mb-3">
              <div className="flex justify-between text-[10px] text-[#3d3d52] mb-1.5">
                <span>Level {levelInfo.level} · {levelInfo.name}</span>
                <span>{levelInfo.max === Infinity ? 'Max level' : `${xpInLevel}/${xpNeeded} to Level ${levelInfo.level + 1}`}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[rgba(255,255,255,0.04)] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPct}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#7c5cbf]"
                />
              </div>
            </div>

            {/* Inline profile meta */}
            <div className="flex gap-4 text-[10px] text-[#3d3d52]">
              <span>Style: <span className="text-[#6b6b82]">{styleLabel}</span></span>
              <span>Pace: <span className="text-[#6b6b82]">{paceLabel}</span></span>
              <span>Sessions: <span className="text-[#6b6b82]">{profile.sessionsCompleted || 0}</span></span>
            </div>
          </div>

          {/* Streak + Quick Stats */}
          <div className="md:col-span-5 grid grid-cols-2 gap-4">
            {/* Streak */}
            <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] p-4 flex flex-col items-center justify-center text-center">
              <span className="text-2xl mb-1">🔥</span>
              <span className="text-xl font-semibold text-[#d4d4e8]">{profile.streakDays || 0}</span>
              <span className="text-[10px] text-[#3d3d52] mt-0.5">Day Streak</span>
            </div>
            {/* Avg Mastery */}
            <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] p-4 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-semibold text-[#d4d4e8]">{avgMastery}%</span>
              <span className="text-[10px] text-[#3d3d52] mt-0.5">Avg Mastery</span>
              <MiniBar value={avgMastery} max={100} color="#7c5cbf" />
            </div>
          </div>
        </div>

        {/* ─── Row 2: Stat Cards ─── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {[
            { label: 'Concepts',    value: totalConcepts, sub: `${masteredCount} mastered` },
            { label: 'In Progress', value: learningCount, sub: `${introducedCount} introduced` },
            { label: 'Messages',    value: totalMessages, sub: `${userMessages} yours` },
            { label: 'Badges',      value: `${earnedCount}/${totalBadges}`, sub: 'earned' },
            { label: 'Study Time',  value: formattedTime, sub: `${sessionLogs.length} sessions` },
          ].map(s => (
            <div key={s.label} className="bg-[#13131a] rounded-xl border border-[rgba(255,255,255,0.06)] px-4 py-3">
              <div className="text-base font-semibold text-[#d4d4e8]">{s.value}</div>
              <div className="text-[10px] text-[#3d3d52] uppercase tracking-wider mt-0.5">{s.label}</div>
              <div className="text-[10px] text-[#6b6b82] mt-1">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* ─── Row 3: Two columns ─── */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-6">

          {/* Concept Mastery Breakdown */}
          <div className="md:col-span-8 bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[rgba(255,255,255,0.05)] flex items-center justify-between">
              <h2 className="text-xs font-medium text-[#6b6b82] uppercase tracking-wider">Concept Progress</h2>
              <span className="text-[10px] text-[#3d3d52]">{reviewQueue.length} need review</span>
            </div>

            {concepts.length === 0 ? (
              <div className="px-5 py-10 text-center text-[11px] text-[#3d3d52]">
                Start a learning session to track concepts here
              </div>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.04)]">
                {concepts.map(concept => (
                  <div key={concept.id} className="px-5 py-3 flex items-center gap-3 hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                    <StatusDot status={concept.status} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[13px] font-medium text-[#d4d4e8] capitalize truncate">
                          {concept.name || concept.id.replace(/-/g, ' ')}
                        </span>
                        <span className="text-[10px] text-[#3d3d52] ml-2 flex-shrink-0">{concept.masteryScore}%</span>
                      </div>
                      <MiniBar value={concept.masteryScore} max={100} color={
                        concept.status === 'mastered' ? '#34d399' :
                        concept.status === 'learning' ? '#fb923c' : '#60a5fa'
                      } />
                      <div className="flex gap-3 mt-1.5 text-[10px] text-[#3d3d52]">
                        <span>{concept.exposureCount} exposure{concept.exposureCount !== 1 ? 's' : ''}</span>
                        <span className="capitalize">{concept.status}</span>
                        {concept.lastStudied && (
                          <span>Last: {new Date(concept.lastStudied).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => router.push('/chat')}
                      className="flex-shrink-0 text-[10px] text-[#6b6b82] hover:text-[#9d7de0] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(124,92,191,0.3)] rounded-md px-2.5 py-1 transition-all"
                    >
                      Study
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right sidebar: Badges + Profile details */}
          <div className="md:col-span-4 flex flex-col gap-4">

            {/* Badges */}
            <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
                <h2 className="text-xs font-medium text-[#6b6b82] uppercase tracking-wider">Badges</h2>
              </div>
              <div className="grid grid-cols-3 gap-2 p-3">
                {Object.entries(BADGE_INFO).map(([id, badge]) => {
                  const earned = earnedBadges.includes(id);
                  return (
                    <div
                      key={id}
                      className={`rounded-xl p-2.5 flex flex-col items-center text-center transition-all ${
                        earned
                          ? 'bg-[rgba(124,92,191,0.1)] border border-[rgba(124,92,191,0.25)]'
                          : 'bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.04)] opacity-35'
                      }`}
                      title={badge.desc}
                    >
                      <span className="text-lg mb-0.5">{badge.icon}</span>
                      <span className="text-[9px] font-medium text-[#d4d4e8] leading-tight">{badge.label}</span>
                      {earned && <span className="text-[8px] text-[#7c5cbf] mt-0.5">✓</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Learning Profile */}
            <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
                <h2 className="text-xs font-medium text-[#6b6b82] uppercase tracking-wider">Your Profile</h2>
              </div>
              <div className="px-4 py-3 flex flex-col gap-2.5">
                {[
                  { label: 'Topic',          value: profile.goals },
                  { label: 'Background',     value: profile.background || '—' },
                  { label: 'Learning Style', value: styleLabel },
                  { label: 'Pace',           value: paceLabel },
                  { label: 'Member Since',   value: profile.lastActiveDate || '—' },
                ].map(row => (
                  <div key={row.label} className="flex justify-between text-[11px]">
                    <span className="text-[#3d3d52]">{row.label}</span>
                    <span className="text-[#6b6b82] text-right truncate max-w-[55%]">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mastery Distribution */}
            <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">
                <h2 className="text-xs font-medium text-[#6b6b82] uppercase tracking-wider">Distribution</h2>
              </div>
              <div className="px-4 py-3 flex flex-col gap-2">
                {[
                  { label: 'Mastered',    count: masteredCount,   color: '#34d399' },
                  { label: 'Learning',    count: learningCount,   color: '#fb923c' },
                  { label: 'Introduced',  count: introducedCount, color: '#60a5fa' },
                  { label: 'Not started', count: unknownCount,    color: '#3d3d52' },
                ].map(row => (
                  <div key={row.label} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: row.color }} />
                    <span className="text-[11px] text-[#6b6b82] flex-1">{row.label}</span>
                    <span className="text-[11px] font-medium text-[#d4d4e8]">{row.count}</span>
                    <div className="w-16">
                      <MiniBar value={row.count} max={Math.max(totalConcepts, 1)} color={row.color} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Row 4: Session history ─── */}
        {sessionLogs.length > 0 && (
          <div className="bg-[#13131a] rounded-2xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[rgba(255,255,255,0.05)]">
              <h2 className="text-xs font-medium text-[#6b6b82] uppercase tracking-wider">Recent Sessions</h2>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.04)]">
              {sessionLogs.slice(-5).reverse().map(session => (
                <div key={session.id} className="px-5 py-3 flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-1 rounded-full bg-[#7c5cbf]" />
                    <span className="text-[#6b6b82]">
                      {new Date(session.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] text-[#3d3d52]">
                    <span>{session.messagesCount} msgs</span>
                    <span>+{session.xpEarned} xp</span>
                    <span>{session.conceptsStudied?.length || 0} concepts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
