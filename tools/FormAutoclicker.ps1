# FORM AUTOCLICKER v1.1 - Windows PowerShell 5.1+
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class FormClickNative {
 [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
 public static bool Down(int key) { return (GetAsyncKeyState(key) & 0x8000) != 0; }
 public static void Click() { mouse_event(2,0,0,0,UIntPtr.Zero); mouse_event(4,0,0,0,UIntPtr.Zero); }
}
'@
$form = New-Object Windows.Forms.Form
$form.Text = 'FORM AUTOCLICKER v1.1'
$form.ClientSize = New-Object Drawing.Size(370,220)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$label = New-Object Windows.Forms.Label
$label.SetBounds(15,15,340,45)
$label.Text = "; : Start / Stop (global)"+[Environment]::NewLine+"F8 : Emergency stop"
$form.Controls.Add($label)
$intervalLabel = New-Object Windows.Forms.Label
$intervalLabel.SetBounds(15,70,180,25)
$intervalLabel.Text = 'Click interval (ms)'
$form.Controls.Add($intervalLabel)
$interval = New-Object Windows.Forms.NumericUpDown
$interval.SetBounds(200,68,140,25)
$interval.Minimum = 50
$interval.Maximum = 5000
$interval.Value = 50
$form.Controls.Add($interval)
$status = New-Object Windows.Forms.Label
$status.SetBounds(15,110,340,55)
$status.Text = 'Stopped | 10-second safety limit'
$form.Controls.Add($status)
$stop = New-Object Windows.Forms.Button
$stop.SetBounds(15,170,325,35)
$stop.Text = 'STOP'
$form.Controls.Add($stop)
$script:running = $false
$script:previous = $false
$script:count = 0
$script:next = 0
$script:started = 0
$clock = [Diagnostics.Stopwatch]::StartNew()
function Stop-Clicking {
 $script:running = $false
 $interval.Enabled = $true
 $status.Text = "Stopped | Clicks: $script:count"
}
$stop.Add_Click({ Stop-Clicking })
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 15
$timer.Add_Tick({
 $now = $clock.ElapsedMilliseconds
 $combo = [FormClickNative]::Down(0xBA)
 $emergency = [FormClickNative]::Down(0x77)
 if ($emergency) { Stop-Clicking }
 elseif ($combo -and -not $script:previous) {
  if ($script:running) { Stop-Clicking }
  else {
   $script:running = $true
   $script:count = 0
   $script:started = $now
   $script:target = [Windows.Forms.Cursor]::Position
   $script:next = $now + 300
   $interval.Enabled = $false
   $status.Text = 'Running | F8 to stop'
  }
 }
 $script:previous = $combo
 if ($script:running) {
  if ($now - $script:started -ge 10000) { Stop-Clicking }
  elseif ($now -ge $script:next -and -not $combo) {
   [Windows.Forms.Cursor]::Position = $script:target
   [FormClickNative]::Click()
   $script:count++
   $script:next = $now + [int]$interval.Value
   $status.Text = "Running | Clicks: $script:count"
  }
 }
})
$form.Add_FormClosing({ $timer.Stop(); Stop-Clicking })
try { $timer.Start(); [void]$form.ShowDialog() }
finally { $timer.Stop(); $timer.Dispose(); $form.Dispose() }
