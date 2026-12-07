import CreateEventForm from "./CreateEventForm";
import EventCard from "./EventCard";
import EventBrowser from "./EventBrowser";
import MessageBanner from "./MessageBanner";
import CancellationNotices from "./CancellationNotices"; 

// HOME tab: create-event form (Organizer) + event listings
function HomeTab({ role, myEvents, message, setMessage, fetchOrganizerEvents }) {
    if (role === "Regular User" || role === "Administrator") {
        return (
            <div>
                {/* Regular Users see a notice for each cancelled event they booked */}
                {role === "Regular User" && <CancellationNotices />}
                
                <h3 style={{ marginBottom: "15px" }}>Upcoming Events</h3>
                <EventBrowser role={role}/>
            </div>
        );
    }
    return (
        <div>
            {/* Shows "Event created successfully" or the server's error message */}
            <MessageBanner message={message} style={{ marginBottom: "16px" }} />
            
            {role === "Organizer" && (
                <CreateEventForm
                    setMessage={setMessage}
                    fetchOrganizerEvents={fetchOrganizerEvents}
                />
            )}

            <div>
                <h3 style={{ marginBottom: "15px" }}>Your Current Listings</h3>
                {myEvents.length === 0 ? (
                    <p style={{ color: "#aaa" }}>No events created yet.</p>
                ) : (
                    <div className="event-grid">
                        {myEvents.map((ev) => (
                        <EventCard key={ev.event_id} ev={ev} />
                    ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default HomeTab;
