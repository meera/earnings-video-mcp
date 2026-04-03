/**
 * Drizzle schema — trimmed from web/src/lib/db/schema.ts
 * Only includes tables the MCP server needs: companies, earningsCalls, secFilings
 */
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

// ============================================
// COMPANIES
// ============================================

export const companies = sqliteTable('companies', {
  id: text('id').primaryKey(),
  ticker: text('ticker').notNull().unique(),
  cikStr: text('cik_str').notNull().unique(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  data: text('data', { mode: 'json' }).notNull().$type<CompanyData>(),
  metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>().default({}),
  createdAt: text('created_at'),
  updatedAt: text('updated_at'),
}, (table) => ({
  tickerIdx: index('idx_companies_ticker').on(table.ticker),
  slugIdx: index('idx_companies_slug').on(table.slug),
}));

export interface CompanyData {
  exchange?: string;
  market_cap?: number;
  sector?: string;
  industry?: string;
  ipo_year?: number;
  country?: string;
}

// ============================================
// EARNINGS CALLS
// ============================================

export const earningsCalls = sqliteTable('earnings_calls', {
  id: text('id').primaryKey(),
  cikStr: text('cik_str').notNull(),
  symbol: text('symbol').notNull(),
  quarter: text('quarter').notNull(),
  year: integer('year').notNull(),
  mediaUrl: text('media_url'),
  youtubeId: text('youtube_id'),
  metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>().default({}),
  transcripts: text('transcripts', { mode: 'json' }).$type<Record<string, unknown>>(),
  insights: text('insights', { mode: 'json' }).$type<Record<string, unknown>>(),
  attachments: text('attachments', { mode: 'json' }).$type<EarningsAttachment[]>(),
  isLatest: integer('is_latest', { mode: 'boolean' }).default(true),
  callDate: text('call_date'),
  createdAt: text('created_at'),
  updatedAt: text('updated_at'),
}, (table) => ({
  symbolIdx: index('idx_earnings_symbol').on(table.symbol),
  quarterYearIdx: index('idx_earnings_quarter_year').on(table.quarter, table.year),
}));

export interface EarningsAttachment {
  type: string;
  url: string;
  label: string;
  source_url?: string;
  captured_at?: string;
}

// ============================================
// SEC FILINGS
// ============================================

export const secFilings = sqliteTable('sec_filings', {
  id: text('id').primaryKey(),
  cikStr: text('cik_str').notNull(),
  symbol: text('symbol').notNull(),
  formType: text('form_type').notNull(),
  fiscalYear: text('fiscal_year').notNull(),
  fiscalQuarter: text('fiscal_quarter'),
  filingDate: text('filing_date').notNull(),
  accessionNumber: text('accession_number').notNull().unique(),
  secUrl: text('sec_url'),
  htmlUrl: text('html_url'),
  insights: text('insights', { mode: 'json' }).$type<SecFilingInsights>(),
  insightsStatus: text('insights_status').default('pending'),
  parsedSections: text('parsed_sections', { mode: 'json' }).$type<ParsedSections>(),
  createdAt: text('created_at'),
  updatedAt: text('updated_at'),
}, (table) => ({
  symbolIdx: index('idx_sec_filings_symbol').on(table.symbol),
  formTypeIdx: index('idx_sec_filings_form_type').on(table.formType),
  fiscalYearIdx: index('idx_sec_filings_fiscal_year').on(table.fiscalYear),
}));

export interface SecFilingInsights {
  summary: string;
  financialMetrics: Array<{
    metric: string;
    value: string;
    priorPeriodValue?: string;
    change?: string;
  }>;
  entities: {
    executives: Array<{ name: string; title: string; context?: string }>;
    subsidiaries: Array<{ name: string; description?: string }>;
    competitors: Array<{ name: string; context?: string }>;
    products: Array<{ name: string; category?: string }>;
    geographies: Array<{ region: string; revenue?: string; percentOfTotal?: string }>;
  };
  riskFactors: Array<{
    title: string;
    category: string;
    severity: string;
    description: string;
  }>;
  segments: Array<{
    name: string;
    revenue?: string;
    operatingIncome?: string;
    growth?: string;
  }>;
  extractedAt: string;
  modelUsed: string;
}

export interface ParsedSections {
  business?: string;
  riskFactors?: string;
  mda?: string;
  financialStatements?: string;
}

// ============================================
// TYPE EXPORTS
// ============================================

export type Company = typeof companies.$inferSelect;
export type EarningsCall = typeof earningsCalls.$inferSelect;
export type SecFiling = typeof secFilings.$inferSelect;
