import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  Loader2,
  Store,
  X,
} from "lucide-react";
import { transferStaffRestaurant } from "../../utils/staffTransfer";
import { usePopup } from "../../context/PopupContext";

/**
 * Modal for shifting/transferring a staff member from their current
 * restaurant to another restaurant, with a dedicated confirmation popup.
 */
export default function TransferRestaurantModal({
  open,
  staffMember,
  restaurants = [],
  restaurantsMap = {},
  onClose,
}) {
  const { showPopup } = usePopup();
  const [targetRestaurantId, setTargetRestaurantId] = useState("");
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const currentRestaurantId = String(
    staffMember?.restaurant_id || staffMember?.created_by || ""
  );

  const currentRestaurantName = useMemo(() => {
    if (!staffMember) return "Unassigned";
    return (
      (currentRestaurantId ? restaurantsMap[currentRestaurantId] : null) ||
      staffMember.restaurant_name ||
      "Unassigned"
    );
  }, [staffMember, currentRestaurantId, restaurantsMap]);

  const targetRestaurantName = useMemo(() => {
    if (!targetRestaurantId) return "";
    return restaurantsMap[targetRestaurantId] || "";
  }, [targetRestaurantId, restaurantsMap]);

  const availableTargets = useMemo(() => {
    return restaurants.filter((r) => String(r.id) !== currentRestaurantId);
  }, [restaurants, currentRestaurantId]);

  useEffect(() => {
    if (open) {
      setTargetRestaurantId("");
      setShowConfirmPopup(false);
      setTransferring(false);
    }
  }, [open, staffMember?.id]);

  if (!open || !staffMember) return null;

  const initials = (staffMember.full_name || "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleRequestConfirm = (e) => {
    e.preventDefault();
    if (!targetRestaurantId) {
      showPopup({
        title: "Destination Required",
        message: "Please select a destination restaurant.",
        type: "warning",
      });
      return;
    }

    if (String(targetRestaurantId) === currentRestaurantId) {
      showPopup({
        title: "Same Restaurant",
        message: "Employee is already assigned to this restaurant.",
        type: "warning",
      });
      return;
    }

    setShowConfirmPopup(true);
  };

  const handleConfirmTransfer = async () => {
    if (!staffMember?.id || !targetRestaurantId) return;

    setTransferring(true);
    try {
      await transferStaffRestaurant({
        staffId: staffMember.id,
        targetRestaurantId,
        targetRestaurantName,
      });

      setShowConfirmPopup(false);
      onClose?.();
      showPopup({
        title: "Transfer Complete",
        message: `${staffMember.full_name || "Employee"} has been removed from ${currentRestaurantName} and assigned to ${targetRestaurantName || "the selected restaurant"}.`,
        type: "success",
      });
    } catch (err) {
      console.error("Transfer error:", err);
      showPopup({
        title: "Transfer Failed",
        message: err.message || "Could not transfer employee.",
        type: "error",
      });
    } finally {
      setTransferring(false);
    }
  };

  return (
    <>
      {/* Main Transfer Selection Modal */}
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
        <div
          onClick={() => !transferring && !showConfirmPopup && onClose?.()}
          className="absolute inset-0 bg-black/80 backdrop-blur-xl"
        />

        <div className="relative w-full max-w-lg bg-[#0b1a3d] border border-white/10 rounded-[2rem] shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-white/5 px-7 py-5 border-b border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#D0B079]/15 border border-[#D0B079]/30 flex items-center justify-center shrink-0 text-[#D0B079]">
                <ArrowLeftRight size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-widest uppercase text-[#D0B079]">
                  Shift / Transfer Employee
                </p>
                <h2 className="text-lg font-semibold text-white truncate">
                  Reassign Restaurant
                </h2>
              </div>
            </div>
            <button
              type="button"
              disabled={transferring}
              onClick={() => onClose?.()}
              className="p-2.5 bg-white/5 hover:bg-rose-500/20 text-white/50 hover:text-rose-400 rounded-xl transition-all disabled:opacity-50 shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleRequestConfirm} className="p-7 space-y-5">
            {/* Employee Summary */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#D0B079] to-[#b8965f] text-slate-900 font-bold text-sm flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-white truncate">
                  {staffMember.full_name || "Staff Member"}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-white/50">
                  <span>{staffMember.designation || "Staff"}</span>
                  {staffMember.employee_id && (
                    <>
                      <span>•</span>
                      <span className="text-[#D0B079] font-medium">
                        {staffMember.employee_id}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Route: From -> To */}
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.08]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1.5">
                  From Current Restaurant
                </p>
                <p className="text-sm font-semibold text-white flex items-center gap-2.5">
                  <Building2 size={16} className="text-white/40 shrink-0" />
                  <span className="truncate">{currentRestaurantName}</span>
                </p>
              </div>

              <div className="flex justify-center -my-1">
                <div className="w-8 h-8 rounded-full bg-[#071428] border border-white/10 flex items-center justify-center text-[#D0B079]">
                  <ArrowDown size={15} />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#D0B079] flex items-center gap-1.5">
                  <Store size={12} />
                  To New Restaurant <span className="text-rose-400">*</span>
                </label>
                <select
                  value={targetRestaurantId}
                  onChange={(e) => setTargetRestaurantId(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-[#071428] border border-white/10 rounded-xl text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D0B079]/30 focus:border-[#D0B079]/50 transition-all cursor-pointer [&>option]:bg-[#0b1a3d] [&>option]:text-white"
                >
                  <option value="">Select destination restaurant...</option>
                  {availableTargets.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                {availableTargets.length === 0 && (
                  <p className="text-xs text-amber-400">
                    No other restaurants available to transfer to.
                  </p>
                )}
              </div>
            </div>

            {/* Info Notice */}
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-white/70 leading-relaxed">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <span>
                Ensure the employee has clocked out of any active shift before transferring.
              </span>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                disabled={transferring}
                onClick={() => onClose?.()}
                className="w-full py-3.5 px-4 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-semibold text-xs uppercase tracking-wider rounded-xl border border-white/10 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!targetRestaurantId || availableTargets.length === 0}
                className="w-full py-3.5 px-4 bg-[#D0B079] hover:bg-[#b8965f] text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#D0B079]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ArrowLeftRight size={15} />
                Transfer Staff
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Professional Confirmation Popup */}
      {showConfirmPopup && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div
            onClick={() => !transferring && setShowConfirmPopup(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <div className="relative w-full max-w-md bg-[#0b1a3d] border border-white/15 rounded-[2rem] shadow-2xl overflow-hidden p-7">
            <button
              type="button"
              disabled={transferring}
              onClick={() => setShowConfirmPopup(false)}
              className="absolute top-5 right-5 p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-colors disabled:opacity-50"
            >
              <X size={16} />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#D0B079]/15 border border-[#D0B079]/30 flex items-center justify-center text-[#D0B079] mb-4">
                <ArrowLeftRight size={28} />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                Confirm Employee Transfer
              </h3>
              <p className="text-xs text-white/55 mt-1.5 leading-relaxed max-w-xs">
                Please verify the transfer details below. This removes the employee from their current restaurant immediately.
              </p>
            </div>

            {/* Cleanly Aligned Summary Table */}
            <div className="mt-6 rounded-2xl bg-white/[0.03] border border-white/10 divide-y divide-white/[0.07]">
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-white/45 shrink-0">Employee</span>
                <span className="text-sm font-semibold text-white text-right truncate">
                  {staffMember.full_name || "Staff Member"}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-white/45 shrink-0">Current Restaurant</span>
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold text-right truncate max-w-[210px]">
                  {currentRestaurantName}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-white/45 shrink-0">New Restaurant</span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-xs font-semibold text-right truncate max-w-[210px]">
                  {targetRestaurantName || "Selected Restaurant"}
                </span>
              </div>
            </div>

            {/* Evenly Aligned Action Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={transferring}
                onClick={() => setShowConfirmPopup(false)}
                className="w-full py-3.5 px-4 bg-white/5 hover:bg-white/10 text-white/75 hover:text-white font-semibold text-xs uppercase tracking-wider rounded-xl border border-white/10 transition-all disabled:opacity-50"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={transferring}
                onClick={handleConfirmTransfer}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#D0B079] to-[#b8965f] hover:from-[#b8965f] hover:to-[#a3804d] text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#D0B079]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {transferring ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Moving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    Confirm Transfer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
