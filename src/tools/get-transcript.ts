import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import type { Env } from '../types';
import { createDb } from '../lib/db';
import { earningsCalls, companies } from '../lib/schema';
import { parseR2Url, getR2Json, getR2Object } from '../lib/r2';
import { trackToolCall } from '../lib/analytics';

interface Paragraph {
  speaker: string;
  start: number;
  text: string;
}

interface TranscriptData {
  language: string;
  paragraphs: Paragraph[];
}

interface InsightsData {
  speakers?: Array<{ speaker_id: string; speaker_name: string; role?: string }>;
  chapters?: Array<{ title: string; timestamp: number }>;
}

export function registerGetTranscript(server: McpServer, env: Env) {
  server.tool(
    'get_transcript',
    'Get the full speaker-identified transcript for an earnings call. Returns paragraphs with speaker names and timestamps.',
    {
      ticker: z.string().describe('Ticker symbol (e.g., NVDA)'),
      quarter: z.string().describe('Quarter (Q1, Q2, Q3, Q4)'),
      year: z.number().describe('Year (e.g., 2025)'),
      format: z.enum(['paragraphs', 'markdown']).default('paragraphs')
        .describe(`Output format: 'paragraphs' for structured JSON with speaker names, 'markdown' for readable text`),
    },
    async ({ ticker, quarter, year, format }) => {
      trackToolCall('get_transcript', { ticker, quarter, year, format });
      const db = createDb(env.DB);
      const q = quarter.toUpperCase();
      const sym = ticker.toUpperCase();

      // Query earnings call with company join
      const results = await db
        .select({ call: earningsCalls, company: companies })
        .from(earningsCalls)
        .leftJoin(companies, eq(earningsCalls.cikStr, companies.cikStr))
        .where(and(
          eq(earningsCalls.symbol, sym),
          eq(earningsCalls.quarter, q),
          eq(earningsCalls.year, year),
        ))
        .limit(1);

      if (!results.length || !results[0].call) {
        return { content: [{ type: 'text' as const, text: `No earnings call found for ${sym} ${q} ${year}` }] };
      }

      const { call, company } = results[0];
      const meta = call.metadata as { job_id?: string } | null;
      const jobId = meta?.job_id;
      const companySlug = company?.slug || sym.toLowerCase();

      if (!jobId) {
        return { content: [{ type: 'text' as const, text: `Transcript not available for ${sym} ${q} ${year} (no job_id)` }] };
      }

      // For markdown format, try to fetch readable-transcript.md
      if (format === 'markdown') {
        const mdKey = `${companySlug}/${year}/${q}/${jobId}/transcripts/readable-transcript.md`;
        const mdObject = await getR2Object(env.R2, mdKey);
        if (mdObject) {
          const mdText = await mdObject.text();
          return { content: [{ type: 'text' as const, text: mdText }] };
        }
        // Fall through to paragraphs format if markdown not available
      }

      // Fetch insights (for speaker names) and transcript paragraphs in parallel
      const insightsKey = `${companySlug}/${year}/${q}/${jobId}/insights.json`;
      const transcripts = call.transcripts as { paragraphs_url?: string } | null;
      const paragraphsParsed = transcripts?.paragraphs_url ? parseR2Url(transcripts.paragraphs_url) : null;

      if (!paragraphsParsed) {
        return { content: [{ type: 'text' as const, text: `No transcript paragraphs URL for ${sym} ${q} ${year}` }] };
      }

      const [insightsData, transcriptData] = await Promise.all([
        getR2Json<InsightsData>(env.R2, insightsKey),
        getR2Json<TranscriptData>(env.R2, paragraphsParsed.key),
      ]);

      if (!transcriptData?.paragraphs?.length) {
        return { content: [{ type: 'text' as const, text: `Transcript is empty for ${sym} ${q} ${year}` }] };
      }

      // Build speaker map from insights
      const speakerMap = new Map<string, { name: string; role: string | null }>();
      for (const s of insightsData?.speakers ?? []) {
        speakerMap.set(s.speaker_id, { name: s.speaker_name, role: s.role || null });
      }

      // Resolve speaker names in paragraphs
      const paragraphs = transcriptData.paragraphs.map(p => {
        const info = speakerMap.get(p.speaker);
        return {
          speaker: info?.name || p.speaker.replace('SPEAKER_', 'Speaker '),
          role: info?.role || null,
          start: p.start,
          text: p.text,
        };
      });

      const result = {
        symbol: sym,
        company_name: company?.name || sym,
        quarter: q,
        year,
        paragraph_count: paragraphs.length,
        speakers: Array.from(speakerMap.entries()).map(([id, info]) => ({
          id,
          name: info.name,
          role: info.role,
        })),
        paragraphs,
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
