#!/system/bin/sh
# App Vibration Control — atomic AppOps VIBRATE & hardware haptics manager
PATH=/system/bin:/system/xbin:/data/adb/ksu/bin:/data/adb/ap/bin:/data/adb/magisk:$PATH
export PATH

BASE=/data/adb/app_vibration_control
mkdir -p "$BASE" || exit 1
chmod 700 "$BASE"
STATE="$BASE/blocked.tsv"
touch "$STATE"
chmod 600 "$STATE"
HW="$BASE/hardware.previous"

fail() { echo "$*" >&2; exit 1; }

exec 9> "$BASE/control.lock"
flock -n 9 9>&9 || fail "Another operation is running. Please retry."

valid_pkg() {
  [ "${#1}" -le 200 ] && echo "$1" | grep -Eq '^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$'
}

protected_pkg() {
  case "$1" in
    android|com.android.systemui|com.android.phone|com.android.shell) return 0 ;;
    *) return 1 ;;
  esac
}

load_installed_cache() {
  INSTALLED_LIST=$(pm list packages --user 0 </dev/null 2>/dev/null | sed 's/^package://')
}

is_installed() {
  if [ -n "${INSTALLED_LIST+x}" ]; then
    echo "$INSTALLED_LIST" | grep -Fxq "$1"
  else
    pm list packages --user 0 </dev/null 2>/dev/null | grep -Fxq "package:$1"
  fi
}

get_mode() {
  cmd appops get --user 0 "$1" VIBRATE </dev/null 2>/dev/null | sed -n 's/.*VIBRATE: \([a-z_]*\).*/\1/p' | head -n 1
}

set_mode() {
  pkg=$1
  target=$2
  try=0
  while [ "$try" -lt 3 ]; do
    if cmd appops set --user 0 "$pkg" VIBRATE "$target" </dev/null >/dev/null 2>&1; then
      got=$(get_mode "$pkg")
      if [ "$got" = "$target" ] || { [ "$target" = "default" ] && [ -z "$got" ]; }; then
        return 0
      fi
    fi
    try=$((try + 1))
    sleep 1
  done
  return 1
}

remove_entry() {
  awk -F '|' -v p="$1" '$1 != p' "$STATE" > "$STATE.tmp" && mv -f "$STATE.tmp" "$STATE"
}

hw_get() {
  settings --user 0 get system hardware_haptic_feedback_intensity </dev/null 2>/dev/null
}

hw_set() {
  val=$1
  try=0
  while [ "$try" -lt 3 ]; do
    case "$val" in
      null) settings --user 0 delete system hardware_haptic_feedback_intensity </dev/null >/dev/null 2>&1 ;;
      0|1|2|3) settings --user 0 put system hardware_haptic_feedback_intensity "$val" </dev/null >/dev/null 2>&1 ;;
      *) return 1 ;;
    esac
    got=$(hw_get)
    if [ "$got" = "$val" ]; then
      return 0
    fi
    try=$((try + 1))
    sleep 1
  done
  return 1
}

hw_restore() {
  [ -f "$HW" ] || return 0
  hw_set "$(cat "$HW")" || return 1
  rm -f "$HW"
}

block_one() {
  p=$1
  valid_pkg "$p" || return 1
  protected_pkg "$p" && return 1
  is_installed "$p" || return 2
  if ! awk -F '|' -v p="$p" '$1 == p {found=1} END {exit !found}' "$STATE"; then
    old=$(get_mode "$p")
    case "$old" in allow|default|foreground|deny) ;; *) old=default ;; esac
    printf '%s|%s\n' "$p" "$old" >> "$STATE"
  fi
  set_mode "$p" ignore || return 1
  return 0
}

case "$1" in
  hardware-status)
    if [ -f "$HW" ] || [ "$(hw_get)" = "0" ]; then echo enabled; else echo disabled; fi
    ;;
  hardware-on)
    if [ ! -f "$HW" ]; then
      old=$(hw_get)
      case "$old" in null|0|1|2|3) ;; *) fail "Failed to read current hardware haptic setting." ;; esac
      umask 077
      printf '%s\n' "$old" > "$HW.tmp" && mv -f "$HW.tmp" "$HW" || fail "Failed to save backup."
    fi
    hw_set 0 || fail "Failed to mute hardware haptics; backup preserved."
    ;;
  hardware-off)
    if [ -f "$HW" ]; then old=$(cat "$HW"); else old=$(hw_get); fi
    case "$old" in 0|"") old=2 ;; esac
    hw_set "$old" || fail "Failed to restore hardware haptics; backup preserved."
    rm -f "$HW"
    ;;
  list)
    pm list packages -3 --user 0 </dev/null 2>/dev/null | sed 's/^package://' | sort
    ;;
  list-all)
    pm list packages --user 0 </dev/null 2>/dev/null | sed 's/^package://' | awk '
      $0 != "android" && $0 != "com.android.systemui" && $0 != "com.android.phone" && $0 != "com.android.shell"
    ' | sort
    ;;
  status)
    cat "$STATE"
    ;;
  block)
    p=$2
    valid_pkg "$p" || fail "Invalid package name."
    protected_pkg "$p" && fail "Core system package is protected."
    is_installed "$p" || fail "Package is not installed for user 0."
    block_one "$p" || fail "Rule saved but could not be applied; try Re-apply."
    ;;
  unblock)
    p=$2
    valid_pkg "$p" || fail "Invalid package name."
    old=$(awk -F '|' -v p="$p" '$1 == p {print $2; exit}' "$STATE")
    [ -n "$old" ] || fail "Package is not in the blocked list."
    if is_installed "$p"; then
      set_mode "$p" "$old" || fail "Failed to restore previous permission; record kept."
    fi
    remove_entry "$p" || fail "Failed to update state file."
    ;;
  import-batch)
    shift
    load_installed_cache
    applied=0
    skipped=0
    failed=0
    for p in "$@"; do
      valid_pkg "$p" || { failed=$((failed + 1)); continue; }
      block_one "$p"
      rc=$?
      if [ "$rc" -eq 0 ]; then applied=$((applied + 1))
      elif [ "$rc" -eq 2 ]; then skipped=$((skipped + 1))
      else failed=$((failed + 1)); fi
    done
    printf 'applied=%s\nskipped=%s\nfailed=%s\n' "$applied" "$skipped" "$failed"
    ;;
  apply|restore)
    action=$1
    errors=0
    load_installed_cache
    if [ "$action" = "restore" ]; then
      hw_restore || { echo "Hardware haptic setting could not be restored." >&2; errors=1; }
    elif [ -f "$HW" ]; then
      hw_set 0 || { echo "Hardware haptic setting could not be applied." >&2; errors=1; }
    fi
    cp "$STATE" "$BASE/work.tsv" || exit 1
    while IFS='|' read -r p old; do
      [ -n "$p" ] || continue
      valid_pkg "$p" || { errors=1; continue; }
      case "$old" in allow|default|foreground|deny) ;; *) errors=1; continue ;; esac
      if is_installed "$p"; then
        wanted=ignore
        [ "$action" = "restore" ] && wanted=$old
        if ! set_mode "$p" "$wanted"; then
          echo "Failed: $p" >&2
          errors=1
          continue
        fi
      fi
      [ "$action" = "restore" ] && remove_entry "$p"
    done < "$BASE/work.tsv"
    rm -f "$BASE/work.tsv"
    [ "$errors" -eq 0 ] && echo "ok action=$action"
    exit "$errors"
    ;;
  *)
    fail "Unknown action."
    ;;
esac
