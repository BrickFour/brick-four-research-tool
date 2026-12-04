import React, { useState } from "react";
import {
  Prospect,
  SOURCE_CATEGORIES,
  ProspectPropertyType,
  PossessionStatus,
  ScreeningOutcome,
  ScreeningDecision,
  DDStatus,
  RiskRating,
  RATE_CLASSIFICATIONS,
  RateClassification,
  StrategyKey,
  ALL_STATUSES,
  STATUS_META,
  FinalDecision,
  ProspectStatus,
} from "../../prospect/types";
import { uid, todayIso, strategiesForType } from "../../prospect/defaults";
import { ProspectAnalysis, STRATEGY_INFO, inr, SCENARIOS, areas, runStrategy } from "../../prospect/financial_engine";
import { Section, TextInput, NumInput, SelectInput, TextArea, Pill, toneFor, Table, Td, inputCls, Field } from "./fields";

export type Patch = (fn: (d: Prospect) => void) => void;
interface TabProps {
  p: Prospect;
  patch: Patch;
  analysis: ProspectAnalysis;
}

const PROPERTY_TYPES: ProspectPropertyType[] = ["Industrial", "Commercial", "Residential", "Land", "Mixed"];
const POSSESSION: PossessionStatus[] = ["Physical", "Symbolic", "Vacant", "Occupied", "Unknown"];
const pctFmt = (n: number | null | undefined) => (n === null || n === undefined || !isFinite(n) ? "—" : `${n.toFixed(1)}%`);
const months = (m: number | null) => (m === null ? "Not within period" : m >= 12 ? `${(m / 12).toFixed(1)} yrs` : `${m} mo`);

// ===================== §2 Register =====================
export const RegisterTab: React.FC<TabProps> = ({ p, patch }) => {
  const r = p.register;
  const set = <K extends keyof Prospect["register"]>(k: K, v: Prospect["register"][K]) => patch((d) => void (d.register[k] = v));
  const isBroker = r.sourceCategory === "Broker" || r.sourceCategory === "Direct Owner";
  return (
    <div className="space-y-4">
      <Section title="Prospect Identification" sop="§2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <TextInput label="Prospect ID" value={r.prospectId} onChange={() => {}} hint="auto" />
          <TextInput label="Date Identified" type="date" value={r.dateIdentified} onChange={(v) => set("dateIdentified", v)} />
          <TextInput label="Prospect / Property Name" value={r.name} onChange={(v) => set("name", v)} className="col-span-2" />
          <SelectInput
            label="Property Type"
            value={r.propertyType}
            options={PROPERTY_TYPES}
            onChange={(v) =>
              patch((d) => {
                d.register.propertyType = v;
                d.enabledStrategies = strategiesForType(v);
              })
            }
          />
          <SelectInput label="Source Category" value={r.sourceCategory} options={SOURCE_CATEGORIES} onChange={(v) => set("sourceCategory", v)} className="col-span-2" />
          <TextInput label="Source (portal / bank / broker)" value={r.sourceDetail} onChange={(v) => set("sourceDetail", v)} />
          <TextInput label="Listing / Source URL" value={r.sourceUrl} onChange={(v) => set("sourceUrl", v)} className="col-span-2" hint="AI reads this page/PDF" />
          <TextInput label="Listing Reference" value={r.listingReference} onChange={(v) => set("listingReference", v)} />
          <TextInput label="Date Accessed" type="date" value={r.dateAccessed} onChange={(v) => set("dateAccessed", v)} />
        </div>
      </Section>

      <Section title="Location" sop="§2 / §4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <TextInput label="Village" value={r.village} onChange={(v) => set("village", v)} />
          <TextInput label="Taluka" value={r.taluka} onChange={(v) => set("taluka", v)} />
          <TextInput label="District" value={r.district} onChange={(v) => set("district", v)} />
          <TextInput label="State" value={r.state} onChange={(v) => set("state", v)} />
          <TextInput label="Maps Link" value={r.mapsLink} onChange={(v) => set("mapsLink", v)} className="col-span-2" />
          <TextInput label="Latitude" value={r.latitude} onChange={(v) => set("latitude", v)} />
          <TextInput label="Longitude" value={r.longitude} onChange={(v) => set("longitude", v)} />
          <TextInput label="Survey / Gat / Plot No." value={r.surveyGatPlotNo} onChange={(v) => set("surveyGatPlotNo", v)} />
          <Field label="Coordinates">
            <label className="flex items-center gap-2 text-xs py-1.5">
              <input type="checkbox" checked={r.coordinatesVerified} onChange={(e) => set("coordinatesVerified", e.target.checked)} />
              Verified (unchecked = approximate)
            </label>
          </Field>
        </div>
      </Section>

      <Section title="Area & Price" sop="§2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <NumInput label="Land Area" hint="sq.ft." value={r.landAreaSqft} onChange={(v) => set("landAreaSqft", v)} />
          <NumInput label="Built-up Area" hint="sq.ft." value={r.builtUpAreaSqft} onChange={(v) => set("builtUpAreaSqft", v)} />
          <NumInput label="Carpet Area" hint="sq.ft." value={r.carpetAreaSqft} onChange={(v) => set("carpetAreaSqft", v)} />
          <NumInput label="Saleable Area" hint="sq.ft." value={r.saleableAreaSqft} onChange={(v) => set("saleableAreaSqft", v)} />
          <NumInput label={r.priceIsReserve ? "Reserve Price (₹)" : "Asking Price (₹)"} value={r.reserveOrAskingPrice} onChange={(v) => set("reserveOrAskingPrice", v)} />
          <SelectInput label="Price Type" value={r.priceIsReserve ? "Auction reserve" : "Asking price"} options={["Auction reserve", "Asking price"] as const} onChange={(v) => set("priceIsReserve", v === "Auction reserve")} />
          <NumInput label="Investment Budget (₹)" hint="optional" value={r.investmentBudget} onChange={(v) => set("investmentBudget", v)} />
          <TextInput label="Preferred Strategy" hint="optional" value={r.preferredStrategy} onChange={(v) => set("preferredStrategy", v)} />
        </div>
        <p className="mt-2 text-[10px] text-zinc-500">
          1 acre = 43,560 sq.ft. · 1 sq.m. = 10.764 sq.ft. · 1 guntha = 1,089 sq.ft. Current: {inr(r.reserveOrAskingPrice)}
          {r.landAreaSqft ? ` · ${(r.landAreaSqft / 43560).toFixed(2)} acres` : ""}
        </p>
      </Section>

      <Section title="Auction / Acquisition Details" sop="§2 / §12.4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <TextInput label="Auction Date" type="date" value={r.auctionDate} onChange={(v) => set("auctionDate", v)} />
          <NumInput label="EMD (₹)" value={r.emd} onChange={(v) => set("emd", v)} />
          <TextInput label="Lender" value={r.lender} onChange={(v) => set("lender", v)} />
          <TextInput label="Auction Reference" value={r.auctionReference} onChange={(v) => set("auctionReference", v)} />
          <SelectInput label="Possession Status" value={r.possessionStatus} options={POSSESSION} onChange={(v) => set("possessionStatus", v)} />
          <TextArea label="Auction Terms / Conditions" value={r.auctionTerms} onChange={(v) => set("auctionTerms", v)} className="col-span-2 md:col-span-3" rows={2} />
        </div>
        {isBroker && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
            <TextInput label="Contact Name" value={r.contactName} onChange={(v) => set("contactName", v)} />
            <TextInput label="Contact Phone" value={r.contactPhone} onChange={(v) => set("contactPhone", v)} />
            <TextInput label="Negotiation Status" value={r.negotiationStatus} onChange={(v) => set("negotiationStatus", v)} />
            <SelectInput label="Source Reliability" value={r.sourceReliability} options={["", "High", "Medium", "Low"] as const} onChange={(v) => set("sourceReliability", v)} />
          </div>
        )}
      </Section>
    </div>
  );
};

// ===================== §3 Screening =====================
export const ScreeningTab: React.FC<TabProps> = ({ p, patch }) => {
  const counts = { Pass: 0, Hold: 0, Reject: 0 } as Record<string, number>;
  p.screening.forEach((s) => s.outcome && counts[s.outcome]++);
  const suggested: ScreeningDecision = counts.Reject > 0 ? "Reject" : counts.Hold > 0 || counts.Pass < p.screening.length ? "Hold" : "Proceed";
  return (
    <div className="space-y-4">
      <Section title="Initial Screening" sop="§3" right={<span className="text-[11px] text-zinc-500">Pass {counts.Pass} · Hold {counts.Hold} · Reject {counts.Reject}</span>}>
        <Table headers={["Parameter", "Question", "Outcome", "Note"]}>
          {p.screening.map((s, i) => (
            <tr key={s.parameter}>
              <Td className="font-semibold whitespace-nowrap">{s.parameter}</Td>
              <Td className="text-zinc-600">{s.question}</Td>
              <Td>
                <div className="flex gap-1">
                  {(["Pass", "Hold", "Reject"] as ScreeningOutcome[]).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => patch((d) => void (d.screening[i].outcome = d.screening[i].outcome === o ? "" : o))}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${s.outcome === o ? (o === "Pass" ? "bg-emerald-600 text-white border-emerald-600" : o === "Hold" ? "bg-amber-500 text-white border-amber-500" : "bg-rose-600 text-white border-rose-600") : "bg-white text-zinc-600 border-zinc-200"}`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </Td>
              <Td>
                <input className={inputCls} value={s.note} onChange={(e) => patch((d) => void (d.screening[i].note = e.target.value))} />
              </Td>
            </tr>
          ))}
        </Table>
      </Section>
      <Section title="Screening Decision" sop="§3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <SelectInput label="Decision" value={p.screeningDecision} options={["", "Proceed", "Hold", "Reject"] as const} onChange={(v) => patch((d) => {
            d.screeningDecision = v;
            if (v === "Proceed" && (d.status === "NEW" || d.status === "SCREENING")) d.status = "RESEARCH";
            if (v === "Hold") d.status = "HOLD";
            if (v === "Reject") d.status = "REJECTED";
          })} />
          <TextInput label="Reason" value={p.screeningReason} onChange={(v) => patch((d) => void (d.screeningReason = v))} className="md:col-span-2" />
        </div>
        <p className="mt-2 text-[11px] text-zinc-600">
          Suggested from checklist: <Pill tone={toneFor(suggested)}>{suggested}</Pill>{" "}
          {suggested === "Proceed" ? "→ Move to location, market and due-diligence research." : suggested === "Hold" ? "→ Request information, verify facts or revisit later." : "→ Record reason and close / archive."}
        </p>
      </Section>
    </div>
  );
};

// ===================== §4 Location + AI research =====================
export const LocationTab: React.FC<TabProps & { onResearch: () => void; researching: boolean }> = ({ p, patch, onResearch, researching }) => {
  const ai = p.aiResearch;
  const factKeys = ai ? (Object.keys(ai.extractedFacts) as (keyof Prospect["register"])[]) : [];
  return (
    <div className="space-y-4">
      <Section
        title="AI Prospect Research"
        sop="§15"
        right={
          <button type="button" disabled={researching} onClick={onResearch} className="px-3 py-1.5 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50 cursor-pointer">
            {researching ? "Researching…" : ai ? "Re-run AI Research" : "Run AI Research"}
          </button>
        }
      >
        {!ai ? (
          <p className="text-xs text-zinc-600">Runs live web-grounded research on location, connectivity, infrastructure, nearby businesses, market rates and known risks, and reads the listing URL / PDF notice if provided. Results are suggestions — nothing overwrites your inputs until you apply it.</p>
        ) : (
          <div className="space-y-3 text-xs">
            <p className="text-[10px] text-zinc-500">Generated {new Date(ai.generatedAt).toLocaleString()} · {ai.sources.length} web sources</p>
            {ai.error && <p className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">{ai.error}</p>}
            {factKeys.length > 0 && (
              <div>
                <p className="font-bold text-zinc-700 mb-1">Facts extracted from listing (apply to register)</p>
                <Table headers={["Field", "Current", "Extracted", ""]} dense>
                  {factKeys.map((k) => (
                    <tr key={k}>
                      <Td>{k}</Td>
                      <Td mono>{String(p.register[k] ?? "")}</Td>
                      <Td mono>{String(ai.extractedFacts[k])}</Td>
                      <Td>
                        <button type="button" className="text-emerald-700 font-bold cursor-pointer" onClick={() => patch((d) => void ((d.register as any)[k] = (ai.extractedFacts as any)[k]))}>
                          Apply
                        </button>
                      </Td>
                    </tr>
                  ))}
                </Table>
                <button type="button" className="mt-1 text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => factKeys.forEach((k) => ((d.register as any)[k] = (ai.extractedFacts as any)[k])))}>
                  Apply all
                </button>
              </div>
            )}
            {ai.factSheet.length > 0 && <List title="Property Fact Sheet" items={ai.factSheet} />}
            {ai.locationSummary && (
              <div>
                <p className="font-bold text-zinc-700 mb-1">Location Summary</p>
                <p className="text-zinc-700 whitespace-pre-line">{ai.locationSummary}</p>
              </div>
            )}
            {ai.connectivity.length > 0 && (
              <Table headers={["Node", "Name", "Distance"]} dense>
                {ai.connectivity.map((c, i) => (
                  <tr key={i}>
                    <Td>{c.node}</Td>
                    <Td>{c.name}</Td>
                    <Td mono>{c.distance}</Td>
                  </tr>
                ))}
              </Table>
            )}
            <div className="grid md:grid-cols-2 gap-3">
              <List title="Nearby Infrastructure" items={ai.nearbyInfrastructure} />
              <List title="Nearby Businesses" items={ai.nearbyBusinesses} />
              <List title="Strengths" items={ai.strengths} />
              <List title="Weaknesses" items={ai.weaknesses} />
              <List title="Demand Drivers" items={ai.demandDrivers} />
              <List title="Constraints" items={ai.constraints} />
            </div>
            <List title="Missing Information (must obtain)" items={ai.missingInformation} />
            {ai.sources.length > 0 && (
              <div>
                <p className="font-bold text-zinc-700 mb-1">Sources</p>
                <ol className="list-decimal pl-5 space-y-0.5">
                  {ai.sources.map((s) => (
                    <li key={s.url}>
                      <a className="text-sky-700 hover:underline break-all" href={s.url} target="_blank" rel="noreferrer">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title="Property Identification & Location Verification" sop="§4">
        <Table headers={["Check", "Required Work", "Finding", "Evidence / Link", "Verified"]}>
          {p.locationChecks.map((c, i) => (
            <tr key={c.check}>
              <Td className="font-semibold whitespace-nowrap">{c.check}</Td>
              <Td className="text-zinc-600">{c.requiredWork}</Td>
              <Td>
                <input className={inputCls} value={c.finding} onChange={(e) => patch((d) => void (d.locationChecks[i].finding = e.target.value))} />
              </Td>
              <Td>
                <input className={inputCls} value={c.evidence} onChange={(e) => patch((d) => void (d.locationChecks[i].evidence = e.target.value))} />
              </Td>
              <Td>
                <input type="checkbox" checked={c.verified} onChange={(e) => patch((d) => void (d.locationChecks[i].verified = e.target.checked))} />
              </Td>
            </tr>
          ))}
        </Table>
      </Section>
    </div>
  );
};

const List: React.FC<{ title: string; items: string[] }> = ({ title, items }) =>
  items.length ? (
    <div>
      <p className="font-bold text-zinc-700 mb-1">{title}</p>
      <ul className="list-disc pl-5 space-y-0.5 text-zinc-700">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  ) : null;

// ===================== §5 Market & valuation =====================
type RateTarget = "" | "resaleRatePerSqft" | "landRatePerSqft" | "postConversionRatePerSqft" | "newBuildSaleRatePerSqft" | "rentPerSqftMonth" | "renovatedRentPerSqftMonth" | "newBuildRentPerSqftMonth" | "plotSaleRatePerSqft";
const RATE_TARGETS: { key: RateTarget; label: string }[] = [
  { key: "resaleRatePerSqft", label: "Resale rate" },
  { key: "landRatePerSqft", label: "Land rate" },
  { key: "postConversionRatePerSqft", label: "Post-conversion rate" },
  { key: "newBuildSaleRatePerSqft", label: "New-build sale rate" },
  { key: "plotSaleRatePerSqft", label: "Plot sale rate" },
  { key: "rentPerSqftMonth", label: "Market rent" },
  { key: "renovatedRentPerSqftMonth", label: "Renovated rent" },
  { key: "newBuildRentPerSqftMonth", label: "New-build rent" },
];

export const MarketTab: React.FC<TabProps> = ({ p, patch, analysis }) => {
  const ai = p.aiResearch;
  const [target, setTarget] = useState<Record<string, RateTarget>>({});
  const applyRate = (rate: number, t: RateTarget) =>
    patch((d) => {
      if (!t) return;
      if (t === "plotSaleRatePerSqft") d.assumptions.plotting.plotSaleRatePerSqft = rate;
      else (d.assumptions.exit as any)[t] = rate;
    });
  const b = p.building;
  const rr = p.rental;
  const v = analysis.valuation;
  return (
    <div className="space-y-4">
      <Section
        title="Rate Benchmarks (labelled)"
        sop="§5.1 / §16"
        right={
          <button type="button" className="text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => void d.benchmarks.push({ id: uid("bm"), description: "", classification: "Asking rate", rate: 0, unit: "₹/sq.ft.", source: "", sourceUrl: "", dateAccessed: todayIso() }))}>
            + Add benchmark
          </button>
        }
      >
        <p className="text-[10px] text-zinc-500 mb-2">Every rate must be labelled. Asking rates are not transaction prices. Use “Apply to” to feed a benchmark into the financial model — the link is recorded in the audit trail.</p>
        <Table headers={["Description", "Classification", "Rate", "Unit", "Source", "URL", "Date", "Apply to", ""]} dense>
          {p.benchmarks.map((bm, i) => (
            <tr key={bm.id}>
              <Td><input className={inputCls} value={bm.description} onChange={(e) => patch((d) => void (d.benchmarks[i].description = e.target.value))} /></Td>
              <Td>
                <select className={inputCls} value={bm.classification} onChange={(e) => patch((d) => void (d.benchmarks[i].classification = e.target.value as RateClassification))}>
                  {RATE_CLASSIFICATIONS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Td>
              <Td><input type="number" className={`${inputCls} w-24 font-mono`} value={bm.rate} onChange={(e) => patch((d) => void (d.benchmarks[i].rate = parseFloat(e.target.value) || 0))} /></Td>
              <Td><input className={`${inputCls} w-28`} value={bm.unit} onChange={(e) => patch((d) => void (d.benchmarks[i].unit = e.target.value))} /></Td>
              <Td><input className={inputCls} value={bm.source} onChange={(e) => patch((d) => void (d.benchmarks[i].source = e.target.value))} /></Td>
              <Td><input className={inputCls} value={bm.sourceUrl} onChange={(e) => patch((d) => void (d.benchmarks[i].sourceUrl = e.target.value))} /></Td>
              <Td><input type="date" className={inputCls} value={bm.dateAccessed} onChange={(e) => patch((d) => void (d.benchmarks[i].dateAccessed = e.target.value))} /></Td>
              <Td>
                <div className="flex gap-1">
                  <select className={`${inputCls} w-32`} value={target[bm.id] || ""} onChange={(e) => setTarget({ ...target, [bm.id]: e.target.value as RateTarget })}>
                    <option value="">—</option>
                    {RATE_TARGETS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                  </select>
                  <button type="button" className="text-emerald-700 font-bold cursor-pointer disabled:opacity-40" disabled={!target[bm.id]} onClick={() => applyRate(bm.rate, target[bm.id] || "")}>Apply</button>
                </div>
              </Td>
              <Td><button type="button" className="text-rose-600 cursor-pointer" onClick={() => patch((d) => void d.benchmarks.splice(i, 1))}>✕</button></Td>
            </tr>
          ))}
        </Table>
        {ai && ai.suggestedBenchmarks.length > 0 && (
          <div className="mt-3">
            <p className="text-[11px] font-bold text-zinc-700 mb-1">AI-suggested benchmarks</p>
            <Table headers={["Description", "Classification", "Rate", "Source", ""]} dense>
              {ai.suggestedBenchmarks.map((s) => {
                const added = p.benchmarks.some((x) => x.id === s.id);
                return (
                  <tr key={s.id}>
                    <Td>{s.description}</Td>
                    <Td><Pill tone="blue">{s.classification}</Pill></Td>
                    <Td mono>{s.rate.toLocaleString("en-IN")} {s.unit}</Td>
                    <Td>{s.sourceUrl ? <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">{s.source}</a> : s.source}</Td>
                    <Td>
                      <button type="button" disabled={added} className="text-emerald-700 font-bold cursor-pointer disabled:text-zinc-400" onClick={() => patch((d) => void d.benchmarks.push({ ...s }))}>
                        {added ? "Added" : "Add"}
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          </div>
        )}
      </Section>

      <Section
        title="Comparable Property Register"
        sop="§4 / §5"
        right={
          <button type="button" className="text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => void d.comparables.push({ id: uid("cmp"), name: "", location: "", type: "", area: "", price: "", ratePerSqft: 0, classification: "Asking rate", source: "", sourceUrl: "" }))}>
            + Add comparable
          </button>
        }
      >
        <Table headers={["Name", "Location", "Type", "Area", "Price", "₹/sq.ft.", "Label", "Source", ""]} dense>
          {p.comparables.map((c, i) => (
            <tr key={c.id}>
              {(["name", "location", "type", "area", "price"] as const).map((k) => (
                <Td key={k}><input className={inputCls} value={c[k]} onChange={(e) => patch((d) => void (d.comparables[i][k] = e.target.value))} /></Td>
              ))}
              <Td><input type="number" className={`${inputCls} w-20 font-mono`} value={c.ratePerSqft} onChange={(e) => patch((d) => void (d.comparables[i].ratePerSqft = parseFloat(e.target.value) || 0))} /></Td>
              <Td>
                <select className={inputCls} value={c.classification} onChange={(e) => patch((d) => void (d.comparables[i].classification = e.target.value as RateClassification))}>
                  {RATE_CLASSIFICATIONS.map((x) => <option key={x}>{x}</option>)}
                </select>
              </Td>
              <Td><input className={inputCls} value={c.source} onChange={(e) => patch((d) => void (d.comparables[i].source = e.target.value))} /></Td>
              <Td><button type="button" className="text-rose-600 cursor-pointer" onClick={() => patch((d) => void d.comparables.splice(i, 1))}>✕</button></Td>
            </tr>
          ))}
        </Table>
        {ai && ai.suggestedComparables.length > 0 && (
          <button type="button" className="mt-2 text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => ai.suggestedComparables.forEach((c) => !d.comparables.some((x) => x.id === c.id) && d.comparables.push({ ...c })))}>
            + Add {ai.suggestedComparables.length} AI-found comparables
          </button>
        )}
      </Section>

      <div className="grid md:grid-cols-2 gap-4">
        <Section title="Building / Structure" sop="§5.2">
          <div className="grid grid-cols-2 gap-3">
            <TextInput label="Construction Type" value={b.constructionType} onChange={(x) => patch((d) => void (d.building.constructionType = x))} />
            <TextInput label="Age" value={b.age} onChange={(x) => patch((d) => void (d.building.age = x))} />
            <SelectInput label="Condition" value={b.condition} options={["", "Good", "Average", "Poor", "Requires inspection"] as const} onChange={(x) => patch((d) => void (d.building.condition = x))} />
            <NumInput label="Replacement Cost" hint="₹/sq.ft." value={b.replacementCostPerSqft} onChange={(x) => patch((d) => void (d.building.replacementCostPerSqft = x))} />
            <TextInput label="Renovation Required" value={b.renovationRequired} onChange={(x) => patch((d) => void (d.building.renovationRequired = x))} />
            <TextInput label="Potential Use" value={b.potentialUse} onChange={(x) => patch((d) => void (d.building.potentialUse = x))} />
            <TextInput label="Rental Potential" value={b.rentalPotential} onChange={(x) => patch((d) => void (d.building.rentalPotential = x))} className="col-span-2" />
          </div>
        </Section>
        <Section title="Rental Market" sop="§5.3">
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="Market Rent" hint="₹/sq.ft./month" value={rr.marketRentPerSqftMonth} onChange={(x) => patch((d) => void (d.rental.marketRentPerSqftMonth = x))} />
            <NumInput label="Vacancy" hint="%" value={rr.vacancyPct} onChange={(x) => patch((d) => void (d.rental.vacancyPct = x))} />
            <NumInput label="Escalation" hint="%/yr" value={rr.escalationPct} onChange={(x) => patch((d) => void (d.rental.escalationPct = x))} />
            <NumInput label="Security Deposit" hint="months" value={rr.securityDepositMonths} onChange={(x) => patch((d) => void (d.rental.securityDepositMonths = x))} />
            <NumInput label="Lease Period" hint="years" value={rr.leasePeriodYears} onChange={(x) => patch((d) => void (d.rental.leasePeriodYears = x))} />
            <TextInput label="Demand" value={rr.demand} onChange={(x) => patch((d) => void (d.rental.demand = x))} />
            <TextInput label="Tenant Profile" value={rr.tenantProfile} onChange={(x) => patch((d) => void (d.rental.tenantProfile = x))} className="col-span-2" />
          </div>
          <button
            type="button"
            className="mt-2 text-[11px] font-bold text-emerald-700 cursor-pointer"
            onClick={() =>
              patch((d) => {
                d.assumptions.exit.rentPerSqftMonth = d.rental.marketRentPerSqftMonth;
                d.assumptions.exit.vacancyPct = d.rental.vacancyPct;
                d.assumptions.exit.rentEscalationPct = d.rental.escalationPct;
              })
            }
          >
            Use these in the financial model →
          </button>
        </Section>
      </div>

      <Section title="Valuation Conclusion" sop="§5.4">
        <Table headers={["Value", "Amount", "Basis"]}>
          <tr><Td>Current Market Resale Value</Td><Td mono>{inr(v.currentMarketValue)}</Td><Td className="text-zinc-500">{v.basis}</Td></tr>
          <tr><Td>Conservative Value</Td><Td mono>{inr(v.conservativeValue)}</Td><Td className="text-zinc-500">Base − 10%</Td></tr>
          <tr><Td>Base Case Value</Td><Td mono>{inr(v.baseValue)}</Td><Td className="text-zinc-500">Expected</Td></tr>
          <tr><Td>Optimistic Value</Td><Td mono>{inr(v.optimisticValue)}</Td><Td className="text-zinc-500">Base + 10%</Td></tr>
          <tr><Td>Expected Resale Rate</Td><Td mono>₹{v.expectedResaleRate.toLocaleString("en-IN")}/sq.ft.</Td><Td className="text-zinc-500">Model assumption</Td></tr>
          <tr><Td>Rental Value (annual)</Td><Td mono>{inr(v.rentalValueAnnual)}</Td><Td className="text-zinc-500">Built-up × market rent × 12</Td></tr>
          <tr><Td>Indicative / Recommended Acquisition Price</Td><Td mono>{inr(analysis.price.maximumAcquisitionPrice)}</Td><Td className="text-zinc-500">Acquisition ceiling of recommended strategy (§11)</Td></tr>
        </Table>
      </Section>
    </div>
  );
};

// ===================== §6 Due diligence & risk =====================
export const DueDiligenceTab: React.FC<TabProps> = ({ p, patch }) => {
  const ai = p.aiResearch;
  const ddTable = (key: "legalDD" | "technicalDD") => (
    <Table headers={["Check", "Required Review", "Status", "Note"]}>
      {p[key].map((item, i) => {
        const aiNote = ai?.ddNotes.find((n) => n.check.toLowerCase() === item.check.toLowerCase());
        return (
          <tr key={item.check}>
            <Td className="font-semibold whitespace-nowrap">{item.check}</Td>
            <Td className="text-zinc-600">{item.requiredReview}</Td>
            <Td>
              <select className={inputCls} value={item.status} onChange={(e) => patch((d) => void (d[key][i].status = e.target.value as DDStatus))}>
                {(["Pending", "Clear", "Issue"] as DDStatus[]).map((s) => <option key={s}>{s}</option>)}
              </select>
            </Td>
            <Td>
              <input className={inputCls} value={item.note} onChange={(e) => patch((d) => void (d[key][i].note = e.target.value))} />
              {aiNote && !item.note && (
                <button type="button" className="mt-0.5 text-[10px] text-sky-700 text-left cursor-pointer" onClick={() => patch((d) => void (d[key][i].note = `[AI] ${aiNote.note}`))}>
                  AI: {aiNote.note.slice(0, 90)}… (use)
                </button>
              )}
            </Td>
          </tr>
        );
      })}
    </Table>
  );
  return (
    <div className="space-y-4">
      <Section title="Legal Due Diligence" sop="§6.1">{ddTable("legalDD")}</Section>
      <Section title="Technical Due Diligence" sop="§6.2">{ddTable("technicalDD")}</Section>
      <Section
        title="Risk Classification"
        sop="§6.3"
        right={
          ai && ai.riskNotes.length > 0 ? (
            <button type="button" className="text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => ai.riskNotes.forEach((n) => { const r = d.risks.find((x) => x.category === n.category); if (r) { r.rating = n.rating; r.comments = r.comments || `[AI] ${n.comment}`; } }))}>
              Apply AI risk ratings
            </button>
          ) : undefined
        }
      >
        <Table headers={["Category", "Rating", "Comments / Mitigation"]}>
          {p.risks.map((r, i) => (
            <tr key={r.category}>
              <Td className="font-semibold">{r.category}</Td>
              <Td>
                <select className={inputCls} value={r.rating} onChange={(e) => patch((d) => void (d.risks[i].rating = e.target.value as RiskRating))}>
                  {(["Low", "Medium", "High"] as RiskRating[]).map((x) => <option key={x}>{x}</option>)}
                </select>
              </Td>
              <Td><input className={inputCls} value={r.comments} onChange={(e) => patch((d) => void (d.risks[i].comments = e.target.value))} /></Td>
            </tr>
          ))}
        </Table>
        <p className="mt-2 text-[10px] text-rose-700">Mandatory escalation: high-risk title, possession, transferability, access or development-permission issues are flagged on the Decision tab before any acquisition recommendation.</p>
      </Section>
    </div>
  );
};

// ===================== §8 Assumptions =====================
export const AssumptionsTab: React.FC<TabProps> = ({ p, patch }) => {
  const a = p.assumptions;
  const c = (k: keyof typeof a.cost) => (v: number) => patch((d) => void (d.assumptions.cost[k] = v));
  const h = (k: keyof typeof a.holding) => (v: number) => patch((d) => void (d.assumptions.holding[k] = v));
  const e = (k: Exclude<keyof typeof a.exit, "resaleBasis">) => (v: number) => patch((d) => void ((d.assumptions.exit as any)[k] = v));
  const pl = (k: Exclude<keyof typeof a.plotting, "plotSizes">) => (v: number) => patch((d) => void ((d.assumptions.plotting as any)[k] = v));
  return (
    <div className="space-y-4">
      <p className="text-[11px] text-zinc-600">All assumptions are editable analyst inputs (SOP §16). Defaults are neutral placeholders — replace them with sourced values. Stamp duty / registration vary by state.</p>
      <Section title="Acquisition & Development Costs" sop="§8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <NumInput label="Stamp Duty" hint="%" value={a.cost.stampDutyPct} onChange={c("stampDutyPct")} />
          <NumInput label="Registration" hint="%" value={a.cost.registrationPct} onChange={c("registrationPct")} />
          <NumInput label="Registration Cap" hint="₹, 0=none" value={a.cost.registrationCap} onChange={c("registrationCap")} />
          <NumInput label="Transfer Fee" hint="₹" value={a.cost.transferFee} onChange={c("transferFee")} />
          <NumInput label="GST" hint="%" value={a.cost.gstPct} onChange={c("gstPct")} />
          <NumInput label="Legal Charges" hint="₹" value={a.cost.legalCharges} onChange={c("legalCharges")} />
          <NumInput label="Due Diligence" hint="₹" value={a.cost.dueDiligence} onChange={c("dueDiligence")} />
          <NumInput label="Brokerage" hint="%" value={a.cost.brokeragePct} onChange={c("brokeragePct")} />
          <NumInput label="Auction Processing" hint="₹" value={a.cost.auctionProcessing} onChange={c("auctionProcessing")} />
          <NumInput label="Bank / Lender Charges" hint="₹" value={a.cost.lenderCharges} onChange={c("lenderCharges")} />
          <NumInput label="Outstanding Dues" hint="₹" value={a.cost.outstandingDues} onChange={c("outstandingDues")} />
          <NumInput label="Possession Cost" hint="₹" value={a.cost.possessionCost} onChange={c("possessionCost")} />
          <NumInput label="Renovation" hint="₹/sq.ft." value={a.cost.renovationPerSqft} onChange={c("renovationPerSqft")} />
          <NumInput label="Demolition" hint="₹" value={a.cost.demolition} onChange={c("demolition")} />
          <NumInput label="Development / Conversion" hint="₹" value={a.cost.developmentCost} onChange={c("developmentCost")} />
          <NumInput label="Infrastructure" hint="₹/sq.ft. land" value={a.cost.infrastructurePerSqft} onChange={c("infrastructurePerSqft")} />
          <NumInput label="Construction" hint="₹/sq.ft." value={a.cost.constructionPerSqft} onChange={c("constructionPerSqft")} />
          <NumInput label="Approval / Permission" hint="₹" value={a.cost.approvalCost} onChange={c("approvalCost")} />
          <NumInput label="Contingency" hint="% of dev" value={a.cost.contingencyPct} onChange={c("contingencyPct")} />
        </div>
      </Section>
      <Section title="Holding, Finance & Returns Hurdle" sop="§8 / §11">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <NumInput label="Holding Period" hint="years" value={a.holding.holdingYears} onChange={h("holdingYears")} />
          <NumInput label="Approval Time" hint="months" value={a.holding.approvalMonths} onChange={h("approvalMonths")} />
          <NumInput label="Construction Time" hint="months" value={a.holding.constructionMonths} onChange={h("constructionMonths")} />
          <NumInput label="Renovation Time" hint="months" value={a.holding.renovationMonths} onChange={h("renovationMonths")} />
          <NumInput label="Flip Sale Time" hint="months" value={a.holding.flipSaleMonths} onChange={h("flipSaleMonths")} />
          <NumInput label="Holding Cost" hint="% of price / yr" value={a.holding.annualHoldingCostPct} onChange={h("annualHoldingCostPct")} />
          <NumInput label="Loan-to-Cost" hint="%" value={a.holding.loanToCostPct} onChange={h("loanToCostPct")} />
          <NumInput label="Finance Rate" hint="% p.a." value={a.holding.financeRatePct} onChange={h("financeRatePct")} />
          <NumInput label="Discount Rate (NPV)" hint="% p.a." value={a.holding.discountRatePct} onChange={h("discountRatePct")} />
          <NumInput label="Selling Costs" hint="% of sale" value={a.holding.sellingCostPct} onChange={h("sellingCostPct")} />
          <NumInput label="Required Profit" hint="% of total cost" value={a.holding.requiredProfitPct} onChange={h("requiredProfitPct")} />
        </div>
      </Section>
      <Section title="Exit, Sale & Rental Rates" sop="§5 / §9">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <NumInput label="Resale Rate" hint="₹/sq.ft." value={a.exit.resaleRatePerSqft} onChange={e("resaleRatePerSqft")} />
          <SelectInput label="Resale Basis" value={a.exit.resaleBasis} options={["builtUp", "saleable", "land"] as const} onChange={(v) => patch((d) => void (d.assumptions.exit.resaleBasis = v))} />
          <NumInput label="Land Rate (as-is)" hint="₹/sq.ft." value={a.exit.landRatePerSqft} onChange={e("landRatePerSqft")} />
          <NumInput label="Post-conversion Rate" hint="₹/sq.ft." value={a.exit.postConversionRatePerSqft} onChange={e("postConversionRatePerSqft")} />
          <NumInput label="Appreciation" hint="%/yr" value={a.exit.annualAppreciationPct} onChange={e("annualAppreciationPct")} />
          <NumInput label="New-build Sale Rate" hint="₹/sq.ft." value={a.exit.newBuildSaleRatePerSqft} onChange={e("newBuildSaleRatePerSqft")} />
          <NumInput label="Rent (as-is)" hint="₹/sq.ft./mo" value={a.exit.rentPerSqftMonth} onChange={e("rentPerSqftMonth")} />
          <NumInput label="Rent (renovated)" hint="₹/sq.ft./mo" value={a.exit.renovatedRentPerSqftMonth} onChange={e("renovatedRentPerSqftMonth")} />
          <NumInput label="Rent (new build)" hint="₹/sq.ft./mo" value={a.exit.newBuildRentPerSqftMonth} onChange={e("newBuildRentPerSqftMonth")} />
          <NumInput label="Vacancy" hint="%" value={a.exit.vacancyPct} onChange={e("vacancyPct")} />
          <NumInput label="Opex" hint="% of rent" value={a.exit.opexPctOfRent} onChange={e("opexPctOfRent")} />
          <NumInput label="Rent Escalation" hint="%/yr" value={a.exit.rentEscalationPct} onChange={e("rentEscalationPct")} />
          <NumInput label="Lease-up" hint="months" value={a.exit.leaseUpMonths} onChange={e("leaseUpMonths")} />
          <NumInput label="Exit Cap Rate" hint="%" value={a.exit.exitCapRatePct} onChange={e("exitCapRatePct")} />
          <NumInput label="New-build Coverage" hint="built ÷ land" value={a.exit.newBuildCoverage} onChange={e("newBuildCoverage")} />
        </div>
      </Section>
      <Section title="Development / Plotting Model" sop="§9.3">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <NumInput label="Open Space" hint="%" value={a.plotting.openSpacePct} onChange={pl("openSpacePct")} />
          <NumInput label="Amenity" hint="%" value={a.plotting.amenityPct} onChange={pl("amenityPct")} />
          <NumInput label="Roads" hint="%" value={a.plotting.roadPct} onChange={pl("roadPct")} />
          <NumInput label="Other Deductions" hint="%" value={a.plotting.otherDeductionPct} onChange={pl("otherDeductionPct")} />
          <NumInput label="Plot Sale Rate" hint="₹/sq.ft." value={a.plotting.plotSaleRatePerSqft} onChange={pl("plotSaleRatePerSqft")} />
          <NumInput label="Absorption" hint="months" value={a.plotting.absorptionMonths} onChange={pl("absorptionMonths")} />
          <NumInput label="Marketing" hint="%" value={a.plotting.marketingPct} onChange={pl("marketingPct")} />
          <NumInput label="Layout Approval" hint="₹" value={a.plotting.layoutApprovalCost} onChange={pl("layoutApprovalCost")} />
        </div>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">Plot size mix</p>
        <div className="flex flex-wrap gap-2 mt-1">
          {a.plotting.plotSizes.map((ps, i) => (
            <div key={i} className="flex items-center gap-1 p-1.5 border border-zinc-200 rounded-lg">
              <input type="number" className={`${inputCls} w-20 font-mono`} value={ps.sizeSqft} onChange={(ev) => patch((d) => void (d.assumptions.plotting.plotSizes[i].sizeSqft = parseFloat(ev.target.value) || 0))} />
              <span className="text-[10px] text-zinc-500">sq.ft. @</span>
              <input type="number" className={`${inputCls} w-14 font-mono`} value={ps.sharePct} onChange={(ev) => patch((d) => void (d.assumptions.plotting.plotSizes[i].sharePct = parseFloat(ev.target.value) || 0))} />
              <span className="text-[10px] text-zinc-500">%</span>
              <button type="button" className="text-rose-600 text-xs cursor-pointer" onClick={() => patch((d) => void d.assumptions.plotting.plotSizes.splice(i, 1))}>✕</button>
            </div>
          ))}
          <button type="button" className="text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => void d.assumptions.plotting.plotSizes.push({ sizeSqft: 1200, sharePct: 10 }))}>+ size</button>
        </div>
      </Section>
    </div>
  );
};

// ===================== §7–§9 Strategies & financials =====================
export const StrategiesTab: React.FC<TabProps> = ({ p, patch, analysis }) => {
  const [detail, setDetail] = useState<StrategyKey | "">("");
  const key = (detail || analysis.recommended?.key || p.enabledStrategies[0]) as StrategyKey | undefined;
  const selected = analysis.ranked.find((r) => r.key === key);
  const { land, builtUp } = areas(p);
  return (
    <div className="space-y-4">
      <Section title="Strategies to Evaluate" sop="§7">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STRATEGY_INFO) as StrategyKey[]).map((k) => {
            const on = p.enabledStrategies.includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => patch((d) => void (d.enabledStrategies = on ? d.enabledStrategies.filter((x) => x !== k) : [...d.enabledStrategies, k]))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${on ? "bg-emerald-700 text-white border-emerald-700" : "bg-white text-zinc-600 border-zinc-200"}`}
                title={STRATEGY_INFO[k].description}
              >
                {STRATEGY_INFO[k].name}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Strategy Comparison Matrix" sop="§7">
        <Table headers={["Rank", "Strategy", "Investment", "Revenue", "Profit", "ROI", "IRR", "Payback", "Yield (G/N)", "Risk", ""]} dense>
          {analysis.ranked.map((r) => (
            <tr key={r.key} className={r.key === key ? "bg-emerald-50/60" : ""}>
              <Td mono>{r.rank ?? "—"}</Td>
              <Td className="font-semibold">
                {r.name}
                {!r.applicable && <div className="text-[10px] font-normal text-amber-700">Needs: {r.missingInputs.join(", ")}</div>}
              </Td>
              <Td mono>{r.applicable ? inr(r.totalInvestment) : "—"}</Td>
              <Td mono>{r.applicable ? inr(r.revenue) : "—"}</Td>
              <Td mono className={r.netProfit < 0 ? "text-rose-700" : ""}>{r.applicable ? inr(r.netProfit) : "—"}</Td>
              <Td mono>{r.applicable ? pctFmt(r.roiPct) : "—"}</Td>
              <Td mono>{r.applicable ? pctFmt(r.irrPct) : "—"}</Td>
              <Td mono>{r.applicable ? months(r.paybackMonths) : "—"}</Td>
              <Td mono>{r.grossYieldPct ? `${r.grossYieldPct.toFixed(1)} / ${r.netYieldPct?.toFixed(1)}%` : "—"}</Td>
              <Td><Pill tone={toneFor(r.risk)}>{r.risk}</Pill></Td>
              <Td>
                <button type="button" className="text-emerald-700 font-bold cursor-pointer" onClick={() => setDetail(r.key)}>Details</button>
              </Td>
            </tr>
          ))}
        </Table>
        <div className="flex items-center gap-3 mt-3">
          <SelectInput
            label="Recommended Strategy"
            hint="blank = top-ranked"
            value={(p.recommendedStrategy || "") as any}
            options={["", ...p.enabledStrategies] as any}
            onChange={(v: any) => patch((d) => void (d.recommendedStrategy = v))}
            className="w-64"
          />
          <p className="text-[11px] text-zinc-600 mt-4">Ranking = IRR (or annualised ROI) minus a risk penalty (Medium −3pp, High −8pp). Current recommendation: <b>{analysis.recommended?.name || "—"}</b></p>
        </div>
      </Section>

      {selected && (
        <>
          <Section title={`Acquisition & Project Cost — ${selected.name}`} sop="§8">
            <Table headers={["Group", "Component", "Amount", "Calculation"]} dense>
              {selected.costLines.map((l, i) => (
                <tr key={i}>
                  <Td className="text-zinc-500">{l.group}</Td>
                  <Td>{l.item}</Td>
                  <Td mono>{inr(l.amount)}</Td>
                  <Td className="text-zinc-500">{l.formula}</Td>
                </tr>
              ))}
              <tr className="bg-zinc-50 font-bold"><Td>Total</Td><Td>Total Project Investment</Td><Td mono>{inr(selected.totalInvestment)}</Td><Td /></tr>
            </Table>
            <div className="grid grid-cols-3 gap-3 mt-3 text-xs">
              <Stat label="Investment / sq.ft." value={builtUp || land ? `₹${Math.round(selected.totalInvestment / (builtUp || land)).toLocaleString("en-IN")}` : "—"} />
              <Stat label="Investment / sq.m." value={builtUp || land ? `₹${Math.round(selected.totalInvestment / ((builtUp || land) / 10.764)).toLocaleString("en-IN")}` : "—"} />
              <Stat label="Investment / acre" value={land ? inr(selected.totalInvestment / (land / 43560)) : "—"} />
            </div>
          </Section>

          <Section title={`Required Financial Outputs — ${selected.name}`} sop="§9.4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <Stat label="Total Investment" value={inr(selected.totalInvestment)} />
              <Stat label="Total Revenue" value={inr(selected.revenue)} />
              <Stat label="Gross Profit" value={inr(selected.grossProfit)} />
              <Stat label="Net Profit" value={inr(selected.netProfit)} />
              <Stat label="ROI" value={pctFmt(selected.roiPct)} />
              <Stat label="IRR" value={pctFmt(selected.irrPct)} />
              <Stat label="NPV" value={`${inr(selected.npv)} @ ${p.assumptions.holding.discountRatePct}%`} />
              <Stat label="Payback" value={months(selected.paybackMonths)} />
              <Stat label="Gross Rental Yield" value={pctFmt(selected.grossYieldPct)} />
              <Stat label="Net Rental Yield" value={pctFmt(selected.netYieldPct)} />
              <Stat label="Break-even Rate" value={selected.breakEvenRate ? `₹${selected.breakEvenRate.toFixed(selected.breakEvenUnit.includes("month") ? 2 : 0)} ${selected.breakEvenUnit.replace("₹", "")}` : "—"} />
              <Stat label="Max Acquisition Price" value={inr(analysis.ceilings.find((c) => c.key === selected.key)?.maxPurchasePrice)} />
            </div>
            {selected.extra && (
              <p className="mt-2 text-[11px] text-zinc-600">{Object.entries(selected.extra).map(([k, v]) => `${k}: ${typeof v === "number" ? v.toLocaleString("en-IN") : v}`).join(" · ")}</p>
            )}
          </Section>

          <Section title="Formula Transparency" sop="§16">
            <ul className="list-disc pl-5 space-y-1 text-[11px] font-mono text-zinc-700">
              {selected.formulas.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </Section>

          <Section title="Period-wise Cash Flow" sop="§9.4">
            <Table headers={["Year", "Outflow", "Inflow", "Net", "Cumulative"]} dense>
              {selected.yearly.map((y) => (
                <tr key={y.year}>
                  <Td mono>Y{y.year}</Td>
                  <Td mono className="text-rose-700">{inr(y.outflow)}</Td>
                  <Td mono className="text-emerald-700">{inr(y.inflow)}</Td>
                  <Td mono>{inr(y.net)}</Td>
                  <Td mono className={y.cumulative < 0 ? "text-rose-700" : ""}>{inr(y.cumulative)}</Td>
                </tr>
              ))}
            </Table>
            <p className="mt-1 text-[10px] text-zinc-500">Month 0 = purchase. Calculated monthly; year 1 includes month 0.</p>
          </Section>
        </>
      )}
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="p-2.5 rounded-lg border border-zinc-200 bg-zinc-50">
    <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">{label}</div>
    <div className="font-mono font-bold text-zinc-900 mt-0.5">{value}</div>
  </div>
);

// ===================== §10 Scenarios =====================
export const ScenariosTab: React.FC<TabProps> = ({ p, analysis }) => {
  const rec = analysis.recommended;
  if (!rec || !rec.applicable) return <p className="text-xs text-zinc-600">Enter the market inputs required by at least one strategy to run scenarios.</p>;
  const base = runStrategy(rec.key, p, {}, false);
  return (
    <div className="space-y-4">
      <Section title={`Scenario Analysis — ${rec.name}`} sop="§10">
        <Table headers={["Scenario", "Adjustments", "Investment", "Revenue", "Profit", "ROI", "IRR", "Payback"]} dense>
          {analysis.scenarios.map((s) => (
            <tr key={s.name}>
              <Td className="font-semibold">{s.name}</Td>
              <Td className="text-zinc-500">{s.notes}</Td>
              <Td mono>{inr(s.totalInvestment)}</Td>
              <Td mono>{inr(s.revenue)}</Td>
              <Td mono className={s.profit < 0 ? "text-rose-700" : ""}>{inr(s.profit)}</Td>
              <Td mono>{pctFmt(s.roiPct)}</Td>
              <Td mono>{pctFmt(s.irrPct)}</Td>
              <Td mono>{months(s.paybackMonths)}</Td>
            </tr>
          ))}
        </Table>
        <p className="mt-2 text-[10px] text-zinc-500">Scenario definitions: {SCENARIOS.map((s) => `${s.name}: ${s.notes}`).join(" · ")}</p>
      </Section>
      <Section title="Sensitivity Tests" sop="§10">
        <Table headers={["Variable", "Change", "Profit", "Δ vs Base", "ROI", "IRR"]} dense>
          {analysis.sensitivity.map((s, i) => (
            <tr key={i}>
              <Td>{s.variable}</Td>
              <Td mono>{s.change}</Td>
              <Td mono>{inr(s.profit)}</Td>
              <Td mono className={s.deltaProfit < 0 ? "text-rose-700" : "text-emerald-700"}>{inr(s.deltaProfit)}</Td>
              <Td mono>{pctFmt(s.roiPct)}</Td>
              <Td mono>{pctFmt(s.irrPct)}</Td>
            </tr>
          ))}
        </Table>
        <p className="mt-2 text-xs text-zinc-700">
          Base profit {inr(base.netProfit)}. Variables with the highest effect on profitability: <b>{analysis.drivers.join(", ") || "—"}</b>.
        </p>
      </Section>
    </div>
  );
};

// ===================== §11 Ceiling & price =====================
export const CeilingTab: React.FC<TabProps> = ({ p, analysis }) => {
  const pr = analysis.price;
  return (
    <div className="space-y-4">
      <Section title="Maximum Acquisition Price by Strategy" sop="§11">
        <p className="text-[11px] text-zinc-600 mb-2">
          Residual method: price at which Net Profit = required profit ({p.assumptions.holding.requiredProfitPct}% of total investment). Stamp duty and other price-linked costs are recalculated at each price.
        </p>
        <Table headers={["Strategy", "Expected Exit Value", "Costs Excl. Purchase", "Required Profit", "Maximum Purchase Price"]} dense>
          {analysis.ceilings.map((c) => (
            <tr key={c.key} className={c.key === analysis.recommended?.key ? "bg-emerald-50/60 font-semibold" : ""}>
              <Td>{c.name}</Td>
              <Td mono>{inr(c.expectedExitValue)}</Td>
              <Td mono>{inr(c.costsExcludingPurchase)}</Td>
              <Td mono>{inr(c.requiredProfit)}</Td>
              <Td mono className={c.maxPurchasePrice !== null && c.maxPurchasePrice < p.register.reserveOrAskingPrice ? "text-rose-700" : "text-emerald-700"}>{c.maxPurchasePrice === null ? "Not viable" : inr(c.maxPurchasePrice)}</Td>
            </tr>
          ))}
        </Table>
      </Section>
      <Section title="Final Price Recommendation" sop="§11">
        <Table headers={["Price Measure", "Recommended Output"]}>
          <tr><Td>{p.register.priceIsReserve ? "Reserve Price" : "Asking Price"}</Td><Td mono>{inr(pr.reserveOrAsking)}</Td></tr>
          <tr><Td>Estimated Market Value</Td><Td mono>{inr(pr.estimatedMarketValue)}</Td></tr>
          <tr><Td>Recommended Offer</Td><Td mono>{inr(pr.recommendedOffer)}</Td></tr>
          <tr><Td>Maximum Acquisition Price</Td><Td mono>{inr(pr.maximumAcquisitionPrice)}</Td></tr>
          <tr><Td>Negotiation Range</Td><Td mono>{pr.negotiationLow !== null ? `${inr(pr.negotiationLow)} – ${inr(pr.negotiationHigh)}` : "—"}</Td></tr>
          <tr><Td>Walk-Away Price</Td><Td mono className="text-rose-700 font-bold">{inr(pr.walkAwayPrice)}</Td></tr>
        </Table>
        <p className="mt-2 text-xs text-zinc-700">{pr.note}</p>
      </Section>
    </div>
  );
};

// ===================== §13/§14/§17 Decision & tracker =====================
export const DecisionTab: React.FC<TabProps> = ({ p, patch, analysis }) => {
  const s = analysis.decision;
  return (
    <div className="space-y-4">
      {s.escalations.length > 0 && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          <p className="font-bold mb-1">Mandatory escalation (SOP §6.3)</p>
          <ul className="list-disc pl-5">{s.escalations.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      <Section title="Suggested Decision" sop="§13">
        <div className="flex items-center gap-2 mb-2"><Pill tone={toneFor(s.decision)}>{s.decision || "—"}</Pill></div>
        <ul className="list-disc pl-5 text-xs text-zinc-700 space-y-0.5">{s.rationale.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <button
          type="button"
          className="mt-2 text-[11px] font-bold text-emerald-700 cursor-pointer"
          onClick={() => patch((d) => { d.decision.decision = s.decision; d.decision.reason = d.decision.reason || s.rationale.join(" "); d.decision.date = d.decision.date || todayIso(); })}
        >
          Use suggestion in decision record
        </button>
      </Section>
      <Section title="Decision Record" sop="§16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <SelectInput label="Final Decision" value={p.decision.decision} options={["", "BUY / PROCEED", "BUY SUBJECT TO CONDITIONS", "NEGOTIATE", "HOLD", "REJECT"] as FinalDecision[]} onChange={(v) => patch((d) => void (d.decision.decision = v))} />
          <TextInput label="Decision Maker" value={p.decision.decisionMaker} onChange={(v) => patch((d) => void (d.decision.decisionMaker = v))} />
          <TextInput label="Date" type="date" value={p.decision.date} onChange={(v) => patch((d) => void (d.decision.date = v))} />
          <div />
          <TextArea label="Reason" value={p.decision.reason} onChange={(v) => patch((d) => void (d.decision.reason = v))} className="col-span-2" />
          <TextArea label="Conditions (owners & deadlines)" value={p.decision.conditions} onChange={(v) => patch((d) => void (d.decision.conditions = v))} className="col-span-2" />
        </div>
      </Section>
      <Section title="Prospect Status" sop="§17">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <SelectInput label="Status" value={p.status} options={ALL_STATUSES} onChange={(v: ProspectStatus) => patch((d) => void (d.status = v))} />
          <TextInput label="Review Date" type="date" value={p.statusReviewDate} onChange={(v) => patch((d) => void (d.statusReviewDate = v))} />
          <TextInput label="Reason" value={p.statusReason} onChange={(v) => patch((d) => void (d.statusReason = v))} className="md:col-span-2" />
        </div>
        <p className="mt-2 text-[11px] text-zinc-600">{STATUS_META[p.status].meaning} Required next action: <b>{STATUS_META[p.status].nextAction}</b></p>
      </Section>
      <Section
        title="Next Steps & Follow-up Tracker"
        sop="§12.12 / §14"
        right={<button type="button" className="text-[11px] font-bold text-emerald-700 cursor-pointer" onClick={() => patch((d) => void d.actions.push({ id: uid("act"), action: "", owner: "", targetDate: "", done: false }))}>+ Add action</button>}
      >
        <Table headers={["Done", "Action", "Owner", "Target Date", ""]} dense>
          {p.actions.map((a, i) => (
            <tr key={a.id} className={a.done ? "opacity-60" : ""}>
              <Td><input type="checkbox" checked={a.done} onChange={(e) => patch((d) => void (d.actions[i].done = e.target.checked))} /></Td>
              <Td><input className={inputCls} value={a.action} onChange={(e) => patch((d) => void (d.actions[i].action = e.target.value))} /></Td>
              <Td><input className={inputCls} value={a.owner} onChange={(e) => patch((d) => void (d.actions[i].owner = e.target.value))} /></Td>
              <Td><input type="date" className={inputCls} value={a.targetDate} onChange={(e) => patch((d) => void (d.actions[i].targetDate = e.target.value))} /></Td>
              <Td><button type="button" className="text-rose-600 cursor-pointer" onClick={() => patch((d) => void d.actions.splice(i, 1))}>✕</button></Td>
            </tr>
          ))}
        </Table>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {["Site visit", "Legal verification", "Technical inspection", "Obtain title documents", "Confirm possession with lender", "Negotiation call", "Internal approval"].map((t) => (
            <button key={t} type="button" className="px-2 py-1 text-[10px] rounded-md border border-zinc-200 bg-white hover:bg-emerald-50 cursor-pointer" onClick={() => patch((d) => void d.actions.push({ id: uid("act"), action: t, owner: "", targetDate: "", done: false }))}>
              + {t}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Notes">
        <TextArea label="Analyst notes" value={p.notes} onChange={(v) => patch((d) => void (d.notes = v))} rows={4} />
      </Section>
    </div>
  );
};

// ===================== Audit =====================
export const AuditTab: React.FC<{ p: Prospect }> = ({ p }) => (
  <Section title="Audit Trail" sop="§16">
    <Table headers={["When", "By", "Action", "Detail"]} dense>
      {[...p.audit].reverse().map((a, i) => (
        <tr key={i}>
          <Td mono className="whitespace-nowrap">{new Date(a.at).toLocaleString()}</Td>
          <Td>{a.by}</Td>
          <Td>{a.action}</Td>
          <Td className="text-zinc-600 break-all">{a.detail}</Td>
        </tr>
      ))}
    </Table>
  </Section>
);
