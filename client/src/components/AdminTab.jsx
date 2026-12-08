import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";
import { formatTime } from "../utils/formatTime";
import MessageBanner from "./MessageBanner";

// "Admin Controls" tab (Administrator only)
// Deactivate / reactivate user accounts and remove events
function AdminTab({ message, setMessage }) {
    const [users, setUsers] = useState([]);
    const [events, setEvents] = useState([]);
    const [error, setError] = useState("");

    // Increase this number to load both lists again (after a change)
    const [reloadKey, setReloadKey] = useState(0);

    // Load all users and all events
    useEffect(() => {
        async function loadAdminData() {
        try {
            const [usersResponse, eventsResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/api/admin/users`, { credentials: "include" }),
                fetch(`${API_BASE_URL}/api/admin/events`, { credentials: "include" })
            ]);
            const usersData = await usersResponse.json();
            const eventsData = await eventsResponse.json();

            if (usersResponse.ok && eventsResponse.ok) {
                setUsers(usersData);
                setEvents(eventsData);
                setError("");
            } else {
                setError(usersData.message || eventsData.message);
            }
        } catch (err) {
            console.error("Admin data error:", err);
            setError("Failed to load admin data.");
        }
        }

        loadAdminData();
    }, [reloadKey]);

    // Deactivate or reactivate a user account
    async function changeUserStatus(user, newStatus) {
        const action = newStatus === "Deactivated" ? "Deactivate" : "Reactivate";
        const confirmed = window.confirm(`${action} ${user.first_name} ${user.last_name}'s account?`);
        if (!confirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/admin/users/${user.user_id}/status`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status: newStatus })
            });
            const data = await response.json();

            setMessage(data.message);
            if (response.ok) setReloadKey((key) => key + 1);
        } catch (err) {
            console.error("Change user status error:", err);
            setMessage("Failed to update the account. Please try again.");
        }
    }

    // Remove an event and notify its attendees
    async function removeEvent(ev) {
        // Attendees of a cancelled event were already notified by the organizer
        const warning = ev.status === "Active"
            ? "Everyone who booked it will be notified. "
            : "";
        const confirmed = window.confirm(`Remove "${ev.title}"? ${warning}This cannot be undone.`);
        if (!confirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/admin/events/${ev.event_id}/remove`, {
                method: "PATCH",
                credentials: "include"
            });
            const data = await response.json();

            setMessage(data.message);
            if (response.ok) setReloadKey((key) => key + 1);
        } catch (err) {
            console.error("Remove event error:", err);
            setMessage("Failed to remove the event. Please try again.");
        }
    }

    return (
        <div>
        <MessageBanner message={message} style={{ marginBottom: "16px" }} />

        {error && <p style={{ color: "#c53030", marginBottom: "15px" }}>{error}</p>}

        {/* ---------- Users ---------- */}
        <div className="content-card">
            <h3>User Accounts</h3>
            <table className="attendee-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((u) => (
                        <tr key={u.user_id}>
                            <td>{u.first_name} {u.last_name}</td>
                            <td>{u.email}</td>
                            <td>{u.role}</td>
                            <td>
                                <span className={`badge ${u.account_status === "Active" ? "badge-active" : "badge-cancelled"}`} style={{ marginTop: 0 }}>
                                    {u.account_status}
                                </span>
                            </td>
                            <td>
                                {/* Administrator accounts cannot be changed from here */}
                                {u.role === "Administrator" ? (
                                    <span style={{ color: "#a0aec0" }}>-</span>
                                ) : u.account_status === "Active" ? (
                                    <button type="button" className="btn-secondary" style={{ color: "#c53030" }} onClick={() => changeUserStatus(u, "Deactivated")}>
                                        Deactivate
                                    </button>
                                ) : (
                                    <button type="button" className="btn-secondary" onClick={() => changeUserStatus(u, "Active")}>
                                        Reactivate
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        {/* ---------- Events ---------- */}
        <div className="content-card">
            <h3>All Events</h3>
            {events.length === 0 ? (
                <p style={{ color: "#718096" }}>No events yet.</p>
            ) : (
            <table className="attendee-table">
                <thead>
                    <tr>
                        <th>Title</th>
                        <th>Organizer</th>
                        <th>Date</th>
                        <th>Booked</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {events.map((ev) => (
                        <tr key={ev.event_id}>
                            <td>{ev.title}</td>
                            <td>{ev.organizer_first_name} {ev.organizer_last_name}</td>
                            <td>{ev.date} at {formatTime(ev.time)}</td>
                            <td>{ev.booked_count} / {ev.capacity}</td>
                            <td>
                                <span className={`badge ${ev.status === "Active" ? "badge-active" : "badge-cancelled"}`} style={{ marginTop: 0 }}>
                                    {ev.status}
                                </span>
                            </td>
                            <td>
                                {/* Only active events can be removed */}
                                {ev.status !== "Removed" ? (
                                    <button type="button" className="btn-secondary" style={{ color: "#c53030" }} onClick={() => removeEvent(ev)}>
                                        Remove
                                    </button>
                                ) : (
                                    <span style={{ color: "#a0aec0" }}>-</span>
                                )}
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

export default AdminTab;
