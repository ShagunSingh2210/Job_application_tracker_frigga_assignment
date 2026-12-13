const request = require('supertest');
const app = require('../src/app');
const { Application } = require('../src/models/Application');
const { buildApplication, daysFromNow } = require('./helpers');

describe('POST /api/applications', () => {
  it('creates a valid application and stores it in the database', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication());

    expect(response.status).toBe(201);
    expect(response.body.company).toBe('Northwind Analytics');

    const stored = await Application.findById(response.body._id);
    expect(stored).not.toBeNull();
    expect(stored.role).toBe('Data scientist');
  });

  it('defaults the status to Wishlist when none is given', async () => {
    const response = await request(app).post('/api/applications').send({ company: 'Acme', role: 'Analyst' });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('Wishlist');
  });

  it('rejects an application without a company and names the field', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ company: undefined }));

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([{ field: 'company', message: 'Company is required' }]),
    );
  });

  it('rejects a company made only of spaces', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ company: '   ' }));

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('company');
  });

  it('rejects a status that is not one of the five stages', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ status: 'Ghosted' }));

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('status');
  });

  it('rejects a job URL that is not an http or https link', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ jobUrl: 'javascript:alert(1)' }));

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('jobUrl');
  });

  it('rejects an applied date in the future', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ appliedDate: daysFromNow(3) }));

    expect(response.status).toBe(400);
    expect(response.body.errors[0]).toEqual({ field: 'appliedDate', message: 'Applied date cannot be in the future' });
  });

  it("accepts today's date picked by a user in a time zone ahead of UTC", async () => {
    const tomorrowUtcDate = daysFromNow(1).slice(0, 10);
    const response = await request(app).post('/api/applications').send(buildApplication({ appliedDate: tomorrowUtcDate }));

    expect(response.status).toBe(201);
  });

  it('rejects notes longer than 1000 characters', async () => {
    const response = await request(app).post('/api/applications').send(buildApplication({ notes: 'a'.repeat(1001) }));

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('notes');
  });

  it('ignores unknown fields instead of storing them', async () => {
    const response = await request(app)
      .post('/api/applications')
      .send(buildApplication({ isAdmin: true, createdAt: '2000-01-01' }));

    expect(response.status).toBe(201);
    const stored = await Application.findById(response.body._id).lean();
    expect(stored.isAdmin).toBeUndefined();
    expect(stored.createdAt.getFullYear()).not.toBe(2000);
  });

  it('returns 400 with the standard error shape for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": "Acme",');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Request body is not valid JSON', errors: [] });
  });
});
