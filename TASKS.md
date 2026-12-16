# gripeline: work

The work list for this repository, in [Tasklines](https://github.com/curtcox/todo/blob/v0.1.0/docs/formats/tasklines.md):
the only record of what is outstanding. Plans for unfinished work are in [todo/](todo/README.md);
completed records, decisions and verification evidence are in [docs/](docs/README.md).
Agents: see "Work tracking" in [AGENTS.md](AGENTS.md).

Reviewed on 2026-11-10: no implementation-ready items remain. The original transpiler, modl
phases 0–3, modl review A1–A8/B1–B10, and editor phases 0–5 are recorded as completed in `docs/`.
The optional CLI modes were resolved by [rejecting the unsupported flags](docs/CLI_MODES.md).
[Local modl parity verification](docs/MODL_PARITY.md) passed against a separate compatible
checkout; the older sibling still needs an explicit `MODL_REPO` override.

Deferred proposals are not authorized implementation work until their decisions are taken.

- @curt Owner can:decide,review,release,secrets,ops,legal
- @claude Coding agent can:python,js,bash,tests,docs
- @modl The modl editor, in ../modl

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
- [ ] Take the Apptron origins, the CLI review links' host and the 256t.us host from config, an environment variable or a flag ^configurable-hosts
  §3.2.1. `web/src/apptron-runtime.js`, `gripeline.py`, `web/src/cid.js`.
- [ ] Share via `urlState.build(snapshot())`, so `lang` and `portable` survive ^share-settings
  §5.1. `shareLink` clears the query.
