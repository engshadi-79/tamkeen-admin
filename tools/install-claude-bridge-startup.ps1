# يجعل جسر Claude يعمل تلقائياً (مخفياً) كلما سجّلتَ الدخول إلى ويندوز.
# التشغيل:   powershell -ExecutionPolicy Bypass -File tools\install-claude-bridge-startup.ps1
# الإزالة:   powershell -ExecutionPolicy Bypass -File tools\install-claude-bridge-startup.ps1 -Remove
param([switch]$Remove)
$startup = [Environment]::GetFolderPath("Startup")
$vbs = Join-Path $startup "tamkeen-claude-bridge.vbs"
if ($Remove) { if (Test-Path $vbs) { Remove-Item $vbs -Force; "أُزيل التشغيل التلقائي." } else { "لا يوجد تشغيل تلقائي." }; return }
$node = (Get-Command node -ErrorAction Stop).Source
$script = (Resolve-Path (Join-Path $PSScriptRoot "claude-bridge.js")).Path
# نافذة مخفية (0) وبلا انتظار؛ إن كان الجسر يعمل فعلاً ينتهي المثيل الجديد بصمت (المنفذ مستعمل)
$content = 'CreateObject("Wscript.Shell").Run """' + $node + '"" ""' + $script + '""", 0, False'
Set-Content -Path $vbs -Value $content -Encoding Unicode
"تم: سيعمل الجسر تلقائياً عند كل تسجيل دخول إلى ويندوز، بلا نافذة."
"الملف: $vbs"

