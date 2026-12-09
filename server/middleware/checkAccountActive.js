const pool = require("../config/db");
const { logError } = require("../utils/logger");

// Log out users whose account was deactivated by an administrator
async function checkAccountActive(req, res, next) {
    // Not logged in - nothing to check
    if (!req.session.user_id) {
        return next();
    }

    try {
        const result = await pool.query(
            "SELECT account_status FROM users WHERE user_id = $1",
            [req.session.user_id]
        );

        // The account still exists and is active - continue as normal
        if (result.rows.length > 0 && result.rows[0].account_status !== "Deactivated") {
            return next();
        }

        // The account was deactivated (or deleted) - end the session
        req.session.destroy(() => {
            res.clearCookie("connect.sid");
            res.status(401).json({
                message: "Your account has been deactivated. Please contact an administrator."
            });
        });
    } catch (err) {
        logError(err, req);
        res.status(500).json({ message: "Something went wrong" });
    }
}

module.exports = checkAccountActive;
