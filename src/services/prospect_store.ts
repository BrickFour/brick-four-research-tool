// Central prospect register (SOP §2, §14, §17) persisted to data/prospects.json,
// with an audit trail of every change (SOP §16 "Audit Trail").
import fs from "fs";
import path from "path";
import { Prospect, ProspectRegister } from "../prospect/types";
import { createDefaultProspect, nextProspectId, strategiesForType } from "../prospect/defaults";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "prospects.json");

function ensure() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, "[]", "utf8");
}

export function loadProspects(): Prospect[] {
  ensure();
  try {
    const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[Prospect Store] Failed to read prospects.json:", err);
    return [];
  }
}

function saveAll(list: Prospect[]) {
  ensure();
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2), "utf8");
  fs.renameSync(tmp, FILE);
}

export function getProspect(id: string): Prospect | undefined {
  return loadProspects().find((p) => p.id === id);
}

export function createProspect(partial: Partial<ProspectRegister>, by = "user"): Prospect {
  const list = loadProspects();
  const id = nextProspectId(list.map((p) => p.id));
  const p = createDefaultProspect(id, partial);
  p.audit[0].by = by;
  list.unshift(p);
  saveAll(list);
  return p;
}

/** Shallow diff of top-level + register fields for the audit log. */
function describeChanges(before: Prospect, after: Prospect): string[] {
  const changes: string[] = [];
  const reg = before.register as any;
  const regAfter = after.register as any;
  Object.keys(regAfter).forEach((k) => {
    if (JSON.stringify(reg[k]) !== JSON.stringify(regAfter[k])) changes.push(`register.${k}: ${JSON.stringify(reg[k])} → ${JSON.stringify(regAfter[k])}`);
  });
  const sections: (keyof Prospect)[] = [
    "status", "screening", "screeningDecision", "locationChecks", "building", "rental", "benchmarks", "comparables",
    "legalDD", "technicalDD", "risks", "assumptions", "enabledStrategies", "recommendedStrategy", "decision", "actions", "notes",
  ];
  sections.forEach((k) => {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) {
      changes.push(k === "status" ? `status: ${before.status} → ${after.status}` : `${String(k)} updated`);
    }
  });
  return changes;
}

export function updateProspect(id: string, incoming: Prospect, by = "user"): Prospect | null {
  const list = loadProspects();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  const before = list[idx];
  const next: Prospect = { ...incoming, id: before.id, createdAt: before.createdAt, audit: before.audit };
  if (next.register.propertyType !== before.register.propertyType && JSON.stringify(before.enabledStrategies) === JSON.stringify(strategiesForType(before.register.propertyType))) {
    next.enabledStrategies = strategiesForType(next.register.propertyType);
  }
  const changes = describeChanges(before, next);
  if (changes.length === 0 && !incoming.aiResearch) return before;
  const now = new Date().toISOString();
  next.updatedAt = now;
  next.audit = [
    ...before.audit,
    ...changes.slice(0, 40).map((c) => ({ at: now, by, action: c.startsWith("status:") ? "status change" : "edit", detail: c })),
  ].slice(-500);
  if (next.decision.decision && next.decision.decision !== before.decision.decision) {
    next.audit.push({ at: now, by: next.decision.decisionMaker || by, action: "decision recorded", detail: `${next.decision.decision} — ${next.decision.reason}` });
  }
  list[idx] = next;
  saveAll(list);
  return next;
}

export function appendAudit(id: string, action: string, detail: string, by = "system"): void {
  const list = loadProspects();
  const p = list.find((x) => x.id === id);
  if (!p) return;
  p.audit.push({ at: new Date().toISOString(), by, action, detail });
  saveAll(list);
}

export function saveProspectRaw(p: Prospect) {
  const list = loadProspects();
  const idx = list.findIndex((x) => x.id === p.id);
  if (idx >= 0) list[idx] = p;
  else list.unshift(p);
  saveAll(list);
}

export function deleteProspect(id: string): boolean {
  const list = loadProspects();
  const next = list.filter((p) => p.id !== id);
  if (next.length === list.length) return false;
  saveAll(next);
  return true;
}
