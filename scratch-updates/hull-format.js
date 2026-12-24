/**
 * Stands in for `format.js` inside the hull.js package, which can turn text into code. Scratch always gives it points
 * that are already in the right form, so all that's left to do is copy them.
 */
module.exports = {
    toXy: points => points.slice(),
    fromXy: points => points.slice()
};
