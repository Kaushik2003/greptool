import os
import argparse
import logging
from flow import coding_agent_flow
from utils.rag_ops import ingest_codebase

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('coding_agent.log', encoding='utf-8')
    ]
)

logger = logging.getLogger('main')

def main():
    """
    Run the coding agent to help with code operations
    """
    # Parse command-line arguments
    parser = argparse.ArgumentParser(description='Coding Agent - AI-powered coding assistant')
    parser.add_argument('--query', '-q', type=str, help='User query to process', required=False)
    parser.add_argument('--working-dir', '-d', type=str, default=os.path.join(os.getcwd(), "project"), 
                        help='Working directory for file operations (default: current directory)')
    parser.add_argument('--reindex', action='store_true', help='Force re-indexing of the codebase')
    args = parser.parse_args()
    
    # If no query provided via command line, ask for it
    user_query = args.query
    if not user_query:
        try:
            user_query = input("What would you like me to help you with? ")
        except EOFError:
            # Handle non-interactive environments
            logger.error("No query provided and stdin is closed.")
            return

    if not user_query:
         logger.info("No query provided. Exiting.")
         return

    # Initialize RAG
    logger.info("Initializing knowledge base...")
    try:
        ingest_codebase(args.working_dir, force_reindex=args.reindex)
    except Exception as e:
        logger.warning(f"Failed to initialize knowledge base: {e}")
    
    # Initialize shared memory
    shared = {
        "user_query": user_query,
        "working_dir": args.working_dir,
        "history": [],
        "active_file_context": {},  # Initialize active context
        "response": None
    }
    
    logger.info(f"Working directory: {args.working_dir}")
    
    # Run the flow
    coding_agent_flow.run(shared)

if __name__ == "__main__":
    main()