from pathlib import Path

_API_DIR = Path(__file__).resolve().parent

# Local monorepo: skyvault/apps/api → .env at skyvault/.env
_monorepo_root = _API_DIR.parents[1] if len(_API_DIR.parents) > 1 else None
if _monorepo_root and (_monorepo_root / ".env").is_file():
    PROJECT_ROOT = _monorepo_root
else:
    PROJECT_ROOT = _API_DIR

ENV_FILE = PROJECT_ROOT / ".env"
