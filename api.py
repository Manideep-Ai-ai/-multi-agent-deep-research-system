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
from agents.agents import build_llm, missing_llm_key
from agents.providers import validate_key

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
    api_key: str | None = Field(default=None, description="Visitor's own key, session-only, never persisted.")
    model: str | None = Field(default=None, description="Model id returned by /settings/validate-key.")


class ValidateKeyRequest(BaseModel):
    api_key: str = Field(min_length=8, max_length=200)
    provider: str | None = Field(default=None, description="Manual override when auto-detection fails.")


class JobStatus(BaseModel):
    job_id: str
    status: str  # "running" | "done" | "error"
    query: str
    report: str | None = None
    trace: list[dict] | None = None
    final_confidence: float | None = None
    error: str | None = None
    requested_model: str | None = None
    model_used: str | None = None


def _execute(job_id: str, query: str, llm=None):
    try:
        result = run_crew(query, llm=llm)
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
    llm = None
    if req.api_key:
        # The model string already encodes the provider the visitor picked at
        # validation time (e.g. "gemini/gemini-2.0-flash") - trust that over
        # re-guessing from the key's format, which isn't a fixed spec.
        provider = req.model.split("/", 1)[0] if req.model and "/" in req.model else ("openai" if req.model else None)
        result = validate_key(req.api_key, provider=provider)
        if not result["valid"]:
            raise HTTPException(status_code=400, detail=result["error"] or "Invalid API key.")
        # Trust the client's cached model choice only if the provider still
        # actually serves it right now - a browser session can outlive a
        # provider deprecating that exact model (this is what broke Gemini
        # runs: the cached model string was a dated version Google cut off).
        model = req.model if req.model in result["models"] else result["default_model"]
        llm = build_llm(model=model, api_key=req.api_key)
    else:
        missing = missing_llm_key()
        if missing:
            raise HTTPException(status_code=503, detail=f"{missing} is not configured on the server.")
        model = None

    running = sum(1 for j in JOBS.values() if j["status"] == "running")
    if running >= MAX_CONCURRENT_JOBS:
        raise HTTPException(status_code=429, detail="Too many research jobs running right now, try again shortly.")

    job_id = str(uuid.uuid4())
    JOBS[job_id] = {
        "job_id": job_id, "status": "running", "query": req.query,
        "report": None, "trace": None, "final_confidence": None, "error": None,
        "requested_model": req.model, "model_used": model,
    }

    thread = threading.Thread(target=_execute, args=(job_id, req.query, llm), daemon=True)
    thread.start()

    return JOBS[job_id]


@app.post("/settings/validate-key")
@limiter.limit("10/minute")
async def settings_validate_key(request: Request, req: ValidateKeyRequest):
    """Detects the provider from the key's format and confirms it actually
    works with one real, cheap call to that provider's own API - never
    written to disk, never logged."""
    return validate_key(req.api_key, provider=req.provider)


@app.get("/research/{job_id}", response_model=JobStatus)
async def get_research(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="job not found")
    return job


@app.get("/health")
async def health():
    return {"status": "ok", "llm_configured": missing_llm_key() is None}


# Serves static/index.html at http://localhost:8000/
app.mount("/", StaticFiles(directory="static", html=True), name="static")
