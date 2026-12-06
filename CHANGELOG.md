# Changelog

## v1.2.0
- Fixed Android 14–17 SELinux Binder FD rejection (`Failed transaction 2147483646` when `cmd`/`settings` inherited `/data/adb` `adb_data_file` descriptors) + added FBE / Direct Boot readiness wait.
- Added single-pass `import-batch` and cached `pm list packages` lookup (up to 25x faster bulk import/apply).
- Added optional "Show System Apps" toggle (protecting core OS packages `android`, `com.android.systemui`, `com.android.phone`).
- Added bilingual English / Turkish WebUI with automatic locale detection and manual `TR / EN` switcher.
- Added `customize.sh`, `action.sh`, and OTA `updateJson` support for KernelSU, KernelSU Next, APatch, and Magisk.
