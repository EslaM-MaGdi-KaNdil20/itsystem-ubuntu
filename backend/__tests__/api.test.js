const request = require('supertest');
const app = require('../server');

describe('API General', () => {
  describe('GET /', () => {
    it('should return server info with version', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('version', 'v1');
    });
  });

  describe('GET /api-docs/', () => {
    it('should serve Swagger UI', async () => {
      const res = await request(app).get('/api-docs/');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/html/);
    });
  });

  describe('GET /api-docs.json', () => {
    it('should return OpenAPI spec', async () => {
      const res = await request(app).get('/api-docs.json');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('openapi', '3.0.0');
      expect(res.body).toHaveProperty('info');
      expect(res.body).toHaveProperty('paths');
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent-route-xyz');
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('code', 'NOT_FOUND');
    });
  });

  describe('API versioning', () => {
    it('should serve /api/ routes', async () => {
      const res = await request(app).get('/api/auth/check-setup');
      expect(res.status).toBe(200);
    });

    it('should serve /api/v1/ routes', async () => {
      const res = await request(app).get('/api/v1/auth/check-setup');
      expect(res.status).toBe(200);
    });
  });
});

describe('Protected Endpoints', () => {
  const protectedRoutes = [
    ['GET', '/api/v1/employees'],
    ['GET', '/api/v1/devices'],
    ['GET', '/api/v1/departments'],
    ['GET', '/api/v1/dashboard/stats'],
    ['GET', '/api/v1/users'],
  ];

  test.each(protectedRoutes)('%s %s should reject without auth', async (method, path) => {
    const res = await request(app)[method.toLowerCase()](path);
    expect([401, 403]).toContain(res.status);
  });
});
