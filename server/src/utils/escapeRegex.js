/**
 * Escapes every character that has a special meaning in a regular expression,
 * so user input such as "C++" or "(remote)" is matched literally.
 * Without this, a search for "(" would throw an error and "a.*" would match everything.
 *
 * @param {string} value - Raw user input.
 * @returns {string} The input, safe to place inside new RegExp().
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
