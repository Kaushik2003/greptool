import os
import logging
import json
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

# =========================
# Logging setup (unchanged)
# =========================

log_directory = os.getenv("LOG_DIR", "logs")
os.makedirs(log_directory, exist_ok=True)
log_file = os.path.join(
    log_directory,
    f"llm_calls_{datetime.now().strftime('%Y%m%d')}.log"
)

logger = logging.getLogger("llm_logger")
logger.setLevel(logging.INFO)

if not logger.handlers:
    file_handler = logging.FileHandler(log_file, encoding='utf-8')
    file_handler.setFormatter(
        logging.Formatter('%(asctime)s - %(levelname)s - %(message)s')
    )
    logger.addHandler(file_handler)

# =========================
# Cache (unchanged)
# =========================

cache_file = "llm_cache.json"

# =========================
# LLM call (OpenAI)
# =========================

def call_llm(prompt: str, use_cache: bool = True) -> str:
    logger.info(f"PROMPT: {prompt}")

    # -----------------
    # Cache read
    # -----------------
    if use_cache:
        cache = {}
        if os.path.exists(cache_file):
            try:
                with open(cache_file, "r") as f:
                    cache = json.load(f)
            except Exception:
                logger.warning("Failed to load cache, starting fresh")

        if prompt in cache:
            logger.info(f"Cache hit for prompt: {prompt[:50]}...")
            return cache[prompt]

    # -----------------
    # OpenAI call
    # -----------------
    from openai import OpenAI

    client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

    model = "gpt-4o"

    params = {
        "model": model,
        "messages": [
            {"role": "user", "content": prompt}
        ],
        "max_completion_tokens": 1200,
    }

    response = client.chat.completions.create(**params)

    response_text = response.choices[0].message.content

    # Handle empty or None responses
    if not response_text or not response_text.strip():
        logger.error("LLM returned empty response")
        raise ValueError("LLM returned empty response")

    logger.info(f"RESPONSE: {response_text}")

    # -----------------
    # Cache write
    # -----------------
    if use_cache:
        cache = {}
        if os.path.exists(cache_file):
            try:
                with open(cache_file, "r") as f:
                    cache = json.load(f)
            except Exception:
                pass

        cache[prompt] = response_text
        try:
            with open(cache_file, "w") as f:
                json.dump(cache, f)
            logger.info("Added to cache")
        except Exception as e:
            logger.error(f"Failed to save cache: {e}")

    return response_text


def clear_cache() -> None:
    if os.path.exists(cache_file):
        os.remove(cache_file)
        logger.info("Cache cleared")


if __name__ == "__main__":
    test_prompt = "Hello, how are you?"

    print("Making first call...")
    print(call_llm(test_prompt, use_cache=False))

    print("\nMaking second call with same prompt...")
    print(call_llm(test_prompt, use_cache=True))
