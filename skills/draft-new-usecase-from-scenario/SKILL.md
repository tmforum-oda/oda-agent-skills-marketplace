---
name: draft-new-usecase-from-scenario
description: Given a business scenario description, drafts a new TMFSxxx-shaped use-case document matching this corpus's own observed structure, citing real existing component/API ids wherever the scenario matches existing ODA capability and flagging genuine gaps rather than inventing plausible-sounding new ids. Use this when a requirement doesn't match any existing use case or known gap closely enough to just reuse. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Draft New Use Case from Scenario — Skill Instructions

## When to use this, and when not to

Run `recommend-oda-components-for-requirement` against the scenario
first. Only draft a new use case if that skill reports no close match
and the scenario also doesn't match an entry in
`knowledge/index/gaps-backlog.md` — if it does match a known gap, the
right next step is `propose-component-or-api-extension` against that
gap, not a brand-new use case document.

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

## Step 1 — Structure the draft against the corpus's own observed shape

This corpus's use cases consistently follow this section order (heading
wording varies slightly document to document, but the shape holds):

```
# Executive Summary
# Introduction
  ## Context or Background
  ## Objective of the use case
  ## Scope and assumptions
# Description
# Information View          (optional -- catalog/data model views, if relevant)
# Sequence diagrams
# Conclusion
  ## Lessons learned
  ## Impacts identified
# Appendix                  (optional)
```

Draft the new document in this order. Don't invent a different structure
even if it seems like a cleaner fit for the scenario — consistency with
the corpus is what lets this document convert cleanly through the same
pipeline every other use case went through, and lets a reader who knows
this corpus navigate it without relearning a new shape.

## Step 2 — Cite real ids wherever the scenario touches existing capability

For every component/API the draft scenario would plausibly use, check
`knowledge/index/{components,apis}.json` first. If a real match exists,
cite it by id and name — don't invent a new id for something that
already exists. Building this draft is exactly the situation
`generate-test-cases-from-usecase`'s citation discipline exists for: an
id that doesn't trace back to something real in `knowledge/` doesn't
belong in the draft.

## Step 3 — Flag genuine gaps using the corpus's own convention, don't assign new ids

Where the scenario needs a capability that genuinely doesn't exist yet,
mark it the same way TM Forum's own authors already do in this corpus —
literal `TMFCxxx`/`TMFxxx` placeholder text (no real digits), not a
guessed next-available number. Check `knowledge/index/gaps-backlog.md`
first — the gap the scenario needs might already be identified and
tracked there (cite the existing gap-backlog entry instead of writing a
fresh, uncorrelated placeholder), or it might be genuinely new (mark it
as a new, uncorrelated gap and say so explicitly, since it hasn't been
cross-corroborated by any other use case yet).

## Step 4 — Frontmatter is a draft stub, not a finished envelope

A draft has no real catalog page yet, so the catalog-only fields
(`maturity`, `approval_status`, `release_status`, `team_approved`,
`published`, `source.origin`/`retrieved`/`sha256`) can't be filled in for
real. Leave them as `TODO`, the same convention `docx2md.py` uses before
`add_usecase_metadata.py` runs — don't fabricate plausible-looking dates
or a maturity level for a document that hasn't been through TM Forum's
own review process at all yet. `id` should be left as `TMFSxxx-DRAFT` (no
real number) until TM Forum actually assigns one — this repo's own id
registry (`knowledge/index/usecase-list.json`) is the authority on real
ids, not this skill.

## Output format

A Markdown document following Step 1's structure, with every
component/API citation resolved per Step 2/3, and a frontmatter stub per
Step 4. Close with a short "What's grounded vs. proposed" summary: which
components/APIs are real existing capability the draft reuses, and which
are gaps the draft depends on that don't exist yet.

## What this skill does NOT do

- Does not assign a real `TMFSxxx`/`TMFCxxx`/`TMFxxx` id to anything — id assignment is TM Forum's own process, not this skill's to simulate.
- Does not submit the draft anywhere — this is a starting document for a human contributor to take into TM Forum's own review process, the same posture `feedback-propose-matrix-correction` and `propose-component-or-api-extension` take toward their own outputs.
- Does not skip checking `recommend-oda-components-for-requirement` and `gaps-backlog.md` first — drafting a redundant new use case when a close match or known gap already exists wastes the reviewer's time.
