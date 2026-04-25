import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Adaptive Learning Assistant',
  description: 'An AI-powered learning companion that adapts to your pace and style.',
};

import HelpBot from '@/components/HelpBot';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main className="flex-1 flex flex-col h-screen max-h-screen overflow-hidden">
          {children}
        </main>
        <HelpBot />
      </body>
    </html>
  );
}
