// Define the allowed sorting options
// This prevents user input from being placed directly into the SQL query
const SORT_OPTIONS = {
    date_asc: "e.date ASC, e.time ASC",
    date_desc: "e.date DESC, e.time DESC"
};

// Check whether the provided date is valid
function isValidDateString(value) {
    // Check if the value is a string and follows the YYYY-MM-DD format
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    // Convert the date string into a JavaScript Date object
    const parsed = new Date(`${value}T00:00:00Z`);

    // Check if the date is real and matches the original date
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// Build the SQL query based on the user's search, date and sort options
function buildEventsQuery({ search, date, sort } = {}) {
    const conditions = ["e.status = 'Active'", "e.date >= CURRENT_DATE"];
    const values = [];

    if (typeof search === "string" && search.trim() !== "") {
        // Escape LIKE wildcards so the user's text is matched literally
        // ILIKE - searches for text without worrying about uppercase or lowercase letters
        const escaped = search.trim().replace(/[\\%_]/g, "\\$&");
        values.push(`%${escaped}%`);
        conditions.push(`(e.title ILIKE $${values.length} OR e.location ILIKE $${values.length})`);
    }

    // Apply the date filter if the user has selected a date
    if (typeof date === "string" && date !== "") {
        values.push(date);
        conditions.push(`e.date = $${values.length}`);
    }

    // Use the selected sorting option if it is valid
    // Otherwise, use date_asc (oldest to newest) as the default
    const orderBy = (typeof sort === "string" && SORT_OPTIONS[sort]) || SORT_OPTIONS.date_asc;

    // COALESCE - Checks whether booked_count is NULL. If it is NULL, it uses 0 instead. 
    // Otherwise, it uses the existing value.
    const text = `SELECT e.*, (e.capacity - COALESCE(e.booked_count, 0)) AS remaining_capacity
        FROM events e
        WHERE ${conditions.join(" AND ")}
        ORDER BY ${orderBy}`;

    return { text, values };
}

module.exports = { buildEventsQuery, isValidDateString, SORT_OPTIONS };
