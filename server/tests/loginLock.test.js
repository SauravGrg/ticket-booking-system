const { MAX_FAILED_ATTEMPTS, LOCK_MINUTES, isAccountLocked, lockedMessage } = require("../utils/loginLock");

test("the account locks after 5 failed attempts", () => {
    expect(MAX_FAILED_ATTEMPTS).toBe(5);
});

test("0 failed attempts should not lock the account", () => {
    expect(isAccountLocked(0)).toBe(false);
});

test("4 failed attempts should not lock the account", () => {
    expect(isAccountLocked(4)).toBe(false);
});

// Lock account after 5 incorrect logins
test("5 failed attempts should lock the account", () => {
    expect(isAccountLocked(5)).toBe(true);
});

test("more than 5 failed attempts should keep the account locked", () => {
    expect(isAccountLocked(9)).toBe(true);
});

test("a count coming from the database as text should still work", () => {
    // PostgreSQL returns COUNT(*) as a string
    expect(isAccountLocked("5")).toBe(true);
    expect(isAccountLocked("2")).toBe(false);
});

test("the locked message tells the user how long to wait", () => {
    expect(lockedMessage()).toBe(
        `Too many failed login attempts. Your account is locked for ${LOCK_MINUTES} minutes.`
    );
});
