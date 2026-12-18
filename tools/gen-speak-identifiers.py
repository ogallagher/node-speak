#!/usr/bin/env python3
"""Generates node-speak's files from the word lists in packages/nspeak-identifiers.

- src/node_speak_identifiers.h: the vocabulary that node-speak registers with
  v8::V8::SetEmbedderIdentifiers(), made by v8-speak's generator.
- lib/internal/speak/cjs_words.js: the dialect spellings of the words that
  cjs-module-lexer matches as text (see lib/internal/speak/cjs_lexer.js).
- lib/internal/speak/repl_words.js: the dialect spellings of the REPL's
  commands (see lib/internal/speak/repl.js), from the word lists and
  tools/speak/repl-commands-<dialect>.txt.

With --check, changes nothing and exits 1 if a file is out of date, or if the
package version does not start with the nspeak version (src/node_version.h).
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACKAGE = ROOT / "packages" / "nspeak-identifiers"
V8 = ROOT / "deps" / "v8-speak"
PARSING = V8 / "src" / "parsing"
GENERATOR = V8 / "tools" / "gen-keywords" / "gen-identifiers-gen-h.py"
HEADER = ROOT / "src" / "node_speak_identifiers.h"
CJS_WORDS = ROOT / "lib" / "internal" / "speak" / "cjs_words.js"
REPL_WORDS = ROOT / "lib" / "internal" / "speak" / "repl_words.js"
REPL_COMMANDS = ROOT / "tools" / "speak"

# Words that cjs-module-lexer matches as text, besides keywords: what it needs
# to find exports and reexports in CommonJS source.
LEXER_WORDS = [
    "Object", "call", "defineProperty", "enumerable", "exports", "forEach",
    "hasOwnProperty", "keys", "module", "prototype", "require", "value",
]

# The commands that lib/repl.js defines for every REPL.
REPL_COMMAND_NAMES = ["break", "clear", "editor", "exit", "help", "load", "save"]

# Words that the REPL's completion writes into code it evaluates, or matches as
# text: `try { expr } catch {}`, require('...'), import('...') and
# fs.promises.
REPL_TEXT_WORDS = ["catch", "import", "promises", "require", "try"]


def entries(path):
  """Returns [(first, second)] from a "first, second" list, without comments
  and the other lines of a gperf input."""
  result = []
  for line in path.read_text(encoding="utf-8").splitlines():
    line = line.strip()
    if not re.match(r"[^#%\s][^,]*, ", line):
      continue
    first, second = [part.strip() for part in line.split(",", 1)]
    result.append((first, second))
  return result


def dialects():
  """Returns the dialects other than js-eng that v8-speak has lists for, as
  their list suffixes (spa)."""
  return sorted(
      p.stem.split("-", 1)[1]
      for p in (PARSING / "identifiers").glob("identifiers-*.txt")
      if p.stem != "identifiers-eng")


def spellings(directory, dialect):
  """Returns {canonical: spelling} from a pair of identifier lists. Canonical
  names that are js-eng keywords take the dialect's keyword spelling."""
  path = directory / f"identifiers-{dialect}.txt"
  if not path.exists():
    return {}
  return {canonical: spelling for spelling, canonical in entries(path)}


def keywords(dialect):
  """Returns {spelling: js-eng keyword} for a dialect's keywords. Leaves out
  tokens that several js-eng words share (the future reserved words), which
  the lexer does not match."""
  english = {}
  for word, token in entries(PARSING / "keywords" / "keywords-eng.txt"):
    english[token] = None if token in english else word
  result = {}
  for spelling, token in entries(PARSING / "keywords" / f"keywords-{dialect}.txt"):
    if english.get(token) and spelling != english[token]:
      result.setdefault(spelling, english[token])
  return result


def speller(dialect):
  """Returns a function that spells a canonical name in |dialect|: Node's
  spelling, else V8's, else the keyword's, else the name itself."""
  v8 = spellings(PARSING / "identifiers", dialect)
  node = spellings(PACKAGE, dialect)
  # Canonical names that are keywords take keyword spellings.
  english_kw = {english: spelling
                for spelling, english in keywords(dialect).items()}

  def spell(name):
    return node.get(name) or v8.get(name) or english_kw.get(name) or name

  return spell


def js_literal(value, indent=""):
  """Returns |value|, nested dicts of strings, as a JavaScript literal in
  lib/'s style: single quotes, trailing commas, and keys quoted only where an
  object has a key that is not an ASCII identifier (quote-props consistent)."""
  if isinstance(value, str):
    return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"
  if not value:
    return "{}"
  keys = sorted(value)
  quote = not all(re.fullmatch(r"[A-Za-z_$][A-Za-z0-9_$]*", k) for k in keys)
  inner = indent + "  "
  lines = [f"{inner}{js_literal(k) if quote else k}: "
           f"{js_literal(value[k], inner)},"
           for k in keys]
  return "{\n" + "\n".join(lines) + f"\n{indent}}}"


def js_module(table, comment):
  """Returns the source of a generated module that exports |table|, under
  |comment|, its header comment."""
  return f"""'use strict';

{comment}

/* eslint-disable node-core/non-ascii-character */

module.exports = {js_literal(table)};
"""


def cjs_words():
  """Returns the source of lib/internal/speak/cjs_words.js."""
  protocol = [name for category, name in
              entries(PARSING / "identifiers" / "categories.txt")
              if category == "protocol"]
  table = {}
  for dialect in dialects():
    spell = speller(dialect)
    table[f"js-{dialect}"] = {
        "keywords": keywords(dialect),
        "protocol": {spell(n): n for n in protocol if spell(n) != n},
        "words": {spell(n): n for n in LEXER_WORDS if spell(n) != n},
    }
  return js_module(table, """\
// This file is generated by tools/gen-speak-identifiers.py from v8-speak's
// word lists and packages/nspeak-identifiers. Do not edit it.
//
// For each dialect: its keywords, the spellings of protocol names, and of the
// other words that cjs-module-lexer matches as text, each mapped to js-eng.""")


def repl_words():
  """Returns the source of lib/internal/speak/repl_words.js, or raises
  ValueError for a list that names no REPL command or repeats a spelling."""
  table = {}
  for dialect in dialects():
    path = REPL_COMMANDS / f"repl-commands-{dialect}.txt"
    listed = {}
    if path.exists():
      for spelling, command in entries(path):
        if command not in REPL_COMMAND_NAMES:
          raise ValueError(f"{path.relative_to(ROOT)}: {command} is not a "
                           "REPL command")
        listed[command] = spelling
    spell = speller(dialect)
    commands = {}
    for command in REPL_COMMAND_NAMES:
      spelling = listed.get(command) or spell(command)
      if spelling != command:
        commands[command] = spelling
    if len(set(commands.values())) != len(commands):
      raise ValueError(f"js-{dialect}: two REPL commands share a spelling: "
                       f"{commands}")
    words = {n: spell(n) for n in REPL_TEXT_WORDS if spell(n) != n}
    if commands or words:
      table[f"js-{dialect}"] = {"commands": commands, "words": words}
  return js_module(table, """\
// This file is generated by tools/gen-speak-identifiers.py from the word lists
// and tools/speak/repl-commands-<dialect>.txt. Do not edit it.
//
// For each dialect: its spellings of the REPL's commands, and of the words
// that the REPL's completion uses in code, by their js-eng names, where they
// differ.""")


def node_version():
  text = (ROOT / "src" / "node_version.h").read_text()
  values = dict(re.findall(r"#define (NODE_(?:SPEAK_)?(?:MAJOR|MINOR|PATCH)_VERSION) (\d+)", text))
  node = ".".join(values[f"NODE_{p}_VERSION"] for p in ("MAJOR", "MINOR", "PATCH"))
  speak = ".".join(values[f"NODE_SPEAK_{p}_VERSION"] for p in ("MAJOR", "MINOR", "PATCH"))
  return f"{node}-speak.{speak}"


def main():
  parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
  parser.add_argument("--check", action="store_true",
                      help="exit 1 if a generated file is out of date")
  args = parser.parse_args()

  problems = []
  version = json.loads((PACKAGE / "package.json").read_text())["version"]
  if not re.fullmatch(re.escape(node_version()) + r"\.\d+", version):
    problems.append(f"packages/nspeak-identifiers/package.json: version {version} "
                    f"is not {node_version()}.<counter>")

  command = [sys.executable, str(GENERATOR), "--embedder", str(PACKAGE),
             "--output", str(HEADER)]
  if args.check:
    command.append("--check")
  if subprocess.run(command).returncode != 0:
    problems.append(f"{HEADER.relative_to(ROOT)} is out of date or the lists "
                    "are invalid")

  for path, generate in [(CJS_WORDS, cjs_words), (REPL_WORDS, repl_words)]:
    try:
      source = generate()
    except ValueError as error:
      problems.append(str(error))
      continue
    if args.check:
      if not path.exists() or path.read_text(encoding="utf-8") != source:
        problems.append(f"{path.relative_to(ROOT)} is out of date")
    else:
      path.write_text(source, encoding="utf-8")

  for problem in problems:
    print(problem, file=sys.stderr)
  if problems and args.check:
    print("Run tools/gen-speak-identifiers.py to update.", file=sys.stderr)
  return 1 if problems else 0


if __name__ == "__main__":
  sys.exit(main())
