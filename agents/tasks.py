"""Task definitions for the deep research crew."""

from typing import List, Optional

from crewai import Task
from pydantic import BaseModel, Field


class CritiqueResult(BaseModel):
    confidence: float = Field(ge=0, le=1, description="Confidence the findings are complete and well-supported, 0-1.")
    gaps: List[str] = Field(default_factory=list, description="Specific gaps to research further if confidence is below threshold.")
    conflicts: List[str] = Field(default_factory=list, description="Claims that conflict across sources, if any.")


def build_research_tasks(query: str, search_agent, retrieval_agent, critique_agent, gap_hint: Optional[str] = None):
    """Builds the search -> retrieval -> critique tasks (not the writer task -
    that only runs once the critique loop in main.py decides confidence is
    high enough). gap_hint carries the previous critique's gap list back in
    on a retry pass, so the loop actually narrows in on what's missing
    instead of repeating the same search."""
    search_description = f"Research the question: '{query}'. Find at least 8-10 credible, recent sources. Return each source with its URL and a one-line summary of what it contributes."
    if gap_hint:
        search_description += f"\n\nA previous pass flagged these specific gaps - prioritize finding sources that address them: {gap_hint}"

    search_task = Task(
        description=search_description,
        expected_output="A list of sources with URLs and one-line summaries.",
        agent=search_agent,
    )

    retrieval_task = Task(
        description=(
            "First search the internal document corpus for anything relevant to the question. "
            "Then cross-reference that against the sources gathered by the search agent. Group "
            "claims that corroborate each other, flag any that conflict, and remove near-duplicate sources."
        ),
        expected_output="A deduplicated, cross-referenced set of findings grouped by claim, noting which came from internal documents vs the web.",
        agent=retrieval_agent,
        context=[search_task],
    )

    critique_task = Task(
        description=(
            "Review the cross-referenced findings for gaps, unsupported claims, or missing "
            "counter-evidence. Assign a confidence score from 0 to 1 for how complete and "
            "well-supported the findings are. List specific gaps (if confidence is not high) "
            "and any conflicting claims found across sources."
        ),
        expected_output="A structured confidence score, gap list, and conflict list.",
        agent=critique_agent,
        context=[retrieval_task],
        output_pydantic=CritiqueResult,
    )

    return [search_task, retrieval_task, critique_task]


def build_writer_task(query: str, writer_agent, context_tasks: list):
    return Task(
        description=(
            f"Using the vetted findings, write a clear report answering: '{query}'. "
            "Use numbered key findings, plain language, and cite each claim with "
            "the source it came from. Close with a one-line confidence and source-count summary."
        ),
        expected_output="A structured Markdown report with inline citations.",
        agent=writer_agent,
        context=context_tasks,
    )
