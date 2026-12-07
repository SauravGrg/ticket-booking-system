import { formatTime } from "../utils/formatTime";

// A single event card
function EventCard({ ev, onViewDetails, children }) {
    return (
        <div className="event-card">
            <div>
                {/* Displays the event title and description */}
                <h4>{ev.title}</h4>
                <p>{ev.description}</p>

                {/* Displays date and location */}
                <p><strong>Date:</strong> {ev.date ? ev.date.substring(0, 10) : ""} at {formatTime(ev.time)}</p>
                <p><strong>Location:</strong> {ev.location}</p>
            </div>
        <div>
            {/* Display the total capacity of the event */}
            <span className="badge">Capacity: {ev.capacity}</span>

            {/* Display remaingin seats if event has been booked */}
            {ev.remaining_capacity !== undefined && ev.status !== "Cancelled" && (
            <span className="badge" style={{ marginLeft: "8px" }}>
                Remaining Seats: {ev.remaining_capacity}
            </span>
            )}
            
            {/* Display the current event status (green = Active, red = Cancelled) */}
            <span
                className={`badge ${ev.status === "Cancelled" ? "badge-cancelled" : "badge-active"}`}
                style={{ marginLeft: "8px" }}
            >
                {ev.status}
            </span>

            {/* Only display the button if onViewDetails is provided */}
            {onViewDetails && (
            <button
                type="button"
                className="btn-secondary"
                style={{ marginTop: "10px" }}
                onClick={() => onViewDetails(ev.event_id)}
            >
                View Details
            </button>
            )}
            {children}
        </div>
        </div>
    );
}

export default EventCard;
