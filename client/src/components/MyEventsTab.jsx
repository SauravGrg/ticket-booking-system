import { useState } from "react";
import EventCard from "./EventCard";
import EditEventForm from "./EditEventForm";
import AttendeeList from "./AttendeeList";
import MessageBanner from "./MessageBanner";

// "My Events" tab (Organizer only)
function MyEventsTab({ myEvents, message, setMessage, fetchOrganizerEvents  }) {
    // The event being edited (null = show the list)
    const [editingEvent, setEditingEvent] = useState(null);

    // The event whose attendee list is open (null = show the list)
    const [attendeesEventId, setAttendeesEventId] = useState(null);

    // Show the attendee list instead of the event cards
    if (attendeesEventId !== null) {
        return (
            <AttendeeList
                eventId={attendeesEventId}
                onBack={() => setAttendeesEventId(null)}
            />
        );
    }

    return (
        <div>
        
         <MessageBanner message={message} style={{ marginBottom: "16px" }} />

        {/* Show the edit form instead of the event cards */}
        {editingEvent ? (
            <EditEventForm
                event={editingEvent}
                setMessage={setMessage}
                onSaved={() => {
                    setEditingEvent(null);
                    fetchOrganizerEvents();
                }}
                onClose={() => setEditingEvent(null)}
            />
        ) : (
            <>
            <h3 style={{ marginBottom: "20px" }}>My Created Events</h3>

            {myEvents.length === 0 ? (
                <p style={{ color: "#aaa" }}>No events created yet.</p>
            ) : (
                <div className="event-grid">
                    {myEvents.map((ev) => (
                        <EventCard key={ev.event_id} ev={ev}>
                            {/* Buttons shown under each card */}
                            <div className="card-actions">
                                <button type="button" className="btn-secondary" onClick={() => setAttendeesEventId(ev.event_id)}>
                                    View Attendees
                                </button>

                                {/* Only active events can be edited */}
                                {ev.status === "Active" && (
                                    <button type="button" className="btn-secondary" onClick={() => setEditingEvent(ev)}>
                                        Edit
                                    </button>
                                )}
                            </div>
                        </EventCard>
                    ))}
                </div>
            )}
            </>
        )}
        </div>
    );
}

export default MyEventsTab;
