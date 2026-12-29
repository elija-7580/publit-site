# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Regenerate all editorial pages and shared chrome in dependency order."""
from pathlib import Path
import subprocess
import sys
ROOT=Path(__file__).resolve().parent.parent
GENERATORS=("airports","discover","partner","ueber","chrome","tourism","places","lines","local","wiki","airports","landing","english_pages","english_home","chrome","discover","landing","english_pages","english_home")
for generator in GENERATORS:
    subprocess.run([sys.executable, f"tools/{generator}.py"], cwd=ROOT,check=True)
