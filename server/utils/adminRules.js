
// Check if an administrator is allowed to change a user's account status
function checkStatusChange(targetUser, adminId, newStatus) {
    // Only these two values are allowed
    if (newStatus !== "Active" && newStatus !== "Deactivated") {
        return { isValid: false, status: 400, message: "Status must be Active or Deactivated" };
    }

    // The user must exist
    if (!targetUser) {
        return { isValid: false, status: 404, message: "User not found" };
    }

    // Admins cannot lock themselves out
    if (targetUser.user_id === adminId) {
        return { isValid: false, status: 400, message: "You cannot change your own account status" };
    }

    // Other administrator accounts are protected
    if (targetUser.role === "Administrator") {
        return { isValid: false, status: 403, message: "Administrator accounts cannot be changed" };
    }

    // Nothing to change
    if (targetUser.account_status === newStatus) {
        return { isValid: false, status: 400, message: `This account is already ${newStatus}` };
    }

    return { isValid: true };
}

// Check if an administrator is allowed to remove an event
function checkEventRemovable(event) {
    if (!event) {
        return { isValid: false, status: 404, message: "Event not found" };
    }

    // Active and Cancelled events can be removed, but not twice
    if (event.status === "Removed") {
        return { isValid: false, status: 400, message: "This event is already removed" };
    }

    return { isValid: true };
}

module.exports = { checkStatusChange, checkEventRemovable };
