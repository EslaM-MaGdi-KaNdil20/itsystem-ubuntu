const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'IT System API',
      version: '1.0.0',
      description: 'IT Infrastructure Management System API — إدارة البنية التحتية لتكنولوجيا المعلومات',
    },
    servers: [
      { url: '/api/v1', description: 'API v1' },
      { url: '/api', description: 'API (backward compatible)' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication & Setup' },
      { name: 'Employees', description: 'Employee management' },
      { name: 'Devices', description: 'Device management' },
      { name: 'Departments', description: 'Department management' },
      { name: 'Tickets', description: 'Helpdesk tickets' },
      { name: 'Tasks', description: 'Task management' },
      { name: 'Servers', description: 'Server management' },
      { name: 'Subscriptions', description: 'Subscription tracking' },
      { name: 'Maintenance', description: 'Maintenance records' },
      { name: 'Accessories', description: 'Accessory stock management' },
      { name: 'Licenses', description: 'License management' },
      { name: 'Users', description: 'User management' },
      { name: 'Dashboard', description: 'Dashboard statistics' },
      { name: 'Active Directory', description: 'AD integration' },
      { name: 'Hosting', description: 'cPanel hosting' },
      { name: 'VoIP', description: 'VoIP/UCM integration' },
      { name: 'Proxmox', description: 'Proxmox VE integration' },
    ],
  },
  apis: ['./routes/*.js'],
};

module.exports = swaggerJsdoc(options);
