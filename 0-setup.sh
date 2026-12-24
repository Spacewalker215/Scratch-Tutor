#!/bin/bash
# Adds the tutor to the copy of Scratch in the dev container. It is safe to run this again at any time.
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -z "$SCRATCH_SRC_HOME" ]; then
    echo "Error: SCRATCH_SRC_HOME is not set. Open this project in its Codespace or dev container."
    exit 1
fi
VM="$SCRATCH_SRC_HOME/scratch-vm"
GUI="$SCRATCH_SRC_HOME/scratch-gui"

echo "Resetting the Scratch files this project changes"
git -C "$VM" checkout -- package.json package-lock.json webpack.config.js src/extension-support/extension-manager.js
git -C "$GUI" checkout -- webpack.config.js src/lib/libraries/extensions/index.jsx \
    src/components/cards/cards.jsx src/containers/cards.jsx src/containers/tips-library.jsx

echo "Adding the tutor to Scratch"
git -C "$VM" apply "$DIR/patches/scratch-vm.patch"
git -C "$GUI" apply "$DIR/patches/scratch-gui.patch"
ln -sfn "$DIR/your-scratch-extension" "$VM/src/extensions/your-scratch-extension"

IMAGES="$GUI/src/lib/libraries/extensions/yourextension"
mkdir -p "$IMAGES"
ln -sfn "$DIR/your-extension-background.png" "$IMAGES/your-extension-background.png"
ln -sfn "$DIR/your-extension-icon.png" "$IMAGES/your-extension-icon.png"

echo "Getting current versions of the packages that end up in the page"
(cd "$DIR/scratch-updates" && npm ci --ignore-scripts --no-fund --loglevel=error)

touch "$SCRATCH_SRC_HOME/patched"
echo "Done"
