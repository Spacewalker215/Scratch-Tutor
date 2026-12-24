#!/bin/bash
# Runs the tests. They only need Node, so there is nothing to install.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"

node --test tests/
