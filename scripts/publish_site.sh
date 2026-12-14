#!/usr/bin/env bash
set -euo pipefail

# Run from Source with _site/ built and Published checked out at published/.
test -f _site/index.html
test -f _site/.nojekyll
test -e published/.git
cp PUBLISHED_README.md _site/README.md

# Compare content, including deletions, independently of the build timestamp.
changes="$(rsync -rcni --delete --exclude='.git' --exclude='/build-info.json' _site/ published/)"
if [[ -z "$changes" ]] && [[ -f published/build-info.json ]]; then
  echo 'Static output unchanged'
  exit 0
fi

SOURCE_SHA="$(git rev-parse HEAD)"
export SOURCE_SHA
python3 - <<'PY'
import json
import os
from datetime import datetime, timezone
from pathlib import Path

info = {
    "source_repository": os.environ["GITHUB_REPOSITORY"],
    "source_sha": os.environ["SOURCE_SHA"],
    "source_run": f'{os.environ["GITHUB_SERVER_URL"]}/{os.environ["GITHUB_REPOSITORY"]}/actions/runs/{os.environ["GITHUB_RUN_ID"]}',
    "built_at": datetime.now(timezone.utc).isoformat(),
}
Path("_site/build-info.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
PY

rsync -a --delete --exclude='.git' _site/ published/
git -C published add -A
if git -C published diff --cached --quiet -- . ':(exclude)build-info.json' &&
    git -C published cat-file -e HEAD:build-info.json; then
  git -C published restore --staged --worktree -- build-info.json
  echo 'Static output unchanged'
  exit 0
fi
git -C published commit -m "Publish source $SOURCE_SHA"
git -C published push origin HEAD:main
