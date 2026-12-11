---
name: validate-design-against-oda
description: Given a proposed component or API design that claims to extend or depend on existing ODA components/APIs, checks those claims against the real cached specs and flags drift -- fields, operations, or behavior the design assumes exist but don't. Use this before building against an assumed ODA capability, to confirm the assumption is real. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Validate Design Against ODA — Skill Instructions

## What this skill answers

"Does this proposed design's assumptions about existing ODA components/
APIs actually hold?" A pre-build check on a design someone has already
sketched — the mirror of `propose-component-or-api-extension`, which
drafts a new proposal from a gap, and of `audit-implementation-against-usecase`,
which checks something already built. This skill sits earlier: check the
assumptions before either building or extending against them.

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

## Step 1 — Identify every existing component/API the design claims to touch

From the proposed design, list every `TMFCxxx`/`TMFxxx` id it names, plus
every capability it describes in prose without an id ("extends Party
Management to add X," "depends on the Quote API for Y"). For prose
references, resolve them to a real id via `knowledge/index/{components,apis}.json`
by name — same discipline as every other skill here: don't validate
against an id the design merely implies, validate against the real one.

## Step 2 — Read the real spec for each

```
knowledge/components/{TMFCxxx}/component.yaml
knowledge/apis/{TMFxxx}/{TMFxxx}_v{version}.json
```

For a component, check `componentMetadata.status` — a design extending a
`not_yet_specified` component has nothing real to extend yet; flag that
directly. For an API, read the actual `paths`/`definitions` the design's
claims depend on.

## Step 3 — Check every claim against the real content, not the design's own description of it

This is the actual validation, and it has to be checked against the
schema directly, not assumed from the design's own summary of what it
depends on:

- A field the design assumes exists on a resource (e.g. "extends the
  Individual resource's `loyaltyPoints` field") — check the real
  `definitions` block for that resource. If the field isn't there, this
  isn't an "extension," it's a genuinely new field the design is adding
  — say so, don't let the design's own framing ("extends") stand
  uncorrected if what it actually does is add something new.
- An operation the design assumes is available (a specific HTTP
  method on a specific path) — check `paths` for that exact
  method+path combination.
- A version assumption — if the design assumes v5 behavior but only v4
  is cached in `knowledge/index/apis.json` for that id (or vice versa),
  flag the mismatch explicitly rather than validating against whichever
  version happens to be cached.

## Step 4 — Distinguish "doesn't exist yet" from "doesn't exist at all"

If a claimed capability isn't in the cached spec, check
`knowledge/index/gaps-backlog.md` before reporting it as simply wrong —
it may be a known, already-corroborated gap the design is correctly
anticipating, not a design error. Report these differently: a claim
matching a known gap is "building ahead of a real, tracked gap," not
drift to be fixed.

## Output format

A findings list: for each claim, whether it holds against the real spec,
and if not, whether it's (a) a genuine addition mischaracterized as an
extension, (b) a version mismatch, or (c) building against a known gap
per Step 4. Don't summarize with a single pass/fail — a design can be
mostly sound with one real drift point, and the report should let a
reviewer see exactly which claim that is.

## What this skill does NOT do

- Does not validate the design's own internal logic or business correctness — only whether its stated dependencies on existing ODA components/APIs actually hold against the cached specs.
- Does not modify the design or the cached specs — read-only, same posture as `assess-change-impact` and `audit-implementation-against-usecase`.
- Does not treat a mismatch against a known gap-backlog entry the same as an unexplained drift — Step 4's distinction is required output.
