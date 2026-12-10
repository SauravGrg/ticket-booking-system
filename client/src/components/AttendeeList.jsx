import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";

function AttendeeList({ eventId, onBack }) {
    const [title, setTitle] = useState("");
    const [attendees, setAttendees] = useState([]);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    // Load the attendees whenever a different event is selected
    useEffect(() => {
        async function loadAttendees() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/organizer/events/${eventId}/attendees`, {
                credentials: "include"
            });
            const data = await response.json();

            if (response.ok) {
                setTitle(data.title);
                setAttendees(data.attendees);
            } else {
                setError(data.message);
            }
        } catch (err) {
            console.error("Attendee list error:", err);
            setError("Failed to load the attendee list.");
        } finally {
            setIsLoading(false);
        }
        }

        loadAttendees();
    }, [eventId]);

        return (
        <div className="attendee-page">
        <button type="button" className="btn-back" onClick={onBack}>
            &larr; Back
        </button>

        <div className="content-card attendee-card">
            {/* Event name and number of attendees */}
            <div className="attendee-header">
                <div>
                    <p className="attendee-subtitle">Attendees</p>
                    <h3>{title}</h3>
                </div>
                {!isLoading && !error && (
                    <span className="badge attendee-count">{attendees.length} booked</span>
                )}
            </div>

            {error && <p style={{ color: "#c53030" }}>{error}</p>}

            {/* Nobody has booked yet */}
            {!isLoading && !error && attendees.length === 0 && (
                <div className="attendee-empty">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="9" cy="8" r="3.5" />
                        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
                        <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5a6.5 6.5 0 0 1 3 5.5" />
                    </svg>
                    <p>No one has booked this event yet.</p>
                </div>
            )}

            {/* List of attendees */}
            {attendees.length > 0 && (
                <table className="attendee-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Booked On</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {attendees.map((a, index) => (
                            <tr key={a.booking_id}>
                                <td>{index + 1}</td>
                                <td>{a.first_name} {a.last_name}</td>
                                <td>{a.email}</td>
                                <td>{new Date(a.booking_date).toLocaleDateString("en-CA")}</td>
                                <td>
                                    <span className={`badge ${a.status === "Confirmed" ? "badge-active" : "badge-cancelled"}`} style={{ marginTop: 0 }}>
                                        {a.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
        </div>
    );
}

export default AttendeeList;