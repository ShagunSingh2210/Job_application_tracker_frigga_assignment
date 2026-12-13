const request = require('supertest');
const app = require('../src/app');
const { Application } = require('../src/models/Application');
const { insertApplications } = require('./helpers');

describe('DELETE /api/applications/:id', () => {
  it('removes the application and returns its id', async () => {
    const [saved] = await insertApplications([{}]);

    const response = await request(app).delete(`/api/applications/${saved.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: saved.id });
    expect(await Application.findById(saved.id)).toBeNull();
  });

  it('returns 404 when deleting an application that does not exist', async () => {
    const response = await request(app).delete('/api/applications/0123456789abcdef01234567');

    expect(response.status).toBe(404);
  });

  it('returns 400 when deleting with a malformed id', async () => {
    const response = await request(app).delete('/api/applications/123');

    expect(response.status).toBe(400);
  });
});
