import os
from typing import Tuple, Optional

def read_file(
    target_file: str, 
    start_line_one_indexed: Optional[int] = None, 
    end_line_one_indexed_inclusive: Optional[int] = None, 
    should_read_entire_file: bool = False
) -> Tuple[str, bool]:
    """
    Read content from a file with support for line ranges.
    Prepends 1-based line numbers to each line in the output.
    
    Args:
        target_file: Path to the file (relative or absolute)
        start_line_one_indexed: Starting line number (1-based). If None, defaults to reading entire file.
        end_line_one_indexed_inclusive: Ending line number (1-based). If None, defaults to reading entire file.
        should_read_entire_file: If True, ignore line parameters and read entire file
    
    Returns:
        Tuple of (file content with line numbers, success status)
    """
    try:
        if not os.path.exists(target_file):
            return f"Error: File {target_file} does not exist", False
        
        # If only target_file is provided or any line parameter is None, read the entire file
        if start_line_one_indexed is None or end_line_one_indexed_inclusive is None:
            should_read_entire_file = True
        
        with open(target_file, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            total_lines = len(lines)

            # Warning for large files
            warning_msg = ""
            if total_lines > 500:
                warning_msg = f"\n\n[WARNING: File contains {total_lines} lines. Consider reading in chunks or using specific line ranges.]"

            if should_read_entire_file:
                # Add line numbers to each line
                numbered_lines = [f"{i+1}: {line}" for i, line in enumerate(lines)]
                content = ''.join(numbered_lines) + warning_msg
                return content, True
            
            # Validate line range parameters
            if start_line_one_indexed < 1:
                return "Error: start_line_one_indexed must be at least 1", False
            
            if end_line_one_indexed_inclusive < start_line_one_indexed:
                return "Error: end_line_one_indexed_inclusive must be >= start_line_one_indexed", False
            
            # Check if requested range exceeds 250 lines limit
            if end_line_one_indexed_inclusive - start_line_one_indexed + 1 > 250:
                return "Error: Cannot read more than 250 lines at once", False
            
            # Adjust for one-indexed to zero-indexed
            start_idx = start_line_one_indexed - 1
            end_idx = end_line_one_indexed_inclusive - 1
            
            # Check if the requested range is out of bounds
            if start_idx >= total_lines:
                return f"Error: start_line_one_indexed ({start_line_one_indexed}) exceeds file length ({total_lines})", False
            
            end_idx = min(end_idx, total_lines - 1)
            
            # Add line numbers to the selected lines
            numbered_lines = [f"{i+1}: {lines[i]}" for i in range(start_idx, end_idx + 1)]
            
            return ''.join(numbered_lines), True
            
    except Exception as e:
        return f"Error reading file: {str(e)}", False

if __name__ == "__main__":
    # Create a dummy large file for testing
    dummy_file = "large_dummy_file.txt"
    with open(dummy_file, "w") as f:
        for i in range(600):
            f.write(f"Line {i+1}\n")

    # Test reading large file
    print("Reading large file...")
    content, success = read_file(dummy_file)
    print(f"Success: {success}")
    if "WARNING" in content:
        print("Warning found correctly.")
    else:
        print("Warning NOT found.")

    # Clean up
    os.remove(dummy_file)
