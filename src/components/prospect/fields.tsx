import React from "react";

export const inputCls =
  "w-full px-2.5 py-1.5 text-xs rounded-lg border border-zinc-300 bg-white text-zinc-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600";

export const Section: React.FC<{ title: string; sop?: string; right?: React.ReactNode; children: React.ReactNode }> = ({ title, sop, right, children }) => (
  <section className="bg-white border border-zinc-200 rounded-xl shadow-2xs">
    <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-100 bg-zinc-50 rounded-t-xl">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
        {title}
        {sop && <span className="ml-2 font-mono font-normal normal-case text-[10px] text-emerald-700">SOP {sop}</span>}
      </h3>
      {right}
    </div>
    <div className="p-4">{children}</div>
  </section>
);

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode; className?: string }> = ({ label, hint, children, className }) => (
  <label className={`block space-y-1 ${className || ""}`}>
    <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
      {label}
      {hint && <span className="ml-1 font-normal normal-case text-zinc-400">{hint}</span>}
    </span>
    {children}
  </label>
);

export const TextInput: React.FC<{ label: string; value: string; onChange: (v: string) => void; hint?: string; placeholder?: string; type?: string; className?: string }> = ({ label, value, onChange, hint, placeholder, type, className }) => (
  <Field label={label} hint={hint} className={className}>
    <input type={type || "text"} className={inputCls} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  </Field>
);

export const NumInput: React.FC<{ label: string; value: number; onChange: (v: number) => void; hint?: string; step?: number; className?: string }> = ({ label, value, onChange, hint, step, className }) => (
  <Field label={label} hint={hint} className={className}>
    <input
      type="number"
      step={step ?? "any"}
      className={`${inputCls} font-mono`}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)}
    />
  </Field>
);

export function SelectInput<T extends string>({ label, value, options, onChange, hint, className }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; hint?: string; className?: string }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o || "—"}
          </option>
        ))}
      </select>
    </Field>
  );
}

export const TextArea: React.FC<{ label: string; value: string; onChange: (v: string) => void; rows?: number; className?: string }> = ({ label, value, onChange, rows, className }) => (
  <Field label={label} className={className}>
    <textarea className={inputCls} rows={rows || 3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
  </Field>
);

export const Pill: React.FC<{ tone: "green" | "amber" | "red" | "zinc" | "blue"; children: React.ReactNode }> = ({ tone, children }) => {
  const cls = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-rose-50 text-rose-700 border-rose-200",
    zinc: "bg-zinc-100 text-zinc-700 border-zinc-200",
    blue: "bg-sky-50 text-sky-800 border-sky-200",
  }[tone];
  return <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border ${cls}`}>{children}</span>;
};

export const toneFor = (v: string): "green" | "amber" | "red" | "zinc" => {
  const s = (v || "").toLowerCase();
  if (["pass", "clear", "low", "proceed", "buy / proceed"].includes(s)) return "green";
  if (["hold", "medium", "pending", "negotiate", "buy subject to conditions"].includes(s)) return "amber";
  if (["reject", "issue", "high"].includes(s)) return "red";
  return "zinc";
};

export const Table: React.FC<{ headers: string[]; children: React.ReactNode; dense?: boolean }> = ({ headers, children, dense }) => (
  <div className="overflow-x-auto border border-zinc-200 rounded-lg">
    <table className={`w-full text-left ${dense ? "text-[11px]" : "text-xs"}`}>
      <thead className="bg-zinc-100 text-zinc-600 uppercase text-[10px] tracking-wider">
        <tr>
          {headers.map((h) => (
            <th key={h} className="px-2.5 py-2 font-bold whitespace-nowrap">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">{children}</tbody>
    </table>
  </div>
);

export const Td: React.FC<{ children?: React.ReactNode; mono?: boolean; className?: string }> = ({ children, mono, className }) => (
  <td className={`px-2.5 py-1.5 align-top ${mono ? "font-mono" : ""} ${className || ""}`}>{children}</td>
);
