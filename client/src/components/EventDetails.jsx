import { useState, useEffect, use } from "react";
import { API_BASE_URL } from "../config";
import { formatTime } from "../utils/formatTime";
import MessageBanner from "./MessageBanner"; 

// Full details of one event
function EventDetails({ eventId, onBack, role }) {
    const [event, setEvent] = useState(null);
    const [error, setError] = useState("");

    const [bookingMessage, setBookingMessage] = useState("");

    const [isBooking, setIsBooking] = useState(false);

    const [reloadKey, setReloadKey] = useState(0);

    // Load the event whenever a different one is selected
    useEffect(() => {
        async function loadEvent() {
        try {
            // Send a GET request using the selected event ID
            const response = await fetch(`${API_BASE_URL}/api/events/${eventId}`, {
                credentials: "include"
            });
            const data = await response.json();

            // Check if the API request was successful
            if (response.ok) {
                // Store the returned event detials in the event state
                setEvent(data);
            } else {
                setError(data.message);
            }
        } catch (err) {
            console.error("Event details error:", err);
            setError("Failed to load the event.");
        }
        }

        // Call the function to retrive the event details
        loadEvent();
    
    // Run useEffect again whenever the selected event ID changes
    }, [eventId, reloadKey]);

    // Book a ticket for this event
    async function handleBook() {
        setIsBooking(true);
        setBookingMessage("");

        try {
            // Send a POST request to book the selected event
            const response = await fetch(`${API_BASE_URL}/api/events/${eventId}/book`, {
                method: "POST",
                credentials: "include"
            });
            const data = await response.json();

            // Show the confirmation or the reason the booking failed (F4.4)
            setBookingMessage(data.message);

            // Reload the event so "Seats Left" and the button are up to date
            setReloadKey((key) => key + 1);
        } catch (err) {
            console.error("Booking error:", err);
            setBookingMessage("Failed to book the ticket. Please try again.");
        } finally {
            setIsBooking(false);
        }
    }

    // True when there are no seats left
    const isFull = event && event.remaining_capacity <= 0;

    return (
        <div>
        <button type="button" className="btn-secondary" onClick={onBack}>
            &larr; Back to events
        </button>

        {error && <p style={{ marginTop: "15px", color: "#c53030" }}>{error}</p>}

        {/* Only display the eve */}
        {event && (
            <div className="content-card" style={{ marginTop: "15px" }}>
            <h3>{event.title}</h3>
            <p><strong>Description:</strong> {event.description}</p>
            <p>
                <strong>Date &amp; Time:</strong> {event.date ? event.date.substring(0, 10) : ""} at {formatTime(event.time)}
            </p>
            <p><strong>Location:</strong> {event.location}</p>
            <p><strong>Seats Left:</strong> {event.remaining_capacity}</p>

            {/* Booking confirmation or error message */}
            <MessageBanner message={bookingMessage} style={{ marginTop: "15px" }} />

            {/* Only Regular Users can book tickets */}
            {role === "Regular User" && (
                <div style={{ marginTop: "15px" }}>
                    {event.already_booked ? (
                        <p style={{ color: "#234e52", fontWeight: "600" }}>You have booked this event</p>
                    ) : isFull ? (
                        <p style={{ color: "#c53030", fontWeight: "600" }}>This event is fully booked</p>
                    ) : (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={handleBook}
                            disabled={isBooking}
                        >
                            {isBooking ? "Booking..." : "Book Ticket"}
                        </button>
                    )}
                </div>
            )}

            {/* Other roles still see the warning when there are no remaining seats */}
            {role !== "Regular User" && isFull && (
                <p style={{ color: "#c53030", fontWeight: "600" }}>This event is fully booked</p>
            )}
            
            </div>
        )}
        </div>
    );
}

export default EventDetails;
