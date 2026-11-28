# Captura automáticamente cada ventana visible de la app Java (javaw/java) mientras el usuario navega.
# Guarda un PNG nuevo solo cuando el contenido de una ventana cambia. Se detiene al crear capturas\STOP.
param(
    [string]$Salida = (Join-Path $PSScriptRoot "..\capturas"),
    [int]$IntervaloMs = 1200,
    [int]$MaxMinutos = 90
)

Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class Ventanas {
    public delegate bool EnumProc(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
    public static List<IntPtr> DeProcesos(HashSet<uint> pids) {
        var res = new List<IntPtr>();
        EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p);
            if (pids.Contains(p) && IsWindowVisible(h)) res.Add(h); return true; }, IntPtr.Zero);
        return res;
    }
    public static string Titulo(IntPtr h) { var sb = new StringBuilder(256); GetWindowText(h, sb, 256); return sb.ToString(); }
}
"@
[void][Ventanas]::SetProcessDPIAware()

New-Item -ItemType Directory -Force $Salida | Out-Null
$stop = Join-Path $Salida "STOP"
if (Test-Path $stop) { Remove-Item $stop }
$md5 = [System.Security.Cryptography.MD5]::Create()
$ultimos = @{}
$vistos = New-Object 'System.Collections.Generic.HashSet[string]'
$fin = (Get-Date).AddMinutes($MaxMinutos)
$n = 0

while ((Get-Date) -lt $fin -and -not (Test-Path $stop)) {
    $pids = New-Object 'System.Collections.Generic.HashSet[uint32]'
    Get-CimInstance Win32_Process -Filter "Name='javaw.exe' OR Name='java.exe'" |
        Where-Object { $_.CommandLine -like '*UPK_Maven*' } |
        ForEach-Object { [void]$pids.Add([uint32]$_.ProcessId) }
    foreach ($h in [Ventanas]::DeProcesos($pids)) {
        $r = New-Object Ventanas+RECT
        [void][Ventanas]::GetWindowRect($h, [ref]$r)
        $w = $r.R - $r.L; $hh = $r.B - $r.T
        if ($w -lt 80 -or $hh -lt 40) { continue }
        $bmp = New-Object System.Drawing.Bitmap $w, $hh
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $hdc = $g.GetHdc(); $ok = [Ventanas]::PrintWindow($h, $hdc, 2); $g.ReleaseHdc($hdc)
        if (-not $ok) { $g.CopyFromScreen($r.L, $r.T, 0, 0, $bmp.Size) }
        $g.Dispose()
        $ms = New-Object System.IO.MemoryStream
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
        $bytes = $ms.ToArray(); $ms.Dispose()
        $hash = [BitConverter]::ToString($md5.ComputeHash($bytes))
        $key = "$h"
        if ($ultimos[$key] -ne $hash -and -not $vistos.Contains($hash)) {
            $ultimos[$key] = $hash; [void]$vistos.Add($hash); $n++
            $titulo = ([Ventanas]::Titulo($h)) -replace '[\\/:*?"<>|]', '_'
            if (-not $titulo) { $titulo = "sin_titulo" }
            $archivo = Join-Path $Salida ("{0:D3}_{1}_{2}x{3}.png" -f $n, $titulo, $w, $hh)
            [System.IO.File]::WriteAllBytes($archivo, $bytes)
            Write-Output "Guardada: $archivo"
        }
    }
    Start-Sleep -Milliseconds $IntervaloMs
}
Write-Output "Fin de captura. Total: $n"
