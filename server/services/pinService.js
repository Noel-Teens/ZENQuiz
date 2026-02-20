const { CONSTANTS } = require('../config/constants');

/**
 * Generate a random numeric PIN of configured length
 */
function generatePin() {
    const min = Math.pow(10, CONSTANTS.PIN_LENGTH - 1);
    const max = Math.pow(10, CONSTANTS.PIN_LENGTH) - 1;
    return String(Math.floor(Math.random() * (max - min + 1)) + min);
}

/**
 * Generate a unique PIN that doesn't collide with active sessions
 * @param {Function} isActivePin - function that checks if pin is already in use
 */
function generateUniquePin(isActivePin) {
    let pin;
    let attempts = 0;
    do {
        pin = generatePin();
        attempts++;
        if (attempts > 100) throw new Error('Unable to generate unique PIN');
    } while (isActivePin(pin));
    return pin;
}

module.exports = { generatePin, generateUniquePin };
