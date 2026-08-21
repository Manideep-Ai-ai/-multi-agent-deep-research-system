# Multi-Agent Deep Research System

An AI multi-agent system that automates web research end to end. Four CrewAI agents (search, retrieval, critique, writer) run a real critique loop: if the critique agent's confidence score is below threshold, the run repeats with the critique's own gap list fed back in as a search hint, up to a configurable retry limit, before the writer synthesizes a cited report.

Built with **CrewAI** (agent orchestration) and **ChromaDB** with a local sentence-transformers model (internal document retrieval) — no LangChain tool-calling layer, `crewai_tools`' built-in `SerperDevTool`/`ScrapeWebsiteTool` and a custom `DocumentSearchTool` handle that directly.

## How it works

```
user query → search agent → retrieval agent (web + internal corpus) → critique agent
    → confidence < threshold? → retry with gap list as a hint (up to MAX_CRITIQUE_LOOPS)
    → confidence ≥ threshold → writer agent → cited report
```

1. **Search agent** finds relevant sources on the open web.
2. **Retrieval agent** checks the internal document corpus (`corpus/`, indexed locally via ChromaDB) first, then cross-references that against the web sources — corroboration and conflicts both get flagged.
3. **Critique agent** returns a structured confidence score (0-1), a gap list, and any conflicting claims — via CrewAI's Pydantic-typed task output, not free-text parsing.
4. If confidence is below `CONFIDENCE_THRESHOLD`, the loop re-runs search + retrieval with the gap list as a search hint, up to `MAX_CRITIQUE_LOOPS` times.
5. **Writer agent** synthesizes the best pass into a Markdown report with inline citations, once confidence clears the threshold (or the loop limit is hit).

## Key features

- Real internal-document retrieval (ChromaDB + local embeddings, no API key needed for retrieval itself) cross-referenced against live web search
- A genuinely iterative critique loop — confidence score and gap list are structured Pydantic output, not parsed from prose, and actually drive a retry
- Rate-limited API (`slowapi`), query length validation, and a concurrent-job cap since each run is several real LLM calls

## Tech stack

`CrewAI` · `OpenAI API` · `ChromaDB` · `sentence-transformers` · `FastAPI` · `Python`

## Getting started

```bash
git clone https://github.com/Manideep-Ai-ai/multi-agent-deep-research-system.git
cd multi-agent-deep-research-system
pip install -r requirements.txt
cp .env.example .env   # add your OPENAI_API_KEY and search API keys

# index the internal document corpus (corpus/*.md) - one-time, re-run after adding documents
python -m rag.store ingest

python main.py --query "your research question here"
```

## Configuration

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | LLM backend for all agents |
| `SERPER_API_KEY` | Web search provider key ([serper.dev](https://serper.dev)) |
| `CONFIDENCE_THRESHOLD` | Minimum critique-agent confidence before the writer commits (default `0.9`) |
| `MAX_CRITIQUE_LOOPS` | Max retry passes if confidence stays below threshold (default `3`) |

## Roadmap

- [ ] Swap-in support for additional LLM backends (Anthropic, local models)
- [ ] Stream agent progress (search/retrieval/critique steps) to the frontend live over SSE, instead of only polling for the final result
- [ ] Export reports directly to Markdown / PDF

## License

MIT
