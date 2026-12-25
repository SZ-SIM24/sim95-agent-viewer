export const SAMPLE_SNAPSHOT = {
  generated_at_et: "Sample snapshot",
  generated_at_paris: "",
  access_tier: "admin",
  sample: true,
  summary: {
    active: 2,
    blocked: 1,
    completed_recent: 3,
    total_bots: 5
  },
  agents: [
    {
      id: "sample-atlas",
      name: "Atlas",
      lane: "WSP research",
      status: "active",
      current_work: "Re-running the latest paper replication checks and writing a short status note.",
      last_completed: "Finished the morning parity pass on the first two papers.",
      blocker: null,
      last_active_et: "Today, 11:40 AM ET",
      last_active_paris: "Today, 5:40 PM Paris"
    },
    {
      id: "sample-helix",
      name: "Helix",
      lane: "Video-to-Physics",
      status: "active",
      current_work: "Tracking a new clip and comparing the recovered motion against the last good run.",
      last_completed: "Saved tracking overlays for the previous clip.",
      blocker: null,
      last_active_et: "Today, 11:12 AM ET",
      last_active_paris: "Today, 5:12 PM Paris"
    },
    {
      id: "sample-ledger",
      name: "Ledger",
      lane: "NN & Data",
      status: "blocked",
      current_work: "Waiting on a missing dataset split before the next training check.",
      last_completed: "Validated the schema for the current feed.",
      blocker: "The latest split file is not in the snapshot yet.",
      last_active_et: "Today, 10:05 AM ET",
      last_active_paris: "Today, 4:05 PM Paris"
    },
    {
      id: "sample-scribe",
      name: "Scribe",
      lane: "Reports",
      status: "idle",
      current_work: "No active task. Ready for the next write-up.",
      last_completed: "Published the overnight research summary.",
      blocker: null,
      last_active_et: "Yesterday, 8:20 PM ET",
      last_active_paris: "Yesterday, 2:20 AM Paris"
    },
    {
      id: "sample-watch",
      name: "Watch",
      lane: "Operations",
      status: "idle",
      current_work: "Standing by for the next snapshot refresh.",
      last_completed: "Checked that both encrypted snapshot files are present.",
      blocker: null,
      last_active_et: "Yesterday, 6:02 PM ET",
      last_active_paris: "Yesterday, 12:02 AM Paris"
    }
  ],
  timeline: [
    {
      time_et: "Today, 11:40 AM ET",
      time_paris: "Today, 5:40 PM Paris",
      agent: "Atlas",
      type: "active",
      summary: "Started the latest paper replication checks."
    },
    {
      time_et: "Today, 11:12 AM ET",
      time_paris: "Today, 5:12 PM Paris",
      agent: "Helix",
      type: "active",
      summary: "Opened a new tracking run for the latest clip."
    },
    {
      time_et: "Today, 10:05 AM ET",
      time_paris: "Today, 4:05 PM Paris",
      agent: "Ledger",
      type: "blocked",
      summary: "Paused training checks because the latest split file is missing."
    },
    {
      time_et: "Yesterday, 8:20 PM ET",
      time_paris: "Yesterday, 2:20 AM Paris",
      agent: "Scribe",
      type: "completed",
      summary: "Published the overnight research summary."
    }
  ],
  workstreams: {
    wsp: {
      title: "WSP Research & Replication",
      status: "active",
      headline: "Sample research view. Real workstream notes appear after the encrypted snapshot is unlocked on the server.",
      outputs: [
        {
          title: "Sample replication note",
          kind: "report",
          updated: "Today",
          summary: "Placeholder output used only when live snapshot keys are not configured."
        }
      ],
      papers: []
    },
    video_to_physics: {
      title: "Video-to-Physics",
      status: "active",
      headline: "Sample physics workstream.",
      outputs: [],
      papers: []
    },
    nn_data: {
      title: "NN & Data",
      status: "blocked",
      headline: "Sample data workstream waiting on a split file.",
      outputs: [],
      papers: []
    }
  },
  tools: []
};
