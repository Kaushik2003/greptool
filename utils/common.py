from typing import List
import os

def should_ignore(file_path: str, ignore_patterns: List[str] = None) -> bool:
    """
    Check if a file should be ignored based on common patterns.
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
        # Skip current directory marker
        if part == '.' or part == '':
            continue

        if part.startswith('.'): # Ignore hidden files/dirs by default
            return True
        if part in ignore_patterns:
            return True

    # Check extensions
    _, ext = os.path.splitext(file_path)
    if ext in ignore_patterns:
        return True

    return False
