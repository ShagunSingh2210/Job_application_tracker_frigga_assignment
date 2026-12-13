const request = require('supertest');
const app = require('../src/app');
const { Application } = require('../src/models/Application');
const { insertApplications, wait } = require('./helpers');

describe('PATCH /api/applications/:id', () => {
  it('changes the status in the database and moves updatedAt forward', async () => {
    const [saved] = await insertApplications([{ status: 'Applied' }]);
    await wait(10);

    const response = await request(app).patch(`/api/applications/${saved.id}`).send({ status: 'Interview' });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('Interview');
    const stored = await Application.findById(saved.id);
    expect(stored.status).toBe('Interview');
    expect(stored.updatedAt.getTime()).toBeGreaterThan(saved.updatedAt.getTime());
  });

  it('rejects an invalid status and leaves the database unchanged', async () => {
    const [saved] = await insertApplications([{ status: 'Applied' }]);

    const response = await request(app).patch(`/api/applications/${saved.id}`).send({ status: 'Ghosted' });

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('status');
    const stored = await Application.findById(saved.id);
    expect(stored.status).toBe('Applied');
  });

  it('rejects clearing a required field', async () => {
    const [saved] = await insertApplications([{ company: 'Acme' }]);

    const response = await request(app).patch(`/api/applications/${saved.id}`).send({ company: '' });

    expect(response.status).toBe(400);
    const stored = await Application.findById(saved.id);
    expect(stored.company).toBe('Acme');
  });

  it('ignores fields that are not on the allowlist', async () => {
    const [saved] = await insertApplications([{}]);

    await request(app).patch(`/api/applications/${saved.id}`).send({ notes: 'Updated', isAdmin: true });

    const stored = await Application.findById(saved.id).lean();
    expect(stored.notes).toBe('Updated');
    expect(stored.isAdmin).toBeUndefined();
  });

  it('returns 404 when updating an application that does not exist', async () => {
    const response = await request(app).patch('/api/applications/0123456789abcdef01234567').send({ status: 'Offer' });

    expect(response.status).toBe(404);
  });
});
