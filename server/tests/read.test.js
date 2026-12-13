const request = require('supertest');
const app = require('../src/app');
const { insertApplications } = require('./helpers');

describe('GET /api/applications', () => {
  it('lists applications with the most recently updated first', async () => {
    await insertApplications([{ company: 'First' }, { company: 'Second' }, { company: 'Third' }]);

    const response = await request(app).get('/api/applications');

    expect(response.status).toBe(200);
    expect(response.body.data.map((item) => item.company)).toEqual(['Third', 'Second', 'First']);
  });

  it('filters applications by status', async () => {
    await insertApplications([{ status: 'Applied' }, { status: 'Offer' }, { status: 'Offer' }]);

    const response = await request(app).get('/api/applications?status=Offer');

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(2);
    expect(response.body.data.every((item) => item.status === 'Offer')).toBe(true);
  });

  it('rejects an unknown status filter', async () => {
    const response = await request(app).get('/api/applications?status=Ghosted');

    expect(response.status).toBe(400);
  });

  it('searches company and role without caring about letter case', async () => {
    await insertApplications([
      { company: 'Larkspur Health', role: 'Analyst' },
      { company: 'Acme', role: 'Health data engineer' },
      { company: 'Other', role: 'Designer' },
    ]);

    const response = await request(app).get('/api/applications?q=HEALTH');

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(2);
  });

  it('treats regex characters such as C++ and ( as plain text', async () => {
    await insertApplications([{ role: 'C++ developer' }, { role: 'C developer' }]);

    const plusResponse = await request(app).get(`/api/applications?q=${encodeURIComponent('C++')}`);
    const bracketResponse = await request(app).get(`/api/applications?q=${encodeURIComponent('(')}`);

    expect(plusResponse.status).toBe(200);
    expect(plusResponse.body.data.map((item) => item.role)).toEqual(['C++ developer']);
    expect(bracketResponse.status).toBe(200);
    expect(bracketResponse.body.total).toBe(0);
  });

  it('rejects a search parameter that is not a single string', async () => {
    const response = await request(app).get('/api/applications?q=a&q=b');

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('q');
  });

  it('caps the page size at 50', async () => {
    const response = await request(app).get('/api/applications?limit=500');

    expect(response.status).toBe(200);
    expect(response.body.limit).toBe(50);
  });

  it('falls back to the defaults for invalid page and limit values', async () => {
    const response = await request(app).get('/api/applications?page=-2&limit=abc');

    expect(response.body.page).toBe(1);
    expect(response.body.limit).toBe(10);
  });

  it('returns pagination fields that describe the full result set', async () => {
    await insertApplications(Array.from({ length: 5 }, (_, index) => ({ company: `Company ${index}` })));

    const response = await request(app).get('/api/applications?page=2&limit=2');

    expect(response.body).toMatchObject({ page: 2, limit: 2, total: 5, totalPages: 3 });
    expect(response.body.data).toHaveLength(2);
  });
});

describe('GET /api/applications/:id', () => {
  it('returns a single application by its id', async () => {
    const [saved] = await insertApplications([{ company: 'Bramble & Finch' }]);

    const response = await request(app).get(`/api/applications/${saved.id}`);

    expect(response.status).toBe(200);
    expect(response.body.company).toBe('Bramble & Finch');
  });

  it('returns 404 for a well-formed id that does not exist', async () => {
    const response = await request(app).get('/api/applications/0123456789abcdef01234567');

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Application not found');
  });

  it('returns 400 for a malformed id', async () => {
    const response = await request(app).get('/api/applications/not-a-real-id');

    expect(response.status).toBe(400);
  });
});
