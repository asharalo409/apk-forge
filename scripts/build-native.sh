#!/usr/bin/env bash
# APK Forge — native Android project builder (runs inside the build job only).
# Usage: build-native.sh <projectRoot> <debug|release> [apk|aab|both]
# Prints APK_PATH=<path> and/or AAB_PATH=<path> on success. Original project
# files are preserved: the build runs in a copied working directory when
# APK_FORGE_WORKDIR is set.
set -euo pipefail

ROOT="${1:?project root is required}"
BUILD_TYPE="${2:-debug}"
FORMAT="${3:-apk}"

if [ -n "${APK_FORGE_WORKDIR:-}" ]; then
  echo "Copying project to isolated work directory..."
  mkdir -p "$APK_FORGE_WORKDIR"
  cp -a "$ROOT/." "$APK_FORGE_WORKDIR/"
  ROOT="$APK_FORGE_WORKDIR"
fi

cd "$ROOT"

if [ ! -f "./gradlew" ]; then
  echo "ERROR: gradlew not found. The ZIP must contain a complete Android Studio / Gradle project." >&2
  exit 3
fi
chmod +x ./gradlew

if [ "$BUILD_TYPE" = "release" ]; then
  VARIANT="Release"
else
  VARIANT="Debug"
fi

TASKS=()
case "$FORMAT" in
  apk)  TASKS+=("assemble$VARIANT") ;;
  aab)  TASKS+=("bundle$VARIANT") ;;
  both) TASKS+=("assemble$VARIANT" "bundle$VARIANT") ;;
  *) echo "ERROR: unknown format '$FORMAT' (expected apk, aab or both)." >&2; exit 2 ;;
esac

echo "Running Gradle tasks: ${TASKS[*]}"
./gradlew "${TASKS[@]}" --no-daemon --stacktrace

if [ "$FORMAT" = "apk" ] || [ "$FORMAT" = "both" ]; then
  APK="$(find . -path ./node_modules -prune -o -name '*.apk' -print | grep -i "$BUILD_TYPE" | head -n 1 || true)"
  if [ -z "$APK" ]; then
    APK="$(find . -name '*.apk' | head -n 1 || true)"
  fi

  if [ -z "$APK" ] || [ ! -f "$APK" ]; then
    echo "ERROR: Gradle finished but no APK file was generated." >&2
    exit 4
  fi

  SIZE="$(stat -c%s "$APK" 2>/dev/null || stat -f%z "$APK")"
  if [ "$SIZE" -lt 50000 ]; then
    echo "ERROR: Generated APK is suspiciously small ($SIZE bytes); treating the build as failed." >&2
    exit 5
  fi

  echo "APK_PATH=$APK"
fi

if [ "$FORMAT" = "aab" ] || [ "$FORMAT" = "both" ]; then
  AAB="$(find . -path '*/outputs/bundle/*' -name '*.aab' | grep -i "$BUILD_TYPE" | head -n 1 || true)"
  if [ -z "$AAB" ]; then
    AAB="$(find . -name '*.aab' | head -n 1 || true)"
  fi

  if [ -z "$AAB" ] || [ ! -f "$AAB" ]; then
    echo "ERROR: Gradle finished but no AAB file was generated." >&2
    exit 4
  fi

  SIZE="$(stat -c%s "$AAB" 2>/dev/null || stat -f%z "$AAB")"
  if [ "$SIZE" -lt 50000 ]; then
    echo "ERROR: Generated AAB is suspiciously small ($SIZE bytes); treating the build as failed." >&2
    exit 5
  fi

  echo "AAB_PATH=$AAB"
fi
