const VALID_ROLES = ["Administrator", "Organizer", "Regular User"];

// Roles a person can choose for themselves when signing up
// Administrator is left out on purpose: anyone could otherwise make themselves an admin
const SIGNUP_ROLES = ["Regular User", "Organizer"];

function isValidRole(role) {
    return VALID_ROLES.includes(role);
}

function isAdmin(role) {
    return role === "Administrator";
}

function isOrganizer(role) {
    return role === "Organizer";
}

// Check the role chosen on the sign-up form
function isValidSignupRole(role) {
    return SIGNUP_ROLES.includes(role);
}
module.exports = { isValidRole, isAdmin, isOrganizer, isValidSignupRole };