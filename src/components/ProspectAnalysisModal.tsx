import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X, Plus, FileDown, Trash2, Loader2, ClipboardList, Search } from "lucide-react";
import { Prospect, ALL_STATUSES, ProspectStatus } from "../prospect/types";
import { analyseProspect, inr } from "../prospect/financial_engine";
import { downloadProspectReport } from "../prospect/prospect_pdf";
import { Pill, toneFor } from "./prospect/fields";
import {
  RegisterTab,
  ScreeningTab,
  LocationTab,
  MarketTab,
  DueDiligenceTab,
  AssumptionsTab,
  StrategiesTab,
  ScenariosTab,
  CeilingTab,
  DecisionTab,
  AuditTab,
} from "./prospect/ProspectTabs";
import logoImg from "../image/logo.jpeg";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialProspectId?: string | null;
}

const TABS = [
  { id: "register", label: "1 · Register", sop: "§2" },
  { id: "screening", label: "2 · Screening", sop: "§3" },
  { id: "location", label: "3 · Location & AI", sop: "§4" },
  { id: "market", label: "4 · Market & Value", sop: "§5" },
  { id: "dd", label: "5 · Due Diligence", sop: "§6" },
  { id: "assumptions", label: "6 · Assumptions", sop: "§8" },
  { id: "strategies", label: "7 · Strategies & ROI", sop: "§7–9" },
  { id: "scenarios", label: "8 · Scenarios", sop: "§10" },
  { id: "ceiling", label: "9 · Price Ceiling", sop: "§11" },
  { id: "decision", label: "10 · Decision & Tracker", sop: "§13–17" },
  { id: "audit", label: "Audit", sop: "§16" },
] as const;
type TabId = (typeof TABS)[number]["id"];

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error || `Request failed (${res.status})`);
  return data as T;
}

export const ProspectAnalysisModal: React.FC<Props> = ({ isOpen, onClose, initialProspectId }) => {
  const [list, setList] = useState<Prospect[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Prospect | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("register");
  const [researching, setResearching] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ProspectStatus | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef<Prospect | null>(null);
  draftRef.current = draft;
  const editVersion = useRef(0);

  const refresh = useCallback(async () => {
    const data = await api<Prospect[]>("/api/prospects");
    setList(data);
    return data;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    refresh()
      .then((data) => {
        const id = initialProspectId || selectedId || data[0]?.id || null;
        setSelectedId(id);
      })
      .catch((e) => setError(e.message));
  }, [isOpen, initialProspectId]);

  useEffect(() => {
    if (!selectedId) return setDraft(null);
    const found = list.find((p) => p.id === selectedId);
    if (found && found.id !== draftRef.current?.id) {
      setDraft(found);
      setDirty(false);
    }
  }, [selectedId, list]);

  const persist = useCallback(async (p: Prospect) => {
    const version = editVersion.current;
    setSaving(true);
    try {
      const saved = await api<Prospect>(`/api/prospects/${p.id}`, { method: "PUT", body: JSON.stringify({ prospect: p }) });
      setList((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
      setDraft((cur) => (cur && cur.id === saved.id ? { ...cur, audit: saved.audit, updatedAt: saved.updatedAt } : cur));
      if (editVersion.current === version) setDirty(false);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }, []);

  // Debounced autosave
  useEffect(() => {
    if (!dirty || !draft) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(draft), 900);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [draft, dirty, persist]);

  const patch = useCallback((fn: (d: Prospect) => void) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next: Prospect = typeof structuredClone === "function" ? structuredClone(prev) : JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
    editVersion.current++;
    setDirty(true);
  }, []);

  const flushSave = async () => {
    if (dirty && draftRef.current) await persist(draftRef.current);
  };

  const selectProspect = async (id: string) => {
    await flushSave();
    setSelectedId(id);
  };

  const createNew = async () => {
    await flushSave();
    try {
      const p = await api<Prospect>("/api/prospects", { method: "POST", body: JSON.stringify({ register: { name: "New prospect" } }) });
      setList((prev) => [p, ...prev]);
      setSelectedId(p.id);
      setDraft(p);
      setTab("register");
    } catch (e: any) {
      setError(e.message);
    }
  };

  const remove = async () => {
    if (!draft || !window.confirm(`Delete prospect ${draft.id}? This cannot be undone.`)) return;
    try {
      await api(`/api/prospects/${draft.id}`, { method: "DELETE" });
      const data = await refresh();
      setDraft(null);
      setSelectedId(data[0]?.id || null);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const runResearch = async () => {
    if (!draft) return;
    await flushSave();
    setResearching(true);
    try {
      const updated = await api<Prospect>(`/api/prospects/${draft.id}/research`, { method: "POST" });
      setList((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setDraft(updated);
      setDirty(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setResearching(false);
    }
  };

  const analysis = useMemo(() => (draft ? analyseProspect(draft) : null), [draft]);

  const filtered = list.filter(
    (p) =>
      (statusFilter === "ALL" || p.status === statusFilter) &&
      (!query || `${p.id} ${p.register.name} ${p.register.district} ${p.register.lender}`.toLowerCase().includes(query.toLowerCase()))
  );

  const handleClose = async () => {
    await flushSave();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-zinc-900/75 backdrop-blur-sm font-sans">
      <div className="relative w-[99vw] max-w-[1500px] h-[95vh] bg-zinc-50 border-2 border-zinc-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-900">
        <div className="h-1 w-full shrink-0" style={{ background: "linear-gradient(to right, #023b77, #039583)" }} />
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-zinc-100 border-b-2 border-zinc-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white rounded-lg border border-zinc-200"><img src={logoImg} alt="Brickfour" className="h-8 w-auto" /></div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-800 font-mono">SOP · Auction & Property Prospect Analysis</span>
              <h2 className="text-xl font-extrabold tracking-tight leading-tight">Prospect Analysis & Investment Decision</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-500 font-mono">{saving ? "Saving…" : dirty ? "Unsaved" : draft ? "Saved" : ""}</span>
            {draft && (
              <>
                <button type="button" onClick={() => downloadProspectReport(draft)} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer">
                  <FileDown size={14} /> Prospect Report PDF
                </button>
                <button type="button" onClick={remove} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete prospect"><Trash2 size={16} /></button>
              </>
            )}
            <button type="button" onClick={handleClose} className="p-2 rounded-lg text-zinc-600 hover:bg-zinc-200 cursor-pointer" title="Close"><X size={22} /></button>
          </div>
        </div>

        {error && (
          <div className="px-5 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-800 flex justify-between">
            <span>{error}</span>
            <button type="button" className="font-bold cursor-pointer" onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}

        <div className="flex-1 flex min-h-0">
          {/* Register list */}
          <aside className="w-72 shrink-0 border-r border-zinc-200 bg-white flex flex-col min-h-0">
            <div className="p-3 border-b border-zinc-100 space-y-2">
              <button type="button" onClick={createNew} className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer">
                <Plus size={14} /> New Prospect
              </button>
              <div className="relative">
                <Search size={13} className="absolute left-2 top-2.5 text-zinc-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search register…" className="w-full pl-7 pr-2 py-1.5 text-xs border border-zinc-300 rounded-lg" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="w-full px-2 py-1.5 text-xs border border-zinc-300 rounded-lg">
                <option value="ALL">All statuses ({list.length})</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s} ({list.filter((p) => p.status === s).length})</option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filtered.length === 0 && <p className="p-4 text-xs text-zinc-500">No prospects yet. Create one, or use “Analyze as Prospect” on any bank auction listing.</p>}
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProspect(p.id)}
                  className={`w-full text-left px-3 py-2.5 border-b border-zinc-100 hover:bg-emerald-50/60 cursor-pointer ${p.id === selectedId ? "bg-emerald-50 border-l-4 border-l-emerald-600" : ""}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono text-zinc-500">{p.id}</span>
                    <Pill tone={p.status === "REJECTED" ? "red" : p.status === "HOLD" ? "amber" : p.status === "NEW" ? "zinc" : "green"}>{p.status}</Pill>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900 line-clamp-2 mt-0.5">{(p.id === draft?.id ? draft.register.name : p.register.name) || "Unnamed"}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">
                    {p.register.propertyType} · {[p.register.district, p.register.state].filter(Boolean).join(", ") || "—"} · {inr(p.register.reserveOrAskingPrice)}
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Workspace */}
          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            {!draft || !analysis ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-zinc-500 p-8">
                <ClipboardList size={40} className="text-zinc-300 mb-3" />
                <p className="text-sm font-semibold text-zinc-700">Select or create a prospect</p>
                <p className="text-xs max-w-md mt-1">Each prospect follows the BrickFour SOP: Source → Screen → Verify → Research → Value → Evaluate Strategies → Calculate Returns → Acquisition Ceiling → Risk Review → Recommend → Track.</p>
              </div>
            ) : (
              <>
                {/* KPI strip */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-2.5 bg-white border-b border-zinc-200 text-xs shrink-0">
                  <span className="font-bold text-zinc-900 truncate max-w-xs">{draft.register.name || draft.id}</span>
                  <span>Price <b className="font-mono">{inr(draft.register.reserveOrAskingPrice)}</b></span>
                  <span>Best <b>{analysis.recommended?.name || "—"}</b></span>
                  <span>ROI <b className="font-mono">{analysis.recommended?.applicable ? `${analysis.recommended.roiPct.toFixed(1)}%` : "—"}</b></span>
                  <span>IRR <b className="font-mono">{analysis.recommended?.irrPct != null && analysis.recommended.applicable ? `${analysis.recommended.irrPct.toFixed(1)}%` : "—"}</b></span>
                  <span>Ceiling <b className="font-mono">{inr(analysis.price.maximumAcquisitionPrice)}</b></span>
                  <span className="flex items-center gap-1">Suggests <Pill tone={toneFor(analysis.decision.decision)}>{analysis.decision.decision}</Pill></span>
                  {researching && <span className="flex items-center gap-1 text-emerald-700"><Loader2 size={13} className="animate-spin" /> AI research running…</span>}
                </div>
                {/* Tabs */}
                <div className="flex gap-1 px-4 pt-2 bg-zinc-50 border-b border-zinc-200 overflow-x-auto shrink-0">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`px-3 py-2 text-[11px] font-semibold rounded-t-lg whitespace-nowrap cursor-pointer ${tab === t.id ? "bg-white border border-b-white border-zinc-200 text-emerald-800 -mb-px" : "text-zinc-600 hover:text-zinc-900"}`}
                      title={`SOP ${t.sop}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto p-5 bg-white/40">
                  {tab === "register" && <RegisterTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "screening" && <ScreeningTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "location" && <LocationTab p={draft} patch={patch} analysis={analysis} onResearch={runResearch} researching={researching} />}
                  {tab === "market" && <MarketTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "dd" && <DueDiligenceTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "assumptions" && <AssumptionsTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "strategies" && <StrategiesTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "scenarios" && <ScenariosTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "ceiling" && <CeilingTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "decision" && <DecisionTab p={draft} patch={patch} analysis={analysis} />}
                  {tab === "audit" && <AuditTab p={draft} />}
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
