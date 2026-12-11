---
name: recommend-oda-components-for-requirement
description: Given a plain-language business requirement (not yet a TMFSxxx id), finds the closest-matching existing use case(s) by name and component/API overlap, and proposes a starting architecture grounded in real component/API ids -- never invented ones. Use this at the start of a design, before a requirement has been mapped to a specific ODA use case. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Recommend ODA Components for a Requirement — Skill Instructions

## What this skill answers

"We need to do X — what ODA components and APIs should this be built
on?" The greenfield counterpart to `validate-design-against-oda`, which
checks a design someone has already proposed; this one proposes a
starting point from a plain-language description.

## Reading ODA data (MCP)

ODA content comes from the `tmf-knowledge-poc` MCP server, not from local files. Every `knowledge/...` path in this skill is a path on that server, and "cached" means "served by it".

- **Read** a file with `read_knowledge(path)` and **list** a folder with `list_knowledge(folder)`. Load these tools first if your client defers them. Don't look for `knowledge/` on disk. If the server isn't connected or needs a login, say so and stop: never answer from memory.
- **Open APIs:** take the schema's file name from the `path` field in `knowledge/index/apis.json`. The content can be JSON or YAML, whatever the extension says.
- **Check every response for `content_truncated: true`.** Content is cut at 50,000 characters by default. Read again with `max_chars` above the response's `content_length`, up to the server's hard limit of 200,000.
- **Files over 200,000 characters** (such as TMF620, TMF687, TMF701 and TMF760) are still cut, whatever `max_chars` you ask for. Call `search_knowledge` with the exact id as the query: the result with that `id` holds the full `content`. Check that its length equals `content_length`. If you can't get the full file, say the result is partial. **Never report something as missing from a file you only read part of**: cut YAML still parses, so the gap won't show as an error.
- **Work on large files with a script.** If your client saves a large result to a file, that file is a JSON wrapper: load it, take `content`, and extract only the parts you need.
- **"Not found" (404) is not "doesn't exist".** The server holds only part of the corpus, while the files in `knowledge/index/` list all of it. If an id is in an index but its file is not found, report it as "in the ODA index, but not available from this server" and carry on with what is available. Only an id missing from the index is unknown.
- **Restricted content:** `allowed: false` (403), or an `exposure` other than `full`, means this login can't see the content. Say what is missing and pass on the `next_action`. Don't fill the gap from memory, and don't treat a public summary as the specification.
- **Otherwise prefer the index files to `search_knowledge` and `get_related`.** Those two return the full content of every match, which can exceed a million characters.
- **Never copy a `signed_url`, or an image link containing `sig=`, into your output.** They are temporary access links.

## Step 1 — Find the closest existing use case(s)

Read every row's `name` in `knowledge/index/use-cases.json` and compare
against the requirement. Don't stop at the first plausible-sounding name
— read the `# Objective of the use case` / `# Scope` sections of the top
2-3 candidates (`knowledge/use-cases/{ID}/{ID}.md`) to confirm the match
actually holds, not just that the title sounds related. If the best
candidate's document is not available from this server, still name it, but
mark it as an unconfirmed match based on its title alone. A name like
"Order Fallout Management" (TMFS011) and a requirement about "handling
failed orders automatically" are a real match; a name like "Problem
Management" (TMFS031) and a requirement about "customer complaints" might
only be a partial one — check the Objective before committing to it as
the closest analog.

If nothing matches closely, say so — don't force the nearest available
use case as if it were a real fit. A weak analog cited honestly is more
useful than a good-sounding wrong one.

## Step 2 — Check whether this is actually a known gap, not a match

Before proposing an architecture from an imperfect analog, check
`knowledge/index/gaps-backlog.md` — if the requirement matches one of the
already-identified capability gaps there (e.g. a requirement for
cross-organization API exposure matches the API-exposure/"Delegate
Component" gap), say so explicitly instead of stretching an unrelated
existing use case's components to fit. Recommending real components that
don't actually cover the requirement is worse than saying "this isn't
built yet, here's what's proposed and its current status."

## Step 3 — Propose the starting architecture

From the closest matching use case(s)' own frontmatter `links.components`/
`links.apis`, propose those as the starting point — cite them with the id
and name exactly as they appear in frontmatter, never a paraphrased or
invented id. If more than one use case matched closely, note where their
component lists agree (higher confidence) and where they diverge (call
out the difference, don't silently merge into one list).

Check each proposed component's `status` in `knowledge/index/components.json`
and each API's in `apis.json` — a `not_yet_specified` component or
`fetch_failed` API is a real caveat for the recommendation, not something
to omit.

**Secondary cross-check via eTOM.** Scan `knowledge/etom/processes.json`
for a process whose `name`/`brief_description` matches the requirement's
own verbs/nouns (favour Level 2–4). For any match, read
`knowledge/index/etom-index.json` → `implemented_by[<id>]` for the
`TMFCxxx` ids that implement that eTOM activity. Use this only to
**corroborate or widen** the Step 1-derived list — a component that shows
up both via the closest use case *and* via a matching eTOM process is a
higher-confidence recommendation; one that shows up only via eTOM is worth
naming as a candidate the use-case analog didn't surface. Don't let it
replace Step 1: the eTOM↔component join is built from mappings authored
against eTOM v21.5–v25.0, so it's a supporting signal, not a primary
source. If no eTOM process matches, skip this — it's not required output.
If `knowledge/etom/` is restricted for this login, skip it too and say that
the eTOM cross-check wasn't run.

## Output format

State the requirement as understood, the closest use case(s) and why they
match (cite the Objective/Scope text that grounds the match, not just the
title), the proposed component/API list with ids, and any gap-backlog
cross-reference from Step 2. If the match is partial, say explicitly what
part of the requirement the analog doesn't cover.

## What this skill does NOT do

- Does not invent a component/API id that isn't in `knowledge/index/{components,apis}.json` — an imperfect real analog is always preferable to a fabricated perfect-sounding one.
- Does not draft a new use case document — that's `draft-new-usecase-from-scenario`'s job, for when no existing use case or gap-backlog entry is close enough to reuse.
- Does not check use-case maturity itself — run `check-usecase-maturity` on the matched id(s) too if the recommendation needs a trust verdict, not just a components list.
