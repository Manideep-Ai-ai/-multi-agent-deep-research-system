"""Agent definitions for the deep research crew.

Four specialists, one orchestrator (the Crew itself, running in a
sequential + feedback process): search -> retrieval -> critique -> write.
"""

import os
from crewai import Agent, LLM
from tools.search_tool import get_search_tools
from tools.document_search_tool import get_document_search_tool

llm = LLM(
    model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
    api_key=os.getenv("OPENAI_API_KEY"),
)


def build_search_agent() -> Agent:
    return Agent(
        role="Search Agent",
        goal="Find the most relevant, recent, and credible sources for the research question.",
        backstory=(
            "You are a research librarian who is relentless about finding primary "
            "sources rather than settling for the first summary you find."
        ),
        tools=get_search_tools(),
        llm=llm,
        verbose=True,
    )


def build_retrieval_agent() -> Agent:
    return Agent(
        role="Retrieval Agent",
        goal=(
            "Check the internal document corpus for what's already known about the topic, "
            "then cross-reference that against the sources the search agent found on the "
            "open web. Flag corroboration and conflicts, and deduplicate overlapping claims."
        ),
        backstory=(
            "You are a fact-checker's assistant. You always check internal documents before "
            "trusting a web claim, and you care more about corroboration across sources than "
            "about volume of sources."
        ),
        tools=[get_document_search_tool(), *get_search_tools()],
        llm=llm,
        verbose=True,
    )


def build_critique_agent() -> Agent:
    return Agent(
        role="Critique Agent",
        goal=(
            "Review the collected research for factual gaps, unsupported claims, or "
            "missing counter-evidence. Assign a confidence score from 0 to 1, and if "
            "it is below threshold, specify exactly what additional research is needed."
        ),
        backstory=(
            "You are a skeptical peer reviewer. Nothing gets published on your watch "
            "without being properly supported."
        ),
        llm=llm,
        verbose=True,
    )


def build_writer_agent() -> Agent:
    return Agent(
        role="Writer Agent",
        goal="Synthesize the vetted research into a clear, well-organized report with inline citations.",
        backstory=(
            "You are a technical writer who values precision and readability over "
            "padding. Every claim you make traces back to a source."
        ),
        llm=llm,
        verbose=True,
    )
