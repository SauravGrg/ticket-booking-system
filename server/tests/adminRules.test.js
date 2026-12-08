const { checkStatusChange, checkEventRemovable } = require("../utils/adminRules");

const adminId = 1;

// A regular user that the admin can manage
function makeUser(changes = {}) {
    return {
        user_id: 5,
        role: "Regular User",
        account_status: "Active",
        ...changes
    };
}

// Admin deactivates a user
test("an admin can deactivate an active user", () => {
    const result = checkStatusChange(makeUser(), adminId, "Deactivated");
    expect(result.isValid).toBe(true);
});

test("an admin can deactivate an organizer", () => {
    const result = checkStatusChange(makeUser({ role: "Organizer" }), adminId, "Deactivated");
    expect(result.isValid).toBe(true);
});

test("an admin can reactivate a deactivated user", () => {
    const result = checkStatusChange(makeUser({ account_status: "Deactivated" }), adminId, "Active");
    expect(result.isValid).toBe(true);
});

test("an unknown status value should be rejected", () => {
    const result = checkStatusChange(makeUser(), adminId, "Banned");
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(400);
    expect(result.message).toBe("Status must be Active or Deactivated");
});

test("a missing user should return 404", () => {
    const result = checkStatusChange(undefined, adminId, "Deactivated");
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(404);
});

test("an admin cannot deactivate their own account", () => {
    const result = checkStatusChange(makeUser({ user_id: adminId, role: "Administrator" }), adminId, "Deactivated");
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("You cannot change your own account status");
});

test("an admin cannot deactivate another administrator", () => {
    const result = checkStatusChange(makeUser({ user_id: 2, role: "Administrator" }), adminId, "Deactivated");
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(403);
});

test("deactivating an already deactivated user should be rejected", () => {
    const result = checkStatusChange(makeUser({ account_status: "Deactivated" }), adminId, "Deactivated");
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("This account is already Deactivated");
});

// Admin removes an event
test("an active event can be removed", () => {
    const result = checkEventRemovable({ event_id: 3, status: "Active" });
    expect(result.isValid).toBe(true);
});

test("a missing event should return 404", () => {
    const result = checkEventRemovable(undefined);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(404);
});

test("a cancelled event can be removed", () => {
    const result = checkEventRemovable({ event_id: 3, status: "Cancelled" });
    expect(result.isValid).toBe(true);
});

test("a removed event cannot be removed again", () => {
    const result = checkEventRemovable({ event_id: 3, status: "Removed" });
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("This event is already removed");
});
