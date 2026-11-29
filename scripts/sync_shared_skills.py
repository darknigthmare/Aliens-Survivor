#!/usr/bin/env python3
"""Migrate shared source-repo skills safely; this is not plugin installation.

Default mode prints missing files. --apply copies only absent files, never
overwrites a local file, does not remove anything and never executes a plugin.
External network and git are required; cloned sources live in a temporary dir.
"""
from __future__ import annotations

import argparse
import pathlib
import shutil
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCES = {
    "aliens-tantalus-frontier": {
        "revision": "0a8deacfe73daafa932a4b42e4ddb7c65071a65e",
        "scopes": [".agents/skills", ".claude/skills"],
    },
    "yautja-la-longue-chasse": {
        "revision": "63b49bdaa840fafdef2d7b9f717f3d1170eb277b",
        "scopes": [".agents/skills", ".claude/skills", ".claude/agents",
                   ".claude/docs", ".claude/hooks", ".claude/scripts",
                   ".claude/CCGS-LICENSE"],
    },
}

def git(*args: str) -> str:
    return subprocess.check_output(
        ["git", *args], text=True, stderr=subprocess.PIPE
    ).strip()

def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--apply", action="store_true", help="Copy missing files (otherwise dry-run)")
    p.add_argument("--with-support", action="store_true", help="Include Claude Code agents/docs/hooks/scripts and MIT license")
    opts = p.parse_args()
    added = collisions = 0
    with tempfile.TemporaryDirectory(prefix="aliens-survivor-skills-") as td:
        for name, info in SOURCES.items():
            checkout = pathlib.Path(td) / name
            git("clone", "--filter=blob:none", "--sparse", "--depth=1",
                "https://github.com/darknigthmare/" + name + ".git", str(checkout))
            revision = info["revision"]
            if git("-C", str(checkout), "rev-parse", "HEAD") != revision:
                git("-C", str(checkout), "fetch", "--depth=1", "origin", revision)
                git("-C", str(checkout), "checkout", "--detach", revision)
            scopes = info["scopes"]
            if not opts.with_support:
                scopes = [s for s in scopes if s in (".agents/skills", ".claude/skills")]
            # Cone mode accepts directories; root files of ancestor dirs are included.
            sparse_dirs = [s for s in scopes if s != ".claude/CCGS-LICENSE"]
            git("-C", str(checkout), "sparse-checkout", "set", *sparse_dirs)
            for scope in scopes:
                source = checkout / scope
                candidates = sorted(source.rglob("*")) if source.is_dir() else [source]
                for src in candidates:
                    if not src.is_file() or src.is_symlink():
                        continue
                    rel = src.relative_to(checkout)
                    target = ROOT / rel
                    if target.exists():
                        if target.is_file() and target.read_bytes() != src.read_bytes():
                            print("COLLISION (untouched):", rel, "source:", name)
                            collisions += 1
                        continue
                    print("ADD:", rel, "source:", name, "DRY-RUN" if not opts.apply else "")
                    added += 1
                    if opts.apply:
                        target.parent.mkdir(parents=True, exist_ok=True)
                        shutil.copy2(src, target)
    print(f"Missing files found={added}; local conflicts={collisions}; mode={'apply' if opts.apply else 'dry-run'}")
    print("Guides on disk do not imply installed plugins or a playable build.")

if __name__ == "__main__":
    main()
