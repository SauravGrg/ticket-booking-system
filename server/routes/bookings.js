const express = require("express");
const pool = require("../config/db");
const checkRole = require("../middleware/checkRole");
const { checkBookingAllowed } = require("../utils/bookingRules");
const { logError } = require("../utils/logger");

const router = express.Router();

// Book a ticket for an event (For Regular users only)
router.post("/api/events/:id/book", checkRole("Regular User"), async (req, res) => {
    
    const client = await pool.connect()

    try {
        await client.query(`BEGIN`);
        
        // FOR UPDATE locks the event row until COMMIT / ROLLBACK
        // SO two users can't both grab the last seat at the same time
        const eventResult = await client.query(`SELECT event_id, title, status, to_char(date, 'YYYY-MM-DD') AS date, capacity, booked_count
                                FROM events
                                WHERE event_id = $1
                                FOR UPDATE`, 
                                [req.params.id]
                            );

        // Check if this user already booked the event
        const existingBooking = await client.query(`SELECT booking_id
                                    FROM bookings
                                    WHERE user_id = $1 
                                    AND event_id = $2`, 
                                    [req.session.user_id, req.params.id]
                                );
        
        // The booking rules live in the utils/bookingRules.js so they can be unit tested
        const today = new Date().toLocaleDateString("en-CA");
        const isBooked = existingBooking.rows.length > 0;
        const check = checkBookingAllowed(eventResult.rows[0], isBooked, today);
        
        if (!check.isValid) {
            await client.query("ROLLBACK");
            return res.status(check.status).json({ message: check.message });
        }

        // Save the bookings
        const booking = await client.query(
            `INSERT INTO bookings (user_id, event_id, status)
            VALUES ($1, $2, 'Confirmed')
            RETURNING booking_id, event_id, status, booking_date`,
            [req.session.user_id, req.params.id]
        );

        // Take one seat from the event
        await client.query(
            `UPDATE events SET booked_count = COALESCE(booked_count, 0) + 1
            WHERE event_id = $1`,
            [req.params.id]
        );

        await client.query("COMMIT");

        // On screen confirmation
        res.status(201).json({
            message: `Booking successful! Your ticket for "${eventResult.rows[0].title}" is confirmed.`,
            booking: booking.rows[0]
        });

    } catch(err) {

        await client.query("ROLLBACK")

        // 23505 = UNIQue (user_id, event_id) in the bookings table - a duplicate slipped through
        if (err.code === "23505") {
            return res.status(409).json({ message: "You have already booked this event" });
        }

        // 22P02 = the id in the URL is not a number
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        logError(err, req);
        res.status(500).json( {message: "Something went wrong" });
    } finally {
        // Always give the connection back to the pool
        client.release();
    }
});

// Get all bookings of the logged-in user, with the event details (Regular User only)
// Cancelled events stay in the list so the user can see the cancellation
router.get("/api/my-bookings", checkRole("Regular User"), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT b.booking_id, b.status AS booking_status, b.booking_date,
                    e.event_id, e.title, to_char(e.date, 'YYYY-MM-DD') AS date,
                    e.time, e.location, e.status AS event_status
             FROM bookings b
             JOIN events e ON e.event_id = b.event_id
             WHERE b.user_id = $1
             ORDER BY e.date ASC, e.time ASC`,
            [req.session.user_id]
        );

        res.json(result.rows);
    } catch (err) {
        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

module.exports = router;