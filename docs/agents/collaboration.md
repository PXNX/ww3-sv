# Parallel agents, durable notes and retries

Shared checkouts, a fixed dev port and one constrained host make coordination part of the job.
These rules keep research notes and parallel work from disappearing when a session restarts.

## Durable notes

Temporary directories are cleaned on restarts, so never keep the only copy of investigation notes
in `/tmp`. Use the project's state directory instead:

```sh
bun scripts/agent-notes.ts path                   # print the persistent notes directory
bun scripts/agent-notes.ts write raid-notes       # replace a note from stdin
bun scripts/agent-notes.ts append raid-notes      # append progress from stdin
bun scripts/agent-notes.ts read raid-notes
bun scripts/agent-notes.ts list
```

The directory lives under `$XDG_STATE_HOME` (or `~/.local/state`) and survives restarts and
worktree changes. Save notes after each batch with exact file paths, commands, test results and
the remaining gaps, so a retried task can resume without repeating the investigation.

## Worktrees and ownership

- One agent edits one checkout or worktree at a time. Do not run two writers in the same working
  tree; stage only your own files when committing.
- For parallel feature work, give each agent its own worktree from the current `main`; merge or
  commit feature by feature when done. Do not share ports or dev servers between worktrees.
- Keep changes scoped to the files named in the task brief. If another agent's files are dirty,
  leave them alone and commit only your changes.

## Leases and shared services

- Heavy verification and test runs take the host-wide lock in `scripts/verify.ts`
  (`bun run verify` does this automatically). Do not bypass the lock except with `--no-lock` when
  coordinating externally; do not start a second full suite or build while one is running.
- The dev server has one fixed port (3021). Before browser checks run `bun run dev:doctor`; start it
  only when needed, wait with `bun run dev:ready`, and stop it in the same shell command with a
  cleanup trap so an interrupted run cannot leave a stale server behind.
- Browser audits and `svelte-check` are heavy. Run one at a time on a shared host, check `free -h`
  first, and use a `timeout`. If the dev server is repeatedly stopped under memory pressure, run
  the audit against the static build (`bun run build:static` served over a plain static server that
  maps `/play/<id>` to `/play/<id>.html` and pass its URL with `--url=`) instead of fighting the
  dev server.

## Retrying provider and network failures

- Rate limits, connection resets and cancelled runs are transient: retry the same task with
  exponential backoff (roughly 30 s, 60 s, 120 s) instead of spawning a burst of duplicate agents.
- Before a retry, read the durable note and the current diff; resume from the recorded state instead
  of redoing finished work. Never treat an empty or killed check as a pass; report the exact
  failure and retry once conditions allow.
- If an agent cannot run a check locally (for example `svelte-check` killed under memory pressure),
  leave the exact command and evidence in the note, and rely on the pushed CI checks job to run it.
