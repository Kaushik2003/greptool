from pocketflow import Node, Flow, BatchNode
import os
import yaml  # Add YAML support
import logging
from datetime import datetime
from typing import List, Dict, Any, Tuple

# Import utility functions
from utils.call_llm import call_llm
from utils.read_file import read_file
from utils.delete_file import delete_file
from utils.replace_file import replace_file
from utils.search_ops import grep_search
from utils.dir_ops import list_dir, list_all_files
from utils.rag_ops import retrieve

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('coding_agent.log', encoding='utf-8')
    ]
)
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger('coding_agent')

def format_history_summary(history: List[Dict[str, Any]]) -> str:
    if not history:
        return "No previous actions."
    
    history_str = "\n"
    
    for i, action in enumerate(history):
        # Header for all entries - removed timestamp
        history_str += f"Action {i+1}:\n"
        history_str += f"- Tool: {action['tool']}\n"
        history_str += f"- Reason: {action['reason']}\n"
        
        # Add parameters
        params = action.get("params", {})
        if params:
            history_str += f"- Parameters:\n"
            for k, v in params.items():
                history_str += f"  - {k}: {v}\n"
        
        # Add detailed result information
        result = action.get("result")
        if result:
            if isinstance(result, dict):
                success = result.get("success", False)
                history_str += f"- Result: {'Success' if success else 'Failed'}\n"
                
                # Add tool-specific details
                if action['tool'] == 'add_to_context' and success:
                    # Content is hidden to save space as it's in active context
                    history_str += "- Content: <File added to Active Context. Content hidden to save space.>\n"
                elif action['tool'] == 'read_file' and success:
                    # Legacy support or if used elsewhere
                    history_str += "- Content: <File content read.>\n"
                elif action['tool'] == 'drop_context' and success:
                    history_str += f"- Message: {result.get('message')}\n"
                elif action['tool'] == 'semantic_search' and success:
                    results = result.get("results", [])
                    history_str += f"- Results: {len(results)} chunks found\n"
                    for j, res in enumerate(results):
                        history_str += f"  {j+1}. {res['metadata']['file_path']} (Lines {res['metadata']['start_line']}-{res['metadata']['end_line']})\n"
                elif action['tool'] == 'grep_search' and success:
                    matches = result.get("matches", [])
                    history_str += f"- Matches: {len(matches)}\n"
                    # Show all matches without limiting to first 3
                    for j, match in enumerate(matches):
                        history_str += f"  {j+1}. {match.get('file')}:{match.get('line')}: {match.get('content')}\n"
                elif action['tool'] == 'edit_file' and success:
                    operations = result.get("operations", 0)
                    history_str += f"- Operations: {operations}\n"
                    
                    # Include the reasoning if available
                    reasoning = result.get("reasoning", "")
                    if reasoning:
                        history_str += f"- Reasoning: {reasoning}\n"
                elif action['tool'] == 'list_dir' and success:
                    # Get the tree visualization string
                    tree_visualization = result.get("tree_visualization", "")
                    history_str += "- Directory structure:\n"
                    
                    # Properly handle and format the tree visualization
                    if tree_visualization and isinstance(tree_visualization, str):
                        # First, ensure we handle any special line ending characters properly
                        clean_tree = tree_visualization.replace('\r\n', '\n').strip()
                        
                        if clean_tree:
                            # Add each line with proper indentation
                            for line in clean_tree.split('\n'):
                                # Ensure the line is properly indented
                                if line.strip():  # Only include non-empty lines
                                    history_str += f"  {line}\n"
                        else:
                            history_str += "  (No tree structure data)\n"
                    else:
                        history_str += "  (Empty or inaccessible directory)\n"
                        logger.debug(f"Tree visualization missing or invalid: {tree_visualization}")
            else:
                history_str += f"- Result: {result}\n"
        
        # Add separator between actions
        history_str += "\n" if i < len(history) - 1 else ""
    
    return history_str

#############################################
# Planner Agent Node
#############################################
class PlannerAgent(Node):
    def prep(self, shared: Dict[str, Any]) -> Tuple[str, List[str]]:
        user_query = shared.get("user_query", "")
        working_dir = shared.get("working_dir", ".")
        all_files = list_all_files(working_dir)
        return user_query, all_files

    def exec(self, inputs: Tuple[str, List[str]]) -> List[str]:
        user_query, all_files = inputs
        logger.info("PlannerAgent: Analyzing query and file structure...")

        if not all_files:
            return []

        file_list_str = "\n".join(all_files)

        prompt = f"""
You are the Planner Agent for an intelligent coding assistant.
Your goal is to identify which files are likely relevant to the user's request so they can be loaded into the context immediately.

User Request: {user_query}

Available Files:
{file_list_str}

Analyze the request and the file list. Return a YAML object with a list of file paths that should be read.
Be selective! Only choose files that are clearly relevant. If no files are relevant, return an empty list.
Limit your selection to the top 3-5 most relevant files to avoid context bloat.

Response Format:
```yaml
reason: "Explanation of why these files are relevant"
files:
  - "path/to/file1.py"
  - "path/to/file2.py"
```
"""
        response = call_llm(prompt)

        files_to_read = []
        yaml_content = ""
        if "```yaml" in response:
            yaml_blocks = response.split("```yaml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```yml" in response:
            yaml_blocks = response.split("```yml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```" in response:
            yaml_blocks = response.split("```")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].strip()
        else:
            yaml_content = response.strip()

        if yaml_content:
            try:
                plan = yaml.safe_load(yaml_content)
                if isinstance(plan, dict) and "files" in plan and isinstance(plan["files"], list):
                    files_to_read = plan["files"]
                    logger.info(f"Planner identified files: {files_to_read}")
            except Exception as e:
                logger.error(f"Failed to parse Planner response: {e}")

        return files_to_read

    def post(self, shared: Dict[str, Any], prep_res: Tuple[str, List[str]], exec_res: List[str]) -> str:
        # Store files to load in shared
        shared["files_to_load"] = exec_res
        return "done"

#############################################
# Context Bootstrapper Node
#############################################
class ContextBootstrapperNode(Node):
    def prep(self, shared: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "working_dir": shared.get("working_dir", "."),
            "files_to_load": shared.get("files_to_load", [])
        }

    def exec(self, params: Dict[str, Any]) -> List[Dict[str, Any]]:
        working_dir = params["working_dir"]
        files = params["files_to_load"]
        results = []

        for file_path in files:
            full_path = os.path.join(working_dir, file_path)
            content, success = read_file(full_path)
            if success:
                results.append({
                    "path": file_path,
                    "content": content,
                    "success": True
                })
            else:
                results.append({
                    "path": file_path,
                    "error": content,
                    "success": False
                })
        return results

    def post(self, shared: Dict[str, Any], prep_res: Dict[str, Any], exec_res: List[Dict[str, Any]]) -> str:
        if "active_file_context" not in shared:
            shared["active_file_context"] = {}

        loaded_count = 0
        for res in exec_res:
            if res["success"]:
                shared["active_file_context"][res["path"]] = res["content"]
                loaded_count += 1

                # Log to history
                if "history" not in shared:
                    shared["history"] = []
                shared["history"].append({
                    "tool": "add_to_context",
                    "reason": "Auto-loaded by Planner Agent",
                    "params": {"target_file": res["path"]},
                    "result": {
                        "success": True,
                        "content": "<File added to Active Context. Content hidden to save space.>"
                    },
                    "timestamp": datetime.now().isoformat()
                })

        if loaded_count > 0:
            logger.info(f"ContextBootstrapper: Loaded {loaded_count} files into active context.")

        # Clean up temporary shared state
        shared.pop("files_to_load", None)
        return "done"

#############################################
# Main Decision Agent Node
#############################################
class MainDecisionAgent(Node):
    def prep(self, shared: Dict[str, Any]) -> Tuple[str, List[Dict[str, Any]], str]:
        # Get user query and history
        user_query = shared.get("user_query", "")
        history = shared.get("history", [])
        
        # Prepare Active Context Summary
        active_context = shared.get("active_file_context", {})
        active_files_summary = ""
        if not active_context:
            active_files_summary = "No files currently in active context."
        else:
            for file_path, content in active_context.items():
                active_files_summary += f"File: {file_path}\nContent:\n{content}\n---\n"

        return user_query, history, active_files_summary
    
    def exec(self, inputs: Tuple[str, List[Dict[str, Any]], str]) -> Dict[str, Any]:
        user_query, history, active_files_summary = inputs
        logger.info(f"MainDecisionAgent: Analyzing user query: {user_query}")

        # Format history using the utility function with 'basic' detail level
        history_str = format_history_summary(history)
        
        # Create prompt for the LLM using YAML instead of JSON
        prompt = f"""You are CodeMind, an intelligent coding agent that helps modify and navigate code.
Given the following request, decide which tool to use from the available options.

[ACTIVE CONTEXT]
The following files are currently loaded in your memory. You can see their full content here:
{active_files_summary}
(If the file you need is not here, use 'add_to_context' to read it. If you are done with a file, use 'drop_context' to save tokens.)

[HISTORY]
Here are the actions you performed:
{history_str}
(Note: Past file contents are hidden in history to save space. Rely on Active Context.)

[GOAL]
User request: {user_query}

Available tools:
1. add_to_context: Read content from a file and add it to Active Context
   - Parameters: target_file (path)
   - Example:
     tool: add_to_context
     reason: I need to read the main.py file to understand its structure
     params:
       target_file: main.py

2. drop_context: Remove a file from Active Context
   - Parameters: target_file (path)
   - Example:
     tool: drop_context
     reason: I am done with temp.txt and want to save tokens
     params:
       target_file: temp.txt

3. semantic_search: Search the codebase for relevant code chunks using natural language
   - Parameters: query (string)
   - Example:
     tool: semantic_search
     reason: I need to find where authentication is handled
     params:
       query: authentication logic

4. edit_file: Make changes to a file
   - Parameters: target_file (path), instructions, code_edit
   - Code_edit_instructions:
       - The code changes with context, following these rules:
       - Use "// ... existing code ..." to represent unchanged code between edits
       - Include sufficient context around the changes to resolve ambiguity
       - Minimize repeating unchanged code
       - Never omit code without using the "// ... existing code ..." marker
       - No need to specify line numbers - the context helps locate the changes
   - Example:
     tool: edit_file
     reason: I need to add error handling to the file reading function
     params:
       target_file: utils/read_file.py
       instructions: Add try-except block around the file reading operation
       code_edit: |
            // ... existing file reading code ...
            function newEdit() {{
                // new code here
            }}
            // ... existing file reading code ...

5. delete_file: Remove a file
   - Parameters: target_file (path)
   - Example:
     tool: delete_file
     reason: The temporary file is no longer needed
     params:
       target_file: temp.txt

6. grep_search: Search for patterns in files (exact match/regex)
   - Parameters: query, case_sensitive (optional), include_pattern (optional), exclude_pattern (optional)
   - Example:
     tool: grep_search
     reason: I need to find all occurrences of 'logger' in Python files
     params:
       query: logger
       include_pattern: "*.py"
       case_sensitive: false

7. list_dir: List contents of a directory
   - Parameters: relative_workspace_path
   - Example:
     tool: list_dir
     reason: I need to see all files in the utils directory
     params:
       relative_workspace_path: utils
   - Result: Returns a tree visualization of the directory structure

8. finish: End the process and provide final response
   - No parameters required
   - Example:
     tool: finish
     reason: I have completed the requested task
     params: {{}}

Respond with a YAML object containing:
```yaml
tool: one of: add_to_context, drop_context, semantic_search, edit_file, delete_file, grep_search, list_dir, finish
reason: |
  detailed explanation of why you chose this tool and what you intend to do
  if you chose finish, explain why no more actions are needed
params:
  # parameters specific to the chosen tool
```

If you believe no more actions are needed, use "finish" as the tool and explain why in the reason.
"""
        
        # Call LLM to decide action
        response = call_llm(prompt)

        # Look for YAML structure in the response
        yaml_content = ""
        
        # Check if response is empty
        if not response or not response.strip():
            logger.error("LLM returned empty response")
            raise ValueError("LLM returned empty response. Please try again or clear the cache.")
        
        if "```yaml" in response:
            yaml_blocks = response.split("```yaml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```yml" in response:
            yaml_blocks = response.split("```yml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```" in response:
            # Try to extract from generic code block
            yaml_blocks = response.split("```")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].strip()
        else:
            # If no code blocks, try to use the entire response as YAML
            yaml_content = response.strip()
        
        if yaml_content:
            try:
                decision = yaml.safe_load(yaml_content)
                
                # Validate the required fields
                if not isinstance(decision, dict):
                    raise ValueError(f"Expected dict, got {type(decision)}: {decision}")
                
                assert "tool" in decision, "Tool name is missing"
                assert "reason" in decision, "Reason is missing"
                
                # For tools other than "finish", params must be present
                if decision["tool"] != "finish":
                    assert "params" in decision, "Parameters are missing"
                else:
                    decision["params"] = {}
                
                return decision
            except yaml.YAMLError as e:
                logger.error(f"YAML parsing error: {e}")
                logger.error(f"Response was: {response}")
                raise ValueError(f"Failed to parse YAML: {e}")
        else:
            logger.error(f"No YAML content found in response: {response}")
            raise ValueError("No YAML object found in response")
    
    def post(self, shared: Dict[str, Any], prep_res: Any, exec_res: Dict[str, Any]) -> str:
        logger.info(f"MainDecisionAgent: Selected tool: {exec_res['tool']}")
        
        # Initialize history if not present
        if "history" not in shared:
            shared["history"] = []
        
        # Add this action to history
        shared["history"].append({
            "tool": exec_res["tool"],
            "reason": exec_res["reason"],
            "params": exec_res.get("params", {}),
            "result": None,  # Will be filled in by action nodes
            "timestamp": datetime.now().isoformat()
        })
        
        # Return the action to take
        return exec_res["tool"]

#############################################
# Add To Context Action Node
#############################################
class AddToContextAction(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        # Get parameters from the last history entry
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        file_path = last_action["params"].get("target_file")
        
        if not file_path:
            raise ValueError("Missing target_file parameter")
        
        # Ensure path is relative to working directory
        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, file_path) if working_dir else file_path
        
        # Use the reason for logging instead of explanation
        reason = last_action.get("reason", "No reason provided")
        logger.info(f"AddToContextAction: {reason}")
        
        return full_path
    
    def exec(self, file_path: str) -> Tuple[str, bool]:
        # Call read_file utility which returns a tuple of (content, success)
        return read_file(file_path)
    
    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: Tuple[str, bool]) -> str:
        # Unpack the tuple returned by read_file()
        content, success = exec_res
        
        if success:
            # Add to active context
            if "active_file_context" not in shared:
                shared["active_file_context"] = {}
            shared["active_file_context"][prep_res] = content
            logger.info(f"File added to active context: {prep_res}")

        # Update the result in the last history entry
        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "content": content if not success else "<Content hidden, added to context>"
            }

#############################################
# Drop Context Action Node
#############################################
class DropContextAction(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        history = shared.get("history", [])
        last_action = history[-1]
        file_path = last_action["params"].get("target_file")

        if not file_path:
            raise ValueError("Missing target_file parameter")

        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, file_path) if working_dir else file_path

        return full_path

    def exec(self, file_path: str) -> str:
        # This execution just passes the file path to post, logic is in post as it modifies shared
        return file_path

    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: str) -> str:
        file_path = exec_res
        success = False
        message = "File not found in active context."

        if "active_file_context" in shared and file_path in shared["active_file_context"]:
            del shared["active_file_context"][file_path]
            success = True
            message = "File removed from active context."
            logger.info(f"File dropped from active context: {file_path}")

        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "message": message
            }

#############################################
# Semantic Search Action Node
#############################################
class SemanticSearchAction(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        history = shared.get("history", [])
        last_action = history[-1]
        query = last_action["params"].get("query")

        if not query:
            raise ValueError("Missing query parameter")

        logger.info(f"SemanticSearchAction: {query}")
        return query

    def exec(self, query: str) -> List[Dict[str, Any]]:
        # Call RAG retrieve
        try:
            results = retrieve(query)
            return results
        except Exception as e:
            logger.error(f"Semantic search failed: {e}")
            return []

    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: List[Dict[str, Any]]) -> str:
        success = True if exec_res else False

        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "results": exec_res
            }

#############################################
# Grep Search Action Node
#############################################
class GrepSearchAction(Node):
    def prep(self, shared: Dict[str, Any]) -> Dict[str, Any]:
        # Get parameters from the last history entry
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        params = last_action["params"]
        
        if "query" not in params:
            raise ValueError("Missing query parameter")
        
        # Use the reason for logging instead of explanation
        reason = last_action.get("reason", "No reason provided")
        logger.info(f"GrepSearchAction: {reason}")
        
        # Ensure paths are relative to working directory
        working_dir = shared.get("working_dir", "")
        
        return {
            "query": params["query"],
            "case_sensitive": params.get("case_sensitive", False),
            "include_pattern": params.get("include_pattern"),
            "exclude_pattern": params.get("exclude_pattern"),
            "working_dir": working_dir
        }
    
    def exec(self, params: Dict[str, Any]) -> Tuple[bool, List[Dict[str, Any]]]:
        # Use current directory if not specified
        working_dir = params.pop("working_dir", "")
        
        # Call grep_search utility which returns (success, matches)
        return grep_search(
            query=params["query"],
            case_sensitive=params.get("case_sensitive", False),
            include_pattern=params.get("include_pattern"),
            exclude_pattern=params.get("exclude_pattern"),
            working_dir=working_dir
        )
    
    def post(self, shared: Dict[str, Any], prep_res: Dict[str, Any], exec_res: Tuple[bool, List[Dict[str, Any]]]) -> str:
        matches, success = exec_res
        
        # Update the result in the last history entry
        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "matches": matches
            }

#############################################
# List Directory Action Node
#############################################
class ListDirAction(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        # Get parameters from the last history entry
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        path = last_action["params"].get("relative_workspace_path", ".")
        
        # Use the reason for logging instead of explanation
        reason = last_action.get("reason", "No reason provided")
        logger.info(f"ListDirAction: {reason}")
        
        # Ensure path is relative to working directory
        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, path) if working_dir else path
        
        return full_path
    
    def exec(self, path: str) -> Tuple[bool, str]:        
        # Call list_dir utility which now returns (success, tree_str)
        success, tree_str = list_dir(path)
        
        return success, tree_str
    
    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: Tuple[bool, str]) -> str:
        success, tree_str = exec_res
        
        # Update the result in the last history entry with the new structure
        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "tree_visualization": tree_str
            }

#############################################
# Delete File Action Node
#############################################
class DeleteFileAction(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        # Get parameters from the last history entry
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        file_path = last_action["params"].get("target_file")
        
        if not file_path:
            raise ValueError("Missing target_file parameter")
        
        # Use the reason for logging instead of explanation
        reason = last_action.get("reason", "No reason provided")
        logger.info(f"DeleteFileAction: {reason}")
        
        # Ensure path is relative to working directory
        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, file_path) if working_dir else file_path
        
        return full_path
    
    def exec(self, file_path: str) -> Tuple[bool, str]:
        # Call delete_file utility which returns (success, message)
        return delete_file(file_path)
    
    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: Tuple[bool, str]) -> str:
        success, message = exec_res

        # Update the result in the last history entry
        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": success,
                "message": message
            }

#############################################
# Read Target File Node (Edit Agent)
#############################################
class ReadTargetFileNode(Node):
    def prep(self, shared: Dict[str, Any]) -> str:
        # Get parameters from the last history entry
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        file_path = last_action["params"].get("target_file")
        
        if not file_path:
            raise ValueError("Missing target_file parameter")
        
        # Ensure path is relative to working directory
        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, file_path) if working_dir else file_path
        
        return full_path
    
    def exec(self, file_path: str) -> Tuple[str, bool]:
        # Call read_file utility which returns (content, success)
        return read_file(file_path)
    
    def post(self, shared: Dict[str, Any], prep_res: str, exec_res: Tuple[str, bool]) -> str:
        content, success = exec_res
        logger.info("ReadTargetFileNode: File read completed for editing")
        
        # Store file content in the history entry
        history = shared.get("history", [])
        if history:
            history[-1]["file_content"] = content
        
#############################################
# Analyze and Plan Changes Node
#############################################
class AnalyzeAndPlanNode(Node):
    def prep(self, shared: Dict[str, Any]) -> Dict[str, Any]:
        # Get history
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        file_content = last_action.get("file_content")
        instructions = last_action["params"].get("instructions")
        code_edit = last_action["params"].get("code_edit")
        
        if not file_content:
            raise ValueError("File content not found")
        if not instructions:
            raise ValueError("Missing instructions parameter")
        if not code_edit:
            raise ValueError("Missing code_edit parameter")
        
        return {
            "file_content": file_content,
            "instructions": instructions,
            "code_edit": code_edit
        }
    
    def exec(self, params: Dict[str, Any]) -> List[Dict[str, Any]]:
        file_content = params["file_content"]
        instructions = params["instructions"]
        code_edit = params["code_edit"]
        
        # File content as lines
        file_lines = file_content.split('\n')
        total_lines = len(file_lines)
        
        # Generate a prompt for the LLM to analyze the edit using YAML instead of JSON
        prompt = f"""
As a code editing assistant, I need to convert the following code edit instruction 
and code edit pattern into specific edit operations (start_line, end_line, replacement).

FILE CONTENT:
{file_content}

EDIT INSTRUCTIONS: 
{instructions}

CODE EDIT PATTERN (markers like "// ... existing code ..." indicate unchanged code):
{code_edit}

Analyze the file content and the edit pattern to determine exactly where changes should be made. 
Be very careful with start and end lines. They are 1-indexed and inclusive. These will be REPLACED, not APPENDED!
If you want APPEND, just copy that line as the first line of the replacement.
Return a YAML object with your reasoning and an array of edit operations:

```yaml
reasoning: |
  First explain your thinking process about how you're interpreting the edit pattern.
  Explain how you identified where the edits should be made in the original file.
  Describe any assumptions or decisions you made when determining the edit locations. 
  You need to be very precise with the start and end lines! Reason why not 1 line before or after the start and end lines.

operations:
  - start_line: 10
    end_line: 15
    replacement: |
      def process_file(filename):
          # New implementation with better error handling
          try:
              with open(filename, 'r') as f:
                  return f.read()
          except FileNotFoundError:
              return None
              
  - start_line: 25
    end_line: 25
    replacement: |
      logger.info("File processing completed")
```

For lines that include "// ... existing code ...", do not include them in the replacement.
Instead, identify the exact lines they represent in the original file and set the line 
numbers accordingly. Start_line and end_line are 1-indexed.

If the instruction indicates content should be appended to the file, set both start_line and end_line 
to the maximum line number + 1, which will add the content at the end of the file.
"""
        
        # Call LLM to analyze
        response = call_llm(prompt)

        # Look for YAML structure in the response
        yaml_content = ""
        if "```yaml" in response:
            yaml_blocks = response.split("```yaml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```yml" in response:
            yaml_blocks = response.split("```yml")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].split("```")[0].strip()
        elif "```" in response:
            # Try to extract from generic code block
            yaml_blocks = response.split("```")
            if len(yaml_blocks) > 1:
                yaml_content = yaml_blocks[1].strip()
        
        if yaml_content:
            decision = yaml.safe_load(yaml_content)
            # Validate the required fields
            if "reasoning" not in decision or "operations" not in decision:
                return {"reasoning": "Missing required fields from LLM response.", "operations": []}
            # Ensure operations is a list
            if not isinstance(decision["operations"], list):
                return {"reasoning": "Operations is not a list.", "operations": []}
            valid_ops = []
            for op in decision["operations"]:
                # All required keys must be present
                if not all(k in op for k in ("start_line", "end_line", "replacement")):
                    continue
                # If appending, allow start_line = end_line = total_lines + 1
                if op["start_line"] == op["end_line"] == total_lines + 1:
                    valid_ops.append(op)
                    continue
                # Only allow valid in-range edits
                if (
                    1 <= op["start_line"] <= total_lines and
                    1 <= op["end_line"] <= total_lines and
                    op["start_line"] <= op["end_line"]
                ):
                    valid_ops.append(op)
            # If no valid operations, return empty edits
            if not valid_ops:
                return {"reasoning": decision.get("reasoning", "No valid edits found."), "operations": []}
            decision["operations"] = valid_ops
            return decision
        else:
            return {"reasoning": "No YAML object found in response", "operations": []}
    
    def post(self, shared: Dict[str, Any], prep_res: Dict[str, Any], exec_res: Dict[str, Any]) -> str:
        # Store reasoning and edit operations in shared
        shared["edit_reasoning"] = exec_res.get("reasoning", "")
        shared["edit_operations"] = exec_res.get("operations", [])
        


#############################################
# Apply Changes Batch Node
#############################################
class ApplyChangesNode(BatchNode):
    def prep(self, shared: Dict[str, Any]) -> List[Dict[str, Any]]:
        # Get edit operations
        edit_operations = shared.get("edit_operations", [])
        if not edit_operations:
            logger.warning("No edit operations found")
            return []
        
        # Sort edit operations in descending order by start_line
        # This ensures that line numbers remain valid as we edit from bottom to top
        sorted_ops = sorted(edit_operations, key=lambda op: op["start_line"], reverse=True)
        
        # Get target file from history
        history = shared.get("history", [])
        if not history:
            raise ValueError("No history found")
        
        last_action = history[-1]
        target_file = last_action["params"].get("target_file")
        
        if not target_file:
            raise ValueError("Missing target_file parameter")
        
        # Ensure path is relative to working directory
        working_dir = shared.get("working_dir", "")
        full_path = os.path.join(working_dir, target_file) if working_dir else target_file
        
        # Attach file path to each operation
        for op in sorted_ops:
            op["target_file"] = full_path
        
        return sorted_ops
    
    def exec(self, op: Dict[str, Any]) -> Tuple[bool, str]:
        # Call replace_file utility which returns (success, message)
        return replace_file(
            target_file=op["target_file"],
            start_line=op["start_line"],
            end_line=op["end_line"],
            content=op["replacement"]
        )
    
    def post(self, shared: Dict[str, Any], prep_res: List[Dict[str, Any]], exec_res_list: List[Tuple[bool, str]]) -> str:
        # Check if all operations were successful
        all_successful = all(success for success, _ in exec_res_list)
        
        # Format results for history
        result_details = [
            {"success": success, "message": message} 
            for success, message in exec_res_list
        ]
        
        # Update edit result in history
        history = shared.get("history", [])
        if history:
            history[-1]["result"] = {
                "success": all_successful,
                "operations": len(exec_res_list),
                "details": result_details,
                "reasoning": shared.get("edit_reasoning", "")
            }
        
        # Clear edit operations and reasoning after processing
        shared.pop("edit_operations", None)
        shared.pop("edit_reasoning", None)
        


#############################################
# Format Response Node
#############################################
class FormatResponseNode(Node):
    def prep(self, shared: Dict[str, Any]) -> List[Dict[str, Any]]:
        # Get history
        history = shared.get("history", [])
        
        return history
    
    def exec(self, history: List[Dict[str, Any]]) -> str:
        # If no history, return a generic message
        if not history:
            return "No actions were performed."
        
        # Generate a summary of actions for the LLM using the utility function
        actions_summary = format_history_summary(history)
        
        # Prompt for the LLM to generate the final response
        prompt = f"""
You are a coding assistant. You have just performed a series of actions based on the 
user's request. Summarize what you did in a clear, helpful response.

Here are the actions you performed:
{actions_summary}

Generate a comprehensive yet concise response that explains:
1. What actions were taken
2. What was found or modified
3. Any next steps the user might want to take

IMPORTANT: 
- Focus on the outcomes and results, not the specific tools used
- Write as if you are directly speaking to the user
- When providing code examples or structured information, use YAML format enclosed in triple backticks
"""
        
        # Call LLM to generate response
        response = call_llm(prompt)
        
        return response
    
    def post(self, shared: Dict[str, Any], prep_res: List[Dict[str, Any]], exec_res: str) -> str:
        logger.info(f"###### Final Response Generated ######\n{exec_res}\n###### End of Response ######")
        
        # Store response in shared
        shared["response"] = exec_res
        
        return "done"

#############################################
# Edit Agent Flow
#############################################
def create_edit_agent() -> Flow:
    # Create nodes
    read_target = ReadTargetFileNode()
    analyze_plan = AnalyzeAndPlanNode()
    apply_changes = ApplyChangesNode()
    
    # Connect nodes using default action (no named actions)
    read_target >> analyze_plan
    analyze_plan >> apply_changes
    
    # Create flow
    return Flow(start=read_target)

#############################################
# Main Flow
#############################################
def create_main_flow() -> Flow:
    # Create nodes
    planner_agent = PlannerAgent()
    context_bootstrapper = ContextBootstrapperNode()

    main_agent = MainDecisionAgent()
    add_context_action = AddToContextAction()
    drop_context_action = DropContextAction()
    semantic_search_action = SemanticSearchAction()
    grep_action = GrepSearchAction()
    list_dir_action = ListDirAction()
    delete_action = DeleteFileAction()
    edit_agent = create_edit_agent()
    format_response = FormatResponseNode()
    
    # New sequence: Planner -> Bootstrapper -> Main Agent
    planner_agent >> context_bootstrapper
    context_bootstrapper >> main_agent

    # Connect main agent to action nodes
    main_agent - "add_to_context" >> add_context_action
    main_agent - "drop_context" >> drop_context_action
    main_agent - "semantic_search" >> semantic_search_action
    main_agent - "grep_search" >> grep_action
    main_agent - "list_dir" >> list_dir_action
    main_agent - "delete_file" >> delete_action
    main_agent - "edit_file" >> edit_agent
    main_agent - "finish" >> format_response
    
    # Connect action nodes back to main agent using default action
    add_context_action >> main_agent
    drop_context_action >> main_agent
    semantic_search_action >> main_agent
    grep_action >> main_agent
    list_dir_action >> main_agent
    delete_action >> main_agent
    edit_agent >> main_agent
    
    # Create flow
    return Flow(start=planner_agent)

# Create the main flow
coding_agent_flow = create_main_flow()