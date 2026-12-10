// Build an .ics calendar file for a booked event
// .ics is the standard calendar format that Google Calendar, Outlook and Apple Calendar can open

// Events are added to the calendar as 2 hours long (the event table has no end time)
const EVENT_LENGTH_HOURS = 2;

// Special characters must be escaped in .ics text fields
function escapeText(text) {
    return String(text || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
}

// .ics lines must be at most 75 characters; longer lines continue on the next line starting with a space
function foldLine(line) {
    const parts = [];
    let rest = line;

    while (rest.length > 75) {
        parts.push(rest.slice(0, 75));
        rest = " " + rest.slice(75);
    }
    parts.push(rest);

    return parts.join("\r\n");
}

// Turn a JavaScript Date into the .ics date-time format, e.g. 20270108T180000
function formatDateTime(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

// The same format in UTC, ending in Z (used for the time the file was created)
function formatUtc(d) {
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// event - { event_id, title, description, location, date: "YYYY-MM-DD", time: "HH:MM" or "HH:MM:SS" }
// now   - the current time (passed in by the unit tests so the output is predictable)
function buildCalendarFile(event, now = new Date()) {
    // Read the event's date and time as numbers
    const [year, month, day] = event.date.split("-").map(Number);
    const [hours, minutes] = String(event.time).split(":").map(Number);

    // Start and end time (local time, so it shows at the same clock time on the user's calendar)
    const start = new Date(year, month - 1, day, hours, minutes, 0);
    const end = new Date(start.getTime() + EVENT_LENGTH_HOURS * 60 * 60 * 1000);

    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Event Pass//Ticket Booking System//EN",
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:event-${event.event_id}@eventpass`,
        `DTSTAMP:${formatUtc(now)}`,
        `DTSTART:${formatDateTime(start)}`,
        `DTEND:${formatDateTime(end)}`,
        `SUMMARY:${escapeText(event.title)}`,
        `DESCRIPTION:${escapeText(event.description)}`,
        `LOCATION:${escapeText(event.location)}`,
        "END:VEVENT",
        "END:VCALENDAR"
    ];

    // .ics files use Windows-style line endings (\r\n)
    return lines.map(foldLine).join("\r\n") + "\r\n";
}

// A safe file name from the event title, e.g. "Jazz Night!" -> "jazz-night.ics"
function calendarFileName(title) {
    const name = String(title || "event")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    return `${name || "event"}.ics`;
}

module.exports = { buildCalendarFile, calendarFileName, escapeText };
