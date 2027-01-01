# gripeline: work

The work list for this repository, in [Tasklines](https://github.com/curtcox/todo/blob/v0.2.0/docs/formats/tasklines.md):
the only record of what is outstanding. Plans for unfinished work are in [todo/](todo/README.md);
completed records, decisions and verification evidence are in [docs/](docs/README.md).
Agents: see "Work tracking" in [AGENTS.md](AGENTS.md).

Reviewed on 2026-11-10: no implementation-ready items remain. The original transpiler, modl
phases 0–3, modl review A1–A8/B1–B10, and editor phases 0–5 are recorded as completed in `docs/`.
The optional CLI modes were resolved by [rejecting the unsupported flags](docs/CLI_MODES.md).
[Local modl parity verification](docs/MODL_PARITY.md) passed against a separate compatible
checkout; the older sibling still needs an explicit `MODL_REPO` override.

The 2026-12-20 structure review added implementation work under "Architecture" and "Structural
tooling" ([todo/ARCHITECTURE.md](todo/ARCHITECTURE.md)).

Deferred proposals are not authorized implementation work until their decisions are taken.

- @curt Owner can:decide,review,release,secrets,ops,legal
- @claude Coding agent can:python,js,bash,tests,docs
- @modl The modl editor, in ../modl
- @fragmentkit Fragment Kit, in ../Tools-for-pages-with-state-in-URL-fragments

## Deferred proposals

- [ ] Bash preview in the separate modl editor ^modl-preview
  Proposal: [todo/MODL_EDITOR.md](todo/MODL_EDITOR.md); questions to answer first: [todo/OPEN_QUESTIONS.md](todo/OPEN_QUESTIONS.md).
  Completion check: either record the decision to retire the proposal in `docs/`, or ship the chosen integration with compiler parity, modl browser checks and updated user documentation.
  - [x] Decide whether a modl-side panel is still wanted, or retire the proposal in favor of linking to the gripeline editor (questions 1–2) ^modl-preview-scope needs:decide who:curt done:2026-12-16
    Owner 2026-12-16 (asked in session): no panel. modl gets an "Open in gripeline" action that opens a new tab
  - [x] Answer the questions for the chosen option: diagram transfer (3) or compiler integration (4–5) ^modl-preview-questions needs:decide who:curt after:modl-preview-scope done:2026-12-16
    Owner 2026-12-16 (asked in session): the link carries source and positions. Oversized links, load failures and returning edits are left to the plan; questions 4-5 no longer apply
  - [ ] If retained, plan the integration in `curtcox/modl`, using the existing Python/browser API as a candidate ^modl-preview-plan after:modl-preview-questions
    A compatible `curtcox/modl` checkout is needed if companion code is.
    Owner 2026-12-16 (asked in session): plan only the "Open in gripeline" link, and record in docs/ that the panel is retired

## Ecosystem principles

One task per declared deviation's plan (AGENTS.md, "Deviations"). When a task is done, remove
its deviation from AGENTS.md in the same commit.

- [ ] Read and write state through Fragment Kit's `createUrlState`, keeping `#h1=` as a legacy reader; use the kit's CID verification and `HashBinStore` ^fragment-kit
  §12.1.1, §5.2. `web/src/cid.js` and `loadHash` in `web/src/app.js`: a kit `#v1.` link fails as "Invalid CID".
- [x] Take the Apptron origins, the CLI review links' host and the 256t.us host from config, an environment variable or a flag ^configurable-hosts done:2026-12-31
  §3.2.1. `web/src/apptron-runtime.js`, `gripeline.py`, `web/src/cid.js`.
  Done 2026-12-31: the editor's 256t, HashBin, Apptron and AI hosts come from web/fragment-kit.config.json, and web/scripts/csp.mjs writes the security policy from them. Review links from the command line use GRIPELINE_MODL_URL when it is set.
- [x] Share via `urlState.build(snapshot())`, so `lang` and `portable` survive ^share-settings done:2026-12-31
  §5.1. `shareLink` clears the query.
  Done 2026-12-31: Share and QR links are built with urlState.build(snapshot()), and a link opened by scanning sets the language and the portable check. Browser test: a shared link keeps the language and the portable check.

## Architecture

Plan: [todo/ARCHITECTURE.md](todo/ARCHITECTURE.md), from the 2026-12-20 structure review.

- [ ] Make vocabulary single-source and static checks front-end-neutral ^arch
  - [x] Validate gl_* attribute values on the Model for both front ends, so dot reports E10 like modl ^gl-validate done:2026-12-31
    Repro: digraph { a [gl_role=bogus]; b; a -> b } exits 0 and drops a; modl gives E10. Land ^twin-diagnostics first so it fails, then fix
    Done 2026-12-31: GL_VALUES lists what each gl_* attribute may hold, and Engine.check_values applies it to both languages. An unknown attribute is E10 in dot too. The example in this note now exits 65.
  - [ ] Drive both front ends from one GL_ATTRS table; no gl_* literals outside it ^gl-attr-table after:gl-validate
  - [x] Derive LOOP_ROLES, control edge kinds, non-process roles and default fds from the base tables; replace inline copies ^derived-sets done:2026-12-31
    Done 2026-12-31: named role and edge-kind sets, CLUSTER_KINDS, CONTROL_OPERATORS, tail_fd() and head_fd() in gripeline.py; no inline copies are left. 1,737 comparisons of old and new output (every fixture as dot, modl and detected) are identical.
  - [ ] Run static checks from a registry tied to the SPEC §9 table, with one problem() helper ^check-registry after:derived-sets
  - [ ] Stop the Engine branching on model.lang and modl_text; front ends write normalized fields ^engine-lang-neutral after:gl-attr-table
  - [x] Define the execution environments once and give the editor the same list ^env-single-source done:2026-12-31
    Done 2026-12-31: ENVIRONMENTS in gripeline.py; gripeline_api returns it as known_environments and the editor reads it there. Unit tests hold portable-tools.json, PORTABLE_TOOLS and the run dialog to it.
  - [ ] Add structural hard rules to AGENTS.md, each naming the check that enforces it ^agents-structure-rules after:gl-attr-table,derived-sets,check-registry,engine-lang-neutral,env-single-source
  Plan and completion checks: todo/ARCHITECTURE.md, part A

## Structural tooling

Tools for the build and release process (`make check`, `.github/workflows/pages.yml`) that would
have flagged the findings in [todo/ARCHITECTURE.md](todo/ARCHITECTURE.md).

- [ ] Add tools to the build and release process that flag structural problems ^arch-tools
  - [x] Add a stdlib differential test: every gl_* key, valid and invalid values, dot and modl give the same result ^twin-diagnostics done:2026-12-31
    Must fail on commit 8a945a4 (gl_role/gl_edge cases) before ^gl-validate lands
    Done 2026-12-31: Twins in tests/test_units.py runs every gl_* key with valid, invalid and empty values (90 cases) in dot and modl. On 8a945a4 it fails in 24 of them, gl_role and gl_edge included.
  - [ ] Survey candidate analysis tools against the current tree and record what each flags ^tools-survey
    Hard rule 1 (stdlib only) binds the transpiler; say per tool whether CI-only use is compatible
  - [x] Choose which tools to adopt, whether CI may install non-stdlib tools, and whether each blocks the deploy ^tools-decide needs:decide who:curt after:tools-survey done:2026-12-31
    Owner 2026-12-31 (asked in session): use the rule already chosen elsewhere. After the survey, adopt ESLint and jscpd at pinned versions plus custom scripts, as development tools only; baseline what exists today and fail the build only on new findings. Ask again only if the survey shows this does not fit. Here: the Python equivalents, in CI only, since the transpiler stays standard-library-only.
  - [ ] Add stdlib ast-based unit tests that enforce the AGENTS.md structural rules ^stdlib-structure-checks after:gl-attr-table,derived-sets,engine-lang-neutral
  - [ ] Add the chosen tools to make check and the pages.yml test job so a failure stops the deploy ^tools-adopt after:tools-decide,tools-survey,stdlib-structure-checks
  Plan and completion checks: todo/ARCHITECTURE.md, part B

## Diagnostics

- [x] Fragment Kit releases "Report a problem" (its ^diag-kit) ^diag-ready who:fragmentkit #external done:2026-12-27
  Fragment Kit v0.12.0 is released (2026-12-23) with it
  Finished in Tools-for-pages-with-state-in-URL-fragments as ^diag-kit on 2026-12-23 (tasklines audit --fix)
- [x] "Report a problem": send a diagnostic log through SubEtha ^diagnostics needs:tests who:claude after:diag-ready done:2026-12-23
  Owner decisions 2026-12-22. An app sends a log only when the person agrees: they press "Report a problem", or accept the offer made after an error. They see exactly what will be sent first. Tokens, keys and message contents are always removed. Reports are encrypted on the sender's device; only the topic's owner, and agents the owner gives a read-only key, can read them. Everyone can report, signed in or not. An unpaid user can send 5 reports an hour and 20 a day from one device; a report sent in parts counts once.
  Take it from the pinned Fragment Kit release, set this app's topic in its configuration (none in a fork until its owner sets one), and record this app's own steps and errors. Leave out what the person has written. Test that reporting works signed out, that planted secrets are removed, and that nothing is sent without agreement. Disclose it where the app says what it sends.
  Claimed with --force: ^diag-ready is external and stays open here, but Fragment Kit v0.12.0 is released
  Fragment Kit v0.12.0: button, offer after errors, steps (opened a diagram, opened an example, checked a diagram, opened Apptron), docs/problem-reports.md. The kit's contract tests run signed out against a fake relay, set through web/fragment-kit.config.json: planted text, key and address are absent, nothing is sent before Send, no button without a topic. Problems in the reader's own source get no button. Chromium and phone size here; CI runs the rest. Off until the owner makes a topic (subetha reports init @you/gripeline-reports) and sets feedback.problemReports in web/fragment-kit.config.json.
  Now on Fragment Kit v0.12.1: an error is reported without its message when the document can't be read, and the report panel loads its QR code only when used
