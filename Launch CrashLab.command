#!/bin/zsh
set -eu
cd "$(dirname "$0")"
crashlab_node="$(command -v node || true)"
if [[ -z "$crashlab_node" ]]; then
  crashlab_node="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
fi
if [[ ! -x "$crashlab_node" ]]; then
  print "Install Node.js 24 from https://nodejs.org, then open this launcher again."
  read -k 1
  exit 1
fi
print "CrashLab private second look: http://127.0.0.1:4318"
print "Leave this window running. Press Control-C to stop."
exec "$crashlab_node" --env-file-if-exists=.env server/index.mjs
