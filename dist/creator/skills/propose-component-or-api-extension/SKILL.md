---
name: propose-component-or-api-extension
description: Given a capability gap (e.g. from knowledge/index/gaps-backlog.md) and the nearest existing component/API, drafts a proposed extension -- a new component skeleton in IG1242's real shape, or a new field/endpoint on an existing OpenAPI schema -- consistent with the corpus's own conventions and grounded in a real cached spec. Use this to design a fix for a gap, not just identify one. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Propose Component or API Extension — Skill Instructions

## What this skill produces

A concrete draft — a new component skeleton or an API schema extension —
for a gap that's already been identified, most often one already logged
in `knowledge/index/gaps-backlog.md`. This picks up where
`feedback-harvest-gaps-from-lessons-learned` leaves off: that skill finds and
consolidates the gap, this one designs the fix.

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

## Step 1 — Ground the gap first

If the gap comes from `knowledge/index/gaps-backlog.md`, read that
entry's full citation list (every use case that raises it, every
JIRA/TAC ticket) before drafting anything — a proposal that only
addresses one of several use cases' framings of the same gap is
incomplete. If the gap is new (not already in the backlog), state that
explicitly and note it hasn't been cross-corroborated the way the
backlog entries have.

## Step 2 — For a new component, use the real IG1242 shape

Read an existing component similar in scope to the proposed one (e.g. a
component in the same functional block) to see the real shape:

```
knowledge/components/{TMFCxxx}/component.yaml
```

The real structure: `spec.componentMetadata` (`id`/`name`/`version`/
`description`/`status`/`functionalBlock`/`owners`/`maintainers`/`eTOMs`/
`functionalFrameworkFunctions`/`SIDs`), then `spec.coreFunction`/
`managementFunction`/`securityFunction`, each with `exposedAPIs`/
`dependentAPIs` lists (`id`/`apiType`/`apiSDO`/`name`/`required`/
`specification`/`resources`), and `spec.eventNotification`. Draft the
proposal in this same shape — a reader familiar with real ODA component
specs should recognize the structure immediately, not have to translate
a different format.

Use a literal `TMFCxxx` placeholder for `componentMetadata.id` (no real
digits) and `status: "proposed"` — never assign a real id or claim
`status: "specified"` for something that hasn't gone through TM Forum's
own publication process.

For `dependentAPIs`/`exposedAPIs`, cite real API ids from
`knowledge/index/apis.json` wherever the gap's own description names a
capability that already has a real API — e.g. a proposal reusing party
data should cite the real `TMF632`, not invent a new one for a capability
that already exists.

## Step 3 — For an API extension, ground it in the real cached schema

```
knowledge/apis/{TMFxxx}/{TMFxxx}_v{version}.json
```

Read the existing `paths`/`definitions` before proposing a new field or
endpoint — match the schema's existing naming conventions (property
casing, resource naming pattern) rather than introducing a
differently-styled addition. State clearly which parts are the existing,
real schema (unchanged) and which are the proposed addition — a reviewer
needs to see the diff, not a full schema that mixes real and proposed
content indistinguishably.

## Step 4 — Note what the proposal does NOT resolve

A proposal at this stage is a design sketch for review, not a finished
spec — call out open questions explicitly (e.g. which functional block a
new component belongs in, if that's genuinely ambiguous between two
plausible answers) rather than picking one silently. A reviewer should
be able to see exactly what still needs a decision.

## Output format

For a new component: a `component.yaml`-shaped draft per Step 2, with a
short preamble stating which gap-backlog entry it addresses and which
use cases' framings it was checked against. For an API extension: the
specific added `paths`/`definitions` entries per Step 3, clearly marked
as additions to the named existing schema, not a full replacement.

## What this skill does NOT do

- Does not assign a real `TMFCxxx`/`TMFxxx` id or claim TM Forum publication status — this is a proposal, not a specification.
- Does not invent dependent/exposed APIs that don't exist — every API cited in a new component draft must be a real id from `knowledge/index/apis.json`, or explicitly marked as itself a new, proposed API rather than presented as if it already existed.
- Does not resolve genuine open design questions on its own — Step 4's caveats are required output, not optional hedging.
