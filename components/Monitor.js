"use client";

import { useEffect, useMemo, useState } from "react";

function statusLabel(status) {
  if (status === "blocked") return "Alert";
  if (status === "active") return "Active";
  if (status === "idle") return "Idle";
  return "Unknown";
}

function latestLine(agent) {
  if (agent.blocker) return agent.blocker;
  if (agent.current_work) return agent.current_work;
  if (agent.last_completed) return agent.last_completed;
  return "No recent activity published.";
}

function lastUpdate(agent) {
  return agent.last_active_et || agent.last_active_paris || "Time not logged";
}

export default function Monitor() {
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [researchOpen, setResearchOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    setError("");
    try {
      const response = await fetch("/api/snapshot", { cache: "no-store" });
      if (response.status === 401) {
        window.location.reload();
        return;
      }
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.error || "Unable to load agents.");
      }
      setPayload(body);
    } catch (err) {
      setError(err.message || "Unable to load agents.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const data = payload?.data;
  const agents = data?.agents || [];

  const counts = useMemo(() => {
    return {
      active: agents.filter((agent) => agent.status === "active").length,
      idle: agents.filter((agent) => agent.status === "idle").length,
      alert: agents.filter((agent) => agent.status === "blocked").length
    };
  }, [agents]);

  const visible = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return agents.filter((agent) => {
      if (filter === "alert" && agent.status !== "blocked") return false;
      if (filter !== "all" && filter !== "alert" && agent.status !== filter) return false;
      if (!tokens.length) return true;
      const haystack = [
        agent.name,
        agent.lane,
        agent.status,
        agent.current_work,
        agent.last_completed,
        agent.blocker || ""
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [agents, filter, query]);

  const selected = agents.find((agent) => agent.id === selectedId) || null;
  const selectedEvents = (data?.timeline || []).filter(
    (event) => selected && event.agent === selected.name
  );

  async function signOut() {
    await fetch("/api/logout", { method: "POST" });
    window.location.reload();
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Simulation95</p>
          <h1>Agents</h1>
          <p className="subtle">
            {data?.generated_at_et ? "Updated " + data.generated_at_et : "Loading snapshot…"}
            {data?.access_tier === "team" ? " · Team view" : ""}
          </p>
        </div>
        <div className="topbar-actions">
          <button type="button" className="ghost" onClick={() => setResearchOpen(true)}>
            Research
          </button>
          <button type="button" className="ghost" onClick={load} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="ghost" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      {payload && !payload.live ? (
        <p className="banner" role="status">
          Sample data. Real encrypted snapshots load after the snapshot keys are added.
        </p>
      ) : null}

      {error ? (
        <p className="banner error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="summary" aria-label="Agent summary">
        <div className="counts">
          <button type="button" className={filter === "active" ? "count active on" : "count active"} onClick={() => setFilter("active")}>
            <strong>{counts.active}</strong>
            <span>Active</span>
          </button>
          <button type="button" className={filter === "idle" ? "count idle on" : "count idle"} onClick={() => setFilter("idle")}>
            <strong>{counts.idle}</strong>
            <span>Idle</span>
          </button>
          <button type="button" className={filter === "alert" ? "count alert on" : "count alert"} onClick={() => setFilter("alert")}>
            <strong>{counts.alert}</strong>
            <span>Alerts</span>
          </button>
        </div>
        <label className="search">
          <span className="sr-only">Search agents</span>
          <input
            type="search"
            placeholder="Search agents"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="pills" role="group" aria-label="Filter by status">
          {[
            ["all", "All"],
            ["active", "Active"],
            ["idle", "Idle"],
            ["alert", "Alerts"]
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? "pill on" : "pill"}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="agent-list" aria-live="polite">
        {visible.map((agent) => (
          <button
            key={agent.id}
            type="button"
            className="agent-card"
            onClick={() => setSelectedId(agent.id)}
          >
            <div className="agent-card-top">
              <div>
                <h2>{agent.name}</h2>
                <p className="subtle">{agent.lane || "No lane assigned"}</p>
              </div>
              <span className={"status " + agent.status}>{statusLabel(agent.status)}</span>
            </div>
            <p className="milestone">{latestLine(agent)}</p>
            <p className="subtle">Last update · {lastUpdate(agent)}</p>
          </button>
        ))}
        {payload && visible.length === 0 ? (
          <p className="empty">No agents match this search or filter.</p>
        ) : null}
      </section>

      {selected ? (
        <div className="drawer-root">
          <button type="button" className="drawer-backdrop" aria-label="Close details" onClick={() => setSelectedId(null)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
            <div className="drawer-head">
              <div>
                <p className="eyebrow">{selected.lane || "Agent"}</p>
                <h2 id="drawer-title">{selected.name}</h2>
              </div>
              <button type="button" className="ghost" onClick={() => setSelectedId(null)}>
                Close
              </button>
            </div>
            <p>
              <span className={"status " + selected.status}>{statusLabel(selected.status)}</span>
            </p>
            <dl className="detail-list">
              <div>
                <dt>Last update</dt>
                <dd>{lastUpdate(selected)}</dd>
              </div>
              <div>
                <dt>Current work</dt>
                <dd>{selected.current_work || "—"}</dd>
              </div>
              <div>
                <dt>Last completed</dt>
                <dd>{selected.last_completed || "—"}</dd>
              </div>
              {selected.blocker ? (
                <div>
                  <dt>Alert</dt>
                  <dd>{selected.blocker}</dd>
                </div>
              ) : null}
            </dl>
            <h3>Recent activity</h3>
            {selectedEvents.length ? (
              <ol className="event-list">
                {selectedEvents.map((event, index) => (
                  <li key={event.originalIndex ?? index}>
                    <p className="subtle">
                      {event.time_et || "Time not logged"} · {event.type}
                    </p>
                    <p>{event.summary || "No description provided."}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="subtle">No timeline events are logged for this agent.</p>
            )}
          </aside>
        </div>
      ) : null}

      {researchOpen ? (
        <div className="drawer-root">
          <button type="button" className="drawer-backdrop" aria-label="Close research" onClick={() => setResearchOpen(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="research-title">
            <div className="drawer-head">
              <div>
                <p className="eyebrow">Workstreams</p>
                <h2 id="research-title">Research</h2>
              </div>
              <button type="button" className="ghost" onClick={() => setResearchOpen(false)}>
                Close
              </button>
            </div>
            {["wsp", "video_to_physics", "nn_data"].map((key) => {
              const stream = data?.workstreams?.[key];
              if (!stream) return null;
              return (
                <section key={key} className="research-block">
                  <h3>{stream.title}</h3>
                  <p className="subtle">{stream.status}</p>
                  <p>{stream.headline || "No summary published."}</p>
                  {stream.metrics?.length ? (
                    <ul>
                      {stream.metrics.map((metric) => (
                        <li key={metric.label}>
                          {metric.label}: {metric.value}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {stream.outputs?.length ? (
                    <ul>
                      {stream.outputs.map((output) => (
                        <li key={output.title}>
                          <strong>{output.title}</strong>
                          {output.summary ? " — " + output.summary : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {stream.papers?.length ? (
                    <ul>
                      {stream.papers.map((paper) => (
                        <li key={paper.title}>
                          {paper.link ? (
                            <a href={paper.link} target="_blank" rel="noopener noreferrer">
                              {paper.title}
                            </a>
                          ) : (
                            paper.title
                          )}
                          {paper.status_label ? " · " + paper.status_label : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              );
            })}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
