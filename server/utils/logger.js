const fs = require("fs");
const path = require("path");

// Every server error is written to logs/error.log (one JSON line per error)
// and also printed to the console (Render shows the console in its Logs tab).
// Only the route, user id and error are saved - never passwords or form data.

const DEFAULT_LOG_FILE = path.join(__dirname, "..", "logs", "error.log");

// Build the log entry for one error
// err - the error that was caught
// req - the Express request (optional), used to record which route failed
function buildLogEntry(err, req) {
    return {
        time: new Date().toISOString(),
        route: req ? `${req.method} ${req.originalUrl}` : null,
        user_id: req && req.session ? req.session.user_id || null : null,
        message: err && err.message ? err.message : String(err),
        code: err && err.code ? err.code : null
    };
}

// Save one error to the log file
// logFile is only passed in by the unit tests, so they don't write to the real log
function logError(err, req, logFile = DEFAULT_LOG_FILE) {
    const entry = buildLogEntry(err, req);

    console.error(`[ERROR] ${entry.time} ${entry.route || ""} ${entry.message}`);

    try {
        // Create the logs folder the first time
        fs.mkdirSync(path.dirname(logFile), { recursive: true });
        fs.appendFileSync(logFile, JSON.stringify(entry) + "\n");
    } catch (writeErr) {
        // Logging must never crash the server
        console.error("Could not write to the error log:", writeErr.message);
    }

    return entry;
}

module.exports = { logError, buildLogEntry };
