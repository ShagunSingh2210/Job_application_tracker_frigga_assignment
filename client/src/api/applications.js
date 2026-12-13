// In development VITE_API_URL is empty and requests go to /api on the Vite server, which
// proxies them to Express. In a production build it holds the deployed API's address.
const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Check that it is running.';

/**
 * An error from the API, carrying the HTTP status, a readable message and
 * per-field validation messages (for example { company: 'Company is required' }).
 */
export class ApiError extends Error {
  /**
   * @param {number} status - HTTP status code, or 0 when the server could not be reached.
   * @param {string} message - Readable explanation.
   * @param {Record<string, string>} [fieldErrors] - Messages keyed by field name.
   */
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * Reads a JSON body, returning null when the body is empty or not JSON
 * (for example an HTML error page from a proxy). Cancellation is passed through.
 *
 * @param {Response} response
 * @returns {Promise<any>}
 */
async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    return null;
  }
}

/**
 * Builds an ApiError from a failed response. Our API always replies with JSON, so a
 * non-JSON server error means something in between (such as the dev proxy) answered
 * because the API itself is not reachable.
 *
 * @param {Response} response
 * @param {any} payload - Parsed body, or null.
 * @returns {ApiError}
 */
function toApiError(response, payload) {
  if (!payload || typeof payload.message !== 'string') {
    const message = response.status >= 500 ? NETWORK_ERROR_MESSAGE : `Request failed with status ${response.status}`;
    return new ApiError(response.status, message);
  }
  const fieldErrors = {};
  for (const { field, message } of payload.errors || []) {
    if (field) {
      fieldErrors[field] = message;
    }
  }
  return new ApiError(response.status, payload.message, fieldErrors);
}

/**
 * Sends a request to the API and returns the parsed JSON body.
 *
 * @param {string} path - Path after /api, such as "/applications".
 * @param {{ method?: string, body?: object, signal?: AbortSignal }} [options]
 * @returns {Promise<any>}
 * @throws {ApiError} On a non-2xx response or a network failure.
 */
async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }

  const payload = await readJson(response);
  if (!response.ok) {
    throw toApiError(response, payload);
  }
  return payload;
}

/**
 * Fetches one page of applications.
 *
 * @param {{ q?: string, status?: string, page?: number, limit?: number }} params
 * @param {AbortSignal} [signal] - Lets the caller cancel a request that is no longer needed.
 * @returns {Promise<{ data: object[], page: number, limit: number, total: number, totalPages: number }>}
 */
export function list({ q, status, page, limit } = {}, signal) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (page) params.set('page', String(page));
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  return request(`/applications${query ? `?${query}` : ''}`, { signal });
}

/**
 * Fetches a single application.
 *
 * @param {string} id
 * @returns {Promise<object>}
 */
export function get(id) {
  return request(`/applications/${encodeURIComponent(id)}`);
}

/**
 * Creates an application.
 *
 * @param {object} data - Application fields.
 * @returns {Promise<object>} The saved application.
 */
export function create(data) {
  return request('/applications', { method: 'POST', body: data });
}

/**
 * Updates some fields of an application.
 *
 * @param {string} id
 * @param {object} data - Fields to change.
 * @returns {Promise<object>} The updated application.
 */
export function update(id, data) {
  return request(`/applications/${encodeURIComponent(id)}`, { method: 'PATCH', body: data });
}

/**
 * Deletes an application.
 *
 * @param {string} id
 * @returns {Promise<{ id: string }>}
 */
export function remove(id) {
  return request(`/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/**
 * Fetches totals per status and the interview rate.
 *
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ total: number, byStatus: Record<string, number>, interviewRate: number }>}
 */
export function stats(signal) {
  return request('/applications/stats', { signal });
}
