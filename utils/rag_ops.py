import os
import logging
import chromadb
from chromadb.utils import embedding_functions
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()

# Set up logging
logger = logging.getLogger('rag_ops')
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)

# Global variables (lazy initialization)
_client = None
_collection = None
_openai_ef = None

def get_chroma_client():
    global _client
    if _client is None:
        CHROMA_DB_DIR = os.path.join(os.getcwd(), "chroma_db")
        _client = chromadb.PersistentClient(path=CHROMA_DB_DIR)
    return _client

def get_embedding_function():
    global _openai_ef
    if _openai_ef is None:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            logger.error("OPENAI_API_KEY not found in environment variables.")
            raise ValueError("OPENAI_API_KEY not found. Please set it in your .env file or environment.")

        _openai_ef = embedding_functions.OpenAIEmbeddingFunction(
            api_key=api_key,
            model_name="text-embedding-3-small"
        )
    return _openai_ef

def get_collection():
    global _collection
    if _collection is None:
        client = get_chroma_client()
        ef = get_embedding_function()
        _collection = client.get_or_create_collection(
            name="codebase_knowledge",
            embedding_function=ef
        )
    return _collection

def chunk_file_content(content: str, chunk_size: int = 50, overlap: int = 10) -> List[Dict[str, Any]]:
    """
    Split content into chunks of approximately chunk_size lines.
    Returns a list of dicts with content and line numbers.
    """
    lines = content.split('\n')
    chunks = []

    if not lines:
        return []

    for i in range(0, len(lines), chunk_size - overlap):
        end = min(i + chunk_size, len(lines))
        chunk_lines = lines[i:end]
        chunk_text = '\n'.join(chunk_lines)

        # Skip empty chunks
        if not chunk_text.strip():
            continue

        chunks.append({
            "content": chunk_text,
            "start_line": i + 1,
            "end_line": end
        })

        if end == len(lines):
            break

    return chunks

def should_ignore(file_path: str, ignore_patterns: List[str] = None) -> bool:
    """
    Check if a file should be ignored.
    """
    if ignore_patterns is None:
        ignore_patterns = [
            '.git', '__pycache__', 'node_modules', 'venv',
            '.env', '.DS_Store', 'chroma_db', 'dist', 'build',
            '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg',
            '.pyc', '.zip', '.tar', '.gz'
        ]

    # Check if any part of the path is in ignore list
    parts = file_path.split(os.sep)
    for part in parts:
        if part.startswith('.'): # Ignore hidden files/dirs by default
            return True
        if part in ignore_patterns:
            return True

    # Check extensions
    _, ext = os.path.splitext(file_path)
    if ext in ignore_patterns:
        return True

    return False

def ingest_codebase(root_dir: str, force_reindex: bool = False) -> int:
    """
    Walk the directory, chunk files, and store in ChromaDB.
    Returns the number of chunks indexed.
    """
    try:
        collection = get_collection()
    except ValueError as e:
        logger.error(f"Failed to initialize ChromaDB collection: {e}")
        return 0

    if force_reindex:
        logger.info("Clearing existing collection for re-indexing")
        client = get_chroma_client()
        client.delete_collection("codebase_knowledge")

        # Re-create collection
        global _collection
        _collection = None
        collection = get_collection()

    # Get existing IDs to avoid re-indexing if not forced (simple check)
    existing_count = collection.count()
    if existing_count > 0 and not force_reindex:
        logger.info(f"Collection already has {existing_count} items. Skipping re-indexing. Use force_reindex=True to override.")
        return existing_count

    logger.info(f"Starting ingestion of {root_dir}")

    documents = []
    metadatas = []
    ids = []

    count = 0

    for root, dirs, files in os.walk(root_dir):
        # Remove ignored directories from traversal
        dirs[:] = [d for d in dirs if not should_ignore(os.path.join(root, d))]

        for file in files:
            file_path = os.path.join(root, file)
            if should_ignore(file_path):
                continue

            try:
                # Read file
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()

                # Chunk file
                file_chunks = chunk_file_content(content)

                rel_path = os.path.relpath(file_path, root_dir)

                for i, chunk in enumerate(file_chunks):
                    chunk_id = f"{rel_path}:{i}"

                    documents.append(chunk["content"])
                    metadatas.append({
                        "file_path": rel_path,
                        "start_line": chunk["start_line"],
                        "end_line": chunk["end_line"]
                    })
                    ids.append(chunk_id)
                    count += 1

                    # Batch upsert every 100 items
                    if len(documents) >= 100:
                        collection.upsert(
                            documents=documents,
                            metadatas=metadatas,
                            ids=ids
                        )
                        documents = []
                        metadatas = []
                        ids = []

            except Exception as e:
                logger.warning(f"Failed to process file {file_path}: {e}")

    # Upsert remaining
    if documents:
        collection.upsert(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )

    logger.info(f"Ingestion complete. Total chunks: {collection.count()}")
    return collection.count()

def retrieve(query: str, n_results: int = 5) -> List[Dict[str, Any]]:
    """
    Retrieve relevant code chunks for a query.
    """
    try:
        collection = get_collection()
    except ValueError as e:
        logger.error(f"Failed to initialize ChromaDB collection: {e}")
        return []

    results = collection.query(
        query_texts=[query],
        n_results=n_results
    )

    formatted_results = []

    # Chroma returns lists of lists (one list per query)
    if results['ids']:
        ids = results['ids'][0]
        documents = results['documents'][0]
        metadatas = results['metadatas'][0]
        distances = results['distances'][0] if results['distances'] else [0.0] * len(ids)

        for i in range(len(ids)):
            formatted_results.append({
                "id": ids[i],
                "content": documents[i],
                "metadata": metadatas[i],
                "distance": distances[i]
            })

    return formatted_results
