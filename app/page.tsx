"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BrainCircuit,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WalletCards,
} from "lucide-react";
import type { ProcurementEvent, Provider, RunResult } from "@/lib/domain";

function usd(value: number) {
  return `$${value.toFixed(value >= 1 ? 2 : 3)}`;
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

function short(value?: string | null) {
  if (!value) return "—";
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function eventIcon(event: ProcurementEvent) {
  if (event.kind === "payment") return <WalletCards size={18} />;
  if (event.kind === "feedback") return <BadgeCheck size={18} />;
  if (event.kind === "decision") return <ShieldCheck size={18} />;
  if (event.tone === "danger" || event.tone === "warning") return <AlertTriangle size={18} />;
  return <Activity size={18} />;
}

export default function HomePage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [visibleEvents, setVisibleEvents] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [canUseLiveMode, setCanUseLiveMode] = useState(false);
  const [showLiveWarning, setShowLiveWarning] = useState(false);

  useEffect(() => {
    fetch("/api/providers")
      .then((response) => response.json())
      .then((data) => setProviders(data.providers ?? []))
      .catch(() => setError("Could not load provider registry."));
  }, []);

  useEffect(() => {
    fetch("/api/config")
      .then((response) => response.json())
      .then((data) => {
        setMode(data.mode ?? "demo");
        setCanUseLiveMode(data.hasPrivateKey ?? false);
      })
      .catch(() => {
        setMode("demo");
        setCanUseLiveMode(false);
      });
  }, []);

  useEffect(() => {
    if (!result) return;
    if (visibleEvents >= result.events.length) return;
    const timer = window.setTimeout(() => setVisibleEvents((count) => count + 1), 240);
    return () => window.clearTimeout(timer);
  }, [result, visibleEvents]);

  const paidProviderIds = useMemo(() => new Set(result?.payments.map((payment) => payment.providerId) ?? []), [result]);

  const quoteByProvider = useMemo(() => {
    const map = new Map<string, RunResult["quotes"][number]>();
    result?.quotes.forEach((quote) => map.set(quote.providerId, quote));
    return map;
  }, [result]);

  function handleModeToggle(newMode: "demo" | "live") {
    if (newMode === "live") {
      setShowLiveWarning(true);
    } else {
      setMode(newMode);
    }
  }

  function confirmLiveMode() {
    setMode("live");
    setShowLiveWarning(false);
  }

  function cancelLiveMode() {
    setShowLiveWarning(false);
  }

  async function runDemo() {
    setIsRunning(true);
    setError(null);
    setResult(null);
    setVisibleEvents(0);

    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, budgetUsd: 0.05 }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Run failed");
      setResult(body);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unknown run failure");
    } finally {
      setIsRunning(false);
    }
  }

  const events = result?.events.slice(0, visibleEvents) ?? [];
  const scenario = result?.scenario;

  return (
    <main className="shell">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="mode-toggle-container">
            <div className="mode-toggle">
              <button
                className={`mode-option ${mode === 'demo' ? 'active' : ''}`}
                onClick={() => handleModeToggle('demo')}
              >
                <span className="icon">◆</span> Demo
              </button>
              <button
                className={`mode-option ${mode === 'live' ? 'active' : ''}`}
                onClick={() => handleModeToggle('live')}
                disabled={!canUseLiveMode}
              >
                <span className="icon">▲</span> Live
              </button>
            </div>
          </div>
          
          <div className="navbar-right">
            <span className="navbar-pill">Budget: {usd(result?.budgetUsd ?? 0.05)}</span>
            <span className="navbar-pill mode-indicator">
              Mode: <strong>{mode}</strong>
            </span>
          </div>
        </div>
      </nav>

      {showLiveWarning && (
        <div className="modal-backdrop" onClick={cancelLiveMode}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>
              <AlertTriangle size={24} />
              Switch to Live Mode?
            </h3>
            <p>
              Live mode will execute real blockchain transactions on Avalanche Fuji testnet
              using your configured wallet and actual USDC funds. This is not a simulation.
            </p>
            <p>
              Make sure you have:<br />
              • Funded wallet with FUJI USDC<br />
              • BUYER_PRIVATE_KEY configured in .env.local<br />
              • Understanding that transactions are irreversible
            </p>
            <div className="modal-buttons">
              <button className="modal-button cancel" onClick={cancelLiveMode}>
                Cancel
              </button>
              <button className="modal-button confirm" onClick={confirmLiveMode}>
                Confirm Live Mode
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="hero">
        <div className="hero-card">
          <div>
            <div className="eyebrow">x402 × ERC-8004 × Avalanche Fuji</div>
            <h1>MARGINAL</h1>
            <p className="subtitle">
              A proof-of-utility procurement agent. It discovers paid specialist agents, prices the expected value of
              their evidence, pays only when the marginal information value clears the x402 price, then writes
              utility-weighted feedback to an ERC-8004 reputation trail.
            </p>
            <div className="action-row">
              <button className="primary-button" disabled={isRunning} onClick={runDemo}>
                {isRunning ? (
                  <>
                    <RefreshCw size={18} className="spin" /> Running agent loop
                  </>
                ) : (
                  <>
                    <Sparkles size={18} /> Run autonomous demo
                  </>
                )}
              </button>
              <span className="ghost-pill">Budget: {usd(result?.budgetUsd ?? 0.05)}</span>
              <span className="ghost-pill">Run mode: {result?.mode ?? mode}</span>
            </div>
            {error ? <div className="error">{error}</div> : null}
          </div>

          <div className="thesis">
            <BrainCircuit />
            <span>
              The judging hook: this is not “an agent with a wallet.” It is an agent that knows when information is
              worth buying, and when a paid provider made the decision better or worse.
            </span>
          </div>
        </div>

        <aside className="panel">
          <div className="status-grid">
            <div className="metric-card">
              <div className="metric-label">Final decision</div>
              <div className={result?.decision === "block" ? "metric-value danger" : "metric-value success"}>
                {result ? result.decision.toUpperCase() : "—"}
              </div>
              <div className="metric-sub">{scenario?.goal ?? "Run the demo to see the agent decide."}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Posterior risk</div>
              <div className="metric-value">{result ? pct(result.posteriorRisk) : pct(0.32)}</div>
              <div className="metric-sub">Prior: {pct(result?.priorRisk ?? 0.32)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">x402 spend</div>
              <div className="metric-value">{result ? usd(result.spentUsd) : "$0.000"}</div>
              <div className="metric-sub">Saved {result ? usd(result.savingsVsBuyAllUsd) : "$0.000"} vs buying all</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Utility receipts</div>
              <div className="metric-value">{result?.utilityReceipts.length ?? 0}</div>
              <div className="metric-sub">ERC-8004 feedback events prepared</div>
            </div>
          </div>
        </aside>
      </section>

      <section>
        <div className="section-title">
          <div>
            <h2>Registered provider agents</h2>
            <p>Reputation gates the market before price does; Mirage is intentionally tempting and rejected.</p>
          </div>
        </div>

        <div className="provider-grid">
          {providers.map((provider) => {
            const quote = quoteByProvider.get(provider.id);
            const wasPaid = paidProviderIds.has(provider.id);
            const color = `var(--${provider.color})`;
            return (
              <article className="provider-card" key={provider.id}>
                <div className="provider-head">
                  <div>
                    <h3>{provider.name}</h3>
                    <p>{provider.tagline}</p>
                  </div>
                  <span className="dot" style={{ color }} />
                </div>
                <div className="provider-stats">
                  <div className="stat">
                    <b>{usd(provider.priceUsd)}</b>
                    <span>x402 price</span>
                  </div>
                  <div className="stat">
                    <b>{pct(provider.reputationScore)}</b>
                    <span>reputation</span>
                  </div>
                  <div className="stat">
                    <b>{pct(provider.reliability)}</b>
                    <span>calibration</span>
                  </div>
                </div>
                <div className="provider-foot">
                  <span className={wasPaid ? "success" : quote?.eligible ? "info" : "warning"}>
                    {wasPaid ? "Paid" : quote?.eligible ? "Eligible" : quote?.rejectionReason ?? "Waiting"}
                  </span>
                  <code>
                    agent #{provider.agentId} · {short(provider.wallet)}
                  </code>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <div className="section-title">
          <div>
            <h2>Autonomous transaction trace</h2>
            <p>Each line is emitted by the procurement loop: discovery → quote scoring → payment → evidence → feedback.</p>
          </div>
        </div>

        <div className="timeline">
          {events.length === 0 ? (
            <div className="event empty-state">
              <div className="event-index">00</div>
              <div>
                <h4>Ready</h4>
                <p>Click “Run autonomous demo” to watch the agent purchase evidence and produce receipts.</p>
              </div>
            </div>
          ) : (
            events.map((event, index) => (
              <article className={`event ${event.tone ?? "info"}`} key={event.id}>
                <div className="event-index">{String(index + 1).padStart(2, "0")}</div>
                <div>
                  <h4>
                    {eventIcon(event)}
                    {event.title}
                  </h4>
                  <p>{event.detail}</p>
                </div>
                <div className="event-meta">
                  {event.amountUsd ? <span>{usd(event.amountUsd)}</span> : null}
                  {event.risk ? <span>risk {pct(event.risk)}</span> : null}
                  {event.txHash ? <span>{short(event.txHash)}</span> : null}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {result ? (
        <section>
          <div className="section-title">
            <div>
              <h2>Receipts and evidence</h2>
              <p>Demo mode creates deterministic hashes. Live mode swaps these for Fuji x402 settlements and registry txs.</p>
            </div>
          </div>

          <div className="evidence-grid">
            {result.payments.map((payment) => (
              <div className="receipt" key={payment.txHash}>
                <div className="metric-label">x402 payment · {payment.providerId}</div>
                <h3>{usd(payment.amountUsd)} settled</h3>
                <code>{payment.txHash}</code>
                <a href={payment.explorerUrl} target="_blank" rel="noreferrer">
                  Snowtrace link
                </a>
              </div>
            ))}
            {result.utilityReceipts.map((receipt) => (
              <div className="receipt" key={`${receipt.providerId}-${receipt.feedbackTxHash}`}>
                <div className="metric-label">ERC-8004 feedback · {receipt.providerId}</div>
                <h3 className={receipt.value >= 0 ? "success" : "warning"}>
                  {(receipt.value / 10 ** receipt.valueDecimals).toFixed(3)} decisionUtility
                </h3>
                <code>{receipt.feedbackTxHash}</code>
                <p>
                  Brier delta {receipt.marginalBrierImprovement.toFixed(3)} · marginal utility{" "}
                  {usd(receipt.marginalUtilityUsd)}
                </p>
              </div>
            ))}
            {result.evidence.map((item) => (
              <div className="receipt" key={item.evidenceHash}>
                <div className="metric-label">Evidence · {item.providerId}</div>
                <h3 className={item.signal === "unsafe" ? "danger" : "success"}>{item.signal.toUpperCase()}</h3>
                <p>{item.claims[0]}</p>
                <code>{item.evidenceHash}</code>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
