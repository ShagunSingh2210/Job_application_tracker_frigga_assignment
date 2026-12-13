const request = require('supertest');
const app = require('../src/app');

describe('application-wide behaviour', () => {
  it('reports health as ok', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns 404 JSON in the standard error shape for an unknown route', async () => {
    const response = await request(app).get('/api/nothing-here');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/json/);
    expect(response.body).toEqual({ message: 'Route not found: GET /api/nothing-here', errors: [] });
  });

  it('rejects a request body larger than 10kb', async () => {
    const response = await request(app)
      .post('/api/applications')
      .send({ company: 'Acme', role: 'Analyst', notes: 'a'.repeat(11 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body.message).toBe('Request body is too large');
  });
});
