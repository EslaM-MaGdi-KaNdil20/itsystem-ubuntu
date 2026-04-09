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

// ─── VLAN Discovery ─────────────────────────────────────────────────────────
const VLAN_OID = {
  // Cisco VTP MIB
  vtpVlanState:   '1.3.6.1.4.1.9.9.46.1.3.1.1.2',   // vtpVlanState (1=operational)
  vtpVlanName:    '1.3.6.1.4.1.9.9.46.1.3.1.1.4',   // vtpVlanName
  vtpVlanType:    '1.3.6.1.4.1.9.9.46.1.3.1.1.3',   // vtpVlanType (1=ethernet)
  // Q-BRIDGE-MIB (generic / NX-OS)
  dot1qVlanStaticName:       '1.3.6.1.2.1.17.7.1.4.3.1.1',  // VLAN name
  dot1qVlanStaticEgressPorts:'1.3.6.1.2.1.17.7.1.4.3.1.2',  // egress port bitmap
  dot1qVlanCurrentEgressPorts:'1.3.6.1.2.1.17.7.1.4.2.1.4', // current egress (active)
  dot1qVlanCurrentUntaggedPorts:'1.3.6.1.2.1.17.7.1.4.2.1.5',
  // Port VLAN membership
  dot1qPvid:     '1.3.6.1.2.1.17.7.1.4.5.1.1',      // access VLAN per port (bridge port → PVID)
  // Cisco VLAN Membership MIB
  vmVlan:        '1.3.6.1.4.1.9.9.68.1.2.2.1.2',    // vmMembershipTable — ifIndex → VLAN
  // Trunk info
  vlanTrunkPortDynamicStatus: '1.3.6.1.4.1.9.9.46.1.6.1.1.14', // 1=trunking, 2=notTrunking
  vlanTrunkPortNativeVlan:    '1.3.6.1.4.1.9.9.46.1.6.1.1.5',  // native VLAN on trunk
};

/**
 * Parse a port bitmap (OCTET STRING) to a list of port numbers
 * Each bit represents a port, MSB first
 */
function parsePortBitmap(buf) {
  if (!buf || !Buffer.isBuffer(buf)) return [];
  const ports = [];
  for (let byteIdx = 0; byteIdx < buf.length; byteIdx++) {
    for (let bit = 7; bit >= 0; bit--) {
      if (buf[byteIdx] & (1 << bit)) {
        ports.push(byteIdx * 8 + (7 - bit) + 1);
      }
    }
  }
  return ports;
}

/**
 * Get all VLANs for a switch — returns:
 * { vlans: [{ id, name, type, portCount, ports:[ifIndex...] }], portVlanMap: { ifIndex: { pvid, mode } } }
 */
async function getVlans(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  const vlans = [];
  const portVlanMap = {};

  try {
    // ── 1. Try Cisco VTP for VLAN list ──
    const [vtpState, vtpName, vtpType] = await Promise.all([
      walkColumn(session, VLAN_OID.vtpVlanState),
      walkColumn(session, VLAN_OID.vtpVlanName),
      walkColumn(session, VLAN_OID.vtpVlanType),
    ]);

    const hasVtp = Object.keys(vtpState).length > 0;

    if (hasVtp) {
      for (const vid of Object.keys(vtpState).map(Number)) {
        if (SKIP_VLANS.has(vid)) continue;
        vlans.push({
          id:       vid,
          name:     vtpName[vid]?.toString() || `VLAN${vid}`,
          type:     vtpType[vid] === 1 ? 'ethernet' : 'other',
          active:   vtpState[vid] === 1,
          ports:    [],
          portCount: 0,
        });
      }
    }

    // ── 2. Try Q-BRIDGE for VLAN names + port bitmaps ──
    if (!hasVtp) {
      const [qNames, qEgress] = await Promise.all([
        walkColumn(session, VLAN_OID.dot1qVlanStaticName),
        walkColumn(session, VLAN_OID.dot1qVlanStaticEgressPorts),
      ]);
      for (const vid of Object.keys(qNames).map(Number)) {
        const portBits = qEgress[vid] ? parsePortBitmap(qEgress[vid]) : [];
        vlans.push({
          id:       vid,
          name:     qNames[vid]?.toString() || `VLAN${vid}`,
          type:     'ethernet',
          active:   true,
          ports:    portBits, // bridge port numbers
          portCount: portBits.length,
        });
      }
    }

    // ── 3. Get port VLAN assignments ──
    // Try Cisco vmMembershipTable (access ports: ifIndex → VLAN)
    const vmVlans = await walkColumn(session, VLAN_OID.vmVlan);
    const hasVm = Object.keys(vmVlans).length > 0;

    // Try Cisco trunk status
    const [trunkStatus, trunkNative] = await Promise.all([
      walkColumn(session, VLAN_OID.vlanTrunkPortDynamicStatus),
      walkColumn(session, VLAN_OID.vlanTrunkPortNativeVlan),
    ]);

    // Build port → VLAN map
    // ifIndex list from vmMembershipTable or trunk table
    const allIfIndexes = new Set([
      ...Object.keys(vmVlans).map(Number),
      ...Object.keys(trunkStatus).map(Number),
    ]);

    for (const ifIdx of allIfIndexes) {
      const isTrunk = trunkStatus[ifIdx] === 1;
      const pvid = isTrunk ? (trunkNative[ifIdx] || 1) : (vmVlans[ifIdx] || 1);
      portVlanMap[ifIdx] = {
        pvid:  Number(pvid),
        mode:  isTrunk ? 'trunk' : 'access',
      };
    }

    // If no Cisco MIBs, try Q-BRIDGE PVID
    if (!hasVm && Object.keys(trunkStatus).length === 0) {
      const bridgePvid = await walkColumn(session, VLAN_OID.dot1qPvid);
      const bridgeToIf = await walkBridgePort(session, MAC_OID.dot1dBasePortIfIdx);
      for (const [bp, pvid] of Object.entries(bridgePvid)) {
        const ifIdx = bridgeToIf[bp] || Number(bp);
        portVlanMap[ifIdx] = { pvid: Number(pvid), mode: 'access' };
      }
    }

    // ── 4. Count ports per VLAN (from portVlanMap) ──
    if (hasVtp) {
      const vlanPortCount = {};
      for (const [ifIdx, info] of Object.entries(portVlanMap)) {
        if (info.mode === 'access') {
          vlanPortCount[info.pvid] = (vlanPortCount[info.pvid] || 0) + 1;
        }
      }
      for (const v of vlans) {
        v.portCount = vlanPortCount[v.id] || 0;
      }
    }

  } catch { /* return what we have */ }

  session.close();
  return { vlans: vlans.filter(v => v.active), portVlanMap };
}

module.exports = { getSysInfo, getPorts, getMacTable, getNeighbors, getVlans };

// ─── PoE Monitoring (POWER-ETHERNET-MIB) ────────────────────────────────────
const POE_OID = {
  // pethPsePortTable (indexed: groupIndex.portIndex)
  pethPsePortAdminEnable:     '1.3.6.1.2.1.105.1.1.1.3',  // 1=true, 2=false
  pethPsePortDetectionStatus: '1.3.6.1.2.1.105.1.1.1.6',  // 1=disabled 2=searching 3=deliveringPower 4=fault 5=test 6=otherFault
  pethPsePortPowerClassifications: '1.3.6.1.2.1.105.1.1.1.10', // 1..5 (class)
  // pethMainPseTable (per group/module)
  pethMainPsePower:           '1.3.6.1.2.1.105.1.3.1.1.2',  // nominal power (watts)
  pethMainPseOperStatus:      '1.3.6.1.2.1.105.1.3.1.1.3',  // 1=on, 2=off, 3=faulty
  pethMainPseConsumptionPower:'1.3.6.1.2.1.105.1.3.1.1.4',  // current consumption (watts)
  // Cisco specific (more accurate per-port milliwatts)
  cpeExtPsePortPwrConsumption:'1.3.6.1.4.1.9.9.402.1.2.1.7', // milliwatts per port
  cpeExtPsePortMaxPwrDrawn:   '1.3.6.1.4.1.9.9.402.1.2.1.9', // max milliwatts drawn
};

const POE_DETECTION = { 1:'disabled', 2:'searching', 3:'delivering', 4:'fault', 5:'test', 6:'otherFault' };

/**
 * Walk a 2-level indexed OID (group.port) -> Map { "group.port": value }
 */
function walkTwoLevel(session, baseOid) {
  return new Promise((resolve) => {
    const result = {};
    session.subtree(baseOid, 20, (varbinds) => {
      for (const vb of varbinds) {
        if (snmp.isVarbindError(vb)) continue;
        const suffix = vb.oid.substring(baseOid.length + 1);
        result[suffix] = vb.value;
      }
    }, () => resolve(result));
  });
}

/**
 * Get PoE status for a switch
 * Returns: { supported, modules:[{id, nominal, used, status}], ports:[{ifIndex, ifName, enabled, status, classW, powerMw, maxPowerMw}] }
 */
async function getPoeStatus(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  try {
    const [adminEnable, detStatus, powerClass, mainPower, mainStatus, mainConsumption, ciscoPower, ciscoMax] = await Promise.all([
      walkTwoLevel(session, POE_OID.pethPsePortAdminEnable),
      walkTwoLevel(session, POE_OID.pethPsePortDetectionStatus),
      walkTwoLevel(session, POE_OID.pethPsePortPowerClassifications),
      walkColumn(session, POE_OID.pethMainPsePower),
      walkColumn(session, POE_OID.pethMainPseOperStatus),
      walkColumn(session, POE_OID.pethMainPseConsumptionPower),
      walkTwoLevel(session, POE_OID.cpeExtPsePortPwrConsumption),
      walkTwoLevel(session, POE_OID.cpeExtPsePortMaxPwrDrawn),
    ]);
    session.close();

    const supported = Object.keys(adminEnable).length > 0 || Object.keys(mainPower).length > 0;
    if (!supported) return { supported: false, modules: [], ports: [] };

    // Modules (PSE power supplies)
    const modules = Object.keys(mainPower).map(Number).map(id => ({
      id,
      nominalWatts: Number(mainPower[id]) || 0,
      usedWatts:    Number(mainConsumption[id]) || 0,
      status:       mainStatus[id] === 1 ? 'on' : mainStatus[id] === 2 ? 'off' : 'faulty',
    }));

    // Ports
    const ports = [];
    for (const key of Object.keys(adminEnable)) {
      const parts = key.split('.');
      const portIdx = parseInt(parts[parts.length - 1]) || parseInt(parts[0]);
      const enabled = adminEnable[key] === 1;
      const det = Number(detStatus[key]) || 1;
      const cls = Number(powerClass[key]) || 0;
      const pw = Number(ciscoPower[key]) || 0;  // milliwatts
      const mx = Number(ciscoMax[key]) || 0;

      ports.push({
        ifIndex:     portIdx,
        enabled,
        status:      POE_DETECTION[det] || 'unknown',
        classNum:    cls,
        powerMw:     pw,
        maxPowerMw:  mx,
      });
    }

    return { supported: true, modules, ports };
  } catch {
    try { session.close(); } catch {}
    return { supported: false, modules: [], ports: [] };
  }
}

// ─── Switch Health (CPU / Memory / Temperature) ─────────────────────────────
const HEALTH_OID = {
  // CISCO-PROCESS-MIB
  cpmCPUTotal5minRev:    '1.3.6.1.4.1.9.9.109.1.1.1.1.8',  // CPU % (5 min avg)
  cpmCPUTotal1minRev:    '1.3.6.1.4.1.9.9.109.1.1.1.1.7',  // CPU % (1 min avg)
  // CISCO-MEMORY-POOL-MIB
  ciscoMemoryPoolName:   '1.3.6.1.4.1.9.9.48.1.1.1.2',
  ciscoMemoryPoolUsed:   '1.3.6.1.4.1.9.9.48.1.1.1.5',
  ciscoMemoryPoolFree:   '1.3.6.1.4.1.9.9.48.1.1.1.6',
  // CISCO-ENVMON-MIB
  ciscoEnvMonTempDescr:  '1.3.6.1.4.1.9.9.13.1.3.1.2',
  ciscoEnvMonTempValue:  '1.3.6.1.4.1.9.9.13.1.3.1.3',
  ciscoEnvMonTempThresh: '1.3.6.1.4.1.9.9.13.1.3.1.4',
  ciscoEnvMonTempState:  '1.3.6.1.4.1.9.9.13.1.3.1.6',  // 1=normal 2=warning 3=critical 4=shutdown 5=notPresent 6=notFunctioning
  // Fan status
  ciscoEnvMonFanDescr:   '1.3.6.1.4.1.9.9.13.1.4.1.2',
  ciscoEnvMonFanState:   '1.3.6.1.4.1.9.9.13.1.4.1.3',
  // Power supply
  ciscoEnvMonSupplyDescr:'1.3.6.1.4.1.9.9.13.1.5.1.2',
  ciscoEnvMonSupplyState:'1.3.6.1.4.1.9.9.13.1.5.1.3',
};

const ENV_STATE = { 1:'normal', 2:'warning', 3:'critical', 4:'shutdown', 5:'notPresent', 6:'notFunctioning' };

/**
 * Get switch health metrics
 * Returns: { cpu:{oneMin,fiveMin}, memory:[{name,used,free,pct}], temperature:[{descr,value,threshold,state}], fans:[{descr,state}], power:[{descr,state}] }
 */
async function getHealth(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  try {
    const [cpu5, cpu1, memName, memUsed, memFree, tempDescr, tempVal, tempThresh, tempState, fanDescr, fanState, supDescr, supState] = await Promise.all([
      walkColumn(session, HEALTH_OID.cpmCPUTotal5minRev),
      walkColumn(session, HEALTH_OID.cpmCPUTotal1minRev),
      walkColumn(session, HEALTH_OID.ciscoMemoryPoolName),
      walkColumn(session, HEALTH_OID.ciscoMemoryPoolUsed),
      walkColumn(session, HEALTH_OID.ciscoMemoryPoolFree),
      walkColumn(session, HEALTH_OID.ciscoEnvMonTempDescr),
      walkColumn(session, HEALTH_OID.ciscoEnvMonTempValue),
      walkColumn(session, HEALTH_OID.ciscoEnvMonTempThresh),
      walkColumn(session, HEALTH_OID.ciscoEnvMonTempState),
      walkColumn(session, HEALTH_OID.ciscoEnvMonFanDescr),
      walkColumn(session, HEALTH_OID.ciscoEnvMonFanState),
      walkColumn(session, HEALTH_OID.ciscoEnvMonSupplyDescr),
      walkColumn(session, HEALTH_OID.ciscoEnvMonSupplyState),
    ]);
    session.close();

    // CPU (first entry)
    const cpuIdx = Object.keys(cpu5)[0];
    const cpu = {
      oneMin:  Number(cpu1[cpuIdx]) || 0,
      fiveMin: Number(cpu5[cpuIdx]) || 0,
    };

    // Memory pools
    const memory = Object.keys(memName).map(Number).map(id => {
      const used = Number(memUsed[id]) || 0;
      const free = Number(memFree[id]) || 0;
      const total = used + free;
      return { name: memName[id]?.toString() || `Pool${id}`, used, free, total, pct: total > 0 ? Math.round(used / total * 100) : 0 };
    });

    // Temperature
    const temperature = Object.keys(tempDescr).map(Number).map(id => ({
      descr:     tempDescr[id]?.toString() || `Sensor${id}`,
      value:     Number(tempVal[id]) || 0,
      threshold: Number(tempThresh[id]) || 0,
      state:     ENV_STATE[tempState[id]] || 'unknown',
    }));

    // Fans
    const fans = Object.keys(fanDescr).map(Number).map(id => ({
      descr: fanDescr[id]?.toString() || `Fan${id}`,
      state: ENV_STATE[fanState[id]] || 'unknown',
    }));

    // Power supplies
    const power = Object.keys(supDescr).map(Number).map(id => ({
      descr: supDescr[id]?.toString() || `PSU${id}`,
      state: ENV_STATE[supState[id]] || 'unknown',
    }));

    return { cpu, memory, temperature, fans, power };
  } catch {
    try { session.close(); } catch {}
    return { cpu: { oneMin: 0, fiveMin: 0 }, memory: [], temperature: [], fans: [], power: [] };
  }
}

// ─── STP (Spanning Tree Protocol) Monitoring ────────────────────────────────
const STP_OID = {
  // BRIDGE-MIB dot1dStp group
  dot1dStpProtocolSpecification: '1.3.6.1.2.1.17.2.1.0',   // 1=unknown 2=decLb100 3=ieee8021d
  dot1dStpPriority:              '1.3.6.1.2.1.17.2.2.0',   // bridge priority (0..65535)
  dot1dStpDesignatedRoot:        '1.3.6.1.2.1.17.2.5.0',   // root bridge ID (8 bytes)
  dot1dStpRootCost:              '1.3.6.1.2.1.17.2.6.0',   // cost to root
  dot1dStpRootPort:              '1.3.6.1.2.1.17.2.7.0',   // root port bridge-port number
  dot1dStpTopChanges:            '1.3.6.1.2.1.17.2.9.0',   // topology change counter
  dot1dStpTimeSinceTopologyChange:'1.3.6.1.2.1.17.2.3.0',  // hundredths of sec since last change
  // Per-port STP state
  dot1dStpPortState:             '1.3.6.1.2.1.17.2.15.1.3',  // 1=disabled 2=blocking 3=listening 4=learning 5=forwarding 6=broken
  dot1dStpPortDesignatedRoot:    '1.3.6.1.2.1.17.2.15.1.6',  // designated root for this port
  dot1dStpPortDesignatedCost:    '1.3.6.1.2.1.17.2.15.1.7',  // designated cost
  dot1dStpPortDesignatedBridge:  '1.3.6.1.2.1.17.2.15.1.8',  // designated bridge
  dot1dStpPortDesignatedPort:    '1.3.6.1.2.1.17.2.15.1.9',  // designated port
  dot1dStpPortPriority:          '1.3.6.1.2.1.17.2.15.1.2',  // port priority
  dot1dStpPortPathCost:          '1.3.6.1.2.1.17.2.15.1.5',  // port path cost
  // Bridge-port → ifIndex mapping (reuse from MAC_OID)
  dot1dBasePortIfIdx:            '1.3.6.1.2.1.17.1.4.1.2',
};

const STP_PORT_STATE = { 1:'disabled', 2:'blocking', 3:'listening', 4:'learning', 5:'forwarding', 6:'broken' };
const STP_PROTOCOL = { 1:'unknown', 2:'decLb100', 3:'ieee8021d' };

/**
 * Parse a Bridge ID (8 bytes): priority (2 bytes) + MAC (6 bytes)
 */
function parseBridgeId(val) {
  if (!val) return { priority: 0, mac: '00:00:00:00:00:00', raw: '' };
  let buf = Buffer.isBuffer(val) ? val : null;
  if (!buf && typeof val === 'string') {
    try { buf = Buffer.from(val, 'binary'); } catch { buf = null; }
  }
  if (!buf || buf.length < 8) return { priority: 0, mac: '00:00:00:00:00:00', raw: val?.toString?.() || '' };
  const priority = (buf[0] << 8) | buf[1];
  const mac = Array.from(buf.slice(2, 8)).map(b => b.toString(16).padStart(2, '0')).join(':');
  return { priority, mac, raw: buf.toString('hex') };
}

/**
 * Get STP (Spanning Tree) status for a switch
 * Returns: { protocol, priority, designatedRoot, rootCost, rootPort, topChanges, timeSinceChange, isRoot, ports }
 */
async function getStpStatus(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  try {
    // Scalar values
    const scalarOids = [
      STP_OID.dot1dStpProtocolSpecification,
      STP_OID.dot1dStpPriority,
      STP_OID.dot1dStpDesignatedRoot,
      STP_OID.dot1dStpRootCost,
      STP_OID.dot1dStpRootPort,
      STP_OID.dot1dStpTopChanges,
      STP_OID.dot1dStpTimeSinceTopologyChange,
    ];

    const scalars = await new Promise((resolve, reject) => {
      session.get(scalarOids, (err, varbinds) => {
        if (err) return reject(err);
        resolve(varbinds);
      });
    });

    const protocol = STP_PROTOCOL[Number(scalars[0]?.value)] || 'ieee8021d';
    const priority = Number(scalars[1]?.value) || 32768;
    const designatedRoot = parseBridgeId(scalars[2]?.value);
    const rootCost = Number(scalars[3]?.value) || 0;
    const rootPort = Number(scalars[4]?.value) || 0;
    const topChanges = Number(scalars[5]?.value) || 0;
    const timeSinceChange = Math.floor(Number(scalars[6]?.value || 0) / 100); // convert from centiseconds

    // Per-port STP data
    const [portState, portDesRoot, portDesCost, portDesBridge, portDesPort, portPriority, portPathCost, portIfIdx] = await Promise.all([
      walkColumn(session, STP_OID.dot1dStpPortState),
      walkColumn(session, STP_OID.dot1dStpPortDesignatedRoot),
      walkColumn(session, STP_OID.dot1dStpPortDesignatedCost),
      walkColumn(session, STP_OID.dot1dStpPortDesignatedBridge),
      walkColumn(session, STP_OID.dot1dStpPortDesignatedPort),
      walkColumn(session, STP_OID.dot1dStpPortPriority),
      walkColumn(session, STP_OID.dot1dStpPortPathCost),
      walkBridgePort(session, STP_OID.dot1dBasePortIfIdx),
    ]);

    session.close();

    // Determine role heuristic: if rootCost=0 → this switch IS root
    const isRoot = rootCost === 0;

    const ports = Object.keys(portState).map(Number).map(bp => {
      const state = STP_PORT_STATE[portState[bp]] || 'unknown';
      const desBridge = parseBridgeId(portDesBridge[bp]);
      // Role heuristic
      let role = 'unknown';
      if (state === 'disabled') role = 'disabled';
      else if (isRoot && state === 'forwarding') role = 'designated';
      else if (bp === rootPort) role = 'root';
      else if (state === 'forwarding') role = 'designated';
      else if (state === 'blocking') role = 'alternate';
      else role = state; // listening/learning = transitioning

      return {
        bridgePort: bp,
        ifIndex: portIfIdx[bp] || 0,
        state,
        role,
        priority: Number(portPriority[bp]) || 128,
        pathCost: Number(portPathCost[bp]) || 0,
        designatedCost: Number(portDesCost[bp]) || 0,
        designatedBridge: desBridge.mac,
        designatedPort: Number(portDesPort[bp]) || 0,
      };
    });

    return {
      protocol,
      priority,
      designatedRoot: designatedRoot.mac,
      rootPriority: designatedRoot.priority,
      rootCost,
      rootPort,
      topChanges,
      timeSinceChange,
      isRoot,
      ports,
    };
  } catch {
    try { session.close(); } catch {}
    return { protocol: 'unknown', priority: 32768, designatedRoot: '', rootPriority: 0, rootCost: 0, rootPort: 0, topChanges: 0, timeSinceChange: 0, isRoot: false, ports: [] };
  }
}

// ─── Port Security Monitoring (CISCO-PORT-SECURITY-MIB) ─────────────────────
const PORT_SEC_OID = {
  // cpsIfConfigTable (indexed by ifIndex)
  cpsIfPortSecurityEnable:  '1.3.6.1.4.1.9.9.315.1.2.1.1.1',  // 1=enabled, 2=disabled
  cpsIfPortSecurityStatus:  '1.3.6.1.4.1.9.9.315.1.2.1.1.2',  // 1=secureup, 2=securedown, 3=shutdown
  cpsIfMaxSecureMacAddr:    '1.3.6.1.4.1.9.9.315.1.2.1.1.3',  // max allowed MACs
  cpsIfCurrentSecureMacAddrCount: '1.3.6.1.4.1.9.9.315.1.2.1.1.4', // current MAC count
  cpsIfViolationAction:     '1.3.6.1.4.1.9.9.315.1.2.1.1.8',  // 1=shutdown, 2=dropNotify, 3=drop
  cpsIfViolationCount:      '1.3.6.1.4.1.9.9.315.1.2.1.1.9',  // violation counter
  cpsIfSecureLastMacAddress:'1.3.6.1.4.1.9.9.315.1.2.1.1.10', // last MAC that caused violation (6 bytes)
};

const SEC_STATUS = { 1: 'secureup', 2: 'securedown', 3: 'shutdown' };
const SEC_ACTION = { 1: 'shutdown', 2: 'dropNotify', 3: 'drop' };

/**
 * Get port security status for a switch
 * Returns: { supported, ports: [{ ifIndex, enabled, status, maxMacs, currentMacs, violationAction, violationCount, lastViolationMac }] }
 */
async function getPortSecurity(ip, community, port = 161) {
  const session = createSession(ip, community, port);
  try {
    const [secEnable, secStatus, maxMac, curMac, violAction, violCount, lastMac] = await Promise.all([
      walkColumn(session, PORT_SEC_OID.cpsIfPortSecurityEnable),
      walkColumn(session, PORT_SEC_OID.cpsIfPortSecurityStatus),
      walkColumn(session, PORT_SEC_OID.cpsIfMaxSecureMacAddr),
      walkColumn(session, PORT_SEC_OID.cpsIfCurrentSecureMacAddrCount),
      walkColumn(session, PORT_SEC_OID.cpsIfViolationAction),
      walkColumn(session, PORT_SEC_OID.cpsIfViolationCount),
      walkColumn(session, PORT_SEC_OID.cpsIfSecureLastMacAddress),
    ]);
    session.close();

    const supported = Object.keys(secEnable).length > 0;
    if (!supported) return { supported: false, ports: [] };

    const ports = Object.keys(secEnable).map(Number).map(ifIdx => {
      const enabled = secEnable[ifIdx] === 1;
      const lastMacBuf = lastMac[ifIdx];
      let lastMacStr = '';
      if (lastMacBuf && Buffer.isBuffer(lastMacBuf) && lastMacBuf.length >= 6) {
        lastMacStr = Array.from(lastMacBuf.slice(0, 6)).map(b => b.toString(16).padStart(2, '0')).join(':');
      }

      return {
        ifIndex: ifIdx,
        enabled,
        status: SEC_STATUS[secStatus[ifIdx]] || 'unknown',
        maxMacs: Number(maxMac[ifIdx]) || 0,
        currentMacs: Number(curMac[ifIdx]) || 0,
        violationAction: SEC_ACTION[violAction[ifIdx]] || 'unknown',
        violationCount: Number(violCount[ifIdx]) || 0,
        lastViolationMac: lastMacStr,
      };
    });

    return { supported: true, ports };
  } catch {
    try { session.close(); } catch {}
    return { supported: false, ports: [] };
  }
}

module.exports = { getSysInfo, getPorts, getMacTable, getNeighbors, getVlans, getPoeStatus, getHealth, getStpStatus, getPortSecurity };
