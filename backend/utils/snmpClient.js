/**
 * SNMP Client Utility — v1/v2c support
 * Uses standard Printer MIB (RFC 3805) OIDs
 */
const snmp = require('net-snmp');
const logger = require('./logger');

// Standard Printer MIB OIDs
const OIDs = {
  sysDescr:           '1.3.6.1.2.1.1.1.0',
  sysName:            '1.3.6.1.2.1.1.5.0',
  hrDeviceStatus:     '1.3.6.1.2.1.25.3.5.1.1.1',  // printer device status
  hrPrinterStatus:    '1.3.6.1.2.1.25.3.5.1.2.1',  // printer status (index .1)
  hrPrinterDetectedErrorState: '1.3.6.1.2.1.25.3.5.1.3.1',
  // Page counter (life count)
  prtMarkerLifeCount: '1.3.6.1.2.1.43.10.2.1.4.1.1',
  // Supply levels — these are table entries, we'll walk them
  prtMarkerSuppliesEntry:      '1.3.6.1.2.1.43.11.1.1',
  prtMarkerSuppliesDescr:      '1.3.6.1.2.1.43.11.1.1.6.1',   // walk this
  prtMarkerSuppliesLevel:      '1.3.6.1.2.1.43.11.1.1.9.1',   // walk this
  prtMarkerSuppliesMaxCapacity:'1.3.6.1.2.1.43.11.1.1.8.1',   // walk this
  prtMarkerSuppliesType:       '1.3.6.1.2.1.43.11.1.1.4.1',   // walk this
  // Alert table
  prtAlertCode:       '1.3.6.1.2.1.43.18.1.1.7.1',
  prtAlertDescr:      '1.3.6.1.2.1.43.18.1.1.9.1',
};

const HR_STATUS_MAP = {
  1: 'unknown',
  2: 'running',  // online / ready
  3: 'warning',
  4: 'testing',
  5: 'down',     // offline
};

const HR_PRINTER_STATUS_MAP = {
  1: 'other',
  2: 'unknown',
  3: 'idle',
  4: 'printing',
  5: 'warmup',
};

const SUPPLY_TYPE_MAP = {
  1: 'other',
  2: 'unknown',
  3: 'toner',
  4: 'wasteToner',
  5: 'ink',
  6: 'inkCartridge',
  7: 'inkRibbon',
  8: 'wasteInk',
  9: 'opc',
  10: 'developer',
  11: 'fuserOil',
  12: 'solidWax',
  13: 'ribbonWax',
  14: 'retransferFilm',
  15: 'wasteWax',
  16: 'fuser',
  17: 'coronaWire',
  18: 'fuserOilWick',
  19: 'cleanerUnit',
  20: 'fuserCleaningPad',
  21: 'transferUnit',
  22: 'tonerCartridge',
  23: 'fuserUnit',
  24: 'printRibbonCartridge',
  25: 'maintenanceKit',
  26: 'developer',
};

// Error state bitmask (RFC 3805)
const ERROR_STATE_BITS = [
  'Low Paper', 'No Paper', 'Low Toner', 'No Toner',
  'Door Open', 'Jammed', 'Offline', 'Service Requested',
  'Input Tray Missing', 'Output Tray Missing', 'Marker Supply Missing',
  'Output Near Full', 'Output Full', 'Input Tray Empty', 'Overdue Preventive Maint',
];

function parseErrorState(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) return [];
  const errors = [];
  for (let byte = 0; byte < buffer.length; byte++) {
    for (let bit = 7; bit >= 0; bit--) {
      const idx = byte * 8 + (7 - bit);
      if ((buffer[byte] >> bit) & 1) {
        if (ERROR_STATE_BITS[idx]) errors.push(ERROR_STATE_BITS[idx]);
      }
    }
  }
  return errors;
}

/**
 * Create SNMP session
 */
function createSession(ip, community = 'public', version = 'v2c', port = 161) {
  const ver = version === 'v1' ? snmp.Version1 : snmp.Version2c;
  return snmp.createSession(ip, community, {
    port,
    retries: 1,
    timeout: 3000,
    version: ver,
  });
}

/**
 * SNMP GET single OIDs
 */
function snmpGet(session, oids) {
  return new Promise((resolve, reject) => {
    session.get(oids, (err, varbinds) => {
      if (err) return reject(err);
      const result = {};
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) {
          result[vb.oid] = null;
        } else {
          result[vb.oid] = vb.value;
        }
      }
      resolve(result);
    });
  });
}

/**
 * SNMP subtree walk
 */
function snmpWalk(session, oid) {
  return new Promise((resolve) => {
    const results = [];
    session.subtree(oid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (!snmp.isVarbindError(vb)) {
          results.push({ oid: vb.oid, value: vb.value, type: vb.type });
        }
      }
    }, (err) => {
      resolve(results); // resolve even on error — partial data is fine
    });
  });
}

/**
 * Full printer poll — returns structured status object
 */
async function pollPrinter(ip, community = 'public', version = 'v2c', port = 161) {
  const session = createSession(ip, community, version, port);

  try {
    // Basic GET
    const basic = await snmpGet(session, [
      OIDs.sysDescr,
      OIDs.sysName,
      OIDs.hrDeviceStatus,
      OIDs.hrPrinterStatus,
      OIDs.hrPrinterDetectedErrorState,
      OIDs.prtMarkerLifeCount,
    ]).catch(() => ({}));

    const deviceStatusCode = basic[OIDs.hrDeviceStatus];
    const printerStatusCode = basic[OIDs.hrPrinterStatus];
    const errorStateBuf = basic[OIDs.hrPrinterDetectedErrorState];
    const lifeCount = basic[OIDs.prtMarkerLifeCount];

    const deviceStatus = HR_STATUS_MAP[deviceStatusCode] || 'unknown';
    const printerStatus = HR_PRINTER_STATUS_MAP[printerStatusCode] || 'unknown';
    const errorStates = parseErrorState(errorStateBuf);

    // Determine overall status
    let status = 'online';
    let statusDetail = 'Ready';
    if (deviceStatus === 'down' || deviceStatusCode === 5) {
      status = 'offline';
      statusDetail = 'Offline';
    } else if (deviceStatus === 'warning' || errorStates.length > 0) {
      status = 'warning';
      statusDetail = errorStates.join(', ') || 'Warning';
    } else if (printerStatus === 'printing') {
      status = 'online';
      statusDetail = 'Printing';
    } else if (printerStatus === 'warmup') {
      status = 'online';
      statusDetail = 'Warming Up';
    } else if (deviceStatus === 'running' || printerStatus === 'idle') {
      status = 'online';
      statusDetail = 'Ready';
    }

    if (errorStates.includes('Jammed')) { status = 'error'; statusDetail = 'Paper Jam!'; }
    if (errorStates.includes('Door Open')) { status = 'error'; statusDetail = 'Door Open!'; }
    if (errorStates.includes('No Toner')) { status = 'warning'; statusDetail = 'No Toner!'; }
    if (errorStates.includes('No Paper')) { status = 'warning'; statusDetail = 'No Paper!'; }

    // Walk supplies
    const [descrVbs, levelVbs, maxVbs, typeVbs] = await Promise.all([
      snmpWalk(session, OIDs.prtMarkerSuppliesDescr),
      snmpWalk(session, OIDs.prtMarkerSuppliesLevel),
      snmpWalk(session, OIDs.prtMarkerSuppliesMaxCapacity),
      snmpWalk(session, OIDs.prtMarkerSuppliesType),
    ]);

    const supplies = [];
    for (let i = 0; i < descrVbs.length; i++) {
      const rawDescr = descrVbs[i]?.value;
      const rawLevel = levelVbs[i]?.value;
      const rawMax   = maxVbs[i]?.value;
      const rawType  = typeVbs[i]?.value;

      const maxVal = typeof rawMax === 'number' ? rawMax : 100;
      let pct = 0;
      if (typeof rawLevel === 'number' && maxVal > 0) {
        if (rawLevel === -3) {
          pct = 100; // -3 means "at capacity" per RFC
        } else if (rawLevel === -2) {
          pct = 0; // unknown
        } else {
          pct = Math.min(Math.max(Math.round((rawLevel / maxVal) * 100), 0), 100);
        }
      }

      // Detect color from description
      const descrStr = rawDescr ? rawDescr.toString().toLowerCase() : '';
      let color = 'black';
      if (descrStr.includes('cyan'))    color = 'cyan';
      else if (descrStr.includes('magenta') || descrStr.includes('mag')) color = 'magenta';
      else if (descrStr.includes('yellow') || descrStr.includes('yel')) color = 'yellow';
      else if (descrStr.includes('black') || descrStr.includes('blk')) color = 'black';

      const typeNum = typeof rawType === 'number' ? rawType : 0;
      const supplyType = typeNum === 3 || typeNum === 22 ? 'toner' :
                         typeNum === 5 || typeNum === 6  ? 'ink'   :
                         typeNum === 16 || typeNum === 23 ? 'fuser' :
                         typeNum === 25 ? 'maintenance_kit' : 'toner';

      supplies.push({
        description: rawDescr ? rawDescr.toString() : `Supply ${i + 1}`,
        color,
        type: supplyType,
        level_pct: pct,
        level_raw: typeof rawLevel === 'number' ? rawLevel : null,
        max_raw: maxVal,
      });
    }

    // Filter meaningful supplies (skip waste toner, fixers with very high IDs)
    const meaningfulSupplies = supplies.filter(s =>
      s.type !== 'other' && !(s.description.toLowerCase().includes('waste'))
    ).slice(0, 8);

    return {
      reachable: true,
      status,
      status_detail: statusDetail,
      printer_status: printerStatus,
      device_status: deviceStatus,
      error_states: errorStates,
      page_count: typeof lifeCount === 'number' ? lifeCount : null,
      sys_descr: basic[OIDs.sysDescr] ? basic[OIDs.sysDescr].toString() : null,
      sys_name:  basic[OIDs.sysName]  ? basic[OIDs.sysName].toString()  : null,
      supplies: meaningfulSupplies,
      polled_at: new Date().toISOString(),
    };
  } catch (err) {
    logger.warn(`SNMP poll failed for ${ip}: ${err.message}`);
    return {
      reachable: false,
      status: 'offline',
      status_detail: 'SNMP Unreachable',
      error_states: [],
      page_count: null,
      supplies: [],
      polled_at: new Date().toISOString(),
    };
  } finally {
    try { session.close(); } catch (_) {}
  }
}

/**
 * Quick reachability test (single GET)
 */
async function testSnmpConnection(ip, community = 'public', version = 'v2c', port = 161) {
  const session = createSession(ip, community, version, port);
  try {
    const result = await snmpGet(session, [OIDs.sysDescr, OIDs.sysName]);
    const descr = result[OIDs.sysDescr];
    const name  = result[OIDs.sysName];
    return {
      success: true,
      sys_descr: descr ? descr.toString() : null,
      sys_name:  name  ? name.toString()  : null,
    };
  } catch (err) {
    return { success: false, error: err.message };
  } finally {
    try { session.close(); } catch (_) {}
  }
}

module.exports = { pollPrinter, testSnmpConnection, OIDs };
