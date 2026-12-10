const { buildCalendarFile, calendarFileName, escapeText } = require("../utils/calendarFile");

// A booked event
function makeEvent(changes = {}) {
    return {
        event_id: 7,
        title: "Jazz Night",
        description: "Live jazz with dinner service",
        location: "Toronto Royal Hotel",
        date: "2026-12-18",
        time: "20:00",
        ...changes
    };
}

const now = new Date("2026-12-09T15:00:00Z");

test("the file should be a valid calendar with one event", () => {
    const ics = buildCalendarFile(makeEvent(), now);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VEVENT");
    expect(ics.trim().endsWith("END:VCALENDAR")).toBe(true);
});

test("the event should start at its date and time and last 2 hours", () => {
    const ics = buildCalendarFile(makeEvent(), now);
    expect(ics).toContain("DTSTART:20261218T200000");
    expect(ics).toContain("DTEND:20261218T220000");
});

test("a time with seconds from the database should still work", () => {
    const ics = buildCalendarFile(makeEvent({ time: "09:30:00" }), now);
    expect(ics).toContain("DTSTART:20261218T093000");
});

test("an event late in the evening should end on the next day", () => {
    const ics = buildCalendarFile(makeEvent({ time: "23:00" }), now);
    expect(ics).toContain("DTEND:20261219T010000");
});

test("the title, location and a unique id should be included", () => {
    const ics = buildCalendarFile(makeEvent(), now);
    expect(ics).toContain("SUMMARY:Jazz Night");
    expect(ics).toContain("LOCATION:Toronto Royal Hotel");
    expect(ics).toContain("UID:event-7@eventpass");
});

test("commas, semicolons and new lines should be escaped", () => {
    expect(escapeText("Food, drinks; music\nand more")).toBe("Food\\, drinks\\; music\\nand more");
});

test("long descriptions should be split into lines of at most 75 characters", () => {
    const ics = buildCalendarFile(makeEvent({ description: "a".repeat(300) }), now);
    const lines = ics.split("\r\n");
    expect(lines.every((line) => line.length <= 75)).toBe(true);
});

test("the file name should be made safe from the event title", () => {
    expect(calendarFileName("Jazz Night!")).toBe("jazz-night.ics");
    expect(calendarFileName("")).toBe("event.ics");
});
