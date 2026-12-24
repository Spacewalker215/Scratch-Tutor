/**
 * Stands in for the package of the same name. Scratch only uses it to read the page's web address, and all that needs
 * is to carry on if the address is badly written.
 */
module.exports = text => {
    try {
        return decodeURIComponent(text);
    } catch (e) {
        return text;
    }
};
