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
  hrDeviceDescr:      '1.3.6.1.2.1.25.3.2.1.3.1',
  hrDeviceStatus:     '1.3.6.1.2.1.25.3.5.1.1.1',  // printer device status
  hrPrinterStatus:    '1.3.6.1.2.1.25.3.5.1.2.1',  // printer status (index .1)
  hrPrinterDetectedErrorState: '1.3.6.1.2.1.25.3.5.1.3.1',
  // General printer identity (RFC 3805)
  prtGeneralPrinterName: '1.3.6.1.2.1.43.5.1.1.16.1',
  prtGeneralSerialNumber:'1.3.6.1.2.1.43.5.1.1.17.1',
  // Page counter (life count)
  prtMarkerLifeCount: '1.3.6.1.2.1.43.10.2.1.4.1.1',
  // Supply levels — these are table entries, we'll walk them
  prtMarkerSuppliesEntry:      '1.3.6.1.2.1.43.11.1.1',
  // Important: walk base column OID (without fixed index ".1")
  prtMarkerSuppliesDescr:      '1.3.6.1.2.1.43.11.1.1.6',   // description
  prtMarkerSuppliesLevel:      '1.3.6.1.2.1.43.11.1.1.9',   // current level
  prtMarkerSuppliesMaxCapacity:'1.3.6.1.2.1.43.11.1.1.8',   // max capacity
  prtMarkerSuppliesType:       '1.3.6.1.2.1.43.11.1.1.4',   // supply type
  prtMarkerSuppliesClass:      '1.3.6.1.2.1.43.11.1.1.3',   // supply class → maps to colorant index
  // Colorant table — actual color names
  prtMarkerColorantValue:      '1.3.6.1.2.1.43.12.1.1.4',   // colorant name (cyan, magenta, yellow, black)
  // Alert table
  prtAlertCode:       '1.3.6.1.2.1.43.18.1.1.7.1',
  prtAlertDescr:      '1.3.6.1.2.1.43.18.1.1.9.1',
  // Kyocera private MIB — toner remaining capacity (scale ~0–1000)
  kyoceraTonerRemaining:  '1.3.6.1.4.1.1347.43.5.4.1.3',
  kyoceraTonerMaxRef:     '1.3.6.1.4.1.1347.43.5.1.1.38', // max capacity reference (usually 999 or 1000)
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

function oidIndexSuffix(rootOid, fullOid) {
  if (!rootOid || !fullOid) return null;
  const prefix = `${rootOid}.`;
  if (!String(fullOid).startsWith(prefix)) return null;
  return String(fullOid).slice(prefix.length);
}

function toNumberOrNull(value) {
  if (typeof value === 'number') return value;
  if (Buffer.isBuffer(value)) {
    const s = value.toString().trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    return null;
  }
  if (typeof value === 'string') {
    const s = value.trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    return null;
  }
  return null;
}

function normalizeSupplyPercent(rawLevel, rawMax) {
  const level = toNumberOrNull(rawLevel);
  const max = toNumberOrNull(rawMax);

  // RFC 3805 sentinels
  if (level === -3) return { pct: 100, known: true };  // full/at capacity
  if (level === -2) return { pct: -2, known: false };   // unknown — supply present but level unknown
  if (level === -1) return { pct: 0, known: false };    // other/unavailable

  if (level == null) return { pct: 0, known: false };

  // Normal case: valid max capacity
  if (max != null && max > 0 && max < 1000000000) {
    const pct = Math.min(Math.max(Math.round((level / max) * 100), 0), 100);
    return { pct, known: true };
  }

  // Fallback used by many printers: level itself is already percentage
  if (level >= 0 && level <= 100) {
    return { pct: Math.round(level), known: true };
  }

  return { pct: 0, known: false };
}

function detectSupplyColor(rawDescr) {
  const raw = rawDescr ? rawDescr.toString() : '';
  const s = raw.toLowerCase();
  if (!s) return 'black';
  const tokens = s.replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const hasToken = (list) => list.some((t) => tokens.includes(t));

  if (s.includes('cyan') || hasToken(['c', 'cy', 'cya'])) return 'cyan';
  if (s.includes('magenta') || hasToken(['m', 'mag'])) return 'magenta';
  if (s.includes('yellow') || s.includes('yel') || hasToken(['y'])) return 'yellow';
  if (s.includes('black') || s.includes('blk') || s.includes('bk') || hasToken(['k'])) return 'black';
  if (s.includes('grey') || s.includes('gray')) return 'black';
  return 'black';
}

function toText(v) {
  if (v == null) return null;
  const s = String(v).trim();
  return s || null;
}

function cleanIdentityText(v) {
  const s = toText(v);
  if (!s) return null;
  if (['unknown', 'n/a', 'na', '-', '--'].includes(s.toLowerCase())) return null;
  return s.replace(/\s+/g, ' ').trim();
}

function detectBrand(value) {
  const s = (value || '').toLowerCase();
  if (!s) return null;
  const brands = [
    'hewlett-packard', 'hp', 'canon', 'epson', 'brother', 'xerox', 'ricoh',
    'kyocera', 'lexmark', 'sharp', 'samsung', 'konica', 'pantum', 'zebra',
    'toshiba', 'oki', 'dell',
  ];
  const found = brands.find((b) => new RegExp(`\\b${b.replace('-', '[- ]?')}\\b`, 'i').test(s));
  if (!found) return null;
  if (found === 'hewlett-packard') return 'HP';
  if (found === 'hp') return 'HP';
  return found.charAt(0).toUpperCase() + found.slice(1);
}

function guessModelAndBrand({ hrDeviceDescr, sysDescr, printerName, sysName }) {
  const sources = [hrDeviceDescr, sysDescr, printerName, sysName]
    .map(cleanIdentityText)
    .filter(Boolean);
  if (!sources.length) return { model: null, brand: null };

  const blacklist = ['ethernet', 'tcp/ip', 'snmp', 'jetdirect', 'firmware', 'controller', 'network card'];
  const preferred = sources.find((s) => !blacklist.some((w) => s.toLowerCase().includes(w))) || sources[0];

  let model = preferred.split(/[;,]/)[0].trim();
  if (!model || model.length < 3) model = null;

  const brand = detectBrand(preferred) || detectBrand(sysDescr) || detectBrand(printerName) || null;
  if (model && brand) {
    const brandRe = new RegExp(`^${brand.replace('-', '[- ]?')}\\s+`, 'i');
    model = model.replace(brandRe, '').trim() || model;
  }

  if (model && model.length > 120) model = model.slice(0, 120).trim();
  if (brand && brand.length > 60) return { model, brand: brand.slice(0, 60).trim() };
  return { model, brand };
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
      OIDs.hrDeviceDescr,
      OIDs.hrDeviceStatus,
      OIDs.hrPrinterStatus,
      OIDs.hrPrinterDetectedErrorState,
      OIDs.prtGeneralPrinterName,
      OIDs.prtGeneralSerialNumber,
      OIDs.prtMarkerLifeCount,
    ]).catch(() => ({}));

    const deviceStatusCode = basic[OIDs.hrDeviceStatus];
    const printerStatusCode = basic[OIDs.hrPrinterStatus];
    const errorStateBuf = basic[OIDs.hrPrinterDetectedErrorState];
    const lifeCount = basic[OIDs.prtMarkerLifeCount];
    const hrDeviceDescr = cleanIdentityText(basic[OIDs.hrDeviceDescr]);
    const snmpPrinterName = cleanIdentityText(basic[OIDs.prtGeneralPrinterName]) || cleanIdentityText(basic[OIDs.sysName]);
    const serialNumber = cleanIdentityText(basic[OIDs.prtGeneralSerialNumber]);
    const identity = guessModelAndBrand({
      hrDeviceDescr,
      sysDescr: cleanIdentityText(basic[OIDs.sysDescr]),
      printerName: snmpPrinterName,
      sysName: cleanIdentityText(basic[OIDs.sysName]),
    });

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

    // Walk supplies + colorant table for color names
    const [descrVbs, levelVbs, maxVbs, typeVbs, classVbs, colorantVbs] = await Promise.all([
      snmpWalk(session, OIDs.prtMarkerSuppliesDescr),
      snmpWalk(session, OIDs.prtMarkerSuppliesLevel),
      snmpWalk(session, OIDs.prtMarkerSuppliesMaxCapacity),
      snmpWalk(session, OIDs.prtMarkerSuppliesType),
      snmpWalk(session, OIDs.prtMarkerSuppliesClass),
      snmpWalk(session, OIDs.prtMarkerColorantValue),
    ]);

    const descrMap = new Map();
    const levelMap = new Map();
    const maxMap = new Map();
    const typeMap = new Map();
    const classMap = new Map();
    const colorantMap = new Map(); // colorant index → color name (e.g. 1 → "cyan")

    for (const vb of descrVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerSuppliesDescr, vb.oid);
      if (key) descrMap.set(key, vb.value);
    }
    for (const vb of levelVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerSuppliesLevel, vb.oid);
      if (key) levelMap.set(key, vb.value);
    }
    for (const vb of maxVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerSuppliesMaxCapacity, vb.oid);
      if (key) maxMap.set(key, vb.value);
    }
    for (const vb of typeVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerSuppliesType, vb.oid);
      if (key) typeMap.set(key, vb.value);
    }
    for (const vb of classVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerSuppliesClass, vb.oid);
      if (key) classMap.set(key, typeof vb.value === 'number' ? vb.value : null);
    }
    for (const vb of colorantVbs) {
      const key = oidIndexSuffix(OIDs.prtMarkerColorantValue, vb.oid);
      if (key) {
        const val = Buffer.isBuffer(vb.value) ? vb.value.toString('utf8').trim() : String(vb.value).trim();
        if (val) colorantMap.set(key, val);
      }
    }

    const keys = new Set([
      ...descrMap.keys(),
      ...levelMap.keys(),
      ...maxMap.keys(),
      ...typeMap.keys(),
    ]);

    const supplies = [];
    for (const key of keys) {
      const rawDescr = descrMap.get(key);
      const rawLevel = levelMap.get(key);
      const rawMax = maxMap.get(key);
      const rawType = typeMap.get(key);
      const normalized = normalizeSupplyPercent(rawLevel, rawMax);

      // Detect color: first try description, then colorant table via supply class
      const descrText = rawDescr ? rawDescr.toString().trim() : '';
      let color = descrText ? detectSupplyColor(rawDescr) : null;

      // If description-based detection gave nothing useful (or was empty/default), use colorant table
      if (!color || (color === 'black' && !descrText)) {
        const classIdx = classMap.get(key);
        if (classIdx != null && classIdx > 0) {
          // classIdx maps to colorant table; try matching index across all colorant entries
          for (const [cKey, cVal] of colorantMap.entries()) {
            // The last segment of the colorant OID index typically matches the class index
            const cIdx = parseInt(cKey.split('.').pop(), 10);
            if (cIdx === classIdx) {
              color = cVal.toLowerCase();
              break;
            }
          }
        }
      }

      if (!color) color = 'black';

      const typeNum = typeof rawType === 'number' ? rawType : 0;
      const supplyType = typeNum === 3 || typeNum === 22 ? 'toner' :
                         typeNum === 5 || typeNum === 6  ? 'ink'   :
                         typeNum === 16 || typeNum === 23 ? 'fuser' :
                         typeNum === 25 ? 'maintenance_kit' : 'toner';

      supplies.push({
        description: descrText || `${color} ${supplyType}`,
        color,
        type: supplyType,
        level_pct: normalized.pct,
        level_known: normalized.known,
        level_raw: typeof rawLevel === 'number' ? rawLevel : null,
        max_raw: typeof rawMax === 'number' ? rawMax : null,
      });
    }

    // Filter meaningful supplies (skip waste toner, fixers with very high IDs)
    const meaningfulSupplies = supplies.filter(s =>
      s.type !== 'other' && !(s.description.toLowerCase().includes('waste'))
    ).slice(0, 8);

    // ── Kyocera private MIB fallback for unknown levels ──
    // If standard MIB returns -2 (unknown), try Kyocera private OIDs for real toner %
    const hasUnknownToner = meaningfulSupplies.some(s => s.level_pct === -2 && (s.type === 'toner' || s.type === 'ink'));
    if (hasUnknownToner) {
      try {
        const [kyTonerVbs, kyMaxRefVbs] = await Promise.all([
          snmpWalk(session, OIDs.kyoceraTonerRemaining),
          snmpWalk(session, OIDs.kyoceraTonerMaxRef),
        ]);

        // Get max reference (usually 999 or 1000)
        let kyMaxRef = 1000;
        for (const vb of kyMaxRefVbs) {
          const v = typeof vb.value === 'number' ? vb.value : null;
          if (v != null && v > 0) { kyMaxRef = v; break; }
        }

        // Collect valid toner readings (skip -2 and waste entries)
        const kyTonerValues = [];
        for (const vb of kyTonerVbs) {
          const v = typeof vb.value === 'number' ? vb.value : null;
          if (v != null && v >= 0) kyTonerValues.push(v);
        }

        if (kyTonerValues.length > 0) {
          // If we have fewer readings than supplies (common: 1 reading for 4 colors),
          // distribute the single reading across all unknown toner supplies
          const tonerSupplies = meaningfulSupplies.filter(s => s.level_pct === -2 && (s.type === 'toner' || s.type === 'ink'));

          for (let i = 0; i < tonerSupplies.length; i++) {
            const kyVal = kyTonerValues[i] ?? kyTonerValues[0]; // fall back to first value
            const pct = Math.min(Math.max(Math.round((kyVal / kyMaxRef) * 100), 0), 100);
            tonerSupplies[i].level_pct = pct;
            tonerSupplies[i].level_known = true;
            tonerSupplies[i].level_raw = kyVal;
            tonerSupplies[i].max_raw = kyMaxRef;
          }
          logger.info(`Kyocera private MIB: got toner levels [${kyTonerValues.join(', ')}] / ${kyMaxRef} for ${ip}`);
        }
      } catch (kyErr) {
        // Not a Kyocera — ignore silently
      }
    }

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
      snmp_printer_name: snmpPrinterName,
      serial_number: serialNumber,
      model_guess: identity.model,
      brand_guess: identity.brand,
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
