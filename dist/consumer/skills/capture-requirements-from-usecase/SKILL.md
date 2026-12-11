---
name: capture-requirements-from-usecase
description: Given a TMFSxxx use-case id, reads its Description/Scope/Objective sections and drafts user stories and acceptance criteria, citing the exact component/API ids from frontmatter for any integration touchpoint rather than inventing them. Use this to turn an existing use case into requirements a delivery team can work from. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Capture Requirements from Use Case — Skill Instructions

## What this skill produces

User stories and acceptance criteria for a TMFSxxx use case, grounded in
its own Objective/Scope/Description text and its real component/API
links — not a generic requirements template filled in from the use
case's title alone.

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

## Step 0 — Check maturity first

Run `check-usecase-maturity` against the id and include its verdict at
the top of the output. Requirements drafted from an Alpha/Beta use case
should say so explicitly — the underlying flow may still change, and a
delivery team estimating against these stories needs that context.

## Step 1 — Check whether the use case already states its own user stories

Some use cases already contain hand-written "As a X, I want Y" statements
directly under `## Objective of the use case` — a plain narrative form
(e.g. "As a CSP, I want\n- to manage Customer business Intent") or a
table with `AS A`/`I NEED TO`/`SO THAT I` rows. If present, treat this as
the authoritative starting point and refine/expand it rather than
drafting a competing version from scratch — it's the document's own
authors' framing, not something to override. Not every use case has
this; when absent, draft fresh from Step 2.

## Step 2 — Draft from Objective, Scope, and Description

```
knowledge/use-cases/{ID}/{ID}.md
```

Read `# Introduction` → `## Objective of the use case`, `## Scope and
assumptions`, and `# Description`. Each distinct actor/goal named in the
Objective becomes a candidate user story ("As a `<actor>`, I want
`<goal>`, so that `<benefit>`") — actors are usually named explicitly
(Customer, CSP, Party, Organization); don't invent a persona the
document doesn't name. Where the Scope section states explicit boundaries
under an "Out of Scope" label, carry those forward as explicit exclusions
on the story set, not something to silently drop — but this labeled
format is the minority case (about 7 of 24 use cases in the corpus): most
Scope sections just describe what's in scope, in prose, with no separate
exclusion list at all. Don't force that prose into an invented "out of
scope" bullet it doesn't actually contain — when there's no explicit
exclusion, say the Scope section doesn't state one, rather than
fabricating boundaries the document never drew.

## Step 3 — Ground acceptance criteria in real component/API ids

For a story that depends on a specific system capability, cite the real
id from the use case's own frontmatter `links.components`/`links.apis` —
"the system must verify identity via TMFC020 Digital Identity Management"
not "the system must verify identity." If the capability the story needs
isn't in frontmatter at all, check two other real sources before
concluding there's no real id to cite: whether it's named in the
document's own body text instead (frontmatter is scoped to the References
section and isn't always exhaustive of everything a use case's body
names), and whether `knowledge/index/usecase-component-matrix.json`'s
`use_cases[ID]` entry credits this use case with a component its own
document never names at all — IG1228's own corpus-level judgment and a
use case's own document are independently sourced and often disagree
(`knowledge/index/matrix-discrepancies.md`'s corpus check: 14 of 24 use
cases, with the matrix crediting something the document itself doesn't
being the *more* common direction, not the rarer one). A matrix-only id
is still a real, citable id — cite it as matrix-sourced rather than
passing over it. If truly nothing real backs a capability the story needs
across all three sources, say so — an acceptance criterion citing an
invented id is worse than one that honestly states the gap.

## Output format

A short maturity caveat (Step 0), followed by user stories grouped by
actor, each with 2-4 acceptance criteria citing real ids where the
criterion involves a specific component/API. Close with whatever the
Scope section actually states about boundaries — explicit "Out of Scope"
exclusions where the document labels them that way, or a plain note that
no explicit exclusions are stated where it doesn't (the more common case)
— never silently omitted, and never invented where absent.

## What this skill does NOT do

- Does not invent actors, goals, or integration points the source use case doesn't itself name or clearly imply — this drafts from the document, not from the title alone.
- Does not draft sequence-level test scenarios — that's `generate-test-cases-from-usecase`'s job; this skill stops at story/acceptance-criteria level.
- Does not skip Step 0 — every output carries its source use case's maturity caveat.
- Does not conclude "no real id to cite" after checking frontmatter and body text alone — Step 3's matrix check is a required third source, not an optional cross-check, since it's the more common source of a real id the document's own text never mentions.
- Does not invent an "Out of Scope" exclusion list when the Scope section doesn't state one — most use cases don't use that explicit label; say so plainly rather than fabricate boundaries the document never drew.
