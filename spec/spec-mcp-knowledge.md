# Experiment: ODA data through MCP instead of a bundled `knowledge/` folder

Status: experiment on branch `experiment/mcp-knowledge`, tracked in
[issue 14](https://github.com/tmforum-oda/oda-agent-skills-marketplace/issues/14).
Not intended to merge as it stands; see "Before this could replace the folder".

## Question

Can the same skills follow the same processes when they read ODA content from
the `tmf-knowledge-poc` MCP server, instead of from a copy of `knowledge/`
shipped in each plugin?

## Design

- `knowledge/` is deleted, from the repo root and from both plugins.
- Skills still name their sources as `knowledge/...` paths. The server accepts
  those paths, so each skill's steps stay almost unchanged.
- How to read a path is one shared section,
  [`tools/knowledge_access.md`](../tools/knowledge_access.md), repeated in each
  `SKILL.md` that names `knowledge/`, because an installed skill must stand
  alone. `tools/build_plugin.py` fails if a copy differs from that file.
- Skill descriptions ask Claude to use the skill rather than call the server's
  tools directly (see "Skills can be bypassed").
- `generate-component-svg-diagram` runs Node scripts, which can't call MCP. The
  skill saves `component.yaml` to a temporary folder, checks it against the
  sha256 in `component.meta.json` with `check-source.mjs`, then renders from
  that folder with `--components-dir`.
- Each plugin's `.mcp.json` registers the server, from `MCP_SERVERS` in
  `tools/build_plugin.py`. It holds only the public URL: each user signs in
  through `/mcp`, and no key or token is stored in this repo. If a user has
  already registered the same URL, Claude Code uses theirs and ignores the
  plugin's copy. Until they sign in, the skills stop and say how to.
- Plugin versions are `2.0.0-mcp.N`: a plugin that needs a server is a breaking
  change.

## What the server offers (checked December 2026)

| Tool | Used for | Note |
|---|---|---|
| `read_knowledge(path, max_chars)` | every file read | 50,000 characters by default, 200,000 at most |
| `list_knowledge(folder)` | folder listings | |
| `search_knowledge(query)` | files over 200,000 characters | returns the full content of every match |
| `get_media(id, name)` | use-case images | |
| `get_asset(id)` | not used by the skills | same 200,000 limit |
| `get_related(id)` | not used by the skills | over a million characters for one use case |

Content is a subset: 3 use cases (TMFS001 to 003), 14 components and 18 APIs.
All 17 files in `knowledge/index/` are served and cover the whole corpus, so a
skill can tell "not on this server" from "doesn't exist". `knowledge/etom/` and
`knowledge/sid/` returned 403 (staff only) for the login used here. Every file
compared with this repo's `main` was identical, apart from truncation.

## Tests

Each test was a plain prompt to a new Claude Code session (Sonnet) with the
consumer plugin loaded and the repo out of its reach. Answers were compared with
`knowledge/` on `main` where noted. These are one or two runs each, so treat
them as indications.

| Skill | Prompt | Result |
|---|---|---|
| `check-usecase-maturity` | TMFS002 and TMFS030 | Pass. TMFS030 isn't served, so its verdict came from the index, and the answer said so. |
| `explain-etom-process` | 1.2.8 | Partial, as designed. Domain, children and implementing component match `main`. The description is restricted, and the answer said so. |
| `assess-change-impact` | deprecate TMF632 | Partial. Dependents found, plus TMFS003, which the index misses. Six use-case documents aren't served. It missed TMFS026, which also mentions TMF632 in its text, but flagged it as worth checking. |
| `generate-component-svg-diagram` | TMFC022 | Pass after `npm install`. The SVG is byte-identical to one rendered from `main`. |
| `draft-architecture-diagram-from-usecase` | TMFS002 | Pass when the skill ran; see below. |
| `recommend-oda-components-for-requirement` | suspend broadband | Pass, with the eTOM cross-check skipped (restricted). |
| `generate-api-conformance-tests` | TMF760 | Failed first, then passed; see "Truncation". |
| `validate-design-against-oda` | three claims about TMF620 | Pass. All three verdicts match `main`. |

Not tested through MCP: the other consumer skills and all creator skills except
the shared diagram skill. They have the same shared section, but no run confirms
they work.

## Findings

### Truncation can produce wrong answers

`read_knowledge` and `get_asset` stop at 200,000 characters whatever
`max_chars` says. Four of the 18 served schemas are longer: TMF620, TMF687,
TMF701 and TMF760. TMF760 is YAML, and cut YAML still parses. In the first run
the skill therefore reported that the published spec was missing its enums and
shared responses. It wasn't.

The shared section now says to check `content_truncated` and to fetch larger
files with `search_knowledge`, which returned TMF760 in full. With that change
the same prompt covered the enums. This is a workaround: it relies on search
having no limit.

### Skills can be bypassed

The server's tools look like a direct answer to an ODA question, so Claude can
call them and never load the skill. The answer then looks fine but skips the
skill's checks.

| Prompt | `main` plugin, no server | MCP, original descriptions | MCP, new descriptions |
|---|---|---|---|
| Sequence diagram for TMFS002 | used (1 of 1) | bypassed (1 of 1) | used in 1 of 2 |
| Components to suspend broadband | used (1 of 1) | bypassed (1 of 1) | used in 2 of 2 |

In the bypassed diagram run, all steps were put in one diagram instead of one
per step. The description change helps but doesn't settle it. A line in the
server's own instructions pointing to the skills would probably help more.

### It costs more per run

For the two prompts above, runs where the skill was used cost about $0.27 to
$0.30 with bundled files, and $0.29 to $0.63 through MCP. Time was similar (49 to
88 seconds, against 54 to 56).
Most of the extra is reading whole files through the conversation, where the
file-based skills could search on disk.

### The plugins are much smaller

`dist/` is about 1.1 MB, and there is no ODA content to refresh or release with
the plugins.

## Before this could replace the folder

1. **Content needs another home.** The server's content matches this repo's
   `knowledge/` at commit `6dd1ec3`. If the server is loaded from there, deleting
   the folder on `main` removes its source.
2. **Maintenance still writes to `knowledge/`.** The refresh scripts in `tools/`,
   `process-usecase-media` and `process-component-media` can't run on this branch.
3. **Server changes wanted:** the whole corpus; paged reads (an offset) or no
   200,000 limit; search and related results that return summaries rather than
   full content; and access to `knowledge/etom/` for the people who use these
   skills.
4. **A permanent address.** The plugins contain the proof-of-concept URL, so if
   the server moves, every user needs a plugin update.
5. **Offline use is lost.** Decide whether that matters.
