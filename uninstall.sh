#!/system/bin/sh
MODDIR=${0%/*}
sh "$MODDIR/control.sh" restore >/dev/null 2>&1
rm -rf /data/adb/app_vibration_control
