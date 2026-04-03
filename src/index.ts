import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import type { Env } from './types';

// Tool registrations
import { registerSearchCompanies } from './tools/search-companies';
import { registerGetCompany } from './tools/get-company';
import { registerListEarnings } from './tools/list-earnings';
import { registerGetTranscript } from './tools/get-transcript';
import { registerGetInsights } from './tools/get-insights';
import { registerSearchTranscripts } from './tools/search-transcripts';
import { registerGetSecFiling } from './tools/get-sec-filing';

export class EarningsVideoMCP extends McpAgent<Env> {
  server = new McpServer({
    name: 'earnings-video',
    version: '1.0.0',
  });

  async init() {
    registerSearchCompanies(this.server, this.env);
    registerGetCompany(this.server, this.env);
    registerListEarnings(this.server, this.env);
    registerGetTranscript(this.server, this.env);
    registerGetInsights(this.server, this.env);
    registerSearchTranscripts(this.server, this.env);
    registerGetSecFiling(this.server, this.env);
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);

    if (url.pathname === '/mcp' || url.pathname.startsWith('/mcp')) {
      return EarningsVideoMCP.serve('/mcp').fetch(request, env, ctx);
    }

    // Root: info page
    if (url.pathname === '/') {
      return new Response(
        JSON.stringify({
          name: 'earnings.video MCP Server',
          version: '1.0.0',
          description: 'Access earnings call transcripts, insights, company data, and SEC filings for 7,000+ public companies.',
          endpoint: '/mcp',
          connect: 'claude mcp add --transport http earnings-video https://mcp.earnings.video/mcp',
          tools: [
            { name: 'search_companies', description: 'Search companies by ticker, name, or sector' },
            { name: 'get_company', description: 'Get full company profile with metadata' },
            { name: 'list_earnings_calls', description: 'List available earnings calls' },
            { name: 'get_transcript', description: 'Get full speaker-identified transcript' },
            { name: 'get_insights', description: 'Get structured insights (speakers, chapters, metrics)' },
            { name: 'search_transcripts', description: 'Semantic search across all transcripts' },
            { name: 'get_sec_filing', description: 'Get SEC 10-K/10-Q filing data' },
          ],
        }, null, 2),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response('Not found', { status: 404 });
  },
};
