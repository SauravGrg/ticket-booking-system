import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";
import EventCard from "./EventCard";
import EventDetails from "./EventDetails";

// List of upcoming events with search, date filter and sort (Regular User / Administrator)
function EventBrowser({ role}) {
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState("");
    const [date, setDate] = useState("");
    const [sort, setSort] = useState("date_desc");
    const [error, setError] = useState("");
    const [selectedEventId, setSelectedEventId] = useState(null);

    // Reload the list when the search, date or sort changes (short delay while typing)
    useEffect(() => {

        if (selectedEventId !== null) return;

        const controller = new AbortController();

        // Waits 300ms before sending the API request
        // This helps avoid sending too many request while the user is typing
        const timer = setTimeout(async () => {

            // Create query parameters for the API URL
            const params = new URLSearchParams();

            // Add search text if the user has entered something
            // trim() removes extra spaces from the beginning and the end
            if (search.trim() !== "") params.set("search", search.trim());

            // Add the date filter if the user has selected a date
            if (date !== "") params.set("date", date);

            // Add the selected sorting option
            params.set("sort", sort);

            try {
                // Send a GET request to retrieve envents based on the filters
                const response = await fetch(`${API_BASE_URL}/api/events?${params.toString()}`, {
                    credentials: "include", // Session coolkie to identify the logged-in user
                    signal: controller.signal // Allows this requst to cancelled using the controller
                });
                const data = await response.json();

                // Check if the API request was successful
                if (response.ok) {
                    // Store the returned events in the events state
                    setEvents(data);
                    setError("");
                } else {
                    setError(data.message);
                }
            } catch (err) {
                // Ignore errors caused by intentionally canceling the request
                if (err.name !== "AbortError") {
                    console.error("Event list error:", err);
                    setError("Failed to load events.");
                }
            }
        }, 300);

            // Cancel the old request if a newer one starts
            return () => {
                clearTimeout(timer);
                controller.abort();
            };
    }, [search, date, sort, selectedEventId]);

    // Open the date picker when the field is clicked
    function openPicker(e) {
        try {
            e.target.showPicker();
        } catch (err) {
            // Older browser without showPicker()
        }
    }

    // If the user has clicked View Details on an event,
    // display the full details of that selected event instead of the event list.
    // If selectedEventId is null, skip this block and display all event cards.
    if (selectedEventId !== null) {
        return (
            <EventDetails 
                eventId={selectedEventId}
                // Set selectedEventId back to null to display all event cards again
                onBack={() => setSelectedEventId(null)}
                // Pass the role so EventDetails can show the Book Ticket button
                role={role}
            />
        )
    }

    return (
        <div>
            <div className="content-card">
                <div className="form-group">
                    <label htmlFor="browse-search">Search (title or location)</label>
                    <input 
                        id="browse-search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="two-column-grid">
                    <div className="form-group">
                        <label htmlFor="browse-filter-by-date">Filter by date</label>
                        <input 
                            id="browse-filter-by-date"
                            type="date"
                            max="9999-12-31"
                            value={date}
                            onClick={openPicker}
                            onChange={(e) => setDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="browse-sort-by-date">Sort by date</label>
                        <select id="browse-sort-by-date" value={sort} onChange={(e) => setSort(e.target.value)}>
                            <option value="date_asc">Oldest to Newest</option>
                            <option value="date_desc">Newest to Oldest</option>
                        </select>
                    </div>
                </div>
                {(search !== "" || date !== "") && (
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => { setSearch(""); setDate(""); }}
                    >
                        Clear filter
                    </button>
                )}
            </div>

        {error && <p style={{ color: "#c53030", marginBottom: "15px" }}>{error}</p>}

        {events.length === 0 && !error ? (
            <p style={{ color: "#aaa" }}>No events found.</p>
        ) : (
            <div className="event-grid">
                {events.map((ev) => (
                    <EventCard 
                        key={ev.event_id} 
                        ev={ev} 
                        onViewDetails={setSelectedEventId}
                    />
                ))}
            </div>
        )}
        </div>
    );
}

export default EventBrowser;
