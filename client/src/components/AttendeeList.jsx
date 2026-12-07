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
        <div>
        <button type="button" className="btn-secondary" onClick={onBack}>
            &larr; Back to my events
        </button>

        <div className="content-card" style={{ marginTop: "15px" }}>
            <h3>Attendees{title ? ` - ${title}` : ""}</h3>

            {error && <p style={{ color: "#c53030" }}>{error}</p>}

            {!isLoading && !error && attendees.length === 0 && (
                <p style={{ color: "#718096" }}>No one has booked this event yet.</p>
            )}

            {attendees.length > 0 && (
                <>
                <p style={{ color: "#718096", marginBottom: "15px" }}>
                    Total attendees: <strong>{attendees.length}</strong>
                </p>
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
                                <td>{a.status}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </>
            )}
        </div>
        </div>
    );
}

export default AttendeeList;