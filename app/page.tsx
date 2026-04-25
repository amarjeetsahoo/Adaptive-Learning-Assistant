'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { motion } from 'framer-motion';

export default function Home() {
  const router = useRouter();
  const profile = useStore(s => s.profile);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    // Only redirect if onboarding is already done
    if (profile?.onboardingComplete) router.push('/dashboard');
  }, [mounted, profile, router]);

  // Wait for hydration before rendering anything
  if (!mounted) return null;

  // If onboarding is complete, don't flash the home page
  if (profile?.onboardingComplete) return null;

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#0d0d12] text-[#d4d4e8] px-4" style={{ fontFamily: 'Inter, sans-serif' }}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full text-center"
      >
        <div className="w-10 h-10 rounded-xl bg-[#1c1c2a] border border-[rgba(124,92,191,0.3)] flex items-center justify-center mx-auto mb-8">
          <div className="w-3 h-3 rounded-full bg-[#7c5cbf]" />
        </div>
        <h1 className="text-2xl font-semibold mb-3 text-[#d4d4e8]">Adaptive Learn</h1>
        <p className="text-sm text-[#6b6b82] leading-relaxed mb-10">
          An AI tutor that personalizes to your pace,<br />learning style, and comprehension in real-time.
        </p>
        <button
          onClick={() => router.push('/onboarding')}
          className="px-8 py-2.5 bg-[#1c1c2a] border border-[rgba(124,92,191,0.4)] text-[#9d7de0] rounded-xl text-sm font-medium hover:bg-[#23232f] hover:border-[rgba(124,92,191,0.7)] transition-all"
        >
          Get started
        </button>
        <p className="text-[10px] text-[#3d3d52] mt-8">No account needed · Fully personalized · Free</p>
      </motion.div>
    </div>
  );
}
