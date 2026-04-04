import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import type { Env } from '../types';
import { createDb } from '../lib/db';
import { earningsCalls, companies } from '../lib/schema';
import { getR2Json } from '../lib/r2';
import { trackToolCall } from '../lib/analytics';

export function registerGetInsights(server: McpServer, env: Env) {
  server.tool(
    'get_insights',
    'Get structured insights for an earnings call: speakers, chapters, key themes, financial metrics, sentiment, and highlights.',
    {
      ticker: z.string().describe('Ticker symbol (e.g., NVDA)'),
      quarter: z.string().describe('Quarter (Q1, Q2, Q3, Q4)'),
      year: z.number().describe('Year (e.g., 2025)'),
    },
    async ({ ticker, quarter, year }) => {
      trackToolCall('get_insights', { ticker, quarter, year });
      const db = createDb(env.DB);
      const q = quarter.toUpperCase();
      const sym = ticker.toUpperCase();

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
        return { content: [{ type: 'text' as const, text: `Insights not available for ${sym} ${q} ${year} (no job_id)` }] };
      }

      const insightsKey = `${companySlug}/${year}/${q}/${jobId}/insights.json`;
      const insights = await getR2Json<Record<string, unknown>>(env.R2, insightsKey);

      if (!insights) {
        return { content: [{ type: 'text' as const, text: `Insights file not found in R2: ${insightsKey}` }] };
      }

      const result = {
        symbol: sym,
        company_name: company?.name || sym,
        quarter: q,
        year,
        url: `https://earnings.video/earnings/${companySlug}/${q.toLowerCase()}-${year}`,
        ...insights,
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
