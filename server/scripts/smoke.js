const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

// Point at any running API with SMOKE_BASE_URL; defaults to the local dev server.
const BASE_URL = process.env.SMOKE_BASE_URL || `http://localhost:${Number(process.env.PORT) || 5000}`;
const UNKNOWN_ID = '0123456789abcdef01234567';

const results = [];
const createdIds = new Set();

/**
 * Sends a JSON request to the API and returns the status code and parsed body.
 *
 * @param {string} method - HTTP method.
 * @param {string} urlPath - Path starting with /api.
 * @param {object} [body] - Optional JSON body.
 * @returns {Promise<{ status: number, body: any }>}
 */
async function call(method, urlPath, body) {
  const response = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

/**
 * Runs one named check and records PASS or FAIL. A check fails when it throws.
 *
 * @param {string} name - What is being checked.
 * @param {() => Promise<void>} assertion - Throws an Error with a reason on failure.
 * @returns {Promise<void>}
 */
async function check(name, assertion) {
  try {
    await assertion();
    results.push(true);
    console.info(`PASS  ${name}`);
  } catch (error) {
    results.push(false);
    console.info(`FAIL  ${name}: ${describeFailure(error)}`);
  }
}

/**
 * Turns an error into a short reason. fetch() reports a stopped server as "fetch failed"
 * with the real cause (such as ECONNREFUSED) attached, so that cause is shown instead.
 *
 * @param {Error & { cause?: { code?: string } }} error
 * @returns {string}
 */
function describeFailure(error) {
  if (error.cause && error.cause.code === 'ECONNREFUSED') {
    return `cannot reach ${BASE_URL}. Is the server running?`;
  }
  return error.message;
}

/**
 * Throws when a condition is false.
 *
 * @param {boolean} condition
 * @param {string} reason - Shown in the FAIL line.
 * @returns {void}
 */
function expect(condition, reason) {
  if (!condition) {
    throw new Error(reason);
  }
}

/**
 * Creates an application through the API and remembers its id for cleanup.
 *
 * @param {object} fields - Application fields.
 * @returns {Promise<{ status: number, body: any }>}
 */
async function createTracked(fields) {
  const result = await call('POST', '/api/applications', fields);
  if (result.status === 201) {
    createdIds.add(result.body._id);
  }
  return result;
}

/**
 * Runs every check in order against the running server, then deletes what it created.
 *
 * @returns {Promise<void>}
 */
async function run() {
  console.info(`Smoke testing ${BASE_URL}\n`);
  let created;

  await check('health returns ok', async () => {
    const { status, body } = await call('GET', '/api/health');
    expect(status === 200 && body.status === 'ok', `got ${status}`);
  });

  await check('create valid application returns 201', async () => {
    const result = await createTracked({ company: 'Smoke Test Co', role: 'C++ Developer', status: 'Applied', jobUrl: 'https://example.com/job' });
    expect(result.status === 201, `got ${result.status}`);
    created = result.body;
  });

  await check('create without company returns 400 naming the field', async () => {
    const { status, body } = await call('POST', '/api/applications', { role: 'Analyst' });
    expect(status === 400, `got ${status}`);
    expect(body.errors.some((error) => error.field === 'company'), 'company not named in errors');
  });

  await check('list returns paginated data', async () => {
    const { status, body } = await call('GET', '/api/applications');
    expect(status === 200 && Array.isArray(body.data), `got ${status}`);
    expect(['page', 'limit', 'total', 'totalPages'].every((key) => typeof body[key] === 'number'), 'missing pagination fields');
  });

  await check('search with C++ works and finds the new application', async () => {
    const { status, body } = await call('GET', `/api/applications?q=${encodeURIComponent('c++')}`);
    expect(status === 200, `got ${status}`);
    expect(body.data.some((item) => item._id === created._id), 'created item not found');
  });

  await check('filter by status returns only that status', async () => {
    const { status, body } = await call('GET', '/api/applications?status=Applied');
    expect(status === 200, `got ${status}`);
    expect(body.data.every((item) => item.status === 'Applied'), 'other statuses returned');
  });

  await check('get by id returns the application', async () => {
    const { status, body } = await call('GET', `/api/applications/${created._id}`);
    expect(status === 200 && body.company === 'Smoke Test Co', `got ${status}`);
  });

  await check('patch status updates the application', async () => {
    const { status, body } = await call('PATCH', `/api/applications/${created._id}`, { status: 'Interview' });
    expect(status === 200 && body.status === 'Interview', `got ${status} with status ${body && body.status}`);
  });

  await check('stats returns totals and an interview rate', async () => {
    const { status, body } = await call('GET', '/api/applications/stats');
    expect(status === 200, `got ${status}`);
    expect(body.total >= 1 && body.byStatus.Interview >= 1, 'counts do not include the new application');
    expect(Number.isFinite(body.interviewRate), 'interviewRate is not a number');
  });

  await check('delete removes the application', async () => {
    const { status, body } = await call('DELETE', `/api/applications/${created._id}`);
    expect(status === 200 && body.id === created._id, `got ${status}`);
    createdIds.delete(created._id);
  });

  await check('deleting it again returns 404', async () => {
    const { status } = await call('DELETE', `/api/applications/${created._id}`);
    expect(status === 404, `got ${status}`);
  });

  await check('malformed id returns 400', async () => {
    const { status } = await call('GET', '/api/applications/not-an-id');
    expect(status === 400, `got ${status}`);
  });

  await check('unknown route returns 404 JSON', async () => {
    const { status, body } = await call('GET', '/api/does-not-exist');
    expect(status === 404 && typeof body.message === 'string', `got ${status}`);
  });

  await check('unknown valid id returns 404', async () => {
    const { status } = await call('GET', `/api/applications/${UNKNOWN_ID}`);
    expect(status === 404, `got ${status}`);
  });
}

/**
 * Deletes anything the checks created but did not delete themselves.
 *
 * @returns {Promise<void>}
 */
async function cleanUp() {
  for (const id of createdIds) {
    await call('DELETE', `/api/applications/${id}`).catch(() => {});
  }
}

run()
  .catch((error) => {
    results.push(false);
    console.info(`FAIL  smoke run aborted: ${describeFailure(error)}`);
  })
  .finally(async () => {
    await cleanUp();
    const failed = results.filter((passed) => !passed).length;
    console.info(`\n${results.length - failed} passed, ${failed} failed`);
    process.exitCode = failed === 0 ? 0 : 1;
  });
