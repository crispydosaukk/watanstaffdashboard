import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { can } from "./perm";

/**
 * Returns true if the current user is allowed to transfer/shift staff
 * between restaurants (Super Admin, Admin roles, or users with `all_staff` permission).
 */
export function canTransferStaff(userData) {
  try {
    const localUser = JSON.parse(localStorage.getItem("user") || "{}");
    const currentUser = userData || localUser;

    const roleId = String(currentUser?.role_id || localUser?.role_id || "");
    const roleTitle = String(
      currentUser?.role_title ||
      currentUser?.role?.title ||
      currentUser?.role ||
      localUser?.role_title ||
      localUser?.role?.title ||
      localUser?.role ||
      ""
    )
      .toLowerCase()
      .trim();

    const isSuperAdmin =
      roleId === "6" || roleTitle === "super admin" || roleTitle === "superadmin";
    const isAdmin =
      roleTitle === "admin" ||
      roleTitle === "administrator" ||
      roleTitle.includes("admin");

    return isSuperAdmin || isAdmin || can("all_staff", currentUser);
  } catch {
    return false;
  }
}

/**
 * Transfers a staff member from their current restaurant to a new restaurant.
 * Updates restaurant_id, restaurant_name, and created_by together so all
 * dashboard queries (Staff Management, All Staff, Dashboard) stay in sync.
 */
export async function transferStaffRestaurant({
  staffId,
  targetRestaurantId,
  targetRestaurantName = "",
}) {
  if (!staffId) {
    throw new Error("Staff ID is required.");
  }
  if (!targetRestaurantId) {
    throw new Error("Target restaurant is required.");
  }

  await updateDoc(doc(db, "staff", staffId), {
    restaurant_id: String(targetRestaurantId),
    restaurant_name: targetRestaurantName,
    created_by: String(targetRestaurantId),
    updated_at: serverTimestamp(),
  });
}
