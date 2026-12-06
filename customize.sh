SKIPUNZIP=0

ui_print "- Installing App Vibration Control v1.2.0..."

mkdir -p /data/adb/app_vibration_control
chmod 700 /data/adb/app_vibration_control
touch /data/adb/app_vibration_control/blocked.tsv
chmod 600 /data/adb/app_vibration_control/blocked.tsv

set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/service.sh" 0 0 0755
set_perm "$MODPATH/control.sh" 0 0 0755
set_perm "$MODPATH/action.sh" 0 0 0755
set_perm "$MODPATH/uninstall.sh" 0 0 0755

touch "$MODPATH/skip_mount"
ui_print "- Done! Manage apps anytime from the KernelSU / APatch WebUI."
