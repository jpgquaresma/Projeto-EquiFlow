$desktops = @(
  "C:\Users\carol\OneDrive\Ambiente de Trabalho",
  "C:\Users\Public\Desktop",
  "C:\Users\carol\Desktop"
)

foreach ($d in $desktops) {
  try {
    if (!(Test-Path -Path $d)) {
      New-Item -ItemType Directory -Path $d -Force | Out-Null
    }
    
    # 1. Standalone HTML file (direct double click in Chrome)
    Copy-Item -Path "C:\Users\carol\.gemini\antigravity\scratch\Projeto-EquiFlow\equiflow_app.html" -Destination (Join-Path $d "EquiFlow_App.html") -Force
    
    # 2. Batch file launcher
    Copy-Item -Path "C:\Users\carol\OneDrive\Ambiente de Trabalho\Abrir EquiFlow.bat" -Destination (Join-Path $d "Abrir EquiFlow.bat") -Force

    # 3. Web shortcut URL
    $urlContent = "[InternetShortcut]`r`nURL=http://localhost:5173/`r`nIconIndex=0`r`n"
    [System.IO.File]::WriteAllText((Join-Path $d "EquiFlow.url"), $urlContent)

    # 4. Windows .lnk Shortcut
    $WshShell = New-Object -ComObject WScript.Shell
    $Shortcut = $WshShell.CreateShortcut((Join-Path $d "EquiFlow.lnk"))
    $Shortcut.TargetPath = (Join-Path $d "Abrir EquiFlow.bat")
    $Shortcut.WorkingDirectory = "C:\Users\carol\OneDrive\Ambiente de Trabalho\Projeto-EquiFlow"
    $Shortcut.WindowStyle = 1
    $Shortcut.Description = "EquiFlow - Plataforma Equestre Portugal"
    $Shortcut.Save()

    Write-Host "Configurado com sucesso em: $d"
  } catch {
    Write-Host "Aviso no caminho $d : $_"
  }
}
