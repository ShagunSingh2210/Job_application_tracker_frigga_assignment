const request = require('supertest');
const app = require('../src/app');
const { insertApplications } = require('./helpers');

describe('GET /api/applications/stats', () => {
  it('counts each status and computes the interview rate from submitted applications', async () => {
    await insertApplications([
      { status: 'Wishlist' },
      { status: 'Wishlist' },
      { status: 'Applied' },
      { status: 'Applied' },
      { status: 'Interview' },
      { status: 'Offer' },
      { status: 'Rejected' },
    ]);

    const response = await request(app).get('/api/applications/stats');

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(7);
    expect(response.body.byStatus).toEqual({ Wishlist: 2, Applied: 2, Interview: 1, Offer: 1, Rejected: 1 });
    // (Interview + Offer) / (Applied + Interview + Offer + Rejected) = 2 / 5
    expect(response.body.interviewRate).toBeCloseTo(0.4);
  });

  it('returns zeros and a rate of 0, not NaN, for an empty database', async () => {
    const response = await request(app).get('/api/applications/stats');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 0,
      byStatus: { Wishlist: 0, Applied: 0, Interview: 0, Offer: 0, Rejected: 0 },
      interviewRate: 0,
    });
  });

  it('returns a rate of 0 when every application is still on the wishlist', async () => {
    await insertApplications([{ status: 'Wishlist' }]);

    const response = await request(app).get('/api/applications/stats');

    expect(response.body.interviewRate).toBe(0);
  });
});
