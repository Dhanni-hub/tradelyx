$ErrorActionPreference = "Stop"

function Write-SafeTelegramError($Record) {
  $body = $Record.ErrorDetails.Message
  if ($body) {
    try {
      $apiError = $body | ConvertFrom-Json
      Write-Host ("Telegram API error {0}: {1}" -f $apiError.error_code, $apiError.description) -ForegroundColor Red
      return
    }
    catch {
      # Do not print the raw error body because request URLs can contain credentials.
    }
  }

  if ($Record.Exception.Message -match "remote name could not be resolved|name resolution") {
    Write-Host "This computer could not resolve api.telegram.org. Try another network, then run this script again." -ForegroundColor Red
    return
  }

  Write-Host "The Telegram request failed due to a network or TLS error. No token or request URL was printed." -ForegroundColor Red
}

function Set-TradelyxTelegramWebhook {
  $webhookUrl = "https://www.tradelyx.com.ng/api/telegram/webhook"
  $expectedUsername = "Tradelyx_Bot"
  $tokenPointer = [IntPtr]::Zero
  $secretPointer = [IntPtr]::Zero
  $tokenSecure = $null
  $secretSecure = $null
  $token = $null
  $secret = $null
  $completed = $false

  try {
    $tokenSecure = Read-Host "Paste the full BotFather token for @$expectedUsername" -AsSecureString
    $tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($tokenSecure)
    $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer)
    if ([string]::IsNullOrWhiteSpace($token)) {
      Write-Host "No bot token was entered. Nothing was sent to Telegram." -ForegroundColor Yellow
      return $false
    }

    $apiBase = "https://api.telegram.org/bot$token"
    $bot = Invoke-RestMethod -Uri "$apiBase/getMe"
    if (-not $bot.ok -or $bot.result.username -ne $expectedUsername) {
      Write-Host "The token did not validate as @$expectedUsername. No webhook was changed." -ForegroundColor Red
      return $false
    }
    Write-Host "Token validated for @$($bot.result.username)."

    $secretSecure = Read-Host "Paste the exact TELEGRAM_WEBHOOK_SECRET saved in Vercel" -AsSecureString
    $secretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secretSecure)
    $secret = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secretPointer)
    if ($secret -notmatch "^[A-Za-z0-9_-]{32,256}$") {
      Write-Host "The webhook secret must be 32-256 characters using only letters, digits, _ or -. No webhook was set." -ForegroundColor Red
      return $false
    }

    $requestBody = @{
      url = $webhookUrl
      secret_token = $secret
      allowed_updates = @("message")
    } | ConvertTo-Json -Compress

    $setResult = Invoke-RestMethod -Method Post -Uri "$apiBase/setWebhook" -ContentType "application/json" -Body $requestBody
    if (-not $setResult.ok) {
      Write-Host "Telegram did not accept the webhook request." -ForegroundColor Red
      return $false
    }
    Write-Host "setWebhook: $($setResult.description)" -ForegroundColor Green

    $info = (Invoke-RestMethod -Uri "$apiBase/getWebhookInfo").result
    Write-Host "Webhook URL: $($info.url)"
    Write-Host "Pending updates: $($info.pending_update_count)"
    if ($info.last_error_message) {
      Write-Host "Telegram reports a delivery issue: $($info.last_error_message)" -ForegroundColor Yellow
    }
    elseif ($info.url -eq $webhookUrl) {
      Write-Host "Webhook is registered and Telegram reports no delivery error." -ForegroundColor Green
    }

    $completed = ($info.url -eq $webhookUrl)
    return $completed
  }
  catch {
    Write-SafeTelegramError $_
    return $false
  }
  finally {
    if ($tokenPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer) }
    if ($secretPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPointer) }
    if ($tokenSecure) { $tokenSecure.Dispose() }
    if ($secretSecure) { $secretSecure.Dispose() }
    Remove-Variable token, secret, apiBase, requestBody, bot, info, setResult -ErrorAction SilentlyContinue
  }
}

$null = Set-TradelyxTelegramWebhook
