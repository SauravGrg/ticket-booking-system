const { isValidDateString } = require("./eventQuery");

function validateEventFields(fields, today) {
    const { title, description, date, time, location, capacity } = fields;

    // Eveny field is required
    if (!title || !description || !date || !time || !location || capacity === undefined || capacity === "") {
        return {
            isValid: false,
            message: "Please fill in all event fields"
        };
    }

    // Maximum length from the propsal (title 200, description, 5000, location 1000)
    if (title.length > 200 || description.length > 5000 || location.length > 1000) {
        return {
            isValid: false,
            message: "One or more fields exceed the allowed length"
        };
    }

    // The date must be a real date in YYYY-MM-DD format
    if (!isValidDateString(date)) {
        return {
            isValid: false,
            message: "Please enter a valid date"
        };
    }

    // Only today or future dates are allowed
    if (date < today) {
        return {
            isValid: false,
            message: "Event date cannot be in the past"
        };
    }

    // Capacity must be a whole number between 1 and 100000
    const eventCapacity = Number(capacity);
    if (!Number.isInteger(eventCapacity) || eventCapacity < 1 || eventCapacity > 100000) {
        return {
            isValid: false,
            message: "Capacity must be between 1 and 100000"
        }
    }

    return {
        isValid: true,
        capacity: eventCapacity
    };
}

// Check the event exists and belong to the logged in organizer
function checkEventOwner(event, userId) {
    if (!event) {
        return {
            isValid: false, 
            status: 404,
            message: "Event not found"
        };
    }

    if (event.user_id !== userId) {
        return {
            isValid: false,
            status: 403, message: "You can only manage your own events."
        };
    }

    return {
        isValid: true
    };
}

function checkCapacityChange(newCapacity, bookedCount) {
    const booked = Number(bookedCount) || 0;

    if (newCapacity < booked) {
        return {
            isValid: false,
            message: `Capacity cannot be less than the ${booked} tickets already booked`
        };
    }

    return { isValid: true };
}

module.exports = { validateEventFields, checkEventOwner, checkCapacityChange };