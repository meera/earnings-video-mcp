import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import type { Env } from '../types';
import { createDb } from '../lib/db';
import { companies } from '../lib/schema';
import { trackToolCall } from '../lib/analytics';

export function registerGetCompany(server: McpServer, env: Env) {
  server.tool(
    'get_company',
    'Get full company profile by ticker symbol or slug, including metadata and content counts.',
    {
      ticker: z.string().optional().describe('Ticker symbol (e.g., NVDA)'),
      slug: z.string().optional().describe('Company slug (e.g., nvidia)'),
    },
    async ({ ticker, slug }) => {
      trackToolCall('get_company', { ticker, slug });
      if (!ticker && !slug) {
        return { content: [{ type: 'text' as const, text: 'Error: provide either ticker or slug' }] };
      }

      const db = createDb(env.DB);
      const condition = ticker
        ? eq(companies.ticker, ticker.toUpperCase())
        : eq(companies.slug, slug!);

      const [company] = await db.select().from(companies).where(condition).limit(1);

      if (!company) {
        return { content: [{ type: 'text' as const, text: `Company not found: ${ticker || slug}` }] };
      }

      const data = company.data || {};

      // Count earnings calls and SEC filings for this company
      const [callCount, filingCount] = await Promise.all([
        env.DB.prepare('SELECT COUNT(*) as count FROM earnings_calls WHERE symbol = ?').bind(company.ticker).first<{ count: number }>(),
        env.DB.prepare('SELECT COUNT(*) as count FROM sec_filings WHERE symbol = ?').bind(company.ticker).first<{ count: number }>(),
      ]);

      const result = {
        ticker: company.ticker,
        name: company.name,
        slug: company.slug,
        cik: company.cikStr,
        sector: data.sector || null,
        industry: data.industry || null,
        exchange: data.exchange || null,
        market_cap: data.market_cap || null,
        earnings_calls_count: callCount?.count || 0,
        sec_filings_count: filingCount?.count || 0,
        url: `https://earnings.video/companies/${company.slug}`,
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
