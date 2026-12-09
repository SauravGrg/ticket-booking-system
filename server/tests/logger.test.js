const fs = require("fs");
const os = require("os");
const path = require("path");
const { logError, buildLogEntry } = require("../utils/logger");

// Write to a temporary file so the tests never touch the real logs/error.log
let logFile;

beforeEach(() => {
    logFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "logs-")), "error.log");
    // Hide the console output during tests
    jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    console.error.mockRestore();
});

// A fake Express request
const req = {
    method: "POST",
    originalUrl: "/api/events/5/book",
    session: { user_id: 7 },
    body: { password: "@Secret123" }
};

// Trigger an error and check that it is saved in the system logs
test("an error should be saved to the log file", () => {
    logError(new Error("Database connection lost"), req, logFile);

    const saved = fs.readFileSync(logFile, "utf8");
    expect(saved).toContain("Database connection lost");
});

test("the log entry should record the route, user and error code", () => {
    const err = new Error("duplicate key");
    err.code = "23505";

    logError(err, req, logFile);

    const entry = JSON.parse(fs.readFileSync(logFile, "utf8").trim());
    expect(entry.route).toBe("POST /api/events/5/book");
    expect(entry.user_id).toBe(7);
    expect(entry.code).toBe("23505");
    expect(entry.time).toBeDefined();
});

test("each error should be added as a new line", () => {
    logError(new Error("first"), req, logFile);
    logError(new Error("second"), req, logFile);

    const lines = fs.readFileSync(logFile, "utf8").trim().split("\n");
    expect(lines.length).toBe(2);
});

test("passwords and form data should never be written to the log", () => {
    logError(new Error("Something failed"), req, logFile);

    const saved = fs.readFileSync(logFile, "utf8");
    expect(saved).not.toContain("@Secret123");
    expect(saved).not.toContain("password");
});

test("an error without a request should still be logged", () => {
    const entry = buildLogEntry(new Error("startup error"));
    expect(entry.route).toBeNull();
    expect(entry.user_id).toBeNull();
    expect(entry.message).toBe("startup error");
});
