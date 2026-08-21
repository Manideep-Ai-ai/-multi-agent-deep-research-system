"""Local document vector store for the retrieval agent.

Uses ChromaDB with a local sentence-transformers embedding model (no API key,
no network call at query time) so retrieval works and is independently
verifiable even without an OPENAI_API_KEY. The LLM agents that reason over
what this returns still need a real key - this module only handles finding
and ranking the relevant document chunks.

    python -m rag.store ingest   # (re)index everything in corpus/
    python -m rag.store query "your question"   # quick manual check
"""

import glob
import os
from typing import List, TypedDict

import chromadb
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

CORPUS_DIR = "corpus"
DB_DIR = os.environ.get("CHROMA_DB_DIR", "data/chroma")
COLLECTION_NAME = "research_corpus"
CHUNK_SIZE = 800
CHUNK_OVERLAP = 150


class RetrievedChunk(TypedDict):
    text: str
    source: str
    distance: float


def _chunk_text(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[str]:
    chunks = []
    start = 0
    while start < len(text):
        end = start + size
        chunks.append(text[start:end])
        start = end - overlap
    return [c.strip() for c in chunks if c.strip()]


def _get_collection():
    client = chromadb.PersistentClient(path=DB_DIR)
    embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    return client.get_or_create_collection(COLLECTION_NAME, embedding_function=embedding_fn)


def ingest(corpus_dir: str = CORPUS_DIR) -> int:
    """(Re)indexes every .md/.txt file in corpus_dir. Returns the number of chunks indexed."""
    client = chromadb.PersistentClient(path=DB_DIR)
    embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    client.delete_collection(COLLECTION_NAME) if COLLECTION_NAME in [c.name for c in client.list_collections()] else None
    collection = client.create_collection(COLLECTION_NAME, embedding_function=embedding_fn)

    ids, docs, metadatas = [], [], []
    for path in sorted(glob.glob(f"{corpus_dir}/*.md") + glob.glob(f"{corpus_dir}/*.txt")):
        with open(path) as f:
            text = f.read()
        source = os.path.basename(path)
        for i, chunk in enumerate(_chunk_text(text)):
            ids.append(f"{source}::{i}")
            docs.append(chunk)
            metadatas.append({"source": source})

    if docs:
        collection.add(ids=ids, documents=docs, metadatas=metadatas)
    return len(docs)


def query(text: str, k: int = 4) -> List[RetrievedChunk]:
    """Returns the k most relevant chunks for `text`, ranked by embedding distance (lower = closer)."""
    collection = _get_collection()
    if collection.count() == 0:
        return []
    results = collection.query(query_texts=[text], n_results=min(k, collection.count()))
    return [
        {"text": doc, "source": meta["source"], "distance": dist}
        for doc, meta, dist in zip(results["documents"][0], results["metadatas"][0], results["distances"][0])
    ]


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 2:
        print("usage: python -m rag.store ingest | query \"<text>\"")
        sys.exit(1)

    if sys.argv[1] == "ingest":
        n = ingest()
        print(f"indexed {n} chunks from {CORPUS_DIR}/")
    elif sys.argv[1] == "query":
        for r in query(sys.argv[2]):
            print(f"[{r['source']}] (distance={r['distance']:.3f})\n{r['text'][:200]}...\n")
