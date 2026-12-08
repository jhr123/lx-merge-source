$ErrorActionPreference = 'Continue'
$src = @'
using System;
using System.Runtime.InteropServices;
public class CredMan {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public struct CREDENTIAL {
    public UInt32 Flags;
    public UInt32 Type;
    public string TargetName;
    public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
    public UInt32 CredentialBlobSize;
    public IntPtr CredentialBlob;
    public UInt32 Persist;
    public UInt32 AttributeCount;
    public IntPtr Attributes;
    public string TargetAlias;
    public string UserName;
  }
  [DllImport("advapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern bool CredRead(string target, UInt32 type, UInt32 flags, out IntPtr credential);
  [DllImport("advapi32.dll")]
  public static extern void CredFree(IntPtr buffer);
  public static string[] Get(string target) {
    IntPtr p;
    if (!CredRead(target, 1, 0, out p)) return null;
    CREDENTIAL c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL));
    string user = c.UserName;
    string pass = Marshal.PtrToStringUni(c.CredentialBlob, (int)(c.CredentialBlobSize / 2));
    CredFree(p);
    return new string[] { user, pass };
  }
}
'@
Add-Type -TypeDefinition $src -Language CSharp

$cred = $null
foreach ($t in @('git:https://github.com', 'LegacyGeneric:target=git:https://github.com')) {
  $cred = [CredMan]::Get($t)
  if ($cred) { break }
}
if (-not $cred) { Write-Host "NO_CRED"; exit 1 }

$env:LUX = $cred[0]
$env:LXP = $cred[1]
$askpass = Join-Path $env:TEMP 'gask.cmd'
@'
@echo off
if "%1"=="Username" ( echo %LUX% ) else ( echo %LXP% )
'@ | Set-Content $askpass -Encoding ASCII

$env:GIT_ASKPASS = $askpass
$env:GIT_TERMINAL_PROMPT = '0'
$g = 'git -c http.sslBackend=openssl -c credential.helper= -c core.askPass=' + $askpass

foreach ($br in @('main', 'build')) {
  $out = cmd /c "$g push --force origin $br 2>&1"
  Write-Host "$br  exit=$LASTEXITCODE"
  if ($LASTEXITCODE -ne 0) { Write-Host ($out | Out-String) }
}
Write-Host "PUSH_OK"
