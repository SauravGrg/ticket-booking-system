import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";
import { formatTime } from "../utils/formatTime";
import MessageBanner from "./MessageBanner"; 

// Small line icons drawn with SVG (no icon library needed)
// Each one is 18x18 and uses the current text colour
function Icon({ children }) {
    return (
        <svg
            className="detail-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

const CalendarIcon = () => (
    <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></Icon>
);
const ClockIcon = () => (
    <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></Icon>
);
const PinIcon = () => (
    <Icon><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon>
);
const TicketIcon = () => (
    <Icon><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" /></Icon>
);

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

        // Download the booked event as an .ics file for the user's calendar
    async function downloadCalendar() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/events/${eventId}/calendar`, {
                credentials: "include"
            });

            if (!response.ok) {
                const data = await response.json();
                setBookingMessage(data.message);
                return;
            }

            // Save the file: turn the response into a temporary link and click it
            const file = await response.blob();
            const url = URL.createObjectURL(file);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${event.title}.ics`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Calendar download error:", err);
            setBookingMessage("Failed to download the calendar file.");
        }
    }

    // True when there are no seats left
    const isFull = event && event.remaining_capacity <= 0;

        return (
        <div className="event-details">
        <button type="button" className="btn-back" onClick={onBack}>
            &larr; Back
        </button>

        {error && <p style={{ marginTop: "15px", color: "#c53030" }}>{error}</p>}

        {/* Only display the event once it has loaded */}
        {event && (
            <div className="content-card event-details-card">
            <h3>{event.title}</h3>
            <p className="event-details-description">{event.description}</p>

            {/* One row per detail, each with an icon */}
            <div className="detail-rows">
                <div className="detail-row">
                    <CalendarIcon />
                    <span>{event.date ? event.date.substring(0, 10) : ""}</span>
                </div>
                <div className="detail-row">
                    <ClockIcon />
                    <span>{formatTime(event.time)}</span>
                </div>
                <div className="detail-row">
                    <PinIcon />
                    <span>{event.location}</span>
                </div>
                <div className="detail-row">
                    <TicketIcon />
                    <span>{event.remaining_capacity} seats left</span>
                </div>
            </div>

            {/* Booking confirmation or error message */}
            <MessageBanner message={bookingMessage} style={{ marginTop: "18px" }} />

            {/* Only Regular Users can book tickets */}
            {role === "Regular User" && (
                <div className="event-details-action">
                    {event.already_booked ? (
                        <>
                        <p className="status-text booked">You have booked this event</p>
                        <button type="button" className="btn-outline card-view-btn" onClick={downloadCalendar}>
                            Add to calendar (.ics)
                        </button>
                        </>
                    ) : isFull ? (
                        <p className="status-text full">This event is fully booked</p>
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
                <div className="event-details-action">
                    <p className="status-text full">This event is fully booked</p>
                </div>
            )}
            </div>
        )}
        </div>
    );
}

export default EventDetails;
