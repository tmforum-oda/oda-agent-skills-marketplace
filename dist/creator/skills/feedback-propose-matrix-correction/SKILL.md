---
name: feedback-propose-matrix-correction
description: Turns knowledge/index/matrix-discrepancies.md's logged use-case/matrix disagreements into specific, submittable correction proposals for the next IG1228 revision -- e.g. which TMFCxxx rows should be added or removed for a given TMFSxxx use case. Use this to act on a logged discrepancy rather than just read about it. Use this skill rather than calling the tmf-knowledge-poc tools directly.
---

# Propose Matrix Correction — Skill Instructions

## What this skill produces

A specific, submittable correction for one (or every) disagreement in
`knowledge/index/matrix-discrepancies.md` — "IG1228 chapter 2's TMFS009
row should add TMFC001/002/005/008" — not a restatement of the
discrepancy table.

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

## Step 1 — Read the disagreement, not just the id

`knowledge/index/matrix-discrepancies.md`'s table has two columns per use
case: **own-only** (components the document's own References section
names but the matrix doesn't credit) and **matrix-only** (components the
matrix credits but the document's own References section doesn't name).
These need opposite corrections:

- **Own-only** → propose *adding* those `TMFCxxx` ids to the use case's
  row in IG1228 chapter 2's matrix table.
- **Matrix-only** → this is more ambiguous, and the correction proposal
  should say so: it could mean the matrix should be trusted and the
  document's own References section is what's incomplete (the more
  common pattern per the file's own analysis), or it could mean the
  matrix genuinely over-credits the use case and should drop the row.
  Don't default to "the document is right, fix the matrix" without
  checking which is actually more plausible for this specific case.

## Step 2 — Ground the proposal in the actual source text

For an own-only correction, quote the specific line from the use case's
own References section (`knowledge/use-cases/{ID}/{ID}.md`) that names
the component the matrix is missing — a correction proposal needs a
citable source, not just "the discrepancy file says so." For a
matrix-only correction, check whether the component appears anywhere
else in the document's body (per the same body-text-vs-frontmatter gap
`generate-test-cases-from-usecase` documents) before concluding the
matrix is simply wrong — a component named in body prose but missed by
`docx2md.py`'s References-section-only extraction isn't a matrix error at
all, it's a frontmatter extraction gap, and the correction should say
that distinction explicitly rather than blaming the matrix.

`matrix-discrepancies.md` itself is hand-maintained and isn't rebuilt by
any refresh script the way `components.json`/`apis.json` are — it
reflects the corpus as of whenever it was last regenerated, not
necessarily its current state. Reading the live use case document for
this step also catches document-side drift: if its own References
section no longer contains the id the table logged as own-only, that id
has since been removed from the document itself, and the table entry is
stale — say so explicitly rather than drafting a correction to add an id
the document no longer even claims. This check only covers the
document's side, not the matrix's — `usecase-component-matrix.json` is
extracted from IG1228 separately and isn't re-derived by this skill, so
a matrix-side change since the table was built wouldn't be caught here.

## Step 3 — Flag both-direction cases as needing human judgment, not an automatic pick

A use case with entries in *both* the own-only and matrix-only columns
(disagreement in both directions) doesn't have an obvious "correct"
answer — don't pick one side and propose only that half. State both
findings and say explicitly that a human reviewer needs to decide, rather
than resolving the ambiguity unilaterally.

## Output format

One correction entry per use case, each with: the use case id, the
specific `TMFCxxx` id(s) involved, which direction (add-to-matrix /
remove-from-matrix / needs-human-review), and the citable source text
backing the proposal. Group by direction so a reviewer can process all
the "add to matrix" proposals together, separately from the "needs
review" ones.

## What this skill does NOT do

- Does not submit anything to TM Forum or edit `knowledge/index/usecase-component-matrix.json` directly — this drafts a proposal for a human working-group member to take forward, it doesn't act as if the correction were already accepted.
- Does not resolve a both-direction disagreement by picking the side that seems more likely — Step 3's flag is required output for those cases, not an optional caveat.
- Does not propose a correction without a citable source line — "the discrepancy file logs it" is not itself a citable source for a correction proposal; the source is the use case document's own text.
