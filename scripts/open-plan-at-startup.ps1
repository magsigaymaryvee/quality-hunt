# scripts/open-plan-at-startup.ps1
# Opens your "This month" article plan in your browser every time you turn on the computer.
# It's a normal Windows shortcut in your Startup folder. No Claude, no extra apps.
#
# Turn it ON (use your real site address once the site is live):
#   powershell -ExecutionPolicy Bypass -File scripts\open-plan-at-startup.ps1 -Url https://qualityhunt.com
# Turn it OFF:
#   powershell -ExecutionPolicy Bypass -File scripts\open-plan-at-startup.ps1 -Remove
#
# If you're signed in to the admin in that browser, the plan opens straight away; otherwise sign in first.

param(
  [string]$Url = "http://localhost:5173",
  [switch]$Remove
)

$startup = [Environment]::GetFolderPath("Startup")
$shortcut = Join-Path $startup "Quality Hunt - This month.url"

if ($Remove) {
  if (Test-Path $shortcut) { Remove-Item $shortcut -Confirm:$false; Write-Output "Removed. The plan won't open at startup any more." }
  else { Write-Output "Nothing to remove." }
  exit 0
}

if ($Url -notmatch '^https?://[^\s"]+$') { Write-Error "That address doesn't look right: $Url"; exit 1 }
$target = $Url.TrimEnd("/") + "/admin/plan"

Set-Content -Path $shortcut -Encoding ascii -Value "[InternetShortcut]`r`nURL=$target`r`n"
Write-Output "Done. $target will open every time you turn on the computer."
Write-Output "Shortcut: $shortcut"
