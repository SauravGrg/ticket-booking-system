require("dotenv").config();

const express = require("express");
const cors = require("cors");

const pool = require("./config/db");
const sessionMiddleware = require("./config/session");
const checkAccountActive = require("./middleware/checkAccountActive");

const authRoutes = require("./routes/auth");
const profileRoutes = require("./routes/profile");
const eventRoutes = require("./routes/events");
const bookingRoutes = require("./routes/bookings");
const organizerRoutes = require("./routes/organizer");
const notificationRoutes = require("./routes/notifications");
const adminRoutes = require("./routes/admin");
const { logError } = require("./utils/logger");

const app = express();

// Security headers (OWASP ZAP findings)
app.disable("x-powered-by");
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    next();
});

const port = process.env.PORT || 5000;

app.set("trust proxy", 1);

app.use(express.json());

const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";

// Allow the React frontend to communicate with the backend
app.use(cors({
    origin: allowedOrigin,
    credentials: true
}))

// Configure sessions for logged-in users
app.use(sessionMiddleware);

// Log out users whose account has been deactivated by an administrator
app.use(checkAccountActive); 

// Test route to make sure the server is running
app.get("/", (req, res) => {
    res.send(`Server is running on port ${port}`);
});

// Routes
app.use(authRoutes);
app.use(profileRoutes);
app.use(eventRoutes);
app.use(bookingRoutes);
app.use(organizerRoutes); 
app.use(notificationRoutes); 
app.use(adminRoutes); 

// Catch-all error handler - runs if a route throws an error it did not catch itself
// Must be after all the routes, and needs all 4 parameters so Express knows it handles errors
app.use((err, req, res, next) => {
    // Broken JSON in the request body 
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Invalid request data" });
    }

    logError(err, req);
    res.status(500).json({ message: "Something went wrong" });
});

// Test the database connection when the server starts
pool.query("SELECT NOW()", (err, result) => {
    // Display an error if the database connection failed
    if (err) {
        console.log("Database connection failed");
        console.log(err.message);
    } else {
        // Display a message if the database connection worked
        console.log("Connection to PostgresSQL");
        console.log("Database time:", result.rows[0].now);
    }
});

// Start the Express server
app.listen(port, () => {
    console.log(`Example app listening on port ${port}!`);
})
