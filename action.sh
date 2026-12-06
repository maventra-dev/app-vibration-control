#!/system/bin/sh
MODDIR=${0%/*}
echo "=== App Vibration Control ==="
sh "$MODDIR/control.sh" apply
count=$(wc -l < /data/adb/app_vibration_control/blocked.tsv 2>/dev/null || echo 0)
hw=$(sh "$MODDIR/control.sh" hardware-status 2>/dev/null)
echo "Blocked apps            : $count"
echo "Lockscreen haptics muted: $hw"
