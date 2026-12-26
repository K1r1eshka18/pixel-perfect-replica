import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/gemini-analyze')({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { geminiAnalyze } = await import('@/lib/gemini-analyze.server');
        return geminiAnalyze(request);
      },
      POST: async ({ request }) => {
        const { geminiAnalyze } = await import('@/lib/gemini-analyze.server');
        return geminiAnalyze(request);
      },
    },
  },
});