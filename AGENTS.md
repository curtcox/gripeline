# AGENTS.md — working on gripeline

This is the shared guide for coding agents (Claude Code, Codex, Gemini CLI,
Cursor, Devin, Copilot, …) and people. `CLAUDE.md` and `GEMINI.md` only import
this file, so edit this one.

gripeline transpiles Graphviz `dot` files and [modl](https://modl.hashbin.page/)
diagrams into `bash`. The same file that draws a picture also runs as a
pipeline.

## Verify your change

```bash
make check                 # conformance fixtures + unit tests
make test FILTER=fanin     # only fixtures whose name contains "fanin"
make units                 # unit tests only
```

`make check` takes about 20 seconds and needs only `python3` and `bash`.
Without `make`, run the same commands directly:

```bash
GRIPELINE='python3 gripeline.py' python3 tests/run.py -q
python3 tests/test_units.py
```

A change is done when `make check` reports `0 failed`. Some checks skip
instead of failing when an optional tool is missing. Report which ones
skipped:

| optional tool | without it | with it |
|---|---|---|
| Graphviz `dot` | `dot-valid` falls back to a brace check | `dot -Tcanon` validates every `=== dot ===` |
| `node` + `../modl` (a `curtcox/modl` checkout) | modl parity checks skip | gripeline's modl parse must match modl's own parser exactly |

The Makefile sets `MODL_REPO=../modl` automatically if that checkout exists.
It currently detects `js/editor.js`; the checkout must also contain the
standalone `js/parse.js` and current vocabulary/corpus files. An old checkout
can therefore be selected and fail parity instead of skipping it. Set
`MODL_REPO` to a compatible checkout; see the verified revision and command in
[docs/MODL_PARITY.md](docs/MODL_PARITY.md). The older sibling was left unchanged.
To intentionally run without optional parity, use `make check MODL_REPO=`
and report that omission; it does not establish parser parity.
CI ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)) installs
both tools on Linux and runs the core suite on Linux, macOS and Windows with
Python 3.12, so keep code compatible with 3.12. CI also runs native portability
and installer checks and a separate editor browser job; `make check` covers
the conformance and unit suites only.

Other useful commands:

```bash
python3 tests/run.py --list                    # list every fixture
./gripeline build path/to/file.modl            # print the generated bash
./gripeline check path/to/file.dot             # static check only (exit 0 or 65)
./gripeline build --annotate=out.modl in.modl  # write a copy with diagnostics marked
python3 site/build.py                          # build the Pages site into site/_site/
```

## Hard rules

1. **Python standard library only.** No `pip install`, no `pydot` or
   `graphviz` packages, no `requirements.txt`. The `dot` and modl parsers are
   hand-written on purpose.
2. **[SPEC.md](SPEC.md) is normative.** The bash a graph produces *is* its
   meaning. If you change behavior, update the spec in the same change.
3. **dot and modl must agree.** Twin fixtures (cases with both `=== dot ===`
   and `=== modl ===`) must produce identical bash.
4. **Never edit a fixture just to make it pass.** `tests/cases/**/*.case` is
   the spec in executable form. If you think a fixture is wrong, say so and
   explain why. Don't change it quietly.
5. **Every bug fix adds a fixture** (or a unit test in
   [`tests/test_units.py`](tests/test_units.py) when a `.case` file can't
   express it). Write it first and watch it fail.
6. **gripeline's modl parser must match modl's parser** (`js/parse.js` in
   `curtcox/modl`) token for token. Port modl's behavior; don't reinterpret
   it.
7. **modl's grammar may change.** Keeping existing `.modl` files valid with the
   same meaning is preferred but not required. Say what any grammar change
   costs in compatibility.

## Repository map

| path | what it is |
|---|---|
| [`gripeline.py`](gripeline.py) | the whole transpiler, including the pure browser API, in one standard-library Python file |
| [`gripeline`](gripeline) | bash shim: `exec python3 gripeline.py "$@"` |
| [`SPEC.md`](SPEC.md) | language spec (Draft 0.4). §9 = static checks, §12 = example gallery, §14 = modl front end and `#gl` pragmas |
| [`tests/run.py`](tests/run.py) | conformance harness. Runs every `tests/cases/**/*.case` |
| [`tests/README.md`](tests/README.md) | **`.case` file format**, expect modes, and the checks. Read it before adding fixtures |
| [`tests/cases/`](tests/cases/) | success fixtures; names start with the SPEC section (`12_04_…`), `modl_…`, `extra_…`, or `run_…` |
| [`tests/cases/errors/`](tests/cases/errors/) | static-check error fixtures (`E01_…`–`E14_…`) and modl parse errors |
| [`tests/test_units.py`](tests/test_units.py) | stdlib `unittest`: annotate, id quoting, sniffing, share links, modl parity corpus |
| [`tests/modl_parse.cjs`](tests/modl_parse.cjs) | runs modl's real parser from `$MODL_REPO` for parity checks |
| [`site/build.py`](site/build.py) | builds the GitHub Pages site (spec with rendered SVGs + per-test pages) |
| [`docs/`](docs/README.md) | completed work and design records: original transpiler brief, modl front end/review, editor and portable execution |
| [`todo/`](todo/README.md) | plans for unfinished work and deferred proposals; their status is in [TASKS.md](TASKS.md) |

## Plans and completion records

- Start with [TASKS.md](TASKS.md) when looking for outstanding work (see Work tracking).
  Deferred proposals are not automatically authorized implementation tasks.
- Put new plans for unfinished work in `todo/`, with dependencies and concrete
  completion checks, and add a task for each to TASKS.md.
- Put completed outcomes, decisions, compatibility costs and verification
  evidence in `docs/`. Move a finished plan there and update both indexes and
  incoming links. For partial completion, split the completed record from the
  remaining work and link them in both directions.
- Do not leave unchecked tasks or unresolved questions in completed records.
  Mark superseded decisions and date historical test/deployment evidence;
  preserve useful rationale without presenting old instructions as new work.
- `SPEC.md` remains normative and stays at the root. Keep section READMEs near
  their code. `docs/` and `todo/` organize plans and records, not all Markdown.
- The original briefs in `docs/` contain historical implementation language.
  Do not treat their "You are implementing…" text as a current assignment.

## Code map of `gripeline.py`

Sections are marked by `# ====` banners. Use `grep -n '^# ====' -A1 gripeline.py`
to find them. In pipeline order:

1. **Tokenizer (dot)**: `Tok`, `tokenize`.
2. **AST / model**: `Node`, `Edge`, `Cluster`, `Model`, `GripError`. The modl
   vocabulary tables (sizes, shapes, colors) must match modl's `js/parse.js`.
   `test_vocabulary_matches_modl` enforces this.
3. **Parser (dot front end)**: `Parser`, `parse_dot`. Handles subgraphs,
   ports, and attribute defaults that cascade.
4. **Parser (modl front end)**: `_lex_modl_line`, `_modl_parse_attrs`,
   `ModlParser`, `parse_modl`. These are ports of modl's lexer. The `#gl`
   pragma parsing is here.
5. **Port / fd helpers**: `port_to_fd`.
6. **Engine**: `Engine` resolves roles (`role_of`, `edge_kind`), runs the §9
   checks (`run_checks`, error codes `E01`–`E14`), and emits bash
   (`transpile`, `dataflow_transform`, `process_scope`, `render_cluster`).
   Most semantic bugs are here.
7. **Small utilities**: `UnionFind`, `topo` (ordering is stable and ties go
   to source order), `find_cycle`.
8. **Front-end dispatcher**: share-link decode/encode, `detect_lang`,
   `parse_source`, `build_engine`, `gripeline_api` (pure browser/CLI evaluation),
   `emit_diagnostics`, `annotate`, `main` (CLI).

## Contracts that are easy to break

- **Exit codes:** `0` OK. `2` parse or CLI error. `65` the static check failed
  (not executable). `run` passes through the pipeline's own exit status.
- **Diagnostics** go to stderr and contain the error code (`E04`, …). Error
  fixtures match on the code and on substrings of the message, so rewording a
  message can break them.
- **`build` emits nothing on stdout** when the static check fails. `--annotate --link` prints a review URL on stderr instead of writing a file.
- **Output comparison** strips blank lines, `#` comments, prologue lines, and
  leading and trailing whitespace on each line (`normalize_bash` in
  `tests/run.py`). Formatting is free, but the statements themselves must
  match exactly.
- **Determinism:** the same input must always give byte-identical output.
  Don't iterate over sets or unordered dicts when emitting.

## Common tasks

- **Fix a bug:** reproduce it with a small `.dot` or `.modl` file and
  `./gripeline build`. Add a fixture that fails, fix the bug in `Engine` or the
  front end, then run `make check`. If the fix addresses a task, move
  the completed portion and its verification evidence to `docs/`, update
  the indexes, and tick the task. The completed modl review is historical, not the backlog.
- **Add a fixture:** copy the closest existing `.case`. No registration needed.
  Prefer twin dot+modl cases. Use `expect: bash` when the output is
  deterministic, and `contains` for implementation-defined formatting.
- **Add a static check:** pick the next `E` code. Add it to the §9 table in
  `SPEC.md`, add it to `Engine.run_checks`, and add an `errors/E##_….case`.
- **Change the CLI:** update the module docstring in `gripeline.py`, the CLI
  block in `README.md`, and this file.
- **Docs:** keep `README.md`, `tests/README.md`, and `site/README.md`
  consistent with any behavior you change. The site uses the root README and
  SPEC plus the conformance fixtures; update moved-document links throughout
  the repository as well as the `docs/` and `todo/` indexes.

## Git

- Commit subjects use the imperative mood and summarize the change (for
  example "Match modl's parser exactly, fix engine scoping bugs"). The body
  explains what changed and why.
- `main` deploys the Pages site on every push. Work directly on `main` and push
  without asking, once the tests pass. There is one real user (the owner), and
  easy iteration matters more than keeping the site up, so fix a broken deploy
  forward. Use a branch or pull request only when the owner asks for one.
- `site/_site/` is build output and is gitignored. Never commit it.

## Editor and additional CLI options

`--strict` and `--infer-style` are unsupported: all CLI commands reject them
with exit 2 before reading input or running a pipeline. They previously did
nothing; default source ordering and explicit role/edge semantics still apply.

`web/` is copied into the generated site's `editor/` directory, together with
`gripeline.py`. `scripts/vendor.py` verifies browser assets against
`web/vendor/vendor.lock.json`; `--fetch` restores missing files only after hash
verification. Browser checks live in `web/tests/` and do not add dependencies
to `make check`. Input `-` reads stdin; CID references use native `t256 load`.
`--portable` enables advisory command warnings. Windows uses `gripeline.cmd`
or `gripeline.ps1`, with Python and Git Bash installed. `install.sh` and
`install.ps1` install a reviewed local checkout; `GRIPELINE_BASH` overrides
Bash discovery.

## Work tracking

Work is tracked in [TASKS.md](TASKS.md), a
[Tasklines](https://github.com/curtcox/todo/blob/v0.2.0/docs/formats/tasklines.md) list:
the only record of what is done, in progress and left.
Plans in `todo/` hold the design; their tasks link to them.
Run the command line as `npx --yes github:curtcox/todo#v0.2.0` (below as `tl`).
Use it instead of editing the list by hand when it can make the change: its edits are read back and refused if anything else would change.

1. At the start, `tl next --who claude` lists what you can do (a hook prints it).
   `tl show REF` explains a task.
2. Before working on a listed task, claim it: `tl start REF --who claude`. Commit
   the claim on its own.
3. Add a note for the next session only when there is something it needs:
   `tl note REF "…"`, one line.
4. Finish with evidence, in the commit with the work: `tl done REF --note "…"`.
   Or give it back with a reason: `tl release REF --who claude --note "…"`. Name
   the task's `^id` in the commit message.
5. New work found along the way: `tl add "Title" [fields]`, with `after:` or
   `needs:` if it waits on something. Don't start it unless asked.

- When the owner answers a decision task in a session, tick it and quote the answer. "Not now"
  is an answer too: `tl defer REF --until DATE`, or `--after NAME` for what it waits for.
- `[/]` means someone is working on it now. When work stops, release it and say what is left.
- Put notes in single quotes, or the shell replaces `$` and backquotes.
- Never tick a task assigned to someone else, or tagged `#external`; add a note
  instead. Tasks needing secrets, dashboards, payment or legal decisions are
  `who:curt`: prepare what can be prepared in code, then say what is left.
- Never use `--force` to get past a refusal without saying why in a note.
- Steps within one session stay in the session's own todo list, not here.
- Never put secrets in the list. Name what is needed: `needs:"npm token"`.
- CI runs `tl check --strict`, so the list must stay free of warnings.

## Ecosystem principles

This repository is part of the 256t ecosystem and follows
[PRINCIPLES.md](https://github.com/curtcox/Tools-for-pages-with-state-in-URL-fragments/blob/main/PRINCIPLES.md).
Where these instructions and the principles disagree, the principles win unless a deviation below
says otherwise. Do not add an undeclared deviation: if a task needs one, ask the owner, and record
it here once approved (PRINCIPLES.md §13).

### Deviations

From the first audit against the default branch on 2026-12-09. Each entry is backed by evidence in
this repository; rules not yet checked are listed separately. Remove an entry when it is fixed.

- **§12.1.1, §5.2** The editor keeps its own URL and CID code (`web/src/cid.js`: base64url, CID
  verification, a 256t.us fetch, and a private `#h1=` share format) instead of using Fragment Kit.
  `loadHash` (`web/src/app.js`) understands only `#h1=` and bare CIDs, so a kit `#v1.` link from
  another app fails as "Invalid CID". Plan: read and write through the kit's `createUrlState`, keeping
  `#h1=` as a legacy reader, and use the kit's CID verification and `HashBinStore`. Task: `^fragment-kit`.
- **§3.2.1** Hosts are hard-coded where a fork cannot configure them:
  - `web/src/apptron-runtime.js` accepts only the two first-party Apptron origins;
  - the CLI review links in `gripeline.py` are fixed to `https://modl.hashbin.page/`;
  - `web/src/cid.js` fetches `https://256t.us/` directly.

  Plan: take these from config, an environment variable or a flag. Task: `^configurable-hosts`.
- **§5.1** Share builds its link with `shareLink`, which clears the query, so the `lang` and `portable`
  settings are dropped. Plan: share via `urlState.build(snapshot())`. Task: `^share-settings`.

Not yet audited: §5.3, §6.2, §6.3, §7.1, §10.1 (an Apptron availability fetch runs on every page load), §11.
