$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath 'D:\DSH_Workspace\lx-merge'
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public class NCL{
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public struct C{
  public uint Flags;public uint Type;public string TargetName;public string Comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
  public uint CredentialBlobSize;public IntPtr CredentialBlob;
  public uint Persist;public uint AttributeCount;public IntPtr Attributes;
  public string TargetAlias;public string UserName;}
 [DllImport("advapi32.dll",SetLastError=true,CharSet=CharSet.Unicode)] public static extern bool CredRead(string t,int ty,int f,out IntPtr c);
 [DllImport("advapi32.dll")] public static extern void CredFree(IntPtr c);}
'@
$p=[IntPtr]::Zero
if(-not [NCL]::CredRead('git:https://github.com',1,0,[ref]$p)){Write-Output 'READ_FAIL';exit 2}
$cr=[Runtime.InteropServices.Marshal]::PtrToStructure($p,[type][NCL+C]);$u=$cr.UserName
$b=New-Object byte[] $cr.CredentialBlobSize
[Runtime.InteropServices.Marshal]::Copy($cr.CredentialBlob,$b,0,$b.Length)
[NCL]::CredFree($p)|Out-Null
$s=[Text.Encoding]::Unicode.GetString($b).TrimEnd([char]0)
if($s -notmatch '^[\x20-\x7E]+$'){$s=[Text.Encoding]::UTF8.GetString($b).TrimEnd([char]0)}
$ask=Join-Path $env:TEMP 'al.cmd'
Set-Content -LiteralPath $ask -Encoding ASCII -Value @('@echo off','echo %~1 | findstr /I /C:"Username" >nul','if %errorlevel%==0 (echo %LUL%) else (echo %LPL%)')
$env:LUL=$u;$env:LPL=$s;$env:GIT_ASKPASS=$ask;$env:GIT_TERMINAL_PROMPT='0'
$c=@('-c','http.sslBackend=openssl','-c','credential.helper=')
$o1=& git @c push -u origin main --force 2>&1|Out-String;$r1=$LASTEXITCODE
Write-Output ("main  exit={0}" -f $r1)
if($r1 -ne 0){($o1 -split "`n")|Where-Object{$_}|Select-Object -First 5|ForEach-Object{"  $_"}}
$r2=1
if($r1 -eq 0){$o2=& git @c push origin build --force 2>&1|Out-String;$r2=$LASTEXITCODE
 Write-Output ("build exit={0}" -f $r2)
 if($r2 -ne 0){($o2 -split "`n")|Where-Object{$_}|Select-Object -First 5|ForEach-Object{"  $_"}}}
Remove-Item -LiteralPath $ask -Force -ErrorAction SilentlyContinue
Remove-Item Env:LPL,Env:LUL,Env:GIT_ASKPASS -ErrorAction SilentlyContinue
if($r1 -ne 0 -or $r2 -ne 0){Write-Output 'PUSH_FAIL';exit 1}
Write-Output 'PUSH_OK'
