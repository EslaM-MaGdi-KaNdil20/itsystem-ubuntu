/**
 * IPP Client — fetches completed print jobs from printer directly
 * Uses RFC 2911 IPP protocol — no Windows Print Server needed
 */
const ipp = require('ipp');
const logger = require('./logger');

/**
 * Fetch completed/aborted print jobs from a printer via IPP
 * @param {string} ip  - Printer IP address
 * @param {number} port - IPP port (default 631)
 * @returns {Array} jobs
 */
async function fetchPrintJobs(ip, port = 631) {
  const url = `http://${ip}:${port}/ipp/print`;

  const request = {
    'operation-attributes-tag': {
      'attributes-charset': 'utf-8',
      'attributes-natural-language': 'en',
      'printer-uri': url,
      'requested-attributes': [
        'job-id',
        'job-name',
        'job-originating-user-name',
        'job-originating-host-name',
        'job-originating-host-name-and-number',
        'job-originating-user-uri',
        'job-state',
        'job-state-reasons',
        'time-at-creation',
        'time-at-completed',
        'job-impressions-completed',
        'job-impressions',
        'job-media-sheets-completed',
        'copies-actual',
        'copies',
        'sides-actual',
        'sides',
        'print-color-mode-actual',
        'print-color-mode',
        'job-printer-uri',
      ],
      'which-jobs': 'completed', // get completed jobs history
      'my-jobs': false,
      limit: 50,
    },
  };

  return new Promise((resolve) => {
    try {
      const printer = new ipp.Printer(url);
      printer.execute('Get-Jobs', request, (err, response) => {
        if (err) {
          logger.warn(`IPP job fetch failed for ${ip}: ${err.message}`);
          return resolve([]);
        }

        const jobAttrs = response?.['job-attributes-tag'];
        if (!jobAttrs) return resolve([]);

        const jobs = Array.isArray(jobAttrs) ? jobAttrs : [jobAttrs];
        const mapped = jobs.map(j => {
          const isColor = (j['print-color-mode-actual'] || '').includes('color');
          const totalPages = j['job-impressions-completed'] || j['job-media-sheets-completed'] || j['job-impressions'] || 0;
          const colorPages = isColor ? totalPages : 0;
          const bwPages    = isColor ? 0 : totalPages;
          const copies = Number(j['copies-actual'] || j.copies || 1) || 1;
          const sides = j['sides-actual'] || j.sides || null;
          const colorMode = j['print-color-mode-actual'] || j['print-color-mode'] || null;
          const clientHost = j['job-originating-host-name']
            || j['job-originating-host-name-and-number']
            || j['job-originating-user-uri']
            || null;

          // IPP time is seconds since 1970-01-01 (Unix time)
          const createdAt = j['time-at-creation']
            ? new Date(j['time-at-creation'] * 1000).toISOString()
            : null;
          const completedAt = j['time-at-completed']
            ? new Date(j['time-at-completed'] * 1000).toISOString()
            : null;

          const stateNum = j['job-state'];
          const stateMap = { 3: 'pending', 4: 'pending-held', 5: 'processing', 6: 'processing-stopped', 7: 'canceled', 8: 'aborted', 9: 'completed' };

          return {
            job_id:       j['job-id'] || null,
            document_name: j['job-name'] || 'Unknown Document',
            username:     j['job-originating-user-name'] || 'Unknown',
            pages:        totalPages,
            color_pages:  colorPages,
            bw_pages:     bwPages,
            copies,
            sides,
            color_mode:   colorMode,
            client_host:  clientHost,
            job_status:   stateMap[stateNum] || 'completed',
            started_at:   createdAt,
            completed_at: completedAt,
            source:       'ipp',
          };
        });

        resolve(mapped.filter(j => j.pages > 0)); // skip empty jobs
      });
    } catch (err) {
      logger.warn(`IPP execute error for ${ip}: ${err.message}`);
      resolve([]);
    }
  });
}

/**
 * Test IPP connectivity
 */
async function testIppConnection(ip, port = 631) {
  const url = `http://${ip}:${port}/ipp/print`;
  return new Promise((resolve) => {
    try {
      const printer = new ipp.Printer(url);
      printer.execute('Get-Printer-Attributes', {
        'operation-attributes-tag': {
          'attributes-charset': 'utf-8',
          'attributes-natural-language': 'en',
          'printer-uri': url,
          'requested-attributes': ['printer-name', 'printer-state'],
        },
      }, (err, response) => {
        if (err) return resolve({ success: false, error: err.message });
        const attrs = response?.['printer-attributes-tag'];
        resolve({
          success: true,
          printer_name: attrs?.['printer-name'] || null,
          printer_state: attrs?.['printer-state'] || null,
        });
      });
    } catch (err) {
      resolve({ success: false, error: err.message });
    }
  });
}

module.exports = { fetchPrintJobs, testIppConnection };
