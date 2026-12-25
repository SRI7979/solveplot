param([switch]$CheckOnly,[switch]$SelfTest)
$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'SolvePlotMonitor'
New-Item -ItemType Directory -Path $folder -Force |Out-Null
function Get-Warnings($requests,$cpu,$failed) {
  if ($requests -ge 90000) {"Critical: $requests of 100000 daily requests used."}
  elseif ($requests -ge 70000) {"High traffic: $requests of 100000 daily requests used."}
  if ($cpu -ge 8000) {"Median CPU is $([math]::Round($cpu/1000,1)) ms. Free budget is 10 ms."}
  if ($failed -gt 0) {"$failed resource errors in the last 15 minutes."}
}
if ($SelfTest) {
  if (@(Get-Warnings 69999 7999 0).Count -ne 0 -or @(Get-Warnings 70000 8000 1).Count -ne 3 -or (Get-Warnings 90000 0 0) -notmatch 'Critical') { throw 'Unexpected warning thresholds' }
  exit 0
}
try {
  $env:WRANGLER_SEND_METRICS='false'
  $ErrorActionPreference="Continue"
  & "$PSScriptRoot\..\node_modules\.bin\wrangler.cmd" whoami *> $null
  $ErrorActionPreference="Stop"
  $token=[regex]::Match((Get-Content "$env:APPDATA/xdg.config/.wrangler/config/default.toml" -Raw),'oauth_token = "([^"]+)"').Groups[1].Value
  $day=[DateTime]::UtcNow.Date.ToString('yyyy-MM-ddTHH:mm:ssZ')
  $start=[DateTime]::UtcNow.AddMinutes(-15).ToString('yyyy-MM-ddTHH:mm:ssZ')
  $q='{viewer {accounts(filter:{accountTag:"0bec2f3464e2e2189d7e450b3a1215a8"}) {daily: workersInvocationsAdaptive(limit:1,filter:{datetime_geq:"'+$day+'"}) {sum {requests}} recent: workersInvocationsAdaptive(limit:30,filter:{scriptName:"solveplot",datetime_geq:"'+$start+'"}) {dimensions {status} sum {requests errors} quantiles {cpuTimeP50 cpuTimeP95}}}}}'
  $result=Invoke-RestMethod -Method Post -Headers @{Authorization="Bearer $token"} -ContentType 'application/json' -Body (@{query=$q}|ConvertTo-Json) -Uri https://api.cloudflare.com/client/v4/graphql -TimeoutSec 20
  if ($result.errors -or !$result.data.viewer.accounts) {throw 'Unavailable'}
  $account=$result.data.viewer.accounts[0]
  $ok=$account.recent|Where-Object {$_.dimensions.status -eq 'success'}
  $failed=($account.recent|Where-Object {$_.dimensions.status -eq 'exceededResources'}).sum.requests
  $alerts=@(Get-Warnings $account.daily.sum.requests $ok.quantiles.cpuTimeP50 $failed)
  $account | ConvertTo-Json -Depth 8 | Set-Content "$folder\usage.json"
  if($CheckOnly){$account|ConvertTo-Json -Depth 8 -Compress}
} catch {
  $alerts=@('Usage check failed. Check your connection and Wrangler sign-in.')
  if($CheckOnly){Write-Output $_.InvocationInfo.ScriptLineNumber;exit 1}
}
if($CheckOnly){$alerts;exit 0}
foreach($alert in $alerts){
  $key=$alert -replace '[0-9.]+',''
  $marker=Join-Path $folder (($key -replace '[^a-zA-Z]','')+'.txt')
  if((Test-Path $marker) -and ((Get-Date)-(Get-Item $marker).LastWriteTime).TotalHours -lt 4){continue}
  $alert | Set-Content $marker
  (New-Object -ComObject WScript.Shell).Popup($alert,60,'SolvePlot Cloudflare usage',48)|Out-Null
}
