#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
clang++ --target=wasm32-unknown-unknown -nostdlib -std=c++17 -O3 -ffast-math -fno-exceptions -fno-rtti -c renderer/alpine.cpp -o "$tmp/alpine.o"
if command -v wasm-ld >/dev/null; then set -- wasm-ld; else set -- python -m ziglang wasm-ld; fi
"$@" --no-entry --export=render --export-memory --strip-all "$tmp/alpine.o" -o assets/alpine.wasm
