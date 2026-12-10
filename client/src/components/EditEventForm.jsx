import { useState } from "react";
import { API_BASE_URL } from "../config";

function EditEventForm({ event, setMessage, onSaved, onClose }) {
    const [eventTitle, setEventTitle] = useState(event.title);
    const [eventDescription, setEventDescription] = useState(event.description);
    const [eventDate, setEventDate] = useState(event.event_date);
    
    const [eventTime, setEventTime] = useState(event.time ? event.time.substring(0, 5) : "");
    const [eventLocation, setEventLocation] = useState(event.location);
    const [eventCapacity, setEventCapacity] = useState(event.capacity);
    const [isSaving, setIsSaving] = useState(false);

    // Tickets already booked - capacity cannot go below this
    const bookedCount = Number(event.booked_count) || 0;

    // Open the date/time picker when the field is clicked
    function openPicker(e) {
        try {
            e.target.showPicker();
        } catch {
        }
    }

    // Send the changes to the server
    async function saveEvent(e) {
        e.preventDefault();
        setIsSaving(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/events/${event.event_id}`, {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: eventTitle,
                    description: eventDescription,
                    date: eventDate,
                    time: eventTime,
                    location: eventLocation,
                    capacity: eventCapacity
                })
            });
            const data = await response.json();

            setMessage(data.message);

            // Go back to the event list only if the update worked
            if (response.ok) {
                onSaved();
            }
        } catch (err) {
            console.error("Edit event error:", err);
            setMessage("Failed to update the event. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="content-card">
            <h3>Edit Event</h3>
            <form onSubmit={saveEvent}>
                <div className="two-column-grid">
                <div>
                    <div className="form-group">
                    <label htmlFor="edit-event-title">Event Title</label>
                    <input
                        id="edit-event-title"
                        type="text"
                        required
                        maxLength="200"
                        value={eventTitle}
                        onChange={(e) => setEventTitle(e.target.value)}
                    />
                    </div>
                    <div className="form-group">
                    <label htmlFor="edit-date">Date</label>
                    <input
                        id="edit-date"
                        type="date"
                        required
                        min={new Date().toLocaleDateString("en-CA")}
                        max="9999-12-31"
                        value={eventDate}
                        onClick={openPicker}
                        onChange={(e) => setEventDate(e.target.value)}
                    />
                    </div>
                    <div className="form-group">
                    <label htmlFor="edit-location">Location</label>
                    <input
                        id="edit-location"
                        type="text"
                        required
                        maxLength="1000"
                        value={eventLocation}
                        onChange={(e) => setEventLocation(e.target.value)}
                    />
                    </div>
                </div>
                <div>
                    <div className="form-group">
                    <label htmlFor="edit-description">Description</label>
                    <textarea
                        id="edit-description"
                        rows="3"
                        required
                        maxLength="5000"
                        value={eventDescription}
                        onChange={(e) => setEventDescription(e.target.value)}
                    />
                    </div>
                    <div className="form-group">
                    <label htmlFor="edit-time">Time</label>
                    <input
                        id="edit-time"
                        type="time"
                        required
                        value={eventTime}
                        onClick={openPicker}
                        onChange={(e) => setEventTime(e.target.value)}
                    />
                    </div>
                    <div className="form-group">
                    <label htmlFor="edit-capacity">Capacity ({bookedCount} already booked)</label>
                    <input
                        id="edit-capacity"
                        type="number"
                        required
                        min={Math.max(1, bookedCount)}
                        max="100000"
                        value={eventCapacity}
                        onChange={(e) => setEventCapacity(e.target.value)}
                    />
                    </div>
                </div>
                </div>
                <div style={{ display: "flex", gap: "15px", justifyContent: "center", alignItems: "center", marginTop: "10px" }}>
                    <button type="submit" className="btn-primary" style={{ maxWidth: "250px" }} disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                    <button type="button" className="btn-secondary" onClick={onClose}>
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default EditEventForm;