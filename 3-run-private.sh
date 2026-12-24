#!/bin/bash
# Serves the built editor on port 8000, for this computer or Codespace only.
set -e

if [ ! -f "$SCRATCH_SRC_HOME/scratch-gui/build/index.html" ]; then
    echo "The editor hasn't been built yet. Run ./5-compile.sh in the Codespace or dev container."
    exit 1
fi

echo "Open the editor at http://localhost:8000 (in a Codespace, use the Ports tab). Press Ctrl+C to stop."
python3 -m http.server 8000 --bind 127.0.0.1 -d "$SCRATCH_SRC_HOME/scratch-gui/build"
