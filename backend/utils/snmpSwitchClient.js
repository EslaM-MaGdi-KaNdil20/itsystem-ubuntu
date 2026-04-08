/**
 * SNMP Client for Network Switches
 * Read-only polling — no write operations
 */
const snmp = require('net-snmp');

// OIDs
const OID = {
  sysDescr:       '1.3.6.1.2.1.1.1.0',
  sysName:        '1.3.6.1.2.1.1.5.0',
  sysUpTime:      '1.3.6.1.2.1.1.3.0',
  // ifTable columns
  ifDescr:        '1.3.6.1.2.1.2.2.1.2',
  ifType:         '1.3.6.1.2.1.2.2.1.3',
  ifSpeed:        '1.3.6.1.2.1.2.2.1.5',
  ifAdminStatus:  '1.3.6.1.2.1.2.2.1.7',
  ifOperStatus:   '1.3.6.1.2.1.2.2.1.8',
  ifInOctets:     '1.3.6.1.2.1.2.2.1.10',
  ifInErrors:     '1.3.6.1.2.1.2.2.1.14',
  ifOutOctets:    '1.3.6.1.2.1.2.2.1.16',
  ifOutErrors:    '1.3.6.1.2.1.2.2.1.20',
  // ifXTable columns
  ifAlias:        '1.3.6.1.2.1.31.1.1.1.18',
  ifHighSpeed:    '1.3.6.1.2.1.31.1.1.1.15',
  ifHCInOctets:   '1.3.6.1.2.1.31.1.1.1.6',
  ifHCOutOctets:  '1.3.6.1.2.1.31.1.1.1.10',
};

const STATUS_MAP = { 1: 'up', 2: 'down', 3: 'testing', 5: 'dormant', 6: 'notPresent', 7: 'lowerLayerDown' };

// Types to include: ethernetCsmacd(6) + ieee8023adLag(161) + propVirtual(53) for SVI optional
const INCLUDE_TYPES = new Set([6, 161]);

// net-snmp returns Counter64 as { high, low } — convert safely to BigInt
function toCounter64(val) {
  if (val === null || val === undefined) return 0n;
  if (typeof val === 'bigint') return val;
  if (typeof val === 'number') return BigInt(Math.floor(val));
  if (typeof val === 'object' && 'high' in val && 'low' in val) {
    return BigInt(val.high >>> 0) * 4294967296n + BigInt(val.low >>> 0);
  }
  const n = parseInt(String(val).trim(), 10);
  return isNaN(n) ? 0n : BigInt(n);
}

function createSession(ip, community, port = 161) {
  return snmp.createSession(ip, community, {
    port,
    timeout: 5000,
    retries: 1,
    version: snmp.Version2c,
  });
}

// GET sysDescr + sysName + sysUpTime
function getSysInfo(ip, community, port = 161) {
  return new Promise((resolve, reject) => {
    const session = createSession(ip, community, port);
    session.get([OID.sysDescr, OID.sysName, OID.sysUpTime], (err, varbinds) => {
      session.close();
      if (err) return reject(err);
      resolve({
        sysDescr:      varbinds[0]?.value?.toString() || '',
        sysName:       varbinds[1]?.value?.toString() || '',
        uptimeSeconds: Math.floor(Number(varbinds[2]?.value) / 100) || 0,
      });
    });
    session.on('error', reject);
  });
}

// Walk a single OID column → Map { ifIndex → value }
function walkColumn(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const parts = vb.oid.split('.');
        const idx   = parseInt(parts[parts.length - 1]);
        result[idx] = vb.value;
      }
    }, (err) => {
      resolve(result);
    });
  });
}

// Poll all physical ports of a switch
async function getPorts(ip, community, port = 161) {
  const session = createSession(ip, community, port);

  const [
    ifType, ifDescr, ifAdminStatus, ifOperStatus,
    ifSpeed, ifAlias, ifHighSpeed, ifHCIn, ifHCOut,
    ifInErr, ifOutErr,
  ] = await Promise.all([
    walkColumn(session, OID.ifType),
    walkColumn(session, OID.ifDescr),
    walkColumn(session, OID.ifAdminStatus),
    walkColumn(session, OID.ifOperStatus),
    walkColumn(session, OID.ifSpeed),
    walkColumn(session, OID.ifAlias),
    walkColumn(session, OID.ifHighSpeed),
    walkColumn(session, OID.ifHCInOctets),
    walkColumn(session, OID.ifHCOutOctets),
    walkColumn(session, OID.ifInErrors),
    walkColumn(session, OID.ifOutErrors),
  ]);

  session.close();

  const ports = [];
  for (const idx of Object.keys(ifType).map(Number)) {
    const type = ifType[idx];
    if (!INCLUDE_TYPES.has(type)) continue;

    const speedRaw  = Number(ifHighSpeed[idx]) || Math.floor(Number(ifSpeed[idx]) / 1_000_000);
    const inOctets  = toCounter64(ifHCIn[idx]);
    const outOctets = toCounter64(ifHCOut[idx]);

    ports.push({
      if_index:        idx,
      if_name:         ifDescr[idx]?.toString()  || `Port${idx}`,
      if_alias:        ifAlias[idx]?.toString()  || '',
      if_type:         type,
      if_speed_mbps:   speedRaw,
      if_admin_status: STATUS_MAP[ifAdminStatus[idx]] || 'unknown',
      if_oper_status:  STATUS_MAP[ifOperStatus[idx]]  || 'unknown',
      in_octets:       inOctets.toString(),
      out_octets:      outOctets.toString(),
      in_errors:       Number(ifInErr[idx]  || 0),
      out_errors:      Number(ifOutErr[idx] || 0),
    });
  }

  return ports;
}

// ─── BRIDGE-MIB OIDs for MAC Address Table ───────────────────────────────────
const MAC_OID = {
  vtpVlanState:       '1.3.6.1.4.1.9.9.46.1.3.1.1.2',   // Cisco VTP — VLAN list
  dot1dTpFdbAddress:  '1.3.6.1.2.1.17.4.3.1.1',          // MAC address (6-byte)
  dot1dTpFdbPort:     '1.3.6.1.2.1.17.4.3.1.2',          // bridge port number
  dot1dTpFdbStatus:   '1.3.6.1.2.1.17.4.3.1.3',          // 1=other 2=invalid 3=learned 4=self 5=mgmt
  dot1dBasePortIfIdx: '1.3.6.1.2.1.17.1.4.1.2',          // bridge-port → ifIndex mapping
  dot1qTpFdbPort:     '1.3.6.1.2.1.17.7.1.2.2.1.2',     // Q-BRIDGE (NX-OS fallback)
};

const FDB_STATUS = { 1: 'other', 2: 'invalid', 3: 'learned', 4: 'self', 5: 'mgmt' };
const SKIP_VLANS = new Set([1002, 1003, 1004, 1005]);     // FDDI/TokenRing reserved

/**
 * Walk a MAC-indexed subtree. Returns Map<macString, value>
 * MAC is encoded as the last 6 OID segments: ...x.x.x.x.x.x
 */
function walkMacColumn(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const parts = vb.oid.split('.');
        const macParts = parts.slice(-6);
        const macStr = macParts.map(o => parseInt(o).toString(16).padStart(2, '0')).join(':');
        result[macStr] = vb.value;
      }
    }, () => resolve(result));
  });
}

/**
 * Walk simple integer-indexed column (bridge port → ifIndex)
 */
function walkBridgePort(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const parts = vb.oid.split('.');
        const idx = parseInt(parts[parts.length - 1]);
        result[idx] = Number(vb.value) || 0;
      }
    }, () => resolve(result));
  });
}

/**
 * Fetch MAC table for a single VLAN using community indexing
 */
async function fetchVlanMacTable(ip, community, snmpPort, vlanId) {
  const vlanCommunity = `${community}@${vlanId}`;
  const session = createSession(ip, vlanCommunity, snmpPort);
  try {
    const [fdbAddr, fdbPort, fdbStatus, portIfIdx] = await Promise.all([
      walkMacColumn(session, MAC_OID.dot1dTpFdbAddress),
      walkMacColumn(session, MAC_OID.dot1dTpFdbPort),
      walkMacColumn(session, MAC_OID.dot1dTpFdbStatus),
      walkBridgePort(session, MAC_OID.dot1dBasePortIfIdx),
    ]);
    session.close();

    const entries = [];
    for (const mac of Object.keys(fdbPort)) {
      const bp = Number(fdbPort[mac]) || 0;
      const st = Number(fdbStatus[mac]) || 0;
      entries.push({
        mac,
        vlan:       vlanId,
        bridgePort: bp,
        ifIndex:    portIfIdx[bp] || 0,
        status:     FDB_STATUS[st] || 'unknown',
      });
    }
    return entries;
  } catch {
    try { session.close(); } catch {}
    return [];
  }
}

/**
 * Get complete MAC address table for a switch
 * Supports: Cisco IOS (VTP+community indexing) and NX-OS (Q-BRIDGE fallback)
 */
async function getMacTable(ip, community, port = 161) {
  // 1. Try to get VLAN list via Cisco VTP MIB
  const mainSession = createSession(ip, community, port);
  const vtpVlans = await walkColumn(mainSession, MAC_OID.vtpVlanState);
  mainSession.close();

  const activeVlans = Object.keys(vtpVlans)
    .map(Number)
    .filter(v => vtpVlans[v] === 1 && !SKIP_VLANS.has(v));

  // 2. If VTP returned VLANs → Cisco IOS: walk per-VLAN with community indexing
  if (activeVlans.length > 0) {
    const results = await Promise.allSettled(
      activeVlans.map(v => fetchVlanMacTable(ip, community, port, v))
    );
    return results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);
  }

  // 3. Fallback: Q-BRIDGE-MIB (NX-OS / generic) — no community indexing
  const session = createSession(ip, community, port);
  try {
    const [portIfIdx] = await Promise.all([
      walkBridgePort(session, MAC_OID.dot1dBasePortIfIdx),
    ]);

    // Q-BRIDGE: dot1qTpFdbPort is indexed by (FDB-id, MAC[6])
    // Walk it and parse the MAC from OID
    const qEntries = [];
    await new Promise((resolve) => {
      session.subtree(MAC_OID.dot1qTpFdbPort, 20, (varbinds) => {
        for (const vb of varbinds) {
          if (snmp.isVarbindError(vb)) continue;
          const parts = vb.oid.split('.');
          // OID: ...dot1qTpFdbPort.<fdbId>.<mac[6]>
          if (parts.length < 7) continue;
          const macParts = parts.slice(-6);
          const fdbId = parseInt(parts[parts.length - 7]) || 0;
          const mac = macParts.map(o => parseInt(o).toString(16).padStart(2, '0')).join(':');
          const bp = Number(vb.value) || 0;
          qEntries.push({
            mac,
            vlan: fdbId,
            bridgePort: bp,
            ifIndex: portIfIdx[bp] || 0,
            status: 'learned',
          });
        }
      }, () => resolve());
    });
    session.close();
    return qEntries;
  } catch {
    try { session.close(); } catch {}
    return [];
  }
}

module.exports = { getSysInfo, getPorts, getMacTable };

// ─── LLDP / CDP Neighbor Discovery ───────────────────────────────────────────
const LLDP_OID = {
  // LLDP-MIB  —  lldpRemTable  (indexed: timeMark.localPortNum.remIndex)
  remChassisId:    '1.0.8802.1.1.2.1.4.1.1.5',   // lldpRemChassisId
  remPortId:       '1.0.8802.1.1.2.1.4.1.1.7',   // lldpRemPortId
  remPortDesc:     '1.0.8802.1.1.2.1.4.1.1.8',   // lldpRemPortDesc
  remSysName:      '1.0.8802.1.1.2.1.4.1.1.9',   // lldpRemSysName
  remSysDesc:      '1.0.8802.1.1.2.1.4.1.1.10',  // lldpRemSysDesc
  remManAddr:      '1.0.8802.1.1.2.1.4.2.1.4',   // lldpRemManAddrIfId (management IP)
  // Mapping local port number → ifIndex
  locPortIfIdx:    '1.0.8802.1.1.2.1.3.7.1.3',   // lldpLocPortIdSubtype? No— lldpLocPortNum mapped via…
};

const CDP_OID = {
  // CISCO-CDP-MIB  —  cdpCacheTable  (indexed: cdpCacheIfIndex.cdpCacheDeviceIndex)
  cacheDeviceId:   '1.3.6.1.4.1.9.9.23.1.2.1.1.6',  // cdpCacheDeviceId (remote hostname)
  cacheDevicePort: '1.3.6.1.4.1.9.9.23.1.2.1.1.7',  // cdpCacheDevicePort (remote port)
  cachePlatform:   '1.3.6.1.4.1.9.9.23.1.2.1.1.8',  // cdpCachePlatform
  cacheAddress:    '1.3.6.1.4.1.9.9.23.1.2.1.1.4',  // cdpCacheAddress (IP, encoded)
};

/**
 * Walk an LLDP subtree — index is multi-part: timeMark.localPortNum.remIndex
 * Returns Map<"localPort.remIndex", value>
 */
function walkLldpColumn(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const suffix = vb.oid.substring(baseOid.length + 1); // "timeMark.localPort.remIdx"
        const parts = suffix.split('.');
        if (parts.length < 3) continue;
        const localPort = parseInt(parts[1]);
        const remIdx    = parseInt(parts[2]);
        const key = `${localPort}.${remIdx}`;
        result[key] = vb.value;
      }
    }, () => resolve(result));
  });
}

/**
 * Walk a CDP subtree — index is: ifIndex.deviceIndex
 * Returns Map<"ifIndex.devIdx", value>
 */
function walkCdpColumn(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const suffix = vb.oid.substring(baseOid.length + 1);
        const parts = suffix.split('.');
        if (parts.length < 2) continue;
        const key = `${parts[0]}.${parts[1]}`;
        result[key] = vb.value;
      }
    }, () => resolve(result));
  });
}

/**
 * Parse CDP address field (4-byte IP inside a TLV structure)
 */
function parseCdpAddress(buf) {
  if (!buf || !Buffer.isBuffer(buf)) return null;
  // The raw 4-byte address for IPv4
  if (buf.length === 4) return `${buf[0]}.${buf[1]}.${buf[2]}.${buf[3]}`;
  // CDP wraps in a structure: protocol_type(1) + protocol_len(1) + protocol(variable) + address_len(2) + address(4)
  if (buf.length >= 8) {
    const addrStart = buf.length - 4;
    return `${buf[addrStart]}.${buf[addrStart+1]}.${buf[addrStart+2]}.${buf[addrStart+3]}`;
  }
  return null;
}

/**
 * Get LLDP + CDP neighbors for a switch
 * Returns: [{ localIfIndex, localPort, remoteDevice, remotePort, remotePlatform, remoteIp, protocol }]
 */
async function getNeighbors(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  const neighbors = [];

  try {
    // ── LLDP ──
    const [lldpSysName, lldpPortId, lldpPortDesc, lldpSysDesc] = await Promise.all([
      walkLldpColumn(session, LLDP_OID.remSysName),
      walkLldpColumn(session, LLDP_OID.remPortId),
      walkLldpColumn(session, LLDP_OID.remPortDesc),
      walkLldpColumn(session, LLDP_OID.remSysDesc),
    ]);

    for (const key of Object.keys(lldpSysName)) {
      const localPort = parseInt(key.split('.')[0]);
      neighbors.push({
        localIfIndex:   localPort,
        localPort:      null, // will be resolved later via ifIndex→ifName
        remoteDevice:   lldpSysName[key]?.toString() || '',
        remotePort:     (lldpPortDesc[key] || lldpPortId[key])?.toString() || '',
        remotePlatform: (lldpSysDesc[key]?.toString() || '').split('\n')[0].substring(0, 100),
        remoteIp:       null,
        protocol:       'LLDP',
      });
    }

    // ── CDP ──
    const [cdpDevId, cdpDevPort, cdpPlatform, cdpAddr] = await Promise.all([
      walkCdpColumn(session, CDP_OID.cacheDeviceId),
      walkCdpColumn(session, CDP_OID.cacheDevicePort),
      walkCdpColumn(session, CDP_OID.cachePlatform),
      walkCdpColumn(session, CDP_OID.cacheAddress),
    ]);

    for (const key of Object.keys(cdpDevId)) {
      const ifIdx = parseInt(key.split('.')[0]);
      // Deduplicate: skip if same ifIndex already has LLDP entry with same device
      const devName = cdpDevId[key]?.toString() || '';
      const alreadyHas = neighbors.some(n => n.localIfIndex === ifIdx && n.remoteDevice === devName);
      if (alreadyHas) continue;

      neighbors.push({
        localIfIndex:   ifIdx,
        localPort:      null,
        remoteDevice:   devName,
        remotePort:     cdpDevPort[key]?.toString() || '',
        remotePlatform: cdpPlatform[key]?.toString() || '',
        remoteIp:       parseCdpAddress(cdpAddr[key]),
        protocol:       'CDP',
      });
    }
  } catch { /* silently return whatever we collected */ }

  session.close();
  return neighbors;
}

module.exports = { getSysInfo, getPorts, getMacTable, getNeighbors };
