/**
 * PM2 process definition.
 *
 * PM2 keeps the Next.js server running, restarts it if it crashes, and brings
 * it back after a reboot (see `pm2 startup` in docs/DEPLOY-HOSTINGER.md).
 *
 * Environment variables are NOT listed here on purpose. Next.js reads the
 * `.env` file in the project root at startup, so secrets live in one
 * root-owned file that is never committed, rather than being duplicated into a
 * config file that is.
 *
 * Usage from the project root:
 *   pm2 start deploy/ecosystem.config.js
 *   pm2 reload humansduty      # zero-downtime restart after a deploy
 *   pm2 logs humansduty
 */
module.exports = {
  apps: [
    {
      name: 'humansduty',

      // Invoke Next's binary directly rather than going through npm. An `npm
      // run start` wrapper leaves PM2 supervising the npm process, so signals
      // and memory limits apply to the wrapper instead of the server.
      script: './node_modules/next/dist/bin/next',
      args: 'start --port 3000 --hostname 127.0.0.1',

      // Change this if you deploy somewhere other than /var/www/humansduty.
      cwd: '/var/www/humansduty',

      // One process. Next.js is fine under PM2 cluster mode, but a single
      // instance keeps the in-process caches coherent and is ample for a site
      // of this size. To scale: raise `instances` and set exec_mode 'cluster'.
      // The rate limiter is database-backed, so limits still hold across
      // instances if you do.
      instances: 1,
      exec_mode: 'fork',

      env: {
        NODE_ENV: 'production',
      },

      // A leak would otherwise take the site down until someone noticed.
      max_memory_restart: '600M',

      // Give up restarting after repeated instant failures, so a broken deploy
      // fails visibly instead of looping forever.
      min_uptime: '20s',
      max_restarts: 10,
      restart_delay: 3000,

      error_file: '/var/log/humansduty/error.log',
      out_file: '/var/log/humansduty/out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    },
  ],
}
