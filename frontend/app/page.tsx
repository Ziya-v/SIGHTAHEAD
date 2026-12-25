"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownUp, Bell, CarFront, CheckCircle2,
  ChevronRight, Clock3, Gauge, Radio, RefreshCw,
  Signal, Siren, Wifi, Zap
} from "lucide-react";
import Sidebar from "./components/Sidebar";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type EventItem = {
  id: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  source: string;
};
type Dashboard = {
  status: string;
  active_alerts: number;
  vehicles_detected: number;
  avg_latency_ms: number;
  units: { id: string; name: string; status: string; signal: string; location: string }[];
  alerts: EventItem[];
  events: EventItem[];
  traffic: { label: string; count: number }[];
};

const fallback: Dashboard = {
  status: "SIMULATION",
  active_alerts: 0,
  vehicles_detected: 128,
  avg_latency_ms: 184,
  units: [
    { id: "A", name: "Roadside Unit A", status: "ONLINE", signal: "Strong", location: "North approach" },
    { id: "B", name: "Roadside Unit B", status: "ONLINE", signal: "Strong", location: "South approach" }
  ],
  alerts: [],
  events: [],
  traffic: [
    { label: "08:00", count: 12 }, { label: "09:00", count: 18 }, { label: "10:00", count: 14 },
    { label: "11:00", count: 23 }, { label: "12:00", count: 19 }, { label: "13:00", count: 27 },
    { label: "14:00", count: 15 }
  ]
};

function timeLabel(value: string) {
  try { return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  catch { return value; }
}

export default function Home() {
  const [data, setData] = useState<Dashboard>(fallback);
  const [loading, setLoading] = useState(false);
  const [apiState, setApiState] = useState<"connected" | "offline">("offline");
  const [notice, setNotice] = useState("Connect to the API to load live simulation state.");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/dashboard`, { cache: "no-store" });
      if (!response.ok) throw new Error("API request failed");
      const json = await response.json();
      setData(json);
      setApiState("connected");
      setNotice("Dashboard synced with the SightAhead simulation engine.");
    } catch {
      setApiState("offline");
      setNotice("Backend unavailable — showing preview data. Start FastAPI to enable scenarios.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function runScenario(scenario: "oncoming" | "stopped" | "clear") {
    setBusy(true);
    try {
      const response = await fetch(`${API}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Scenario failed");
      setNotice(result.message);
      await refresh();
    } catch {
      setNotice("Could not run scenario. Check that FastAPI is running at " + API);
    } finally { setBusy(false); }
  }

  const active = data.alerts?.length || 0;

  return (
    <main className="shell">
      <Sidebar />

      <section className="main">
        <header className="topbar">
          <div><div className="eyebrow">NETWORK OVERVIEW / BHOPAL PILOT DEMO</div><h1>Command Center</h1></div>
          <div className="top-actions">
            <div className="live-pill"><span className="pulse-dot"/> SIMULATION MODE</div>
            <button className="icon-btn" onClick={refresh} title="Refresh"><RefreshCw size={17} className={loading ? "spin" : ""}/></button>
            <button className="icon-btn notification" title="Notifications"><Bell size={17}/><i/></button>
            <div className="date-chip"><Clock3 size={15}/> Monitoring session</div>
          </div>
        </header>

        <div className="notice"><span className={apiState === "connected" ? "notice-dot good" : "notice-dot"}/>{notice}</div>

        <section className="metric-grid">
          <Metric icon={<AlertTriangle/>} label="ACTIVE HAZARDS" value={String(data.active_alerts ?? active)} suffix="events" tone="orange" foot={active ? "Immediate attention required" : "No active hazard alerts"}/>
          <Metric icon={<CarFront/>} label="VEHICLES DETECTED" value={String(data.vehicles_detected)} suffix="today" tone="blue" foot="Simulated detection counter"/>
          <Metric icon={<Zap/>} label="AVG. ALERT LATENCY" value={String(data.avg_latency_ms)} suffix="ms" tone="cyan" foot="Backend simulation metric"/>
          <Metric icon={<Radio/>} label="ROADSIDE UNITS" value="02 / 02" suffix="online" tone="green" foot="Unit A ↔ Unit B link"/>
        </section>

        <div className="content-grid">
          <section className="panel road-panel">
            <div className="panel-head">
              <div><div className="panel-kicker">LIVE VISUALIZATION</div><h2>Blind-turn monitoring zone</h2></div>
              <div className="status-tag"><span className="pulse-dot"/> ACTIVE SIMULATION</div>
            </div>
            <div className="road-scene">
              <div className="terrain terrain-one"/><div className="terrain terrain-two"/>
              <div className="road-label label-a">NORTH APPROACH</div><div className="road-label label-b">SOUTH APPROACH</div>
              <div className="road">
                <div className="road-center"/>
                <div className="curve-mark mark-one"/><div className="curve-mark mark-two"/>
                <div className="vehicle vehicle-a"><CarFront size={20}/></div>
                <div className="vehicle vehicle-b"><CarFront size={20}/></div>
                {active > 0 && <div className="hazard-ring"><AlertTriangle size={22}/></div>}
              </div>
              <div className="unit-pin pin-a"><span className="pin-core"/>UNIT A<small>RADAR NODE</small></div>
              <div className="unit-pin pin-b"><span className="pin-core"/>UNIT B<small>WARNING NODE</small></div>
              <div className="map-legend"><span><i className="legend-blue"/> Vehicle</span><span><i className="legend-orange"/> Hazard zone</span><span><i className="legend-green"/> Unit online</span></div>
            </div>
            <div className="road-footer"><div><span className="muted">MONITORED STRETCH</span><b>Blind curve · Demo segment 01</b></div><div><span className="muted">COMMUNICATION</span><b><Signal size={14}/> Simulated LoRa link</b></div><div><span className="muted">ALERT LOGIC</span><b>Directional + timeout</b></div></div>
          </section>

          <section className="panel unit-panel">
            <div className="panel-head"><div><div className="panel-kicker">EDGE NETWORK</div><h2>Roadside units</h2></div><span className="tiny-count">02 NODES</span></div>
            <div className="unit-list">
              {(data.units || fallback.units).map((unit) => (
                <div className="unit-row" key={unit.id}>
                  <div className="unit-icon"><Radio size={19}/></div>
                  <div className="unit-info"><b>{unit.name}</b><small>{unit.location}</small></div>
                  <div className="unit-state"><span className="green-dot"/>{unit.status}</div>
                </div>
              ))}
            </div>
            <div className="link-status"><div className="link-icon"><ArrowDownUp size={17}/></div><div><b>Inter-unit message link</b><small>LoRa protocol emulator · bidirectional</small></div><span className="link-online">STABLE</span></div>
            <div className="unit-foot"><span><Wifi size={14}/> Signal quality</span><b>Strong · Simulated</b></div>
          </section>
        </div>

        <div className="lower-grid">
          <section className="panel scenarios-panel">
            <div className="panel-head"><div><div className="panel-kicker">DEMO CONTROLS</div><h2>Run a hazard scenario</h2></div><span className="tiny-count">INTERACTIVE</span></div>
            <p className="panel-desc">Trigger a simulated road event and observe how the warning network responds.</p>
            <div className="scenario-buttons">
              <button disabled={busy} className="scenario-btn danger" onClick={() => runScenario("oncoming")}><div className="scenario-icon"><CarFront/></div><span><b>Oncoming vehicle</b><small>Opposing traffic detected</small></span><ChevronRight/></button>
              <button disabled={busy} className="scenario-btn warning" onClick={() => runScenario("stopped")}><div className="scenario-icon"><Siren/></div><span><b>Stopped vehicle</b><small>Vehicle fails to clear zone</small></span><ChevronRight/></button>
              <button disabled={busy} className="scenario-btn clear" onClick={() => runScenario("clear")}><div className="scenario-icon"><CheckCircle2/></div><span><b>Clear road</b><small>Reset active hazard state</small></span><ChevronRight/></button>
            </div>
          </section>

          <section className="panel alerts-panel">
            <div className="panel-head"><div><div className="panel-kicker">EVENT STREAM</div><h2>Recent events</h2></div><span className="tiny-count">{(data.events || []).length} RECORDS</span></div>
            <div className="event-list">
              {(data.events || []).length === 0 ? <div className="empty-state"><CheckCircle2 size={22}/><b>No recent events</b><span>Run a scenario to populate the event stream.</span></div> :
                data.events.slice(0, 5).map((event) => (
                  <div className="event-row" key={event.id}>
                    <div className={`event-symbol ${event.severity === "HIGH" ? "high" : event.severity === "CLEAR" ? "clear" : "medium"}`}><AlertTriangle size={15}/></div>
                    <div className="event-copy"><b>{event.message}</b><small>{event.source} · {timeLabel(event.timestamp)}</small></div>
                    <span className={`severity ${event.severity.toLowerCase()}`}>{event.severity}</span>
                  </div>
                ))}
            </div>
          </section>
        </div>

        <footer className="footer"><span>© 2026 SIGHTAHEAD · ROAD SAFETY INNOVATION</span><span><span className="pulse-dot"/> {apiState === "connected" ? "API CONNECTED" : "FRONTEND PREVIEW"} · SIMULATED DATA ONLY</span></footer>
      </section>
    </main>
  );
}

function Metric({ icon, label, value, suffix, tone, foot }: { icon: React.ReactNode; label: string; value: string; suffix: string; tone: string; foot: string }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-label">{label}</div><div className="metric-value">{value}<small>{suffix}</small></div><div className="metric-foot">{foot}</div></div>;
}
