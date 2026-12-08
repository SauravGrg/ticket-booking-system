
function checkBookingAllowed(event, alreadyBooked, today) {
    // Checking if the event exist or not
    if (!event) {
        return {isValid: false, status: 404, message: "Event not found"};
    }

    if (event.status !== "Active") {
        return {isValid: false, status: 400, message: "Event is not available"};
    }

    if (event.date < today) {
        return {isValid: false, status: 400, message: "This event has already taken place"};
    }

    // Checkin if the event has already been booked or not
    if (alreadyBooked === true) {
        return {isValid: false, status: 409, message: "You have already booked this event"};
    }

    // Toatal no of tickets that has already been boooked.
    let bookedCounts = Number(event.booked_count);

    if (!bookedCounts ) {
        bookedCounts = 0;
    }

    const totalNumberOfSeats = Number(event.capacity);

    // Check event capacity
    if (bookedCounts >= totalNumberOfSeats) {
        return {isValid: false, status: 409, message: "Sorry, this event is fully booked"};
    }

    return { isValid: true};

    
}

module.exports = { checkBookingAllowed };