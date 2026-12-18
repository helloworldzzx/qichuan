Unicode True
ManifestDPIAware true
ManifestSupportedOS all
RequestExecutionLevel user
SetCompressor /SOLID zlib
CRCCheck force
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!include "WordFunc.nsh"

!define APP "栖川志"
!define GAME "栖川志.exe"
!define WVKEY "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
!ifdef QA_ROOT
  !define APPROOT "${QA_ROOT}\应用"
  !define MENU "${QA_ROOT}\菜单"
  !define DESK "${QA_ROOT}\桌面"
  !define ARP "Software\QichuanInstallerTest-${QA_ID}"
  !define GAMEMUTEX "Local\Qichuan.Verify"
!else
  !define APPROOT "$LOCALAPPDATA\Programs\Qichuan"
  !define MENU "$SMPROGRAMS"
  !define DESK "$DESKTOP"
  !define ARP "Software\Microsoft\Windows\CurrentVersion\Uninstall\Qichuan"
  !define GAMEMUTEX "Local\Qichuan.Desktop"
!endif

Name "${APP}"
Caption "栖川志 · 安装向导"
UninstallCaption "卸载栖川志"
BrandingText "栖川志   ${VERSION}    ·    Windows x64"
OutFile "${OUTPUT}"
InstallDir "${APPROOT}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "${APP}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "FileDescription" "栖川志 · 离线安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "栖川志"

!define MUI_CUSTOMFUNCTION_GUIINIT ChooseShortcut
!define MUI_ABORTWARNING
!define MUI_ICON "qichuan.ico"
!define MUI_UNICON "qichuan.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "wizard.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "wizard.bmp"
!define MUI_WELCOMEPAGE_TITLE "欢迎来到栖川"
!define MUI_WELCOMEPAGE_TEXT "择一处水土，筑一座村庄。在四时流转中，照看乡亲的衣食住行。$\r$\n$\r$\n本次将为当前用户安装《栖川志》${VERSION} 离线版。无需账号，游戏进度保存在本机。$\r$\n$\r$\n如果已安装旧版，请先退出游戏。升级会保留原来的存档和设置。"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_TEXT_TOP "游戏将安装到 $INSTDIR。可选择是否在桌面创建快捷方式。"
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "栖川志已安装"
!define MUI_FINISHPAGE_TEXT "可从开始菜单进入《栖川志》。$\r$\n$\r$\n每一局都会独立保存。换村时按 M 打开舆图，按 Esc 打开游戏设置。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${GAME}"
!define MUI_FINISHPAGE_RUN_TEXT "现在进入栖川"
!insertmacro MUI_PAGE_FINISH

!define MUI_UNCONFIRMPAGE_TEXT_TOP "将移除《栖川志》的程序和快捷方式，保留当前用户的游戏存档和设置。$\r$\n$\r$\n重新安装后可继续游玩。"
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "已卸载栖川志"
!define MUI_FINISHPAGE_TEXT "存档和设置仍保留在这台电脑上。"
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "SimpChinese"

!macro CheckClosed
  System::Call 'kernel32::OpenMutexW(i 0x100000, i 0, w "${GAMEMUTEX}") p.r0'
  ${If} $0 P<> 0
    System::Call 'kernel32::CloseHandle(p r0)'
    MessageBox MB_OK|MB_ICONEXCLAMATION "请先退出《栖川志》，再重新运行安装或卸载程序。" /SD IDOK
    SetErrorLevel 10
    Abort
  ${EndIf}
!macroend

Function .onInit
  SetShellVarContext current
  StrCpy $INSTDIR "${APPROOT}"
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "需要 64 位 Windows 10 或 Windows 11。" /SD IDOK
    SetErrorLevel 11
    Abort
  ${EndIf}
  !insertmacro CheckClosed
  SetRegView 32
  ReadRegStr $0 HKLM "${WVKEY}" "pv"
  ReadRegStr $1 HKCU "${WVKEY}" "pv"
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    ${If} $1 == ""
    ${OrIf} $1 == "0.0.0.0"
      MessageBox MB_OK|MB_ICONEXCLAMATION "未检测到 Microsoft Edge WebView2 运行时。请先从微软官网下载 Evergreen 独立安装程序 (x64)，安装后再运行本程序。$\r$\n$\r$\nhttps://developer.microsoft.com/microsoft-edge/webview2/" /SD IDOK
      SetErrorLevel 12
      Abort
    ${EndIf}
  ${EndIf}
  SetRegView 64
  ReadRegStr $0 HKCU "${ARP}" "DisplayVersion"
  ${If} $0 != ""
    ${VersionCompare} "$0" "${VERSION}" $1
    ${If} $1 == 1
      MessageBox MB_OK|MB_ICONEXCLAMATION "已安装较新版本 $0，已取消此次安装。" /SD IDOK
      SetErrorLevel 13
      Abort
    ${EndIf}
  ${EndIf}
FunctionEnd

Section "栖川志  ·  离线游戏" Core
  SectionIn RO
  !insertmacro CheckClosed
  SetOutPath "$INSTDIR"
  ; Write the new binary next to the old one first. A locked file or a
  ; failed extraction must leave the playable copy in place.
  ClearErrors
  File "/oname=Qichuan.installing" "${BINARY}"
  IfErrors failed
  System::Call 'kernel32::MoveFileExW(w "$INSTDIR\Qichuan.installing", w "$INSTDIR\${GAME}", i 9) i.r0'
  StrCmp $0 0 failed
  File "/oname=第三方声明.txt" "..\qa\installer\Notices.txt"
  WriteUninstaller "$INSTDIR\卸载栖川志.exe"
  CreateShortcut "${MENU}\栖川志.lnk" "$INSTDIR\${GAME}"
  WriteRegStr HKCU "${ARP}" "DisplayName" "栖川志"
  WriteRegStr HKCU "${ARP}" "DisplayIcon" "$INSTDIR\${GAME}"
  WriteRegStr HKCU "${ARP}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${ARP}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${ARP}" "UninstallString" '"$INSTDIR\卸载栖川志.exe"'
  WriteRegStr HKCU "${ARP}" "QuietUninstallString" '"$INSTDIR\卸载栖川志.exe" /S'
  WriteRegDWORD HKCU "${ARP}" "NoModify" 1
  WriteRegDWORD HKCU "${ARP}" "NoRepair" 1
  WriteRegDWORD HKCU "${ARP}" "EstimatedSize" ${KIB}
  Goto done
failed:
  Delete "$INSTDIR\Qichuan.installing"
  MessageBox MB_OK|MB_ICONSTOP "无法写入游戏程序。请退出正在运行的游戏并检查磁盘空间，再试一次。" /SD IDOK
  SetErrorLevel 14
  Abort
done:
SectionEnd
Section "创建桌面快捷方式" Shortcut
  CreateShortcut "${DESK}\栖川志.lnk" "$INSTDIR\${GAME}"
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${Core} "安装游戏本体和开始菜单入口。存档与安装目录分开保存。"
  !insertmacro MUI_DESCRIPTION_TEXT ${Shortcut} "在当前用户的桌面放置一个游戏快捷方式。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function ChooseShortcut
  ; Preserve a player's decision to omit the desktop link on upgrade.
  ReadRegStr $0 HKCU "${ARP}" "DisplayVersion"
  ${If} $0 != ""
  ${AndIfNot} ${FileExists} "${DESK}\栖川志.lnk"
    !insertmacro UnselectSection ${Shortcut}
  ${EndIf}
FunctionEnd

Function un.onInit
  SetShellVarContext current
  SetRegView 64
  ${If} $INSTDIR != "${APPROOT}"
    SetErrorLevel 15
    Abort
  ${EndIf}
  !insertmacro CheckClosed
FunctionEnd

Section "Uninstall"
  !insertmacro CheckClosed
  ClearErrors
  Delete "$INSTDIR\${GAME}"
  IfErrors 0 +4
    MessageBox MB_OK|MB_ICONSTOP "游戏仍在使用中。请关闭游戏后重试。" /SD IDOK
    SetErrorLevel 16
    Abort
  Delete "${MENU}\栖川志.lnk"
  Delete "${DESK}\栖川志.lnk"
  Delete "$INSTDIR\第三方声明.txt"
  Delete "$INSTDIR\卸载栖川志.exe"
  DeleteRegKey HKCU "${ARP}"
  RMDir "$INSTDIR"
SectionEnd
