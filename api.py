"""FastAPI app wrapping the research crew.

Research runs can take a minute or more (multiple LLM calls across 4 agents,
plus critique loops), so this exposes a start + poll pattern instead of a
single blocking request.

    uvicorn api:app --reload

    curl -X POST http://localhost:8000/research -d '{"query":"..."}' -H "Content-Type: application/json"
    curl http://localhost:8000/research/<job_id>
"""

import os
import threading
import uuid
from typing import Dict

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from main import run as run_crew

load_dotenv()

app = FastAPI(title="Multi-Agent Deep Research System API")

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# in-memory job store - swap for Redis/DB if you need this to survive restarts
JOBS: Dict[str, dict] = {}
MAX_CONCURRENT_JOBS = 3  # each job is several real LLM calls; cap so one client can't queue unbounded work


class ResearchRequest(BaseModel):
    query: str = Field(min_length=8, max_length=500, description="The research question to investigate.")


class JobStatus(BaseModel):
    job_id: str
    status: str  # "running" | "done" | "error"
    query: str
    report: str | None = None
    trace: list[dict] | None = None
    final_confidence: float | None = None
    error: str | None = None


def _execute(job_id: str, query: str):
    try:
        result = run_crew(query)
        JOBS[job_id].update(
            status="done",
            report=result["report"],
            trace=result["trace"],
            final_confidence=result["final_confidence"],
        )
    except Exception as e:
        JOBS[job_id].update(status="error", error=str(e))


@app.post("/research", response_model=JobStatus)
@limiter.limit("5/minute")
async def start_research(request: Request, req: ResearchRequest):
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=503, detail="OPENAI_API_KEY is not configured on the server.")

    running = sum(1 for j in JOBS.values() if j["status"] == "running")
    if running >= MAX_CONCURRENT_JOBS:
        raise HTTPException(status_code=429, detail="Too many research jobs running right now, try again shortly.")

    job_id = str(uuid.uuid4())
    JOBS[job_id] = {
        "job_id": job_id, "status": "running", "query": req.query,
        "report": None, "trace": None, "final_confidence": None, "error": None,
    }

    thread = threading.Thread(target=_execute, args=(job_id, req.query), daemon=True)
    thread.start()

    return JOBS[job_id]


@app.get("/research/{job_id}", response_model=JobStatus)
async def get_research(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="job not found")
    return job


@app.get("/health")
async def health():
    return {"status": "ok", "llm_configured": bool(os.getenv("OPENAI_API_KEY"))}


# Serves static/index.html at http://localhost:8000/
app.mount("/", StaticFiles(directory="static", html=True), name="static")
