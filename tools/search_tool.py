"""Thin wrapper around CrewAI's built-in search tools so agents share one
consistent search + fetch interface, regardless of which provider is
configured via the environment."""

import os
from crewai_tools import SerperDevTool, ScrapeWebsiteTool

_web_search = SerperDevTool()
_scrape_page = ScrapeWebsiteTool()


def get_search_tools():
    """Returns the toolset every research-facing agent should have access to."""
    return [_web_search, _scrape_page]


def confidence_threshold() -> float:
    return float(os.getenv("CONFIDENCE_THRESHOLD", "0.9"))


def max_critique_loops() -> int:
    return int(os.getenv("MAX_CRITIQUE_LOOPS", "3"))
