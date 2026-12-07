import { useState, useEffect } from "react";
import { API_BASE_URL } from "../config";

// On-screen notices about cancelled events the user booked (Regular User) - F4.5, F5.5
function CancellationNotices() {
    const [notices, setNotices] = useState([]);

    // Load unread notifications when the page opens
    useEffect(() => {
        async function loadNotices() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/notifications`, {
                credentials: "include"
            });
            const data = await response.json();

            if (response.ok) {
                setNotices(data);
            }
        } catch (err) {
            console.error("Notifications error:", err);
        }
        }

        loadNotices();
    }, []);

    // Mark a notice as read and remove it from the screen
    async function dismissNotice(id) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
                method: "PATCH",
                credentials: "include"
            });

            if (response.ok) {
                setNotices((current) => current.filter((n) => n.notification_id !== id));
            }
        } catch (err) {
            console.error("Dismiss notification error:", err);
        }
    }

    // Nothing to show
    if (notices.length === 0) return null;

    return (
        <div style={{ marginBottom: "20px" }}>
            {notices.map((n) => (
                <div key={n.notification_id} className="cancel-notice" role="alert">
                    <span><strong>Event cancelled:</strong> {n.message}</span>
                    <button type="button" className="btn-secondary" onClick={() => dismissNotice(n.notification_id)}>
                        Dismiss
                    </button>
                </div>
            ))}
        </div>
    );

}

export default CancellationNotices;