const { checkBookingAllowed } = require("../utils/bookingRules");

const today = "2026-12-02";

// A normal event that should be bookable
function makeEvent(changes = {}) {
    return {
        event_id: 1,
        status: "Active",
        date: "2026-12-10",
        booked_count: 10,
        ...changes
    };
}

test("booking an active future event with seats left should be allowed", () => {
    const result = checkBookingAllowed(makeEvent(), false, today);
    expect(result.isValid).toBe(true);
});

test("booking an event happening today should be allowed", () => {
    const result = checkBookingAllowed(makeEvent({ date: today }), false, today);
    expect(result.isValid).toBe(true);
});

test("booking the last remaining seat should be allowed", () => {
    const result = checkBookingAllowed(makeEvent({ capacity: 50, booked_count: 49 }), false, today);
    expect(result.isValid).toBe(true);
});

// TC-17: Prevent booking when event capacity is reached (F4.2)
test("booking should be declined when the event is at full capacity", () => {
    const result = checkBookingAllowed(makeEvent({ capacity: 50, booked_count: 50 }), false, today);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(409);
    expect(result.message).toBe("Sorry, this event is fully booked");
});

// TC-18: Prevent duplicate booking (F4.3)
test("booking should be rejected when the user already booked the event", () => {
    const result = checkBookingAllowed(makeEvent(), true, today);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(409);
    expect(result.message).toBe("You have already booked this event");
});

test("booking should be rejected when the event does not exist", () => {
    const result = checkBookingAllowed(undefined, false, today);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(404);
});

test("booking should be rejected when the event is cancelled", () => {
    const result = checkBookingAllowed(makeEvent({ status: "Cancelled" }), false, today);
    expect(result.isValid).toBe(false);
    expect(result.status).toBe(400);
});

test("booking should be rejected when the event date has passed", () => {
    const result = checkBookingAllowed(makeEvent({ date: "2026-11-01" }), false, today);
    expect(result.isValid).toBe(false);
    expect(result.message).toBe("This event has already taken place");
});

test("a missing booked_count should be treated as 0", () => {
    const result = checkBookingAllowed(makeEvent({ booked_count: null, capacity: 1 }), false, today);
    expect(result.isValid).toBe(true);
});
