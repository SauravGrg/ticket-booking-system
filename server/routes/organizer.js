const express = require("express");
const pool = require("../config/db");
const checkRole = require("../middleware/checkRole");
const { validateEventFields, checkEventOwner, checkCapacityChange } = require("../utils/eventValidator");
const { logError } = require("../utils/logger");

const router = express.Router();

// Edit an event (Organizer, own events only)
router.put("/api/events/:id", checkRole("Organizer"), async (req, res) => {
    const { title, description, date, time, location } = req.body;

    const today = new Date().toLocaleDateString("en-CA");
    const check = validateEventFields(req.body, today);

    if (!check.isValid) {
        return res.status(400).json({ message: check.message });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // FOR UPDATE locks the event so nobody can book it while we change the capacity
        const eventResult = await client.query(
            `SELECT event_id, user_id, status, booked_count
            FROM events
            WHERE event_id = $1
            FOR UPDATE`,
            [req.params.id]
        )

        const event = eventResult.rows[0];

        // The event must exist and belong to this organizer
        const owner = checkEventOwner(event, req.session.user_id);
        if (!owner.isValid) {
            await client.query("ROLLBACK");
            return res.status(owner.status).json({ message: owner.message });
        }

        // Cancelled events cannot be edited
        if (event.status !== "Active") {
            await client.query("ROLLBACK");
            return res.status(400).json({message: "Only active events can be edited" });
        }

        // Capacity cannot be lower than the tickers alredy booked
        const capacityCheck = checkCapacityChange(check.capacity, event.booked_count);
        if (!capacityCheck.isValid) {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: capacityCheck.message });
        }

        // Save the changes
        const result = await client.query(
            `UPDATE events
            SET title = $1, description = $2, date = $3, time = $4, location = $5, capacity = $6, updated_at = CURRENT_TIMESTAMP
            WHERE event_id = $7
            RETURNING *`,
            [title, description, date, time, location, check.capacity, req.params.id]
        );

        await client.query("COMMIT");

        res.json({ message: "Event updated successfully", event: result.rows[0] });
    } catch (err) {
        await client.query("ROLLBACK");

        // 22P02 = the id in the URL is not a number
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    } finally {
        client.release();
    }
});

// Cancel an event and notify everyone who booked it (Organizer, own events only)
router.patch("/api/events/:id/cancel", checkRole("Organizer"), async (req, res) => {
    const client = await pool.connect();

    try {
        // One transaction: the event, its bookings and the notifications all change together
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT event_id, user_id, title, status, to_char(date, 'YYYY-MM-DD') AS date
             FROM events WHERE event_id = $1 FOR UPDATE`,
            [req.params.id]
        );
        const event = eventResult.rows[0];

        // The event must exist and belong to this organizer
        const owner = checkEventOwner(event, req.session.user_id);
        if (!owner.isValid) {
            await client.query("ROLLBACK");
            return res.status(owner.status).json({ message: owner.message });
        }

        if (event.status !== "Active") {
            await client.query("ROLLBACK");
            return res.status(400).json({ message: "This event is already cancelled" });
        }

        // Mark the event as cancelled (it disappears from Upcoming Events)
        await client.query(
            "UPDATE events SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE event_id = $1",
            [req.params.id]
        );

        // Mark every booking for this event as cancelled
        await client.query(
            "UPDATE bookings SET status = 'Cancelled' WHERE event_id = $1",
            [req.params.id]
        );

        // Create a cancellation notice for every user who booked it
        const notice = `"${event.title}" on ${event.date} has been cancelled by the organizer.`;
        const notified = await client.query(
            `INSERT INTO notifications (user_id, event_id, message)
             SELECT user_id, event_id, $2 FROM bookings WHERE event_id = $1`,
            [req.params.id, notice]
        );

        await client.query("COMMIT");

        res.json({
            message: `Event cancelled successfully. ${notified.rowCount} attendee(s) notified.`
        });
    } catch (err) {
        await client.query("ROLLBACK");

        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    } finally {
        client.release();
    }
});


// List the attendees of an event (Organizer, own events only) - F5.6
router.get("/api/organizer/events/:id/attendees", checkRole("Organizer"), async (req, res) => {
    try {
        const eventResult = await pool.query(
            "SELECT event_id, user_id, title FROM events WHERE event_id = $1",
            [req.params.id]
        );
        const event = eventResult.rows[0];

        // The event must exist and belong to this organizer
        const owner = checkEventOwner(event, req.session.user_id);
        if (!owner.isValid) {
            return res.status(owner.status).json({ message: owner.message });
        }

        // Join bookings with users to get each attendee's name and email
        const result = await pool.query(
            `SELECT b.booking_id, u.first_name, u.last_name, u.email, b.status, b.booking_date
             FROM bookings b
             JOIN users u ON u.user_id = b.user_id
             WHERE b.event_id = $1
             ORDER BY b.booking_date ASC`,
            [req.params.id]
        );

        res.json({ title: event.title, attendees: result.rows });
    } catch (err) {
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

module.exports = router;