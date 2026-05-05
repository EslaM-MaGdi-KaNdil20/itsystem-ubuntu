module.exports = {
  apps: [
    {
      name: 'it-backend',
      cwd: '/home/webhost/it-system/backend',
      script: 'server.js',
      interpreter: 'node',
      restart_delay: 3000,
      max_restarts: 10,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
