[Setup]
AppName=OpenGuard Kids
AppVersion=1.0
DefaultDirName={commonappdata}\OpenGuardKids
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=admin
OutputDir=..\dist
OutputBaseFilename=Setup_OpenGuardKids
Compression=lzma2
SolidCompression=yes

[Files]
Source: "..\dist\ogk-agent.exe"; DestDir: "{app}"; Flags: ignoreversion

[Registry]
Root: HKLM; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "OpenGuardKidsTray"; ValueData: """{app}\ogk-agent.exe"" tray"; Flags: uninsdeletevalue

[Code]
var
  InputPage: TInputQueryWizardPage;

procedure InitializeWizard;
begin
  InputPage := CreateInputQueryPage(wpWelcome,
    'Kết nối máy chủ OpenGuard Kids',
    'Nhập thông tin ghép đôi từ trang quản lý của phụ huynh',
    'Vui lòng điền đầy đủ thông tin dưới đây để kích hoạt đồng hành trên máy của trẻ:');
  InputPage.Add('Địa chỉ Server (VD: https://192.168.1.10:8443):', False);
  InputPage.Add('Mã PIN chứng chỉ SHA-256:', False);
  InputPage.Add('Mã ghép 8 ký tự:', False);
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = InputPage.ID then
  begin
    if (Trim(InputPage.Values[0]) = '') or (Trim(InputPage.Values[1]) = '') or (Trim(InputPage.Values[2]) = '') then
    begin
      MsgBox('Vui lòng nhập đầy đủ Địa chỉ Server, Mã PIN và Mã ghép.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

function GetServer(Param: String): String; begin Result := Trim(InputPage.Values[0]); end;
function GetPin(Param: String): String;    begin Result := Trim(InputPage.Values[1]); end;
function GetCode(Param: String): String;   begin Result := Trim(InputPage.Values[2]); end;

[Run]
Filename: "icacls.exe"; Parameters: """{app}"" /inheritance:r /grant:r ""SYSTEM:(OI)(CI)F"" ""Administrators:(OI)(CI)F"" ""Users:(OI)(CI)RX"""; Flags: runhidden waituntilterminated
Filename: "{app}\ogk-agent.exe"; Parameters: "enroll --server ""{code:GetServer}"" --pin ""{code:GetPin}"" --code ""{code:GetCode}"""; Flags: runhidden waituntilterminated
Filename: "{app}\ogk-agent.exe"; Parameters: "service install"; Flags: runhidden waituntilterminated
Filename: "sc.exe"; Parameters: "failure OpenGuardKids reset= 86400 actions= restart/5000/restart/5000/restart/30000"; Flags: runhidden waituntilterminated
Filename: "sc.exe"; Parameters: "config OpenGuardKids start= auto"; Flags: runhidden waituntilterminated
Filename: "{app}\ogk-agent.exe"; Parameters: "net-setup"; Flags: runhidden waituntilterminated
Filename: "sc.exe"; Parameters: "start OpenGuardKids"; Flags: runhidden waituntilterminated
Filename: "{app}\ogk-agent.exe"; Parameters: "tray"; Flags: nowait postinstall skipifsilent