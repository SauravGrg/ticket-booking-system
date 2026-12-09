const express = require("express");
const pool = require("../config/db");
const requireLogin = require("../middleware/requireLogin");
const { logError } = require("../utils/logger"); 

const router = express.Router();

// Get the logged-in user's unread notifications
router.get("/api/notifications", requireLogin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT notification_id, event_id, message
             FROM notifications
             WHERE user_id = $1 AND is_read = FALSE
             ORDER BY notification_id DESC`,
            [req.session.user_id]
        );

        res.json(result.rows);
    } catch (err) {
        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Mark one notification as read (when the user dismisses it)
router.patch("/api/notifications/:id/read", requireLogin, async (req, res) => {
    try {
        // user_id in the WHERE makes sure users can only dismiss their own notifications
        const result = await pool.query(
            `UPDATE notifications SET is_read = TRUE
             WHERE notification_id = $1 AND user_id = $2`,
            [req.params.id, req.session.user_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Notification not found" });
        }

        res.json({ message: "Notification dismissed" });
    } catch (err) {
        if (err.code === "22P02") {
            return res.status(400).json({ message: "Invalid notification id" });
        }

        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
});

module.exports = router;
