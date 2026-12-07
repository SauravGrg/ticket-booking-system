const { validateEventFields, checkEventOwner, checkCapacityChange } = require("../utils/eventValidator");

const today = "2026-12-07";

// Event form data that should pass validation
function makeFields(changes = {}) {
    return {
        title: "Jazz Night",
        description: "Live jazz with dinner service",
        date: "2026-12-20",
        time: "19:00",
        location: "Hamilton",
        capacity: 50,
        ...changes
    };
}

// ---------- validateEventFields (create + edit) ----------

test("valid event fields should pass", () => {
    const result = validateEventFields(makeFields(), today);
    expect(result.isValid).toBe(true);
    expect(result.capacity).toBe(50);
});

test("capacity sent as text from the form should be converted to a number", () => {
    const result = validateEventFields(makeFields({ capacity: "75" }), today);
    expect(result.isValid).toBe(true);
    expect(result.capacity).toBe(75);
});

test("an event today should be allowed", () => {
    const result = validateEventFields(makeFields({ date: today }), today);
    expect(result.isValid).toBe(true);
});

// TC-22: Missing fields
test("missing title should be rejected", () => {
    const result = validateEventFields(makeFields({ title: "" }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Please fill in all event fields");
});

test("missing capacity should be rejected", () => {
    const result = validateEventFields(makeFields({ capacity: "" }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Please fill in all event fields");
});

test("a title longer than 200 characters should be rejected", () => {
    const result = validateEventFields(makeFields({ title: "a".repeat(201) }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("One or more fields exceed the allowed length");
});

test("a description longer than 5000 characters should be rejected", () => {
    const result = validateEventFields(makeFields({ description: "a".repeat(5001) }), today);
    expect(result.isValid).toBe(false);
});

test("a past date should be rejected", () => {
    const result = validateEventFields(makeFields({ date: "2026-12-01" }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Event date cannot be in the past");
});

test("an impossible date should be rejected", () => {
    const result = validateEventFields(makeFields({ date: "2026-02-30" }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Please enter a valid date");
});

test("capacity of 0 should be rejected", () => {
    const result = validateEventFields(makeFields({ capacity: 0 }), today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Capacity must be between 1 and 100000");
});

test("capacity over 100000 should be rejected", () => {
    const result = validateEventFields(makeFields({ capacity: 100001 }), today);
    expect(result.isValid).toBe(false);
});

test("a decimal capacity should be rejected", () => {
    const result = validateEventFields(makeFields({ capacity: 10.5 }), today);
    expect(result.isValid).toBe(false);
});

// ---------- checkEventOwner ----------

test("the organizer who created the event can manage it", () => {
    const result = checkEventOwner({ event_id: 1, user_id: 7 }, 7);
    expect(result.isValid).toBe(true);
});

test("a different organizer cannot manage the event", () => {
    const result = checkEventOwner({ event_id: 1, user_id: 7 }, 8);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(403);
});

test("a missing event should return 404", () => {
    const result = checkEventOwner(undefined, 7);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(404);
});

// ---------- checkCapacityChange (edit) ----------

test("capacity can be raised", () => {
    expect(checkCapacityChange(100, 20).isValid).toBe(true);
});

test("capacity can be lowered to exactly the number already booked", () => {
    expect(checkCapacityChange(20, 20).isValid).toBe(true);
});

test("capacity cannot be lowered below the number already booked", () => {
    const result = checkCapacityChange(19, 20);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("Capacity cannot be less than the 20 tickets already booked");
});

test("a missing booked_count should be treated as 0", () => {
    expect(checkCapacityChange(1, null).isValid).toBe(true);
});
