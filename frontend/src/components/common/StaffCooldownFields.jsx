import React from "react";
import { Clock, ShieldOff, Timer } from "lucide-react";

/**
 * Shared per-employee shift cooldown override selector used inside
 * Staff Management and All Staff add/edit modals.
 */
export default function StaffCooldownFields({ formData, setFormData }) {
  const mode = formData.cooldown_mode || "default";

  return (
    <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-4">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase tracking-widest text-[#D0B079] flex items-center gap-2">
          <Timer size={14} />
          Re-Clock-In Cooldown Rule
        </label>
        <span className="text-[11px] text-white/40">Per-employee override</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          { id: "default", label: "Restaurant Default" },
          { id: "custom", label: "Custom Hours" },
          { id: "exempt", label: "Exempt (No Lock)" },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFormData((p) => ({ ...p, cooldown_mode: opt.id }))}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
              mode === opt.id
                ? "bg-[#D0B079] text-slate-900 border-[#D0B079] shadow-md"
                : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.06]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {mode === "custom" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70 flex items-center gap-1.5">
              <Clock size={13} className="text-[#D0B079]" />
              Max Connected Shift Hours
            </label>
            <input
              type="number"
              min="0.5"
              max="48"
              step="0.5"
              value={formData.custom_max_shift_hours || ""}
              onChange={(e) =>
                setFormData((p) => ({ ...p, custom_max_shift_hours: e.target.value }))
              }
              placeholder="e.g. 13"
              className="w-full px-4 py-3 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white text-sm font-medium placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-[#D0B079]/30 focus:border-[#D0B079]/50"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70 flex items-center gap-1.5">
              <Timer size={13} className="text-[#D0B079]" />
              Wait Hours Before Clock-In
            </label>
            <input
              type="number"
              min="0.25"
              max="48"
              step="0.25"
              value={formData.custom_cooldown_hours || ""}
              onChange={(e) =>
                setFormData((p) => ({ ...p, custom_cooldown_hours: e.target.value }))
              }
              placeholder="e.g. 6"
              className="w-full px-4 py-3 bg-white/[0.03] border border-white/[0.08] rounded-xl text-white text-sm font-medium placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-[#D0B079]/30 focus:border-[#D0B079]/50"
            />
          </div>
        </div>
      )}

      {mode === "exempt" && (
        <p className="text-xs text-emerald-400/90 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2.5">
          <ShieldOff size={14} className="shrink-0" />
          This employee can clock in anytime without waiting for a cooldown period.
        </p>
      )}
    </div>
  );
}
