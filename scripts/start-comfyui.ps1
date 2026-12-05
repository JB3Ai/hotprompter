param(
    [ValidateSet('cpu','lowvram')][string]$Profile = 'cpu',
    [string]$OutputDirectory = 'C:\Users\OB1JB\Desktop\SERVER_DUMPBOX\COMFIUI OUTPUT'
)
$ErrorActionPreference = 'Stop'
$portableRoot = 'D:\ComfyUI-GGUF'
$OutputDirectory = [System.IO.Path]::GetFullPath($OutputDirectory).TrimEnd('\', '/')
$comfyArguments = @('-s','ComfyUI\main.py','--listen','127.0.0.1','--port','8188','--use-pytorch-cross-attention','--preview-method','none','--output-directory',$OutputDirectory)
if ($Profile -eq 'cpu') {
    $comfyArguments += '--cpu'
} else {
    $comfyArguments += @('--lowvram','--reserve-vram','0.5')
}
# Do not stop an active engine: queued prompts belong to the existing process.
$online = $false
try {
    $probe = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8188/system_stats' -TimeoutSec 3
    if ($probe.StatusCode -eq 200) {
        $online = $true
    }
} catch { }
if ($online) {
    $stats = Invoke-RestMethod -Uri 'http://127.0.0.1:8188/system_stats' -TimeoutSec 3
    $arguments = @($stats.system.argv)
    $outputIndex = [Array]::IndexOf($arguments, '--output-directory')
    if ($outputIndex -lt 0 -or $outputIndex + 1 -ge $arguments.Count -or
        -not [string]::Equals([System.IO.Path]::GetFullPath([string]$arguments[$outputIndex + 1]).TrimEnd('\', '/'), $OutputDirectory, [StringComparison]::OrdinalIgnoreCase)) {
        throw "ComfyUI is online with a different/unverified output folder. Its jobs were left untouched. Stop it after its queue empties, then restart with output '$OutputDirectory'."
    }
    Write-Output "ComfyUI is already online with output '$OutputDirectory'. Let its queue finish before changing launch profiles."
    return
}
[System.IO.Directory]::CreateDirectory($OutputDirectory) | Out-Null
$logRoot = Join-Path (Split-Path -Parent $PSScriptRoot) '.runtime'
New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stdout = Join-Path $logRoot "comfyui-$Profile-$stamp.out.log"
$stderr = Join-Path $logRoot "comfyui-$Profile-$stamp.err.log"
$quotedArguments = @($comfyArguments | ForEach-Object { '"' + $_ + '"' })
$comfyProcess = Start-Process -FilePath (Join-Path $portableRoot 'runtime\venv\Scripts\python.exe') -ArgumentList $quotedArguments -WorkingDirectory $portableRoot -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
Write-Output "Started ComfyUI $Profile profile, PID $($comfyProcess.Id). Logs: $stdout and $stderr"
