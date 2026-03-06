const request = require('supertest');
const app = require('../server');

describe('Auth API', () => {
  describe('GET /api/v1/auth/check-setup', () => {
    it('should return needsSetup boolean', async () => {
      const res = await request(app).get('/api/v1/auth/check-setup');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('needsSetup');
      expect(typeof res.body.needsSetup).toBe('boolean');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should reject invalid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'wrongpass' });
      expect([401, 404]).toContain(res.status);
    });

    it('should reject empty body', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({});
      expect([400, 401]).toContain(res.status);
    });
  });

  describe('GET /api/v1/auth/profile', () => {
    it('should reject unauthenticated requests', async () => {
      const res = await request(app).get('/api/v1/auth/profile');
      expect([401, 403]).toContain(res.status);
    });
  });
});
