# Lembrete semanal do backup. Chamado pelo Agendador de Tarefas do Windows,
# toda quarta-feira as 20:00. Nao faz backup sozinho - so pergunta.

Add-Type -AssemblyName System.Windows.Forms | Out-Null

$pasta = Split-Path -Parent $MyInvocation.MyCommand.Path
$destino = "C:\Users\Renato\Backups"

# Descobre quando foi o ultimo backup, para a mensagem ser util.
$ultimo = "nenhum ainda"
if (Test-Path $destino) {
    $u = Get-ChildItem $destino -Directory -ErrorAction SilentlyContinue |
         Where-Object { $_.Name -match '^backup-\d{4}-\d{2}-\d{2}_\d{4}$' } |
         Sort-Object Name | Select-Object -Last 1
    if ($u) {
        $dias = [int]((Get-Date) - $u.LastWriteTime).TotalDays
        $ultimo = "$($u.LastWriteTime.ToString('dd/MM/yyyy HH:mm'))  (ha $dias dia(s))"
    }
}

$msg = "Quarta-feira: hora do backup semanal.`n`n" +
       "Ultimo backup: $ultimo`n`n" +
       "Quer rodar o backup agora?"

$r = [System.Windows.Forms.MessageBox]::Show(
    $msg,
    "Robo de Backup",
    [System.Windows.Forms.MessageBoxButtons]::YesNo,
    [System.Windows.Forms.MessageBoxIcon]::Information
)

if ($r -eq [System.Windows.Forms.DialogResult]::Yes) {
    Start-Process -FilePath (Join-Path $pasta "Rodar-backup.bat")
}
