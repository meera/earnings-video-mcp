import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Env } from '../types';
import { trackToolCall } from '../lib/analytics';

export function registerSearchCompanies(server: McpServer, env: Env) {
  server.tool(
    'search_companies',
    'Search companies by ticker symbol, name, or sector. Returns matching companies with metadata.',
    {
      query: z.string().describe('Ticker symbol, company name, or sector to search for'),
      limit: z.number().min(1).max(20).default(10).describe('Max results to return'),
    },
    async ({ query, limit }) => {
      trackToolCall('search_companies', { query, limit });
      const upper = query.toUpperCase();
      const results = await env.DB.prepare(`
        SELECT id, ticker, slug, name,
               json_extract(data, '$.sector') as sector,
               json_extract(data, '$.market_cap') as market_cap,
               json_extract(data, '$.industry') as industry,
               json_extract(data, '$.exchange') as exchange
        FROM companies
        WHERE UPPER(ticker) LIKE UPPER(?1) || '%'
           OR UPPER(json_extract(data, '$.sec_ticker')) = UPPER(?1)
           OR UPPER(name) LIKE '%' || UPPER(?1) || '%'
           OR json_extract(data, '$.sector') LIKE '%' || ?1 || '%'
        ORDER BY
          CASE WHEN UPPER(ticker) = UPPER(?1) THEN 0
               WHEN UPPER(json_extract(data, '$.sec_ticker')) = UPPER(?1) THEN 0
               WHEN UPPER(ticker) LIKE UPPER(?1) || '%' THEN 1
               ELSE 2 END,
          CAST(json_extract(data, '$.market_cap') AS INTEGER) DESC
        LIMIT ?2
      `).bind(query, limit).all();

      const companies = results.results.map((r: Record<string, unknown>) => ({
        ticker: r.ticker,
        name: r.name,
        slug: r.slug,
        sector: r.sector || null,
        industry: r.industry || null,
        exchange: r.exchange || null,
        market_cap: r.market_cap ? Number(r.market_cap) : null,
        url: `https://earnings.video/companies/${r.slug}`,
      }));

      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify(companies, null, 2),
        }],
      };
    }
  );
}
