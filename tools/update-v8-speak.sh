#!/bin/sh
# Merge v8-speak changes into deps/v8, keeping Node's own V8 patches.
#
# Usage: tools/update-v8-speak.sh <v8-speak clone> [<theirs>] [<base>]
#
#   <v8-speak clone>  local git clone of v8-speak, with upstream V8 tags
#   <theirs>          v8-speak commit to merge (default: speak-main)
#   <base>            commit deps/v8-speak was last merged from (default: the one
#                     recorded in deps/v8-speak/V8_SPEAK_REVISION)
#
# For each file that changed between <base> and <theirs>, this runs a
# three-way merge with deps/v8-speak as ours. Files added or deleted in v8-speak are
# added or deleted in deps/v8. Conflicts are left as markers for review; the
# script lists them and exits with status 1. The merged commit is recorded in
# deps/v8-speak/V8_SPEAK_REVISION.
#
# include/v8-version.h keeps its modification time if only comments and
# V8_SPEAK_* values changed in it, because a newer one rebuilds nearly all of
# nspeak.

set -eu

if [ $# -lt 1 ]; then
  sed -n '4,10p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
fi

V8_SPEAK=$1
DEPS_V8=${DEPS_V8:-$(cd "$(dirname "$0")/../deps/v8-speak" && pwd)}
THEIRS=$(git -C "$V8_SPEAK" rev-parse --verify "${2:-speak-main}^{commit}")
BASE=${3:-$(cat "$DEPS_V8/V8_SPEAK_REVISION")}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# v8-speak files that only apply to its own GN build and workspace.
SKIP='^(AGENTS\.md|CLAUDE\.md|GEMINI\.md)$'

# Print a version header without comments, blank lines and V8_SPEAK_* values.
version_code() {
  sed -e 's|[[:space:]]*//.*||' -e '/^#define V8_SPEAK_/d' \
      -e '/^[[:space:]]*$/d' "$1"
}

VERSION_H="$DEPS_V8/include/v8-version.h"
cp -p "$VERSION_H" "$TMP/v8-version.h"

conflicts=0
git -C "$V8_SPEAK" diff --no-renames --name-status "$BASE" "$THEIRS" > "$TMP/changes"
while read -r status path; do
  if printf '%s\n' "$path" | grep -Eq "$SKIP"; then
    continue
  fi
  dst="$DEPS_V8/$path"
  case "$status" in
    A)
      mkdir -p "$(dirname "$dst")"
      git -C "$V8_SPEAK" show "$THEIRS:$path" > "$dst"
      ;;
    D)
      rm -f "$dst"
      ;;
    M)
      if [ ! -e "$dst" ]; then
        # Node does not vendor this file.
        continue
      fi
      git -C "$V8_SPEAK" show "$BASE:$path" > "$TMP/base"
      git -C "$V8_SPEAK" show "$THEIRS:$path" > "$TMP/theirs"
      if ! git merge-file -L deps/v8-speak -L "$BASE" -L "v8-speak $THEIRS" \
          "$dst" "$TMP/base" "$TMP/theirs"; then
        echo "conflict: deps/v8-speak/$path"
        conflicts=1
      fi
      ;;
  esac
  if [ "$status" != D ] && \
      git -C "$V8_SPEAK" ls-tree "$THEIRS" -- "$path" | grep -q '^100755'; then
    chmod +x "$dst"
  fi
done < "$TMP/changes"

version_code "$TMP/v8-version.h" > "$TMP/version-before"
version_code "$VERSION_H" > "$TMP/version-after"
if cmp -s "$TMP/version-before" "$TMP/version-after"; then
  # Restore the earlier time rather than a fixed old one, so that a rebuild
  # still pending from a previous update isn't lost.
  touch -r "$TMP/v8-version.h" "$VERSION_H"
  # Rebuild the files that use V8_SPEAK_* values. nspeak itself has none.
  touch "$DEPS_V8/src/d8/d8.cc"
fi

echo "$THEIRS" > "$DEPS_V8/V8_SPEAK_REVISION"
echo "Merged v8-speak $THEIRS into deps/v8-speak (base $BASE)."
if [ "$conflicts" -ne 0 ]; then
  echo "Next: resolve the conflicts listed above."
fi
exit $conflicts
