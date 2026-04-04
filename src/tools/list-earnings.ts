import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq, and, desc } from 'drizzle-orm';
import type { Env } from '../types';
import { createDb } from '../lib/db';
import { earningsCalls, companies } from '../lib/schema';
import { trackToolCall } from '../lib/analytics';

export function registerListEarnings(server: McpServer, env: Env) {
  server.tool(
    'list_earnings_calls',
    'List available earnings calls with optional filters by ticker, year, and quarter.',
    {
      ticker: z.string().optional().describe('Filter by ticker symbol (e.g., NVDA)'),
      year: z.number().optional().describe('Filter by year (e.g., 2025)'),
      quarter: z.string().optional().describe('Filter by quarter (Q1, Q2, Q3, Q4)'),
      limit: z.number().min(1).max(50).default(20).describe('Max results'),
    },
    async ({ ticker, year, quarter, limit }) => {
      trackToolCall('list_earnings_calls', { ticker, year, quarter });
      const db = createDb(env.DB);

      const conditions = [];
      if (ticker) conditions.push(eq(earningsCalls.symbol, ticker.toUpperCase()));
      if (year) conditions.push(eq(earningsCalls.year, year));
      if (quarter) conditions.push(eq(earningsCalls.quarter, quarter.toUpperCase()));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const results = await db
        .select({
          symbol: earningsCalls.symbol,
          quarter: earningsCalls.quarter,
          year: earningsCalls.year,
          callDate: earningsCalls.callDate,
          companyName: companies.name,
          companySlug: companies.slug,
          transcripts: earningsCalls.transcripts,
          insights: earningsCalls.insights,
        })
        .from(earningsCalls)
        .leftJoin(companies, eq(earningsCalls.cikStr, companies.cikStr))
        .where(whereClause)
        .orderBy(desc(earningsCalls.year), desc(earningsCalls.quarter))
        .limit(limit);

      const calls = results.map(r => ({
        symbol: r.symbol,
        company_name: r.companyName || r.symbol,
        quarter: r.quarter,
        year: r.year,
        call_date: r.callDate || null,
        has_transcript: !!r.transcripts,
        has_insights: !!r.insights,
        url: `https://earnings.video/earnings/${r.companySlug || r.symbol.toLowerCase()}/${r.quarter.toLowerCase()}-${r.year}`,
      }));

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(calls, null, 2) }],
      };
    }
  );
}
