# Finds, captures and drives one window. Called by desktop.js.
param([string]$Do, [long]$Id = 0, [string]$A = "", [string]$B = "")
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @"
using System; using System.Runtime.InteropServices;
public struct Rect { public int L, T, R, B; }
public static class W {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out Rect r, int s);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, int d, UIntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
}
"@
[void][W]::SetProcessDPIAware()
$h = [IntPtr]$Id
function Bounds {
  $r = New-Object Rect
  # 9: the visible frame, without the invisible border Windows adds.
  if ([W]::DwmGetWindowAttribute($h, 9, [ref]$r, 16) -ne 0) { [void][W]::GetWindowRect($h, [ref]$r) }
  $r
}
function Escape-Keys([string]$s) { [regex]::Replace($s, '[+^%~(){}\[\]]', '{$0}') }
switch ($Do) {
  "find" {
    $p = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and ($_.MainWindowTitle.ToLower().Contains($A.ToLower()) -or $_.ProcessName.ToLower() -eq $A.ToLower()) } | Select-Object -First 1
    if (-not $p) { [Console]::Error.WriteLine("No window named `"$A`" is open"); exit 1 }
    $p.MainWindowHandle.ToInt64()
  }
  "front" {
    if ([W]::IsIconic($h)) { [void][W]::ShowWindow($h, 9) }
    # Already there: the Alt below would open its menu, which takes the next key.
    if ([W]::GetForegroundWindow() -eq $h) { exit 0 }
    # A tap on Alt lets a background process bring a window forward.
    [W]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [W]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
    [void][W]::SetForegroundWindow($h)
  }
  "capture" {
    $r = Bounds; $w = $r.R - $r.L; $t = $r.B - $r.T
    # Names ignore case here: $b would be the parameter $B, a string.
    $image = New-Object System.Drawing.Bitmap $w, $t
    $g = [System.Drawing.Graphics]::FromImage($image)
    $g.CopyFromScreen($r.L, $r.T, 0, 0, $image.Size)
    $image.Save($A, [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $image.Dispose()
  }
  { $_ -in "click", "move" } {
    $r = Bounds; [void][W]::SetCursorPos($r.L + [int]$A, $r.T + [int]$B)
    if ($Do -eq "click") { Start-Sleep -Milliseconds 60; [W]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); [W]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero) }
  }
  "scroll" { [W]::mouse_event(0x800, 0, 0, $(if ($A -eq "down") { -120 } else { 120 }) * [int]$B, [UIntPtr]::Zero) }
  "text" { [System.Windows.Forms.SendKeys]::SendWait((Escape-Keys ([Text.Encoding]::Unicode.GetString([Convert]::FromBase64String($A))))) }
  "key" {
    $names = @{ Enter = "{ENTER}"; Tab = "{TAB}"; Escape = "{ESC}"; Backspace = "{BACKSPACE}"; Delete = "{DELETE}"; Space = " "; ArrowUp = "{UP}"; ArrowDown = "{DOWN}"; ArrowLeft = "{LEFT}"; ArrowRight = "{RIGHT}" }
    $mods = @{ Control = "^"; Ctrl = "^"; Alt = "%"; Shift = "+" }
    $parts = $A.Split("+"); $last = $parts[-1]; $keys = ""
    if ($parts.Length -gt 1) { foreach ($m in $parts[0..($parts.Length - 2)]) { $keys += $mods[$m] } }
    $keys += $(if ($names.ContainsKey($last)) { $names[$last] } elseif ($last -match '^F\d+$') { "{$last}" } else { Escape-Keys $last.ToLower() })
    [System.Windows.Forms.SendKeys]::SendWait($keys)
  }
}
