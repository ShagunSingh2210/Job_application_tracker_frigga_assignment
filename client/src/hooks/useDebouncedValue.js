import { useEffect, useState } from 'react';

/**
 * Returns a copy of `value` that only updates after it has stopped changing for `delayMs`.
 * Used for the search box, so the API is called once the user pauses typing,
 * not on every keystroke.
 *
 * @template T
 * @param {T} value - The fast-changing value.
 * @param {number} delayMs - How long the value must stay unchanged.
 * @returns {T} The settled value.
 */
export function useDebouncedValue(value, delayMs) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    // A new keystroke cancels the pending update and starts the wait again.
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
