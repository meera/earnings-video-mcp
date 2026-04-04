import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq, and, desc } from 'drizzle-orm';
import type { Env } from '../types';
import { createDb } from '../lib/db';
import { secFilings } from '../lib/schema';
import { trackToolCall } from '../lib/analytics';

export function registerGetSecFiling(server: McpServer, env: Env) {
  server.tool(
    'get_sec_filing',
    'Get SEC filing (10-K or 10-Q) parsed sections and structured insights for a company.',
    {
      ticker: z.string().describe('Ticker symbol (e.g., NVDA)'),
      form_type: z.enum(['10-K', '10-Q']).default('10-K').describe('Filing type'),
      fiscal_year: z.string().optional().describe('Fiscal year (e.g., "2024"). Defaults to most recent.'),
      fiscal_quarter: z.string().optional().describe('Fiscal quarter (Q1-Q4). Required for 10-Q.'),
    },
    async ({ ticker, form_type, fiscal_year, fiscal_quarter }) => {
      trackToolCall('get_sec_filing', { ticker, form_type, fiscal_year, fiscal_quarter });
      const db = createDb(env.DB);
      const sym = ticker.toUpperCase();

      const conditions = [
        eq(secFilings.symbol, sym),
        eq(secFilings.formType, form_type),
      ];
      if (fiscal_year) conditions.push(eq(secFilings.fiscalYear, fiscal_year));
      if (fiscal_quarter) conditions.push(eq(secFilings.fiscalQuarter, fiscal_quarter.toUpperCase()));

      const [filing] = await db
        .select()
        .from(secFilings)
        .where(and(...conditions))
        .orderBy(desc(secFilings.fiscalYear), desc(secFilings.fiscalQuarter))
        .limit(1);

      if (!filing) {
        return { content: [{ type: 'text' as const, text: `No ${form_type} filing found for ${sym}${fiscal_year ? ` FY${fiscal_year}` : ''}${fiscal_quarter ? ` ${fiscal_quarter}` : ''}` }] };
      }

      const result = {
        symbol: filing.symbol,
        form_type: filing.formType,
        fiscal_year: filing.fiscalYear,
        fiscal_quarter: filing.fiscalQuarter,
        filing_date: filing.filingDate,
        accession_number: filing.accessionNumber,
        sec_url: filing.secUrl,
        insights_status: filing.insightsStatus,
        insights: filing.insights || null,
        parsed_sections: filing.parsedSections || null,
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
