<#
  Cria o atalho "Agenda" na Area de Trabalho, no Menu Iniciar e na pasta
  Inicializar (abre a agenda ao entrar no Windows). Rode de novo se mover o
  repositorio de pasta.

  O atalho abre o iniciar.ps1 pelo conhost sem janela (--headless): o
  -WindowStyle Hidden do PowerShell ainda pisca uma janela, e o conhost comum
  ignora o "minimizada" do atalho.
#>

$ErrorActionPreference = 'Stop'

$raiz = Split-Path $PSScriptRoot -Parent
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$iniciar = Join-Path $PSScriptRoot 'iniciar.ps1'
$shell = New-Object -ComObject WScript.Shell

foreach ($pasta in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Startup')) {
  $atalho = $shell.CreateShortcut((Join-Path $pasta 'Agenda.lnk'))
  $atalho.TargetPath = Join-Path $env:SystemRoot 'System32\conhost.exe'
  $atalho.Arguments = "--headless `"$powershell`" -NoProfile -ExecutionPolicy Bypass -File `"$iniciar`""
  $atalho.WorkingDirectory = $raiz
  $atalho.IconLocation = (Join-Path $raiz 'app\public\favicon.ico') + ',0'
  $atalho.WindowStyle = 1
  $atalho.Description = 'Sobe a API e o app da Agenda e abre no Chrome'
  $atalho.Save()
  Write-Host "Atalho criado: $($atalho.FullName)"
}
