; Tauri's English installer text, reworded where it could lead someone to delete their notes.
; Start from Tauri's own file again if a new version of it adds a message.

; Keeping everything is always the choice selected first. It is the second option when the versions
; differ, and the first one when reinstalling the same version, where the second one uninstalls.
; This lives here because the installer's variables don't exist yet when hooks.nsh is read.
Function StiqKeepByDefault
  ReadRegStr $0 SHCTX "${UNINSTKEY}" "DisplayVersion"
  ${If} $0 != ""
    nsis_tauri_utils::SemverCompare "${VERSION}" $0
    Pop $0
    ${If} $0 <> 0
      StrCpy $ReinstallPageCheck 2
    ${EndIf}
  ${EndIf}
FunctionEnd

LangString addOrReinstall ${LANG_ENGLISH} "Install it again and keep everything"
LangString alreadyInstalled ${LANG_ENGLISH} "Stiq is already installed"
LangString alreadyInstalledLong ${LANG_ENGLISH} "Stiq ${VERSION} is already on this PC."
LangString appRunning ${LANG_ENGLISH} "Stiq is open. Please close it and try again."
LangString noPermissionToCloseApp ${LANG_ENGLISH} "Insufficient permissions to close {{product_name}}, please close it and try again"
LangString appRunningOkKill ${LANG_ENGLISH} "Stiq is open. Click OK to close it and continue."
LangString chooseMaintenanceOption ${LANG_ENGLISH} "Choose what to do."
LangString chooseHowToInstall ${LANG_ENGLISH} "Choose how to install this version."
LangString createDesktop ${LANG_ENGLISH} "Create desktop shortcut"
LangString dontUninstall ${LANG_ENGLISH} "Install over it and keep everything"
LangString dontUninstallDowngrade ${LANG_ENGLISH} "Do not uninstall (Downgrading without uninstall is disabled for this installer)"
LangString failedToKillApp ${LANG_ENGLISH} "Couldn't close Stiq. Please close it and try again."
LangString installingWebview2 ${LANG_ENGLISH} "Installing WebView2..."
LangString newerVersionInstalled ${LANG_ENGLISH} "A newer version of Stiq is already on this PC. We recommend keeping that one."
LangString older ${LANG_ENGLISH} "older"
LangString olderOrUnknownVersionInstalled ${LANG_ENGLISH} "This updates the Stiq already on this PC. Your notes and settings stay as they are."
LangString silentDowngrades ${LANG_ENGLISH} "Downgrades are disabled for this installer, can't proceed with the silent installer, please use the graphical interface installer instead.$\n"
LangString unableToUninstall ${LANG_ENGLISH} "Unable to uninstall!"
LangString uninstallApp ${LANG_ENGLISH} "Uninstall Stiq"
LangString uninstallBeforeInstalling ${LANG_ENGLISH} "Uninstall the current version first"
LangString unknown ${LANG_ENGLISH} "unknown"
LangString webview2AbortError ${LANG_ENGLISH} "Failed to install WebView2! The app can't run without it. Try restarting the installer."
LangString webview2DownloadError ${LANG_ENGLISH} "Error: Downloading WebView2 Failed - $Webview2DownloadResult"
LangString webview2DownloadSuccess ${LANG_ENGLISH} "WebView2 bootstrapper downloaded successfully"
LangString webview2Downloading ${LANG_ENGLISH} "Downloading WebView2 bootstrapper..."
LangString webview2InstallError ${LANG_ENGLISH} "Error: Installing WebView2 failed with exit code $Webview2InstallExitCode"
LangString webview2InstallSuccess ${LANG_ENGLISH} "WebView2 installed successfully"
LangString deleteAppData ${LANG_ENGLISH} "Also delete all my notes and settings"
