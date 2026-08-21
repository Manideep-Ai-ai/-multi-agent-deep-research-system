"""CLI entrypoint for the multi-agent deep research system.

    python main.py --query "What is the current state of on-device LLM inference?"
"""

import argparse
import os
import sys
import time

from dotenv import load_dotenv
from crewai import Crew, LLM, Process

from agents.agents import (
    build_search_agent,
    build_retrieval_agent,
    build_critique_agent,
    build_writer_agent,
    missing_llm_key,
)
from agents.tasks import build_research_tasks, build_writer_task
from tools.search_tool import confidence_threshold, max_critique_loops

load_dotenv()


def run(query: str, llm: LLM | None = None) -> dict:
    """Runs search -> retrieval -> critique, re-running with the critique's
    gap list as a hint if confidence is below threshold, up to max_critique_loops()
    times, then hands the best pass to the writer agent. Returns the report
    plus a real trace of what each loop's critique actually found - this is
    the confidence_threshold()/max_critique_loops() loop the code always
    referenced but never ran. Pass `llm` to run this one request against a
    visitor's own validated key instead of the server's default."""
    agent_kwargs = {"llm": llm} if llm is not None else {}
    search_agent = build_search_agent(**agent_kwargs)
    retrieval_agent = build_retrieval_agent(**agent_kwargs)
    critique_agent = build_critique_agent(**agent_kwargs)
    writer_agent = build_writer_agent(**agent_kwargs)

    threshold = confidence_threshold()
    max_loops = max_critique_loops()

    gap_hint = None
    trace = []
    tasks = None
    critique = None

    for loop_i in range(1, max_loops + 1):
        tasks = build_research_tasks(query, search_agent, retrieval_agent, critique_agent, gap_hint)
        crew = Crew(
            agents=[search_agent, retrieval_agent, critique_agent],
            tasks=tasks,
            process=Process.sequential,
            verbose=True,
        )
        crew.kickoff()

        critique = tasks[-1].output.pydantic
        trace.append({
            "loop": loop_i,
            "confidence": critique.confidence,
            "gaps": critique.gaps,
            "conflicts": critique.conflicts,
        })

        if critique.confidence >= threshold:
            break
        gap_hint = "; ".join(critique.gaps) if critique.gaps else None

    writer_task = build_writer_task(query, writer_agent, tasks)
    writer_crew = Crew(agents=[writer_agent], tasks=[writer_task], process=Process.sequential, verbose=True)
    writer_crew.kickoff()

    return {
        "report": str(writer_task.output),
        "trace": trace,
        "final_confidence": critique.confidence if critique else None,
        "threshold": threshold,
    }


def main():
    parser = argparse.ArgumentParser(description="Run the multi-agent deep research crew.")
    parser.add_argument("--query", required=True, help="The research question to investigate.")
    parser.add_argument("--out", default=None, help="Optional path to save the report as Markdown.")
    args = parser.parse_args()

    missing = missing_llm_key()
    if missing:
        sys.exit(f"Missing {missing}. Copy .env.example to .env and fill it in.")

    start = time.time()
    result = run(args.query)
    elapsed = time.time() - start

    print(f"\n--- done in {elapsed:.1f}s across {len(result['trace'])} critique loop(s), "
          f"final confidence {result['final_confidence']:.2f} (threshold {result['threshold']}) ---")

    if args.out:
        with open(args.out, "w") as f:
            f.write(result["report"])
        print(f"Report saved to {args.out}")
    else:
        print(result["report"])


if __name__ == "__main__":
    main()
