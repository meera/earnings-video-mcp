# earnings.video MCP Server

Access earnings call transcripts, structured insights, and company data for 7,000+ public companies via the Model Context Protocol.

**Live endpoint:** `https://mcp.earnings.video/mcp`

## Connect

### Claude Code

```bash
claude mcp add --transport http earnings-video https://mcp.earnings.video/mcp
```

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "earnings-video": {
      "type": "http",
      "url": "https://mcp.earnings.video/mcp"
    }
  }
}
```

### Cursor

Add to your `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "earnings-video": {
      "type": "http",
      "url": "https://mcp.earnings.video/mcp"
    }
  }
}
```

## Available Tools

| Tool | Description | Key Parameters |
|------|-------------|----------------|
| `search_companies` | Search companies by ticker, name, or sector | `query`, `limit` |
| `get_company` | Get full company profile with metadata and content counts | `ticker` or `slug` |
| `list_earnings_calls` | List available earnings calls with filters | `ticker`, `year`, `quarter`, `limit` |
| `get_transcript` | Get full speaker-identified transcript with timestamps | `ticker`, `quarter`, `year`, `format` |
| `get_insights` | Get structured insights: speakers, chapters, metrics, sentiment | `ticker`, `quarter`, `year` |
| `search_transcripts` | Semantic search across all earnings call transcripts | `query`, `max_results` |
| `get_sec_filing` | Get SEC 10-K/10-Q filing with parsed sections and insights | `ticker`, `form_type`, `fiscal_year` |

## Examples

### Search for a company

**Prompt:** "Search for semiconductor companies"

Tool call: `search_companies({ query: "semiconductors", limit: 3 })`

```json
[
  {
    "ticker": "NVDA",
    "name": "NVIDIA CORP",
    "slug": "nvidia",
    "sector": "Technology",
    "industry": "Semiconductors",
    "exchange": "NASDAQ",
    "market_cap": 3400000000000,
    "url": "https://earnings.video/companies/nvidia"
  },
  {
    "ticker": "AVGO",
    "name": "BROADCOM INC",
    "slug": "broadcom",
    "sector": "Technology",
    "industry": "Semiconductors",
    "exchange": "NASDAQ",
    "market_cap": 1070000000000,
    "url": "https://earnings.video/companies/broadcom"
  }
]
```

### Get an earnings call transcript

**Prompt:** "Get the NVIDIA Q1 2026 earnings call transcript"

Tool call: `get_transcript({ ticker: "NVDA", quarter: "Q1", year: 2026, format: "paragraphs" })`

```json
{
  "symbol": "NVDA",
  "company_name": "NVIDIA CORP",
  "quarter": "Q1",
  "year": 2026,
  "paragraph_count": 142,
  "speakers": [
    { "id": "SPEAKER_001", "name": "Jensen Huang", "role": "CEO" },
    { "id": "SPEAKER_002", "name": "Colette Kress", "role": "CFO" }
  ],
  "paragraphs": [
    {
      "speaker": "Jensen Huang",
      "role": "CEO",
      "start": 12.4,
      "text": "Thank you and good afternoon everyone..."
    }
  ]
}
```

### Search across transcripts

**Prompt:** "What did CEOs say about AI infrastructure spending?"

Tool call: `search_transcripts({ query: "AI infrastructure capital expenditure spending", max_results: 5 })`

```json
{
  "answer": "Multiple CEOs discussed significant increases in AI infrastructure spending...",
  "sources": [
    { "file": "nvidia/2026/Q1/.../transcript.paragraphs.json", "score": 0.94 },
    { "file": "broadcom/2025/Q4/.../transcript.paragraphs.json", "score": 0.87 }
  ]
}
```

### Get SEC filing insights

**Prompt:** "Get Gap's latest 10-K filing"

Tool call: `get_sec_filing({ ticker: "GAP", form_type: "10-K" })`

```json
{
  "symbol": "GAP",
  "form_type": "10-K",
  "fiscal_year": "2024",
  "filing_date": "2025-03-20",
  "accession_number": "0000060714-25-000009",
  "sec_url": "https://www.sec.gov/Archives/edgar/data/...",
  "insights_status": "completed",
  "insights": {
    "summary": "Gap Inc. reported annual revenue of...",
    "financialMetrics": [
      { "metric": "Revenue", "value": "$15.1B", "change": "+1.3%" }
    ],
    "segments": [
      { "name": "Old Navy", "revenue": "$8.2B" },
      { "name": "Gap", "revenue": "$3.1B" }
    ],
    "riskFactors": [
      { "title": "Consumer Spending", "severity": "high", "category": "Market" }
    ]
  }
}
```

### List earnings calls for a company

**Prompt:** "What earnings calls are available for Broadcom?"

Tool call: `list_earnings_calls({ ticker: "AVGO", limit: 5 })`

```json
[
  {
    "symbol": "AVGO",
    "company_name": "BROADCOM INC",
    "quarter": "Q1",
    "year": 2026,
    "call_date": "2026-03-06",
    "has_transcript": true,
    "has_insights": true,
    "url": "https://earnings.video/earnings/broadcom/q1-2026"
  }
]
```

## Data Coverage

- **7,000+ companies** from SEC EDGAR (all US-listed public companies)
- **97 earnings calls** with full transcripts and structured insights
- **SEC filings** (10-K and 10-Q) with AI-extracted insights
- **Speaker diarization** — know who said what (CEO, CFO, analysts)
- **Word-level timestamps** on all transcript paragraphs
- **Semantic search** powered by Cloudflare AutoRAG

Data is updated as new earnings calls are processed. Coverage is expanding every quarter.

## Links

- **Website:** [earnings.video](https://earnings.video)
- **Earnings calendar:** [earnings.video/earnings](https://earnings.video/earnings)
- **Company directory:** [earnings.video/companies](https://earnings.video/companies)
