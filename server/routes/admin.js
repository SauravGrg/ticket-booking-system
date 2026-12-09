const express = require("express");
const pool = require("../config/db");
const checkRole = require("../middleware/checkRole");
const { checkStatusChange, checkEventRemovable } = require("../utils/adminRules");
const { logError } = require("../utils/logger");

const router = express.Router();

// Get every user account (Administrator only)
router.get("/api/admin/users", checkRole("Administrator"), async (req, res) => {
    try {
        // Never send passwords to the frontend
        const result = await pool.query(
            `SELECT user_id, first_name, last_name, email, role, account_status, created_at
             FROM users
             ORDER BY role ASC, first_name ASC, last_name ASC`
        );

        res.json(result.rows);
    } catch (err) {
        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Deactivate or reactivate a user account (Administrator only)
router.patch("/api/admin/users/:id/status", checkRole("Administrator"), async (req, res) => {
    const { status } = req.body;

    try {
        const userResult = await pool.query(
            "SELECT user_id, first_name, last_name, role, account_status FROM users WHERE user_id = $1",
            [req.params.id]
        );
        const user = userResult.rows[0];

        // The rules live in utils/adminRules.js so they can be unit tested
        const check = checkStatusChange(user, req.session.user_id, status);
        if (!check.isValid) {
            return res.status(check.status).json({ message: check.message });
        }

        await pool.query(
            "UPDATE users SET account_status = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2",
            [status, req.params.id]
        );

        // A deactivated user is logged out on their next request (middleware/checkAccountActive.js)
        const action = status === "Deactivated" ? "deactivated" : "reactivated";
        res.json({ message: `${user.first_name} ${user.last_name}'s account has been ${action}` });
    } catch (err) {
        // 22P02 = the id in the URL is not a number
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid user id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Get every event with its organizer (Administrator only) - F6.2
router.get("/api/admin/events", checkRole("Administrator"), async (req, res) => {
    try {
        // Active events first, then by date
        const result = await pool.query(
            `SELECT e.event_id, e.title, to_char(e.date, 'YYYY-MM-DD') AS date, e.time, e.location,
                    e.capacity, COALESCE(e.booked_count, 0) AS booked_count, e.status,
                    u.first_name AS organizer_first_name, u.last_name AS organizer_last_name
             FROM events e
             JOIN users u ON u.user_id = e.user_id
             WHERE e.status <> 'Removed'
             ORDER BY (e.status <> 'Active') ASC, e.date ASC, e.time ASC`
        );

        res.json(result.rows);
    } catch (err) {
        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Remove an event and notify everyone who booked it (Administrator only)
router.patch("/api/admin/events/:id/remove", checkRole("Administrator"), async (req, res) => {
    const client = await pool.connect();

    try {
        // One transaction: the event, its bookings and the notifications all change together
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT event_id, title, status, to_char(date, 'YYYY-MM-DD') AS date
             FROM events
             WHERE event_id = $1
             FOR UPDATE`,
            [req.params.id]
        );
        const event = eventResult.rows[0];

        const check = checkEventRemovable(event);
        if (!check.isValid) {
            await client.query("ROLLBACK");
            return res.status(check.status).json({ message: check.message });
        }

        // Mark the event as removed (the row is kept so bookings and history stay intact)
        await client.query(
            "UPDATE events SET status = 'Removed', updated_at = CURRENT_TIMESTAMP WHERE event_id = $1",
            [req.params.id]
        );

        // A cancelled event's attendees were already notified by the organizer,
        // so only an Active event needs its bookings cancelled and attendees notified
        if (event.status === "Cancelled") {
            await client.query("COMMIT");
            return res.json({ message: "Event removed successfully." });
        }

        // Mark every booking for this event as cancelled
        await client.query(
            "UPDATE bookings SET status = 'Cancelled' WHERE event_id = $1",
            [req.params.id]
        );

        // Notify every user who booked it
        const notice = `"${event.title}" on ${event.date} has been removed by an administrator.`;
        const notified = await client.query(
            `INSERT INTO notifications (user_id, event_id, message)
             SELECT user_id, event_id, $2 FROM bookings WHERE event_id = $1`,
            [req.params.id, notice]
        );

        await client.query("COMMIT");

        res.json({
            message: `Event removed successfully. ${notified.rowCount} attendee(s) notified.`
        });
    } catch (err) {
        await client.query("ROLLBACK");

        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    } finally {
        // Always give the connection back to the pool
        client.release();
    }
});

module.exports = router;
