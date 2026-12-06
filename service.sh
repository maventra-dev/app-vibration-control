#!/system/bin/sh
# App Vibration Control — FBE-safe boot re-application (zero background daemon)
MODDIR=${0%/*}
PATH=/system/bin:/system/xbin:/data/adb/ksu/bin:/data/adb/ap/bin:/data/adb/magisk:$PATH
export PATH

while [ "$(getprop sys.boot_completed)" != "1" ]; do
  [ -e "$MODDIR/disable" ] || [ -e "$MODDIR/remove" ] && exit 0
  sleep 3
done

# Wait until both SettingsProvider (User 0) and AppOpsService accept Binder transactions (fixes FBE/Direct Boot race)
i=0
while [ "$i" -lt 40 ]; do
  [ -e "$MODDIR/disable" ] || [ -e "$MODDIR/remove" ] && exit 0
  if settings --user 0 get system haptic_feedback_enabled </dev/null >/dev/null 2>&1 && \
     cmd appops get --user 0 android VIBRATE </dev/null >/dev/null 2>&1; then
    break
  fi
  i=$((i + 1))
  sleep 3
done

mkdir -p /data/adb/app_vibration_control
chmod 700 /data/adb/app_vibration_control
out=$(sh "$MODDIR/control.sh" apply </dev/null 2>&1)
printf '%s\n' "$out" > /data/adb/app_vibration_control/boot.log
