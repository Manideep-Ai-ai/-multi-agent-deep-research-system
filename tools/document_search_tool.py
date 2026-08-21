"""CrewAI tool wrapping the local document store (rag/store.py) so agents can
search the internal corpus alongside the live web - this is the "internal
documents" retrieval the README always claimed but the code never actually
did until now."""

from crewai.tools import BaseTool

from rag.store import query as query_corpus


class DocumentSearchTool(BaseTool):
    name: str = "search_internal_documents"
    description: str = (
        "Searches the internal document corpus (not the live web) for passages "
        "relevant to a query. Returns the most relevant chunks with their source "
        "file and a distance score (lower = more relevant). Use this before or "
        "alongside web search to check what's already known internally."
    )

    def _run(self, query: str) -> str:
        results = query_corpus(query, k=4)
        if not results:
            return "No internal documents are indexed yet, or none matched this query."
        return "\n\n".join(
            f"[source: {r['source']}, distance: {r['distance']:.3f}]\n{r['text']}"
            for r in results
        )


def get_document_search_tool() -> DocumentSearchTool:
    return DocumentSearchTool()
