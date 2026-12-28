import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

/**
 * Converts a Firestore Timestamp / Date / string into a Date if valid, else null.
 */
export function toValidDate(value) {
  if (!value) return null;
  if (value?.toDate) return value.toDate();
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns the active cooldown unlock Date if the staff member is currently locked,
 * or null if not locked (or exempt).
 */
export function getActiveLockDate(staffMember, now = new Date()) {
  if (!staffMember || staffMember.cooldown_exempt) return null;
  const lockDate = toValidDate(staffMember.next_allowed_clock_in_at);
  if (!lockDate || lockDate <= now) return null;
  return lockDate;
}

/**
 * Formats remaining cooldown duration concisely (e.g., "5h 42m").
 */
export function formatCooldownRemaining(lockDate, now = new Date()) {
  if (!lockDate) return "";
  const diffMs = Math.max(0, lockDate.getTime() - now.getTime());
  const totalMins = Math.ceil(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

/**
 * Immediately clears a staff member's clock-in cooldown lock and marks a reset
 * timestamp so previous shifts before this reset do not re-trigger the lock.
 */
export async function unlockStaffCooldown(staffId) {
  if (!staffId) throw new Error("Staff ID is required.");
  await updateDoc(doc(db, "staff", staffId), {
    next_allowed_clock_in_at: null,
    cooldown_reset_at: serverTimestamp(),
    last_connected_hours: 0,
    updated_at: serverTimestamp(),
  });
}

/**
 * Builds the Firestore fields for per-user cooldown override from form state.
 */
export function buildCooldownStaffPayload(formData) {
  const mode = formData.cooldown_mode || "default";

  if (mode === "exempt") {
    return {
      cooldown_exempt: true,
      custom_max_shift_hours: null,
      custom_cooldown_hours: null,
      next_allowed_clock_in_at: null,
    };
  }

  if (mode === "custom") {
    const maxHrs = parseFloat(formData.custom_max_shift_hours);
    const waitHrs = parseFloat(formData.custom_cooldown_hours);
    return {
      cooldown_exempt: false,
      custom_max_shift_hours: !isNaN(maxHrs) && maxHrs > 0 ? maxHrs : null,
      custom_cooldown_hours: !isNaN(waitHrs) && waitHrs > 0 ? waitHrs : null,
    };
  }

  // "default": inherit from restaurant settings
  return {
    cooldown_exempt: false,
    custom_max_shift_hours: null,
    custom_cooldown_hours: null,
  };
}

/**
 * Derives initial form fields from an existing staff Firestore document.
 */
export function getInitialCooldownFormState(item) {
  if (!item) {
    return {
      cooldown_mode: "default",
      custom_max_shift_hours: "",
      custom_cooldown_hours: "",
    };
  }

  if (item.cooldown_exempt) {
    return {
      cooldown_mode: "exempt",
      custom_max_shift_hours: "",
      custom_cooldown_hours: "",
    };
  }

  if (item.custom_max_shift_hours || item.custom_cooldown_hours) {
    return {
      cooldown_mode: "custom",
      custom_max_shift_hours: item.custom_max_shift_hours ? String(item.custom_max_shift_hours) : "",
      custom_cooldown_hours: item.custom_cooldown_hours ? String(item.custom_cooldown_hours) : "",
    };
  }

  return {
    cooldown_mode: "default",
    custom_max_shift_hours: "",
    custom_cooldown_hours: "",
  };
}
