import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";
import { formatTime } from "../utils/formatTime";

// "My Bookings" tab (Regular User): every event the user booked and its status - F4.5
function MyBookingsTab() {
    const [bookings, setBookings] = useState([]);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    // Load the user's bookings when the tab opens
    useEffect(() => {
        async function loadBookings() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/my-bookings`, {
                credentials: "include"
            });
            const data = await response.json();

            if (response.ok) {
                setBookings(data);
            } else {
                setError(data.message);
            }
        } catch (err) {
            console.error("My bookings error:", err);
            setError("Failed to load your bookings.");
        } finally {
            setIsLoading(false);
        }
        }

        loadBookings();
    }, []);

    return (
        <div>
        <h3 style={{ marginBottom: "20px" }}>My Bookings</h3>

        {error && <p style={{ color: "#c53030" }}>{error}</p>}

        {!isLoading && !error && bookings.length === 0 && (
            <p style={{ color: "#aaa" }}>You have not booked any events yet.</p>
        )}

        <div className="event-grid">
            {bookings.map((b) => {
                // "Cancelled" by the organizer or "Removed" by an administrator
                const isCancelled = b.event_status !== "Active";

                return (
                    <div key={b.booking_id} className={`event-card ${isCancelled ? "cancelled" : ""}`}>
                        <div>
                            <h4>{b.title}</h4>
                            <p><strong>Date:</strong> {b.date} at {formatTime(b.time)}</p>
                            <p><strong>Location:</strong> {b.location}</p>
                        </div>
                        <div>
                            <span className={`badge ${isCancelled ? "badge-cancelled" : "badge-active"}`}>
                                {isCancelled ? b.event_status : b.booking_status}
                            </span>

                            {/* On-screen cancellation notice */}
                            {isCancelled && (
                                <p style={{ color: "#c53030", fontWeight: "600", marginTop: "10px" }}>
                                    {b.event_status === "Removed"
                                        ? "This event was removed by an administrator."
                                        : "This event was cancelled by the organizer."}
                                </p>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
        </div>
    );
}

export default MyBookingsTab;