#!/bin/bash
# Builds the Scratch editor with the tutor inside it.
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -z "$SCRATCH_SRC_HOME" ]; then
    echo "Error: SCRATCH_SRC_HOME is not set. Open this project in its Codespace or dev container."
    exit 1
fi

# Scratch is built with an older webpack, which needs this on newer versions of Node.
export NODE_OPTIONS='--openssl-legacy-provider'

# The editor uses one file from a full build of the Scratch VM. The dev container already has it.
if [ ! -f "$SCRATCH_SRC_HOME/scratch-vm/dist/web/extension-worker.js" ]; then
    echo "Building the Scratch VM ..."
    cd "$SCRATCH_SRC_HOME/scratch-vm"
    ./node_modules/.bin/webpack --bail --display errors-only
fi

echo "Building the Scratch editor (this takes a minute or two) ..."
cd "$SCRATCH_SRC_HOME/scratch-gui"

rm -rf build
CI=true NODE_ENV=production ./node_modules/.bin/webpack --bail --display errors-only \
    --config "$DIR/scratch-updates/build.config.js"
echo "Built"
