// ───── Generate PowerShell Collector Script ─────
const sanitizeUrl = (url) => {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
};

const sanitizeToken = (token) => {
  return token.replace(/[^a-zA-Z0-9._\-]/g, '');
};

const getCollectorScript = async (req, res) => {
  try {
    const rawUrl = req.query.server || `${req.protocol}://${req.get('host')}`;
    const serverUrl = sanitizeUrl(rawUrl);
    if (!serverUrl) return res.status(400).json({ error: 'Invalid server URL' });
    const rawToken = req.headers.authorization?.replace('Bearer ', '') || 'YOUR_TOKEN_HERE';
    const token = sanitizeToken(rawToken);

    const script = `# IT System Agent - Collects THIS computer's specs and sends to server
# Install: Create scheduled task to run at startup
# Run: powershell -ExecutionPolicy Bypass -File C:\\IT-Agent\\agent.ps1

$ServerUrl = "${serverUrl}"
$Token = "${token}"

# Ignore SSL
try {
    Add-Type @"
using System.Net;
using System.Security.Cryptography.X509Certificates;
public class TrustAllCertsPolicy : ICertificatePolicy {
    public bool CheckValidationResult(ServicePoint srvPoint, X509Certificate certificate, WebRequest request, int certificateProblem) { return true; }
}
"@
    [System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAllCertsPolicy
} catch {}
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# Collect local specs
$ComputerName = $env:COMPUTERNAME
$CS = Get-WmiObject Win32_ComputerSystem
$CPU = Get-WmiObject Win32_Processor | Select -First 1
$BIOS = Get-WmiObject Win32_BIOS
$Net = Get-WmiObject Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True" | Select -First 1

# Get ALL disks (not just C:)
$AllDisks = Get-WmiObject Win32_LogicalDisk -Filter "DriveType=3"
$DisksArray = @()
$TotalSize = 0
$TotalFree = 0
foreach ($d in $AllDisks) {
    $size = [math]::Round($d.Size / 1GB, 2)
    $free = [math]::Round($d.FreeSpace / 1GB, 2)
    $TotalSize += $size
    $TotalFree += $free
    $DisksArray += @{ drive = $d.DeviceID; size_gb = $size; free_gb = $free; label = $d.VolumeName }
}

$ipAddr = $null
if ($Net.IPAddress) { $ipAddr = ($Net.IPAddress | Where-Object { $_ -match '^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$' } | Select -First 1) }

$Spec = @{
    name = $ComputerName
    processor = $CPU.Name
    ram_gb = [math]::Round($CS.TotalPhysicalMemory / 1GB, 2)
    disk_size_gb = $TotalSize
    disk_free_gb = $TotalFree
    disks = $DisksArray
    manufacturer = $CS.Manufacturer
    model = $CS.Model
    serial_number = $BIOS.SerialNumber
    ip_address = $ipAddr
    mac_address = $Net.MACAddress
}

$Body = @{ computers = @($Spec) } | ConvertTo-Json -Depth 5
$Headers = @{ "Authorization" = "Bearer $Token"; "Content-Type" = "application/json" }

try {
    Invoke-RestMethod -Uri "$ServerUrl/api/ad/computers/import-specs" -Method POST -Headers $Headers -Body $Body -TimeoutSec 30 | Out-Null
} catch {
    # Silent fail for scheduled task
}
`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="IT-Agent.ps1"');
    res.send(script);
  } catch (error) {
    logger.error('Error generating script:', error);
    res.status(500).json({ error: 'Error generating script' });
  }
};

// ───── Generate GPO Deployment Script ─────
const getGPOScript = async (req, res) => {
  try {
    const rawUrl = req.query.server || `${req.protocol}://${req.get('host')}`;
    const serverUrl = sanitizeUrl(rawUrl);
    if (!serverUrl) return res.status(400).json({ error: 'Invalid server URL' });
    const rawToken = req.headers.authorization?.replace('Bearer ', '') || 'YOUR_TOKEN_HERE';
    const token = sanitizeToken(rawToken);

    const script = `@echo off
REM IT System Agent Installer - Deploy via GPO
REM Copy this to: \\\\domain\\NETLOGON\\IT-Agent-Install.bat

set INSTALL_DIR=C:\\IT-Agent
set SERVER_URL=${serverUrl}
set TOKEN=${token}

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

REM Create the agent script
(
echo $ServerUrl = "%SERVER_URL%"
echo $Token = "%TOKEN%"
echo try { Add-Type @"
echo using System.Net;
echo using System.Security.Cryptography.X509Certificates;
echo public class TrustAllCertsPolicy : ICertificatePolicy {
echo     public bool CheckValidationResult^(ServicePoint srvPoint, X509Certificate certificate, WebRequest request, int certificateProblem^) { return true; }
echo }
echo "@
echo [System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAllCertsPolicy
echo } catch {}
echo [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
echo $CS = Get-WmiObject Win32_ComputerSystem
echo $CPU = Get-WmiObject Win32_Processor ^| Select -First 1
echo $BIOS = Get-WmiObject Win32_BIOS
echo $Disk = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"
echo $Net = Get-WmiObject Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True" ^| Select -First 1
echo $ipAddr = $null
echo if ^($Net.IPAddress^) { $ipAddr = ^($Net.IPAddress ^| Where-Object { $_ -match '^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$' } ^| Select -First 1^) }
echo $Spec = @{ name = $env:COMPUTERNAME; processor = $CPU.Name; ram_gb = [math]::Round^($CS.TotalPhysicalMemory / 1GB, 2^); disk_size_gb = [math]::Round^($Disk.Size / 1GB, 2^); disk_free_gb = [math]::Round^($Disk.FreeSpace / 1GB, 2^); manufacturer = $CS.Manufacturer; model = $CS.Model; serial_number = $BIOS.SerialNumber; ip_address = $ipAddr; mac_address = $Net.MACAddress }
echo $Body = @{ computers = @^($Spec^) } ^| ConvertTo-Json -Depth 5
echo try { Invoke-RestMethod -Uri "$ServerUrl/api/ad/computers/import-specs" -Method POST -Headers @{ "Authorization" = "Bearer $Token"; "Content-Type" = "application/json" } -Body $Body -TimeoutSec 30 ^| Out-Null } catch {}
) > "%INSTALL_DIR%\\agent.ps1"

REM Create scheduled task (runs at startup and every 6 hours)
schtasks /create /tn "IT-System-Agent" /tr "powershell -ExecutionPolicy Bypass -WindowStyle Hidden -File %INSTALL_DIR%\\agent.ps1" /sc onstart /ru SYSTEM /f
schtasks /create /tn "IT-System-Agent-Update" /tr "powershell -ExecutionPolicy Bypass -WindowStyle Hidden -File %INSTALL_DIR%\\agent.ps1" /sc daily /st 08:00 /ru SYSTEM /f

REM Run now
powershell -ExecutionPolicy Bypass -WindowStyle Hidden -File "%INSTALL_DIR%\\agent.ps1"

echo IT Agent installed successfully
`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="IT-Agent-Install.bat"');
    res.send(script);
  } catch (error) {
    res.status(500).json({ error: 'Error generating script' });
  }
};

module.exports = { getCollectorScript, getGPOScript };
