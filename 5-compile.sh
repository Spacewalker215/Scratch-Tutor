#!/bin/bash
# Does everything needed to try the tutor out: sets up Scratch, builds it, and runs it.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"

./0-setup.sh
./2-build.sh
./3-run-private.sh
