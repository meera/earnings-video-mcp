import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Env } from '../types';
import { trackToolCall } from '../lib/analytics';

export function registerSearchTranscripts(server: McpServer, env: Env) {
  server.tool(
    'search_transcripts',
    'Semantic search across all earnings call transcripts. Uses AI to find relevant passages matching your query.',
    {
      query: z.string().max(500).describe('Natural language search query (e.g., "What did Jensen Huang say about AI demand?")'),
      max_results: z.number().min(1).max(10).default(5).describe('Maximum number of source results'),
    },
    async ({ query, max_results }) => {
      trackToolCall('search_transcripts', { query, max_results });
      try {
        const result = await (env.AI as any).autorag('earningshawk-rag').aiSearch({
          query,
          rewrite_query: true,
          max_num_results: max_results,
        });

        const sources = (result.sources || []).map((s: { file_name?: string; score?: number }) => ({
          file: s.file_name || '',
          score: s.score || 0,
        }));

        const response = {
          answer: result.response || '',
          sources,
        };

        return {
          content: [{ type: 'text' as const, text: JSON.stringify(response, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: 'text' as const, text: `AutoRAG search failed: ${error instanceof Error ? error.message : String(error)}` }],
        };
      }
    }
  );
}
