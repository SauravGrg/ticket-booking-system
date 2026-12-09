// After MAX_FAILED_ATTEMPTS wrong passwords within LOCK_MINUTES, the account is
// locked until LOCK_MINUTES have passed since the last failed attempt.

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// Decide if an account is locked
// failedCount - failed attempts in the last LOCK_MINUTES (since the last successful login)
function isAccountLocked(failedCount) {
    return Number(failedCount) >= MAX_FAILED_ATTEMPTS;
}

// The message shown when an account is locked
function lockedMessage() {
    return `Too many failed login attempts. Your account is locked for ${LOCK_MINUTES} minutes.`;
}

module.exports = { MAX_FAILED_ATTEMPTS, LOCK_MINUTES, isAccountLocked, lockedMessage };
