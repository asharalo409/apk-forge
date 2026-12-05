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

GRADLE_CMD="./gradlew"
if [ ! -f "./gradlew" ]; then
  # Some exported projects ship without the Gradle wrapper. Bootstrap a
  # Gradle distribution instead of failing: AGP 8.x needs Gradle 8.7+.
  GRADLE_VERSION="8.7"
  GRADLE_DIR="${RUNNER_TEMP:-/tmp}/apkforge-gradle-${GRADLE_VERSION}"
  if [ ! -x "$GRADLE_DIR/gradle-${GRADLE_VERSION}/bin/gradle" ]; then
    echo "gradlew not found in the ZIP — downloading Gradle ${GRADLE_VERSION}..."
    mkdir -p "$GRADLE_DIR"
    curl -fsSL "https://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip" -o "$GRADLE_DIR/gradle.zip"
    unzip -q "$GRADLE_DIR/gradle.zip" -d "$GRADLE_DIR"
  fi
  GRADLE_CMD="$GRADLE_DIR/gradle-${GRADLE_VERSION}/bin/gradle"
  echo "Using bootstrapped Gradle: $GRADLE_CMD"
else
  chmod +x ./gradlew
fi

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
"$GRADLE_CMD" "${TASKS[@]}" --no-daemon --stacktrace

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

  # Print an ABSOLUTE path: the workflow's validate step runs from the
  # workspace root, not from this (possibly copied) work directory, so a
  # relative path makes validation fail even though the build succeeded.
  echo "APK_PATH=$PWD/${APK#./}"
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

  echo "AAB_PATH=$PWD/${AAB#./}"
fi
