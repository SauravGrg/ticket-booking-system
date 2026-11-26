const express = require("express");
const pool = require("../config/db");
const checkRole = require("../middleware/checkRole");
const requireLogin = require("../middleware/requireLogin");
const { buildEventsQuery, isValidDateString } = require("../utils/eventQuery")

const router = express.Router();

// Browse upcoming events 
// Ensure only logged in users can access the events
router.get("/api/events", requireLogin, async (req, res) => {
    // Get the search, text, date filter and sorting option from the URL
    const { search, date, sort } = req.query;

    // If a date is provided, check whether it is a valid date
    if (date !== undefined && date !== "" && !isValidDateString(date)) {
        return res.status(400).json({message: "Invalid date filter"});
    }

    try {
        // Build the SQL query based on the user's search, date and sort option
        // This function is defined in utils/eventQuery.js
        // And executes the query
        const query = buildEventsQuery({ search, date, sort });
        const result = await pool.query(query.text, query.values);

        res.json(result.rows);
    } catch (err) {
        // Check if PostgreSQL returned an invalid date error
        // 22007 means the date/time format is invalid
        // 22008 means the date/time value is out of range
        if (err.code === "22007" || err.code === "22008") {
            return res.status(400).json({ message: "Invalid date filter" });
        }
        console.error(err.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Retrieve the full details of a single event for any logged-in user
router.get("/api/events/:id", requireLogin, async (req, res) => {
    try {
        // Get all the information about the event using its ID
        // COALESCE - Checks whether booked_count is NULL. If it is NULL, it uses 0 instead. 
        // Otherwise, it uses the existing value.
        const result = await pool.query(
            `SELECT e.*, (e.capacity - COALESCE(e.booked_count, 0)) AS remaining_capacity
            FROM events e
            WHERE e.event_id = $1`,
            [req.params.id]
        );

        // Check if the database returned any matching event
        // If no event is found, return a 404 error
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Event not found" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        // Handle invalid event IDs, such as letters instead of numbers
        // 22P02 means PostgreSQL could not convert the provided value
        // into the expected data type (integer in this case).
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid event id" });
        }

        console.error(err.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Get all events created by the logged-in organizer
router.get("/api/organizer/events", checkRole("Organizer"), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM events
             WHERE user_id = $1
             ORDER BY date ASC, time ASC`,
            [req.session.user_id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Create a new event
router.post("/api/events", checkRole("Organizer"), async (req, res) => {
    const { title, description, date, time, location, capacity } = req.body;

    if (!title || !description || !date || !time || !location || capacity === undefined || capacity === "") {
        return res.status(400).json({ message: "Please fill in all event fields" });
    }

    if (title.length > 200 || description.length > 5000 || location.length > 1000) {
        return res.status(400).json({ message: "One or more fields exceed the allowed length" });
    }

    const eventCapacity = Number(capacity);

    if (!Number.isInteger(eventCapacity) || eventCapacity < 1 || eventCapacity > 100000) {
        return res.status(400).json({ message: "Capacity must be between 1 and 100000" });
    }

    const todayString = new Date().toLocaleDateString("en-CA"); // produces YYYY-MM-DD
    if (date < todayString) {
        return res.status(400).json({ message: "Event date cannot be in the past" });
    }

    try {
        const result = await pool.query(
            `INSERT INTO events
            (user_id, title, description, date, time, location, capacity, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                req.session.user_id,
                title,
                description,
                date,
                time,
                location,
                eventCapacity,
                "Active"
            ]
        );

        res.status(201).json({
            message: "Event created successfully",
            event: result.rows[0]
        });
    } catch (err) {
        console.log(err.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

module.exports = router;
