#!/usr/bin/env python3
"""Optional read-first migration of shared skills from two PUBLIC sister repos.

Runs in dry-run mode by default. It NEVER overwrites a local file; --apply adds
only absent files and stops on content collisions. Clones into a temporary
directory with sparse checkout; external network and git are required.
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
    return subprocess.check_output(["git", *args], text=True, stderr=subprocess.PIPE).strip()

def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--apply", action="store_true", help="Copy only missing files; default is dry-run")
    p.add_argument("--with-support", action="store_true", help="Also copy Claude Code agents/docs/hooks/scripts; no settings.json")
    opts = p.parse_args()
    with tempfile.TemporaryDirectory(prefix="aliens-survivor-skills-") as td:
        for name, info in SOURCES.items():
            dst = pathlib.Path(td) / name
            url = "https://github.com/darknigthmare/" + name + ".git"
            git("clone", "--filter=blob:none", "--sparse", "--depth=1", url, str(dst))
            current = git("-C", str(dst), "rev-parse", "HEAD")
            if current != info["revision"]:
                git("-C", str(dst), "fetch", "--depth=1", "origin", info["revision"])
                git("-C", str(dst), "checkout", "--detach", info["revision"])
            scopes = info["scopes"]
            if not opts.with_support:
                scopes = [x for x in scopes if x.startswith(".agents/skills") or x.startswith(".claude/skills")]
            git("-C", str(dst), "sparse-checkout", "set", "--no-cone", *scopes)
            for scope in scopes:
                path = dst / scope
                paths = list(path.rglob("*")) if path.is_dir() else [path]
                for src in paths:
                    if not src.is_file() or src.is_symlink():
                        continue
                    rel = src.relative_to(dst)
                    # Preserve project-specific skills and avoid destructive overwrites.
                    out = ROOT / rel
                    if out.exists():
                        if out.is_file() and out.read_bytes() != src.read_bytes():
                            print("SKIP collision:", rel, "from", name)
                        continue
                    print("ADD", rel, "from", name, "(dry-run)" if not opts.apply else "")
                    if opts.apply:
                        out.parent.mkdir(parents=True, exist_ok=True)
                        shutil.copy2(src, out)
    print("Done. Guides copied are not equivalent to installed tools/plugins.")
if __name__ == "__main__":
    main()
