# App Vibration Control

KernelSU / KernelSU Next / APatch / Magisk module to selectively mute **per-app vibrations** (notifications, calls, and in-app haptics) using native Android `AppOps` (`VIBRATE`) without altering sound, plus a dedicated toggle for lockscreen/hardware haptic feedback.

---

## Features (English)

- **Native Per-App Vibration Blocking:** Sets `cmd appops set --user 0 <package> VIBRATE ignore` and records each app's previous permission mode so unblocking or uninstalling cleanly restores original behavior.
- **Lockscreen & Hardware Haptics Toggle:** Controls `hardware_haptic_feedback_intensity` (mutes PIN pad / fingerprint feedback on supported AOSP, LineageOS, Pixel, and HyperOS ROMs while preserving call/alarm vibration settings).
- **Zero Battery Drain:** No background daemon, no polling, no Zygisk hooks, no system partition modifications (`skip_mount`). Re-applies rules once after `SettingsProvider` & `AppOpsService` are ready at boot (FBE / Direct Boot safe on Android 14–17).
- **ROM Migration Backup & Restore:** Export your blocked app list + hardware toggle to JSON and batch-import on a fresh ROM in one click.
- **Bilingual WebUI (EN / TR):** Automatic language detection with instant search, user/system app filter, and app label resolution via KernelSU WebUI API.

### Installation & Uninstall
1. Flash the latest `.zip` from [Releases](https://github.com/maventra-dev/app-vibration-control/releases) in **KernelSU / KernelSU Next / APatch / Magisk**.
2. Open the module's **WebUI** button to toggle apps.
3. Before disabling the module (without uninstalling), click **Restore All Permissions** in the WebUI; normal uninstallation automatically restores all permissions via `uninstall.sh`.

---

## Özellikler (Türkçe)

- **Uygulama Bazlı Titreşim Engelleme:** Seçtiğiniz uygulamaların tüm titreşimlerini (bildirimler ve uygulama içi dokunuşlar dahil) Android `VIBRATE` AppOps izniyle keser; seslere dokunmaz.
- **Kilit Ekranı & Donanım Titreşimi Anahtarı:** `hardware_haptic_feedback_intensity` ayarını yöneterek PIN/parmak izi titreşimlerini kapatır; önceki seviyeyi saklayıp geri yükler.
- **Sıfır Pil Tüketimi ve Android 17 FBE Uyumu:** Arka plan servisi yoktur. Açılışta şifreli depolama (FBE) ve `settings`/`appops` servisleri hazır olana kadar bekleyip kuralları hatasız uygular.
- **ROM Değişimi İçin JSON Yedekleme:** Tek tıkla dışa/içe aktarım (`import-batch` ile hızlı toplu uygulama).

## License
MIT
