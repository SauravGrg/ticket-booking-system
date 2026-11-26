const express = require("express");
const pool = require("../config/db");
const checkRole = require("../middleware/checkRole");
const { checkBookingAllowed } = require("../utils/bookingRules");

router.post("/api/events/:id/book", checkRole("Regular User"), async (req, res) => {
    const client = await pool.connect()
    try {
        await client.query(`BEGIN`);
        const eventResult = await client.query(`SELECT event_id, title, status, to_char(date, 'YYYY-MM-DD') AS date, capacity, booked_count
                                FROM events
                                WHERE event_id = $1
                                FOR UPDATE`, [req.params.id]
                            );

        const existingBooking = await client.query(`SELECT booking_id
                                    FROM bookings
                                    WHERE user_id = $1 
                                    AND event_id = $2`, [req.session.user_id, req.params.id]
                                );
        
        const today = new Date().toLocaleDateString("en-CA");

        const isBooked = existingBooking.rows.length > 0;

        const check = checkBookingAllowed(eventResult.rows[0], isBooked, today);
        if (isValid === false) {
            res.status().json({
                check.status,
                check.message
            });
        }

    } catch(err) {

    } finally {

    }
});

module.exports = router;