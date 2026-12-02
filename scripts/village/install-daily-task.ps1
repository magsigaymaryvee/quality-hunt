# scripts/village/install-daily-task.ps1
# Makes Windows run the free backup Sage (scripts/village/daily.mjs) every morning at 8:30.
# Uses Windows' own Task Scheduler: no Claude, no extra apps. Runs only while the computer is on
# (if it was off at 8:30, it runs as soon as the computer is turned on).
#
# Turn it ON:   powershell -ExecutionPolicy Bypass -File scripts\village\install-daily-task.ps1
# Turn it OFF:  powershell -ExecutionPolicy Bypass -File scripts\village\install-daily-task.ps1 -Remove
# Run it now:   node scripts\village\daily.mjs

param([switch]$Remove)

$name = "Quality Hunt - backup Sage daily check"
$project = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

if ($Remove) {
  if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
    Write-Output "Removed. The backup Sage won't run by itself any more."
  } else { Write-Output "Nothing to remove." }
  exit 0
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Error "Node.js isn't installed (it's what runs the website's scripts)."; exit 1 }

$log = Join-Path $project "scripts\village\last-run.log"
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"`"$node`" scripts\village\daily.mjs > `"$log`" 2>&1`"" -WorkingDirectory $project
$trigger = New-ScheduledTaskTrigger -Daily -At "8:30AM"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 15)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Description "Free backup of the Quality Hunt Village's Sage (no Claude needed)." -Force | Out-Null

Write-Output "Done. The backup Sage will check the website every day at 8:30 AM."
Write-Output "Its last run is written to: $log"
