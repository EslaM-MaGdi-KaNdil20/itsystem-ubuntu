/**
 * SNMP Connectivity Test Script
 * Usage: node scripts/test-snmp-switches.js
 * Tests SNMP connectivity to all switches using sysDescr OID
 */

const snmp = require('net-snmp');

// ========= ضيف هنا IPs السويتشات =========
const SWITCHES = [
  { name: 'CoreSW-Master',     ip: '10.1.20.1'  },
  { name: 'Datacenter-ACCSW1', ip: '10.1.20.3'  },
  { name: 'Datacenter-ACCSW2', ip: '10.1.20.4'  },
  { name: 'Datacenter-ACCSW3', ip: '10.1.20.5'  },
  { name: 'MGMT-DISTSW',       ip: '10.1.20.6'  },
  { name: 'MGMT-ACCSW1',       ip: '10.1.20.7'  },
  { name: 'MGMT-ACCSW2',       ip: '10.1.20.8'  },
  { name: 'PROD-DISTSW',       ip: '10.1.20.9'  },
  { name: 'PROD-ACCSW1',       ip: '10.1.20.10' },
  { name: 'PROD-ACCSW2',       ip: '10.1.20.11' },
];
// ==========================================

const COMMUNITY = 'SOBEK-RO';
const SYSNAME_OID  = '1.3.6.1.2.1.1.5.0'; // sysName
const SYSDESCR_OID = '1.3.6.1.2.1.1.1.0'; // sysDescr

const GREEN  = '\x1b[32m';
const RED    = '\x1b[31m';
const YELLOW = '\x1b[33m';
const RESET  = '\x1b[0m';

if (SWITCHES.length === 0) {
  console.log(`${YELLOW}⚠ لم تُضف أي IPs بعد!${RESET}`);
  console.log('افتح الملف وأضف IPs السويتشات في مصفوفة SWITCHES');
  process.exit(0);
}

console.log(`\n${'='.repeat(60)}`);
console.log(' SNMP Connectivity Test — SOBEK Network');
console.log(`${'='.repeat(60)}\n`);

let passed = 0;
let failed = 0;
let done   = 0;

function testSwitch({ name, ip }) {
  const session = snmp.createSession(ip, COMMUNITY, {
    timeout: 3000,
    retries: 1,
    version: snmp.Version2c,
  });

  session.get([SYSNAME_OID, SYSDESCR_OID], (err, varbinds) => {
    done++;
    if (err) {
      console.log(`${RED}✗ ${name.padEnd(22)} (${ip}) — FAILED: ${err.message}${RESET}`);
      failed++;
    } else {
      const sysName   = varbinds[0]?.value?.toString() || '—';
      const sysDescr  = varbinds[1]?.value?.toString().split('\n')[0].trim() || '—';
      console.log(`${GREEN}✓ ${name.padEnd(22)} (${ip})${RESET}`);
      console.log(`  sysName : ${sysName}`);
      console.log(`  sysDescr: ${sysDescr.substring(0, 70)}`);
    }

    session.close();

    if (done === SWITCHES.length) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`النتيجة: ${GREEN}${passed + (done - failed)} ناجح${RESET} | ${failed > 0 ? RED : ''}${failed} فاشل${RESET}`);
      console.log(`${'='.repeat(60)}\n`);
    }
  });

  session.on('error', () => {});
}

SWITCHES.forEach(testSwitch);
