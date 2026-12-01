#!/usr/bin/env bash

set -e

CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
package="release/cw-tool-bundle.vsix"

if [ ! -f "$package" ]; then
    echo "Missing $package. Pull the packaged release from Git or run bash local-build.sh on the build machine." >&2
    exit 1
fi

echo "Installing extension from $package..."
code --install-extension "$package"
