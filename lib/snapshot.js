import fs from "node:fs";
import path from "node:path";
import { decryptEnvelope } from "./decrypt.js";
import { SAMPLE_SNAPSHOT } from "./sample-snapshot.js";

const ROOT = process.cwd();

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function firstExisting(names) {
  for (const name of names) {
    const filePath = path.join(ROOT, name);
    if (fs.existsSync(filePath)) return filePath;
  }
  return null;
}

function text(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function count(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function safeUrl(value) {
  try {
    const url = new URL(String(value));
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

const AGENT_STATUSES = new Set(["active", "blocked", "idle"]);
const EVENT_TYPES = new Set(["active", "completed", "blocked", "decision"]);
const STATUS_PRIORITY = { active: 0, blocked: 1, idle: 2, unknown: 3 };

function normalizeAgent(agent, index) {
  const status = text(agent.status).trim().toLowerCase();
  return {
    id: text(agent.id, "agent-" + (index + 1)),
    name: text(agent.name, "Unnamed agent"),
    lane: text(agent.lane),
    status: AGENT_STATUSES.has(status) ? status : "unknown",
    current_work: text(agent.current_work),
    last_completed: text(agent.last_completed),
    blocker:
      agent.blocker === null || agent.blocker === undefined
        ? null
        : text(agent.blocker) || "Blocker reported.",
    last_active_et: text(agent.last_active_et),
    last_active_paris: text(agent.last_active_paris)
  };
}

function normalizeWorkstream(raw, fallbackTitle) {
  if (!isRecord(raw)) {
    return {
      title: fallbackTitle,
      status: "unknown",
      headline: "",
      outputs: [],
      papers: [],
      metrics: []
    };
  }
  return {
    title: text(raw.title, fallbackTitle),
    status: text(raw.status, "unknown").toLowerCase(),
    headline: text(raw.headline),
    outputs: asArray(raw.outputs)
      .filter(isRecord)
      .map((output) => ({
        title: text(output.title, "Untitled output"),
        kind: text(output.kind, "report"),
        updated: text(output.updated),
        summary: text(output.summary),
        content: text(output.content)
      })),
    papers: asArray(raw.papers)
      .filter(isRecord)
      .map((paper) => ({
        title: text(paper.title, "Untitled paper"),
        status: text(paper.status),
        status_label: text(paper.status_label),
        headline: text(paper.headline),
        summary: text(paper.summary),
        link: safeUrl(paper.link)
      })),
    metrics: asArray(raw.metrics)
      .filter(isRecord)
      .map((metric) => ({
        label: text(metric.label, "Metric"),
        value: text(metric.value),
        note: text(metric.note)
      }))
  };
}

export function normalizeSnapshot(raw) {
  if (!isRecord(raw)) {
    throw new Error("Snapshot JSON has an invalid structure.");
  }

  const agents = asArray(raw.agents)
    .filter(isRecord)
    .map(normalizeAgent)
    .sort((a, b) => {
      return (
        (STATUS_PRIORITY[a.status] ?? 3) - (STATUS_PRIORITY[b.status] ?? 3) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true })
      );
    });

  const timeline = asArray(raw.timeline)
    .filter(isRecord)
    .map((event, index) => {
      const type = text(event.type).trim().toLowerCase();
      return {
        time_et: text(event.time_et),
        time_paris: text(event.time_paris),
        agent: text(event.agent, "Unknown agent"),
        type: EVENT_TYPES.has(type) ? type : "other",
        summary: text(event.summary),
        originalIndex: index
      };
    });

  const workstreamsRaw = isRecord(raw.workstreams) ? raw.workstreams : {};
  const summary = isRecord(raw.summary) ? raw.summary : {};

  return {
    generated_at_et: text(raw.generated_at_et),
    generated_at_paris: text(raw.generated_at_paris),
    access_tier: text(raw.access_tier) === "team" ? "team" : "admin",
    sample: raw.sample === true,
    summary: {
      active: count(summary.active, agents.filter((agent) => agent.status === "active").length),
      blocked: count(summary.blocked, agents.filter((agent) => agent.status === "blocked").length),
      idle: agents.filter((agent) => agent.status === "idle").length,
      completed_recent: count(summary.completed_recent, 0),
      total_bots: count(summary.total_bots, agents.length)
    },
    agents,
    timeline,
    workstreams: {
      wsp: normalizeWorkstream(workstreamsRaw.wsp, "WSP Research & Replication"),
      video_to_physics: normalizeWorkstream(workstreamsRaw.video_to_physics, "Video-to-Physics"),
      nn_data: normalizeWorkstream(workstreamsRaw.nn_data, "NN & Data")
    },
    tools: asArray(raw.tools)
      .filter(isRecord)
      .map((tool) => ({
        label: text(tool.label),
        url: safeUrl(tool.url),
        note: text(tool.note),
        current: tool.current === true
      }))
      .filter((tool) => tool.label)
  };
}

function snapshotKeys() {
  return {
    admin:
      process.env.SIM95_ADMIN_SNAPSHOT_KEY ||
      process.env.AGENT_VIEWER_PASSWORD ||
      "",
    team:
      process.env.SIM95_TEAM_SNAPSHOT_KEY ||
      process.env.TEAM_VIEWER_PASSWORD ||
      ""
  };
}

function tryDecrypt(filePath, password) {
  if (!filePath || !password) return null;
  try {
    return decryptEnvelope(readJson(filePath), password);
  } catch {
    return null;
  }
}

export function loadSnapshot() {
  const plainPath = firstExisting(["data.json", "private/data.json"]);
  if (plainPath) {
    return {
      source: "json",
      live: true,
      data: normalizeSnapshot(readJson(plainPath))
    };
  }

  const adminPath = firstExisting(["data.enc.json", "private/data.enc.json"]);
  const teamPath = firstExisting(["data.team.enc.json", "private/data.team.enc.json"]);
  const keys = snapshotKeys();

  const admin = tryDecrypt(adminPath, keys.admin);
  if (admin) {
    return { source: "encrypted-admin", live: true, data: normalizeSnapshot(admin) };
  }

  const team = tryDecrypt(teamPath, keys.team);
  if (team) {
    return { source: "encrypted-team", live: true, data: normalizeSnapshot(team) };
  }

  return {
    source: "sample",
    live: false,
    encryptedPresent: Boolean(adminPath || teamPath),
    data: normalizeSnapshot(SAMPLE_SNAPSHOT)
  };
}

export function snapshotStatus() {
  const loaded = loadSnapshot();
  return {
    source: loaded.source,
    live: loaded.live,
    encryptedPresent: loaded.encryptedPresent === true,
    agentCount: loaded.data.agents.length,
    access_tier: loaded.data.access_tier
  };
}
