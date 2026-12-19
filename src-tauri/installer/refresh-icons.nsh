
!macro NSIS_HOOK_POSTINSTALL
  ; In-place upgrades keep the executable path, so Explorer can retain its old icon.
  !insertmacro UPDATEFILEASSOC
!macroend
