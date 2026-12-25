# Sim95 Agent Viewer

A simple, password-gated monitor for Simulation95 agent activity.

## What it shows

- Active, idle, and alert counts
- Search and status filters
- Agent cards with the latest milestone
- A detail drawer with recent activity
- A Research drawer for WSP, Video-to-Physics, and NN & Data notes

## Data sources

The app still reads the existing snapshots:

- `data.enc.json` — admin encrypted snapshot
- `data.team.enc.json` — team encrypted snapshot
- `data.json` — optional plaintext snapshot

Encrypted files stay off the public static path. The server decrypts them with:

- `SIM95_ADMIN_SNAPSHOT_KEY` (or `AGENT_VIEWER_PASSWORD`)
- `SIM95_TEAM_SNAPSHOT_KEY` (or `TEAM_VIEWER_PASSWORD`)

If those keys are missing, the monitor shows labeled sample data.

## Local run

```bash
npm install
npm run dev
```

Set `SIM95_VIEWER_PASSWORD` to choose the unlock password. In development, a local password is written to `.local-viewer-password` if none is set.

## Tests

```bash
npm test
npm run build
```
