#!/usr/bin/env python3
"""Launch the PCG dashboard (backend + frontend)."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "backend"))

from app import main  # noqa: E402

if __name__ == "__main__":
    main()
