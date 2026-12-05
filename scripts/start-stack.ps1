[CmdletBinding()]
param(
    [switch]$CheckOnly,
    [ValidateRange(5, 600)][int]$TimeoutSeconds = 90,
    [string]$ComfyRoot = 'D:\ComfyUI-GGUF',
    [string]$ComfyPython = 'D:\ComfyUI-GGUF\runtime\venv\Scripts\python.exe',
    [string]$ComfyOutput = 'C:\Users\OB1JB\Desktop\SERVER_DUMPBOX\COMFIUI OUTPUT',
    [ValidatePattern('^[A-Za-z0-9_.-]+$')][string]$TunnelService = 'Cloudflared',
    [uri]$PublicUrl = 'https://xxx.jb3ai.com',
    [string]$LmCli = "$env:USERPROFILE\.lmstudio\bin\lms.exe",
    [string]$OllamaExe = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$logRoot = Join-Path $repoRoot '.runtime'
$ComfyOutput = [System.IO.Path]::GetFullPath($ComfyOutput).TrimEnd('\', '/')

function Test-Endpoint([string]$Url) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 2
        return $response.StatusCode -eq 200
    } catch { return $false }
}

function Test-ComfyOutput {
    try {
        $stats = Invoke-RestMethod -Uri 'http://127.0.0.1:8188/system_stats' -TimeoutSec 3
        $arguments = @($stats.system.argv)
        $outputIndex = [Array]::IndexOf($arguments, '--output-directory')
        if ($outputIndex -ge 0 -and $outputIndex + 1 -lt $arguments.Count) {
            $actualOutput = [System.IO.Path]::GetFullPath([string]$arguments[$outputIndex + 1]).TrimEnd('\', '/')
            if ([string]::Equals($actualOutput, $ComfyOutput, [StringComparison]::OrdinalIgnoreCase)) { return $true }
            Write-Warning "ComfyUI is using '$actualOutput', expected '$ComfyOutput'. Its process and jobs were left untouched. Restart the engine after its queue is empty."
        } else { Write-Warning 'Could not verify the running ComfyUI output-directory argument. Its process and jobs were left untouched.' }
    } catch { Write-Warning "Could not verify ComfyUI output folder: $($_.Exception.Message)" }
    return $false
}

function Test-AccessLogin {
    $response = $null
    try {
        $request = [System.Net.HttpWebRequest]::Create($PublicUrl)
        $request.AllowAutoRedirect = $false
        $request.Timeout = 8000
        $response = $request.GetResponse()
        $location = $response.Headers['Location']
        if ([int]$response.StatusCode -ne 302 -or -not $location) { return $false }
        $login = [uri]$location
        return $login.Scheme -eq 'https' -and $login.Host.EndsWith('.cloudflareaccess.com', [StringComparison]::OrdinalIgnoreCase) -and
            $login.AbsolutePath.EndsWith('/' + $PublicUrl.Host, [StringComparison]::OrdinalIgnoreCase)
    } catch { return $false }
    finally { if ($response) { $response.Close() } }
}

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
$nodePath = if ($nodeCommand) { $nodeCommand.Source } else { '' }
$services = @(
    [pscustomobject]@{
        Name = 'HOTPROMPTER'; Port = 3002; Url = 'http://127.0.0.1:3002'
        Exe = $nodePath; Directory = $repoRoot
        Arguments = @('node_modules\next\dist\bin\next', 'start', '-p', '3002', '-H', '0.0.0.0')
        RequiredFile = (Join-Path $repoRoot '.next\BUILD_ID')
    },
    [pscustomobject]@{
        Name = 'LMStudio'; Port = 1234; Url = 'http://127.0.0.1:1234/v1/models'
        Exe = $LmCli; Directory = $repoRoot
        Arguments = @('server', 'start', '--port', '1234', '--bind', '0.0.0.0')
        RequiredFile = $LmCli
    },
    [pscustomobject]@{
        Name = 'Ollama'; Port = 11434; Url = 'http://127.0.0.1:11434/api/tags'
        Exe = $OllamaExe; Directory = $repoRoot
        Arguments = @('serve'); RequiredFile = $OllamaExe
    },
    [pscustomobject]@{
        Name = 'ComfyUI'; Port = 8188; Url = 'http://127.0.0.1:8188/system_stats'
        Exe = $ComfyPython; Directory = $ComfyRoot
        Arguments = @('-s', 'ComfyUI\main.py', '--listen', '127.0.0.1', '--port', '8188',
            '--enable-cors-header', 'http://tauri.localhost', '--use-pytorch-cross-attention',
            '--preview-method', 'none', '--cpu', '--output-directory', $ComfyOutput)
        RequiredFile = (Join-Path $ComfyRoot 'ComfyUI\main.py')
    }
)

# Serialize launch attempts; never kill another app or interrupt a generation queue.
$launchMutex = New-Object System.Threading.Mutex($false, 'Local\HOTPROMPTER-StackLauncher')
$ownsMutex = $false
$failed = $false
try {
    try { $ownsMutex = $launchMutex.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $ownsMutex = $true }
    if (-not $ownsMutex) { throw 'Another HOTPROMPTER launcher is already running.' }
    if (-not $CheckOnly) {
        New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
        [System.IO.Directory]::CreateDirectory($ComfyOutput) | Out-Null
    }
    $pending = @()
    foreach ($service in $services) {
        if (Test-Endpoint $service.Url) {
            Write-Host "$($service.Name): already ready (reused)."
            if ($service.Name -eq 'ComfyUI' -and -not (Test-ComfyOutput)) { $failed = $true }
            continue
        }
        $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $service.Port -ErrorAction SilentlyContinue)
        if ($listeners.Count -gt 0) {
            Write-Warning "$($service.Name): port $($service.Port) is occupied but its health check failed. Left untouched."
            $failed = $true
            continue
        }
        if (-not $service.Exe -or -not (Test-Path -LiteralPath $service.Exe) -or
            -not (Test-Path -LiteralPath $service.RequiredFile)) {
            Write-Warning "$($service.Name): missing executable or required file: $($service.Exe); $($service.RequiredFile). Build HOTPROMPTER with npm run build if needed."
            $failed = $true
            continue
        }
        if ($CheckOnly) {
            Write-Host "$($service.Name): offline; installation found, ready to launch."
            $failed = $true
            continue
        }
        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
        $outLog = Join-Path $logRoot "$($service.Name)-$stamp.out.log"
        $errLog = Join-Path $logRoot "$($service.Name)-$stamp.err.log"
        try {
            # New services are started without waiting for other services to warm up.
            # Start-Process does not quote ArgumentList entries automatically.
            $quotedArguments = @($service.Arguments | ForEach-Object { '"' + $_ + '"' })
            $previousOllamaHost = $env:OLLAMA_HOST
            $previousElectronMode = $env:ELECTRON_RUN_AS_NODE
            $previousComfyOutput = $env:COMFYUI_OUTPUT_DIR
            try {
                if ($service.Name -eq 'Ollama') { $env:OLLAMA_HOST = '127.0.0.1:11434' }
                # Coding terminals can set this flag, causing Electron apps to exit as Node.
                if ($service.Name -eq 'LMStudio') { $env:ELECTRON_RUN_AS_NODE = $null }
                if ($service.Name -eq 'HOTPROMPTER') { $env:COMFYUI_OUTPUT_DIR = $ComfyOutput }
                $started = Start-Process -FilePath $service.Exe -ArgumentList $quotedArguments `
                    -WorkingDirectory $service.Directory -WindowStyle Hidden `
                    -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
            } finally {
                if ($service.Name -eq 'Ollama') { $env:OLLAMA_HOST = $previousOllamaHost }
                if ($service.Name -eq 'LMStudio') { $env:ELECTRON_RUN_AS_NODE = $previousElectronMode }
                if ($service.Name -eq 'HOTPROMPTER') { $env:COMFYUI_OUTPUT_DIR = $previousComfyOutput }
            }
            Write-Host "$($service.Name): started PID $($started.Id); logs: $outLog and $errLog"
            $pending += $service
        } catch {
            Write-Warning "$($service.Name): launch failed: $($_.Exception.Message)"
            $failed = $true
        }
    }
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ($pending.Count -gt 0 -and (Get-Date) -lt $deadline) {
        $stillPending = @()
        foreach ($service in $pending) {
            if (Test-Endpoint $service.Url) {
                Write-Host "$($service.Name): ready."
                if ($service.Name -eq 'ComfyUI' -and -not (Test-ComfyOutput)) { $failed = $true }
            }
            else { $stillPending += $service }
        }
        $pending = $stillPending
        if ($pending.Count -gt 0) { Start-Sleep -Seconds 1 }
    }
    foreach ($service in $pending) {
        Write-Warning "$($service.Name): not ready within $TimeoutSeconds seconds. It may still be starting; see .runtime logs."
        $failed = $true
    }
    try {
        $connector = Get-Service -Name $TunnelService -ErrorAction Stop
        if ($connector.Status -ne 'Running') {
            if ($CheckOnly) { throw 'Tunnel service is stopped.' }
            Start-Service -Name $TunnelService -ErrorAction Stop
            $connector.WaitForStatus([System.ServiceProcess.ServiceControllerStatus]::Running, [TimeSpan]::FromSeconds(15))
        }
        Write-Host "Tunnel: Windows service '$TunnelService' is running; no duplicate connector started."
        if (Test-AccessLogin) { Write-Host "Remote login: $PublicUrl redirects to Cloudflare Access." }
        else { Write-Warning "Could not verify the Access login at $PublicUrl. Check Internet connectivity, the tunnel, DNS, and Access configuration."; $failed = $true }
    } catch {
        Write-Warning "Tunnel is not ready: $($_.Exception.Message) Check the '$TunnelService' Windows service; starting it may require administrator rights."
        $failed = $true
    }
    Write-Host ''
    Write-Host 'Dashboard: http://127.0.0.1:3002'
    Write-Host "Remote dashboard: $PublicUrl (sign in with your authorized email)"
    Write-Host "Image output: $ComfyOutput"
    Write-Host 'Tailscale: http://<this-PC-Tailscale-IP>:3002 (subject to firewall and tailnet rules)'
    $dashboardListeners = @(Get-NetTCPConnection -State Listen -LocalPort 3002 -ErrorAction SilentlyContinue)
    if ($dashboardListeners.Count -gt 0 -and -not ($dashboardListeners | Where-Object { $_.LocalAddress -notin @('127.0.0.1', '::1') })) {
        Write-Warning 'The existing dashboard listens only on loopback. Restart it manually with npm run start -- -H 0.0.0.0 for Tailscale access.'
    }
    Write-Host 'Services continue running after this window closes. Models are selected/loaded through the app; no generation is submitted.'
} finally {
    if ($ownsMutex) { $launchMutex.ReleaseMutex() }
    $launchMutex.Dispose()
}
if ($failed) { exit 1 }
