<#
  Sobe a API e o app da Agenda em segundo plano e abre no Chrome.

  O atalho "Agenda" (criado por criar-atalho.ps1) roda este script sem janela.
  Os servidores tambem nao tem janela e seguem no ar depois que ele termina,
  ate a sessao do Windows acabar; a saida de cada um vai para atalho/logs/.
  O que ja estiver no ar nao sobe de novo: com tudo no ar, o atalho so abre
  a agenda no Chrome. Ela abre numa aba da janela ja aberta do perfil; com o
  Chrome fechado, numa janela nova. Se algo falhar, uma caixa de mensagem
  mostra o fim do log.

  As portas sao as dos .env: PORT do api/.env.development e PORTA do
  app/.env.development.
#>

$ErrorActionPreference = 'Stop'

$raiz = Split-Path $PSScriptRoot -Parent
$pastaLogs = Join-Path $PSScriptRoot 'logs'
$perfilChrome = 'Default'
$esperaMaximaSegundos = 60

function LerPorta([string] $arquivo, [string] $nome) {
  $achado = Select-String -Path $arquivo -Pattern "^\s*$nome\s*=\s*(\d+)" | Select-Object -Last 1
  if (-not $achado) { throw "falta $nome em $arquivo." }
  return [int] $achado.Matches[0].Groups[1].Value
}

function Escutando([int] $porta) {
  $cliente = New-Object Net.Sockets.TcpClient
  try { return $cliente.ConnectAsync('127.0.0.1', $porta).Wait(300) }
  catch { return $false }
  finally { $cliente.Dispose() }
}

# Sem janela e com console proprio: o servidor segue no ar depois que este
# script termina.
function IniciarEscondido([string] $pasta, [string] $comando, [string] $log) {
  $info = New-Object Diagnostics.ProcessStartInfo $env:ComSpec, "/d /s /c `"($comando) > `"$log`" 2>&1`""
  $info.WorkingDirectory = $pasta
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  return [Diagnostics.Process]::Start($info)
}

function AvisarFalha([string] $motivo, [string] $log) {
  $texto = "A Agenda nao subiu: $motivo"
  if ($log -and (Test-Path $log)) {
    $texto += "`n`nFim de ${log}:`n`n" + ((Get-Content $log -Tail 15) -join "`n")
  }
  Add-Type -AssemblyName System.Windows.Forms
  [void] [Windows.Forms.MessageBox]::Show($texto, 'Agenda', 'OK', 'Error', 'Button1', 'DefaultDesktopOnly')
}

# Um segundo clique enquanto a Agenda sobe nao sobe outra copia: o primeiro
# abre o Chrome quando os servidores responderem.
$trava = New-Object Threading.Mutex($false, 'Local\agenda-atalho')
try { $donoDaTrava = $trava.WaitOne(0) }
catch { $donoDaTrava = $true }  # abandonada por um script que caiu: agora e desta
if (-not $donoDaTrava) { exit }

$servidores = @(
  [pscustomobject] @{ Nome = 'a API'; Pasta = (Join-Path $raiz 'api'); Comando = 'pnpm db:migrar && pnpm dev'; Log = (Join-Path $pastaLogs 'api.log'); Porta = 0; Processo = $null },
  [pscustomobject] @{ Nome = 'o app'; Pasta = (Join-Path $raiz 'app'); Comando = 'pnpm dev'; Log = (Join-Path $pastaLogs 'app.log'); Porta = 0; Processo = $null }
)
$logDaFalha = $null
try {
  $servidores[0].Porta = LerPorta (Join-Path $servidores[0].Pasta '.env.development') 'PORT'
  $servidores[1].Porta = LerPorta (Join-Path $servidores[1].Pasta '.env.development') 'PORTA'
  New-Item -ItemType Directory -Force $pastaLogs | Out-Null

  foreach ($servidor in $servidores) {
    if (-not (Escutando $servidor.Porta)) {
      $servidor.Processo = IniciarEscondido $servidor.Pasta $servidor.Comando $servidor.Log
    }
  }

  $limite = (Get-Date).AddSeconds($esperaMaximaSegundos)
  foreach ($servidor in $servidores) {
    while (-not (Escutando $servidor.Porta)) {
      $logDaFalha = $servidor.Log
      if ($servidor.Processo -and $servidor.Processo.HasExited) { throw "$($servidor.Nome) parou ao subir." }
      if ((Get-Date) -ge $limite) { throw "$($servidor.Nome) nao respondeu na porta $($servidor.Porta) em $esperaMaximaSegundos s." }
      Start-Sleep -Milliseconds 500
    }
  }

  $chrome = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe').'(default)'
  Start-Process $chrome -ArgumentList "--profile-directory=$perfilChrome", "http://localhost:$($servidores[1].Porta)/"
} catch {
  # Nada fica no ar pela metade: o proximo clique sobe de novo.
  foreach ($servidor in $servidores) {
    if ($servidor.Processo -and -not $servidor.Processo.HasExited) { & taskkill.exe /PID $servidor.Processo.Id /T /F | Out-Null }
  }
  AvisarFalha $_.Exception.Message $logDaFalha
} finally {
  $trava.ReleaseMutex()
}
