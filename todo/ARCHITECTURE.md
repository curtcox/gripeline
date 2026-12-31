# Single-source vocabulary, front-end-neutral checks, and structural tooling

Status tracked in [`../TASKS.md`](../TASKS.md) under "Architecture" (`^arch`) and
"Structural tooling" (`^arch-tools`).

## Why

A review on 2026-12-20 found that the fixtures guard gripeline's *output* well but nothing guards its
*structure*. A fix can add one more `elif`, inline tuple or front-end-specific check and still pass
`make check`. Concrete findings, all in `gripeline.py` as of commit `8a945a4`:

1. **dot and modl disagree on invalid `gl_*` values.** `#gl` pragma values are validated against
   `VALID_NODE_ROLES`, `VALID_EDGE_KINDS`, `VALID_CLUSTER_ROLES` and `VALID_MAPPINGS` only inside
   `ModlParser`. The dot front end does no such check, so it silently accepts the same mistakes
   that modl reports as `E10`:

   ```
   digraph { a [gl_role=bogus]; b; a -> b }   # exit 0, output "b": node a disappears
   digraph { a -> b [gl_edge=bogus] }         # exit 0, output "a | b"
   ```

   Hard rule 3 (dot and modl agree) is only enforced by twin fixtures, which cover valid input.
2. **The `#gl` vocabulary is spread across code.** Each pragma key has its own `if/elif` branch,
   validation and message in `apply_node_pragmas`, `parse_edge_pragmas` and
   `handle_whole_line_pragma`. `gl_*` attribute names are bare string literals throughout
   (`gl_role` 13 times, `gl_name` 12, `gl_loop` 11).
3. *Fixed 2026-12-31 (`^derived-sets`).* **Derived sets are retyped.** `("for", "while", "until")` appears inline about six times
   although it is a subset of `VALID_CLUSTER_ROLES`. `("seq", "and", "or")` and `("file", "value")`
   repeat the same way, and so do the default fds (tail 1, head 0; five copies of
   `x = 1 if x is None else x`). `cluster_kind` is an `if` ladder over data. `endpoint_role` assigns
   an unused local (`k = self.cluster_kind(name)`).
4. **`Engine.run_checks` is one procedure of about 250 lines.** Each check repeats its code
   (`("E03", "[E03] …")`) and the `offending_nodes`/`offending_edges` bookkeeping. No registry ties a
   check to its row in the SPEC §9 table.
5. **The Engine branches on the front end.** It reads `model.lang == "modl"` and the modl-only
   attribute `modl_text` (`edge_kind`, the E11 and E13 messages).
6. *Fixed 2026-12-31 (`^env-single-source`).* **The environment list is in two places.** `('linux', 'macos', 'windows', 'apptron')` is a
   literal in `run_checks`, and `web/src/environments.js` keeps its own copy.
7. **AGENTS.md has no structural rules**, so these patterns are not refused in review.

## Plan

### A. Fix and restructure (`^arch`)

| task | what | depends on | completion check |
|---|---|---|---|
| `^gl-validate` | Validate `gl_*` attribute values once, on the `Model`, for both front ends. The dot cases above become `E10` with the same message as modl. | none | New error fixtures (twin dot+modl where the syntax allows) fail before the fix and pass after it. `make check` reports 0 failed. SPEC §9/§14 says where `E10` applies. |
| `^gl-attr-table` | One `GL_ATTRS` table: key → applies to (graph/node/edge/cluster), allowed values or validator, target attribute. Both front ends and `^gl-validate` read it; no `gl_*` literal outside the table and its named accessors. | `^gl-validate` | The pragma `if/elif` ladders are gone. A unit test checks that every key the SPEC documents is in the table and vice versa. Fixtures and parity checks unchanged. |
| `^derived-sets` | Name the derived sets (`LOOP_ROLES`, `CONTROL_EDGE_KINDS`, `NONPROCESS_ROLES`, default tail/head fds) from the base tables. Replace the inline tuples, turn `cluster_kind` into a table lookup, remove the unused local. | none | `grep` finds no inline copies of those tuples. Output for every fixture is byte-identical. |
| `^check-registry` | A registry `CHECKS = [(code, spec_section, function)]` and a `problem(code, message, nodes=, edges=)` helper. `run_checks` iterates the registry; the code is written once per problem. | `^derived-sets` | A unit test checks the registry against the SPEC §9 table (same codes, in order). All error fixtures pass unchanged; diagnostics are byte-identical. |
| `^engine-lang-neutral` | Front ends write normalized fields (for example the control text and a source location) and the Engine stops reading `model.lang` and `modl_text`. Messages that differ by language get that text from the front end. | `^gl-attr-table` | `grep` finds no `lang` or `modl_` reads inside `class Engine`. Fixtures pass unchanged. |
| `^env-single-source` | Define the execution environments once and give the editor the same list (for example through `gripeline_api`'s result). | none | `web/src/environments.js` has no hard-coded environment names. Unit and browser tests pass. |
| `^agents-structure-rules` | Add structural hard rules to AGENTS.md: vocabulary is declared once in a table; semantic validation happens on the `Model`, never in one front end; the Engine does not branch on the source language; derived sets are derived. | the five tasks above | The rules are in AGENTS.md, each one names the check from `^arch-tools` that enforces it, and the owner has reviewed them. |

### B. Tools that would have flagged these (`^arch-tools`)

The build and release process is `make check` locally and `.github/workflows/pages.yml`, which tests
and then deploys the site on every push to `main`. Hard rule 1 (standard library only) applies to the
transpiler. Whether CI may install analysis tools is the owner's decision.

| task | what | depends on | completion check |
|---|---|---|---|
| `^twin-diagnostics` | A standard-library differential test: for every `gl_*` key and a sample of valid and invalid values, generate the dot and modl spelling and require the same exit code, error codes and output. | written before `^gl-validate`, and fails until it lands | The test is in `tests/`, runs in `make check`, and fails on commit `8a945a4` for the `gl_role`/`gl_edge` cases above. |
| `^tools-survey` | Run candidate tools against the current tree and record what each one flags among findings 1–6, its false positives, its runtime and its install cost. Candidates: ruff (unused variables, `PLR2004` magic values, `C901`/`PLR0912` complexity), pylint (`R0801` duplicate code), radon/xenon (complexity budgets), vulture (dead code), jscpd (copy-paste across Python and JS), semgrep custom rules (no `model.lang` in `Engine`, no `gl_*` literal outside the table), and the same checks written with the standard library `ast` module. | none | `docs/` or this plan holds a table of tool → findings, with commands and output, and a recommendation that says which tools respect hard rule 1. |
| `^tools-decide` | Choose which tools to adopt, whether CI may install non-standard-library tools, and whether each one blocks the deploy or only warns. | `^tools-survey` | The decision is recorded in TASKS.md notes and in `docs/`. |
| `^stdlib-structure-checks` | Unit tests using the standard library `ast` module that enforce the AGENTS.md structural rules: no `lang`/`modl_` reads in `Engine`, no `gl_*` literals outside the table, no tuple literal of vocabulary repeated three or more times, a length budget for functions. | `^gl-attr-table`, `^derived-sets`, `^engine-lang-neutral` | The tests run in `make check`, pass on the restructured code, and each fails against a deliberately broken copy (shown in the evidence). |
| `^tools-adopt` | Add the chosen tools to `make check` (skipped when absent, as with Graphviz) and to the test job in `pages.yml`, so a failure stops the deploy. Document them in AGENTS.md's optional-tool table. | `^tools-decide`, `^stdlib-structure-checks` | CI runs the tools on a push. The evidence shows a run that fails on a seeded violation, and the tools pass on `main`. |

When a task ships, move its finding, outcome and evidence to `docs/` and tick the task. Remove this
plan when every task is complete.
