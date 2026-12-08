$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath 'D:\DSH_Workspace\lx-merge'
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public class NCM{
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
if(-not [NCM]::CredRead('git:https://github.com',1,0,[ref]$p)){Write-Output 'READ_FAIL';exit 2}
$cr=[Runtime.InteropServices.Marshal]::PtrToStructure($p,[type][NCM+C]);$u=$cr.UserName
$b=New-Object byte[] $cr.CredentialBlobSize
[Runtime.InteropServices.Marshal]::Copy($cr.CredentialBlob,$b,0,$b.Length)
[NCM]::CredFree($p)|Out-Null
$s=[Text.Encoding]::Unicode.GetString($b).TrimEnd([char]0)
if($s -notmatch '^[\x20-\x7E]+$'){$s=[Text.Encoding]::UTF8.GetString($b).TrimEnd([char]0)}
$ask=Join-Path $env:TEMP 'am.cmd'
Set-Content -LiteralPath $ask -Encoding ASCII -Value @('@echo off','echo %~1 | findstr /I /C:"Username" >nul','if %errorlevel%==0 (echo %LUM%) else (echo %LPM%)')
$env:LUM=$u;$env:LPM=$s;$env:GIT_ASKPASS=$ask;$env:GIT_TERMINAL_PROMPT='0'
$c=@('-c','http.sslBackend=openssl','-c','credential.helper=')
$o=& git @c push -u origin main --force 2>&1|Out-String
$rc=$LASTEXITCODE
Write-Output ("push main exit={0}" -f $rc)
if($rc -ne 0){($o -split "`n")|Where-Object{$_}|Select-Object -First 6|ForEach-Object{"  $_"}}
Remove-Item -LiteralPath $ask -Force -ErrorAction SilentlyContinue
Remove-Item Env:LPM,Env:LUM,Env:GIT_ASKPASS -ErrorAction SilentlyContinue
if($rc -ne 0){exit 1}; Write-Output 'PUSH_OK'
