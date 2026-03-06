const pool = require('../config/database');

// ─── Levenshtein distance ───
function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = a[j - 1] === b[i - 1] ? 0 : 1;
      matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost);
    }
  }
  return matrix[b.length][a.length];
}

function fuzzyMatch(a, b) {
  if (!a || !b) return false;
  const al = a.toLowerCase(), bl = b.toLowerCase();
  if (al === bl) return true;
  const lenRatio = Math.min(al.length, bl.length) / Math.max(al.length, bl.length);
  if (lenRatio >= 0.7 && (al.includes(bl) || bl.includes(al))) return true;
  const maxDist = Math.max(1, Math.floor(Math.min(al.length, bl.length) / 3));
  return levenshtein(al, bl) <= maxDist;
}

// ─── Find department ID from AD user data ───
async function findDeptFromADUser(adUser, overrideDeptId = null) {
  if (overrideDeptId) return overrideDeptId;

  if (adUser.department) {
    const dept = await pool.query(
      `SELECT id FROM departments WHERE name ILIKE $1 OR ad_ou ILIKE $1 LIMIT 1`,
      [adUser.department]
    );
    if (dept.rows.length > 0) return dept.rows[0].id;

    const ouMatch = await pool.query(
      `SELECT local_department_id FROM ad_groups_ous
       WHERE name ILIKE $1 AND local_department_id IS NOT NULL LIMIT 1`,
      [adUser.department]
    );
    if (ouMatch.rows.length > 0) return ouMatch.rows[0].local_department_id;
  }

  if (adUser.distinguished_name) {
    const ouParts = adUser.distinguished_name.split(',')
      .filter(p => p.trim().toUpperCase().startsWith('OU='))
      .map(p => p.trim().substring(3));

    for (const ouName of ouParts) {
      const ouDeptMatch = await pool.query(
        `SELECT local_department_id FROM ad_groups_ous
         WHERE (name ILIKE $1 OR display_name ILIKE $1)
         AND local_department_id IS NOT NULL LIMIT 1`,
        [ouName]
      );
      if (ouDeptMatch.rows.length > 0) return ouDeptMatch.rows[0].local_department_id;

      const deptMatch = await pool.query(
        `SELECT id FROM departments WHERE name ILIKE $1 OR ad_ou ILIKE $1 LIMIT 1`,
        [ouName]
      );
      if (deptMatch.rows.length > 0) return deptMatch.rows[0].id;
    }
  }

  if (adUser.member_of) {
    const groups = adUser.member_of.split(';').map(g => g.trim()).filter(Boolean);
    for (const groupDN of groups) {
      const dnMatch = await pool.query(
        `SELECT local_department_id FROM ad_groups_ous
         WHERE distinguished_name ILIKE $1 AND local_department_id IS NOT NULL LIMIT 1`,
        [groupDN]
      );
      if (dnMatch.rows.length > 0) return dnMatch.rows[0].local_department_id;

      const cnReg = groupDN.match(/^CN=([^,]+)/i);
      if (cnReg) {
        const groupNameMatch = await pool.query(
          `SELECT local_department_id FROM ad_groups_ous
           WHERE name ILIKE $1 AND local_department_id IS NOT NULL LIMIT 1`,
          [cnReg[1]]
        );
        if (groupNameMatch.rows.length > 0) return groupNameMatch.rows[0].local_department_id;
      }
    }
  }

  return null;
}

// ─── Find ZK fingerprint user matching AD user ───
async function findZKUser(adUser) {
  const displayName = (adUser.display_name || '').toLowerCase().trim();
  const sam = (adUser.sam_account_name || '').toLowerCase();
  if (!displayName && !sam) return null;

  const zkResult = await pool.query(
    "SELECT zk_user_id, zk_user_name FROM zk_employee_map WHERE employee_id IS NULL AND zk_user_name IS NOT NULL AND zk_user_name != ''"
  );

  let bestMatch = null;
  let bestScore = 0;

  for (const zk of zkResult.rows) {
    const zkName = (zk.zk_user_name || '').toLowerCase().trim();
    if (!zkName || zkName.length < 2) continue;

    if (zkName === displayName) return zk;

    const adParts = displayName.split(/[\s._,-]+/).filter(p => p.length > 1);
    const zkParts = zkName.split(/[\s._,-]+/).filter(p => p.length > 1);
    if (adParts.length > 0 && zkParts.length > 0) {
      const matched = adParts.filter(ap => zkParts.some(zp => fuzzyMatch(ap, zp)));
      const reverse = zkParts.filter(zp => adParts.some(ap => fuzzyMatch(ap, zp)));
      if (matched.length >= Math.min(2, adParts.length) && reverse.length >= Math.min(2, zkParts.length)) {
        const score = (matched.length / adParts.length) + (reverse.length / zkParts.length);
        if (score > bestScore) { bestScore = score; bestMatch = zk; }
      }
    }

    if (sam) {
      const samParts = sam.replace(/[._-]/g, ' ').split(/\s+/).filter(p => p.length > 1);
      const zkParts2 = zkName.split(/[\s._,-]+/).filter(p => p.length > 1);
      if (samParts.length > 0 && zkParts2.length > 0) {
        const matched = samParts.filter(sp => zkParts2.some(zp => fuzzyMatch(sp, zp)));
        const reverse = zkParts2.filter(zp => samParts.some(sp => fuzzyMatch(sp, zp)));
        if (matched.length >= Math.min(2, samParts.length) && reverse.length >= Math.min(2, zkParts2.length)) {
          const score = (matched.length / samParts.length) + (reverse.length / zkParts2.length);
          if (score > bestScore) { bestScore = score; bestMatch = zk; }
        }
      }
    }
  }
  return bestScore >= 1.0 ? bestMatch : null;
}

// ─── Find cPanel email matching AD user ───
async function findCPanelEmail(adUser) {
  const sam = (adUser.sam_account_name || '').toLowerCase();
  const displayName = (adUser.display_name || '').toLowerCase().trim();
  if (!sam && !displayName) return null;

  const emailResult = await pool.query(
    "SELECT id, email_address FROM email_accounts WHERE employee_id IS NULL AND source = 'cpanel'"
  );

  let bestMatch = null;
  let bestScore = 0;

  const samParts = sam.replace(/[._-]/g, ' ').split(/\s+/).filter(p => p.length > 1);
  const nameParts = displayName.split(/\s+/).filter(p => p.length > 1);

  for (const ea of emailResult.rows) {
    const emailUser = ea.email_address.split('@')[0].toLowerCase();
    const emailParts = emailUser.replace(/[._-]/g, ' ').split(/\s+/).filter(p => p.length > 1);
    if (emailParts.length === 0) continue;

    if (samParts.length > 0) {
      const matched = samParts.filter(sp => emailParts.some(ep => fuzzyMatch(sp, ep)));
      const reverse = emailParts.filter(ep => samParts.some(sp => fuzzyMatch(sp, ep)));
      if (matched.length === samParts.length && reverse.length === emailParts.length) {
        const score = 95;
        if (score > bestScore) { bestScore = score; bestMatch = ea; }
      }
    }

    if (nameParts.length > 0 && bestScore < 90) {
      const matched = nameParts.filter(np => emailParts.some(ep => fuzzyMatch(np, ep)));
      const reverse = emailParts.filter(ep => nameParts.some(np => fuzzyMatch(np, ep)));
      if (matched.length >= Math.min(2, nameParts.length) && reverse.length >= Math.min(2, emailParts.length)) {
        const score = 80 + (matched.length / nameParts.length) * 10;
        if (score > bestScore) { bestScore = score; bestMatch = ea; }
      }
    }
  }
  return bestScore >= 80 ? bestMatch : null;
}

// ─── Find existing employee that matches AD user ───
async function findExistingEmployee(adUser, autoEmail, autoZkId) {
  const sam = adUser.sam_account_name || '';
  const displayName = (adUser.display_name || '').trim();

  const checks = [
    adUser.ad_guid ? pool.query('SELECT id, full_name, employee_code, email FROM employees WHERE ad_guid = $1 LIMIT 1', [adUser.ad_guid]) : Promise.resolve({ rows: [] }),
    autoEmail      ? pool.query('SELECT id, full_name, employee_code, email FROM employees WHERE email = $1 LIMIT 1', [autoEmail]) : Promise.resolve({ rows: [] }),
    sam            ? pool.query('SELECT id, full_name, employee_code, email FROM employees WHERE employee_code = $1 LIMIT 1', [sam]) : Promise.resolve({ rows: [] }),
    autoZkId       ? pool.query('SELECT id, full_name, employee_code, email FROM employees WHERE employee_code = $1 LIMIT 1', [String(autoZkId)]) : Promise.resolve({ rows: [] }),
  ];
  const [byGuid, byEmail, byCode, byZk] = await Promise.all(checks);
  const found = byGuid.rows[0] || byEmail.rows[0] || byCode.rows[0] || byZk.rows[0];
  if (found) return found;

  if (sam) {
    const emailUsername = sam.replace(/[._-]/g, '.');
    const byLinkedEmail = await pool.query(
      `SELECT e.id, e.full_name, e.employee_code, e.email 
       FROM email_accounts ea JOIN employees e ON ea.employee_id = e.id 
       WHERE ea.email_address ILIKE $1 LIMIT 1`,
      [`${emailUsername}@%`]
    );
    if (byLinkedEmail.rows[0]) return byLinkedEmail.rows[0];
    const samNoDots = sam.replace(/[._-]/g, '%');
    const byFuzzyEmail = await pool.query(
      `SELECT e.id, e.full_name, e.employee_code, e.email 
       FROM email_accounts ea JOIN employees e ON ea.employee_id = e.id 
       WHERE ea.email_address ILIKE $1 LIMIT 1`,
      [`${samNoDots}@%`]
    );
    if (byFuzzyEmail.rows[0]) return byFuzzyEmail.rows[0];
  }

  if (displayName && displayName.length > 2) {
    const allEmps = await pool.query('SELECT id, full_name, employee_code, email FROM employees WHERE full_name IS NOT NULL AND full_name != \'\'');
    const nameParts = displayName.toLowerCase().split(/\s+/).filter(p => p.length > 1);
    if (nameParts.length >= 2) {
      for (const emp of allEmps.rows) {
        const empParts = (emp.full_name || '').toLowerCase().split(/\s+/).filter(p => p.length > 1);
        if (empParts.length < 2) continue;
        const matched = nameParts.filter(np => empParts.some(ep => fuzzyMatch(np, ep)));
        const reverse = empParts.filter(ep => nameParts.some(np => fuzzyMatch(np, ep)));
        if (matched.length >= Math.min(2, nameParts.length) && reverse.length >= Math.min(2, empParts.length)) {
          return emp;
        }
      }
    }
  }

  return null;
}

module.exports = { findDeptFromADUser, levenshtein, fuzzyMatch, findZKUser, findCPanelEmail, findExistingEmployee };
