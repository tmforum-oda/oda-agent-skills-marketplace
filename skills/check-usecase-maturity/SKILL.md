---
name: check-usecase-maturity
description: Given a TM Forum ODA use-case id (TMFSxxx), reads its cached frontmatter and returns a plain-language maturity/trust verdict -- whether it's safe to build against today. Reads only YAML frontmatter, no document-body parsing. Use this before starting requirements or test-case work against any TMFSxxx use case. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Check Use-Case Maturity — Skill Instructions

## What this skill answers

"Is TMFSxxx safe to build against right now?" — a plain-language verdict,
not a raw dump of frontmatter fields. Reads only YAML frontmatter, zero
document-body prose parsing.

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

## Where the data lives

Given an id like `TMFS002`, the file is at a known path — no directory scan,
no search:

```
knowledge/use-cases/{ID}/{ID}.md
```

Read just the YAML frontmatter block (between the two `---` lines at the
top); `max_chars: 3000` is enough, and a truncated body is expected here. The fields that matter for this skill:

| Field | Meaning |
|---|---|
| `maturity` | `Alpha` / `Beta` / `GA` — how settled the use case's *content* is |
| `approval_status` | `Member Evaluated` / `Team Approved` / `TM Forum Approved` — how much TM Forum review it's had |
| `release_status` | `Pre-production` / `Production` — TM Forum's own publication-track label |
| `version` | the document's own version string, for citing in the verdict |

`status` is just `"{maturity} - {approval_status}"` concatenated — don't
re-derive it, and don't rely on it alone either. `maturity` and
`approval_status` are surfaced as separate fields specifically because they
can, and do, disagree — see the decision table below.

If the file is not found, look the id up in `knowledge/index/use-cases.json`,
whose rows carry the same `version`, `maturity`, `approval_status` and
`release_status` fields. If it's there, give the verdict from that row and
say that it came from the index because the document itself isn't available
from this server. If it isn't there either, say so plainly — don't guess a
nearby id — and point at `knowledge/index/usecase-list.json`'s
`status_in_ig1228` field if the caller wants to know why.

## Decision table

Do not treat `maturity: GA` alone as "safe." TM Forum's own catalog
listing marks every `Available` document identically, whether it's a
year-stable GA spec or a first-draft Alpha — and `GA` maturity and `TM
Forum Approved` approval do NOT always travel together. `TMFS008` and
`TMFS019A` are both `maturity: GA` but only `approval_status: Team
Approved`, not `TM Forum Approved` — a real, current example in this
corpus, not a hypothetical edge case. Read both fields, always; never
shortcut to a verdict from `maturity` alone.

| `maturity` | `approval_status` | Verdict |
|---|---|---|
| `GA` | `TM Forum Approved` | **Safe to build against.** Fully reviewed and stable; treat as a firm dependency. |
| `GA` | `Team Approved` | **Content is settled, sign-off is not yet complete.** The use case itself won't change shape, but it hasn't cleared full TM Forum review — flag this distinction explicitly rather than reporting it as equivalent to a fully-approved GA document. |
| `Beta` | `Member Evaluated` | **Provisional — expect changes.** Usable for early exploration or a spike, not as a committed dependency. Re-check before any deliverable ships against it. |
| `Alpha` | `Member Evaluated` | **First draft. Do not build production dependencies on this yet.** Treat any component/API links from this use case as directional, not final. |
| anything else | anything else | Don't force it into the rows above — state the raw `maturity`/`approval_status` pair and say explicitly that this combination hasn't been seen in the corpus before, rather than silently picking the nearest row. |

`release_status: Pre-production` vs `Production` is TM Forum's own separate
publication-track signal — report it alongside the verdict (e.g. "GA / TM
Forum Approved, but still Pre-production release status") rather than
folding it into the maturity/approval verdict above; it's supporting
evidence, not a fifth row of the table.

## Output format

A short verdict, not a field dump. Example, for `TMFS030`:

> **TMFS030** (v1.1.0) — Beta / Member Evaluated, Pre-production release
> status. Provisional — expect changes; usable for exploration, not yet as
> a committed dependency.

Always cite the id, version, and both `maturity`/`approval_status` verbatim
(not paraphrased) alongside the plain-language verdict, so a reader can see
the raw fields the verdict was derived from and disagree with the
interpretation if they want to.

## What this skill does NOT do

- Does not read the use case's body (Executive Summary, Description,
  sequence diagrams) — that's `capture-requirements-from-usecase` /
  `generate-test-cases-from-usecase`'s job.
- Does not resolve component/API links or check whether *those* are
  `not_yet_specified`/`fetch_failed` — this skill is about the use case
  document's own maturity, not its dependencies' maturity. (A natural
  follow-on skill, not built yet: cross-check a use case's linked
  components/APIs for their own status too.)
- Does not query TM Forum's website — everything it needs is served under
  `knowledge/`.
