'use strict';
(() => {
  const CTRL = '/data/adb/modules/app_vibration_control/control.sh';
  let counter = 0, packages = [], blocked = new Set(), labels = {}, busy = false, hardware = false;
  let lang = (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';

  const $ = id => document.getElementById(id);
  const valid = p => p.length <= 200 && /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/.test(p);

  const i18n = {
    en: {
      badge: 'KERNELSU · APPOPS VIBRATE',
      title: 'Vibration Control',
      subtitle: 'Choose which apps cannot trigger vibration.',
      notice: 'Checked apps have <strong>all vibrations</strong> (including notifications and in-app haptics) blocked via Android AppOps. Sound is untouched. Zero background daemon or battery usage.',
      reapply: 'Re-apply Rules',
      refresh: 'Refresh',
      hwTitle: 'Lockscreen & Hardware Haptics',
      hwSub: 'Checked = vibration enabled · Unchecked = muted (0).',
      hwPin: 'Controls hardware_haptic_feedback_intensity (PIN pad, fingerprint & hardware feedback on supported ROMs).',
      hwKeep: 'Calls, alarms, and notification settings are separate categories and remain unchanged.',
      sysTitle: 'Show System Apps',
      sysSub: 'Include preinstalled apps (core OS packages stay protected).',
      searchPh: 'Search app name or package…',
      backupTitle: 'ROM Migration · Backup & Restore',
      backupDesc: 'Export your blocked list as JSON, copy it off-device, and paste + Import after flashing a new ROM. Uninstalled apps are skipped safely.',
      exportBtn: 'Export',
      copyBtn: 'Copy Text',
      importBtn: 'Import',
      restoreTitle: 'Remove All Blocks & Uninstall Note',
      restoreDesc: 'Simply disabling a KernelSU module does not revert Android AppOps permissions on its own: use the button below before disabling, or uninstall the module normally to auto-restore.',
      restoreBtn: 'Restore All Permissions',
      footer: 'v1.2.0 · Offline · Zero background battery drain',
      statusBlocked: 'Vibration blocked',
      statusAllowed: 'Not blocked',
      statusMissing: 'Not currently installed',
      countMsg: n => `${n} app(s) blocked. Checked = vibration muted.`,
      blockedMsg: 'Vibration blocked.',
      unblockedMsg: 'Previous permission restored.',
      hwMuted: 'Lockscreen/hardware haptics muted.',
      hwEnabled: 'Lockscreen/hardware haptics enabled.',
      reapplied: 'Rules re-applied to installed apps.',
      exported: 'Backup ready. Copy and store it off-device.',
      copied: 'Copied to clipboard.',
      selectCopy: 'Text selected — long-press and tap Copy.',
      badBackup: 'Invalid backup format.',
      imported: (a, s, f) => `Imported: ${a} applied, ${s} skipped (not installed)${f ? `, ${f} failed` : ''}.`,
      confirmRestore: 'Restore original vibration permissions for all blocked apps?',
      restored: 'All blocks removed. You can safely disable the module now.',
      noKsu: 'Open this panel from the WebUI button inside KernelSU / APatch.'
    },
    tr: {
      badge: 'KERNELSU · APPOPS TİTREŞİM',
      title: 'Titreşim Kontrolü',
      subtitle: 'Hangi uygulamalar sessiz (titreşimsiz) kalsın?',
      notice: 'İşaretlediğin uygulamanın <strong>tüm titreşimleri</strong> (bildirimler ve uygulama içi dokunuşlar dahil) Android AppOps üzerinden kesilir. Sesler değişmez. Arka plan servisi ve pil tüketimi sıfırdır.',
      reapply: 'Tekrar Uygula',
      refresh: 'Yenile',
      hwTitle: 'Kilit Ekranı ve Donanım Titreşimleri',
      hwSub: 'İşaretli = titreşim açık · İşaretsiz = titreşim engelli (0).',
      hwPin: 'hardware_haptic_feedback_intensity ayarını yönetir (PIN tuş takımı, parmak izi ve donanım geri bildirimi).',
      hwKeep: 'Arama, alarm ve bildirim titreşimleri ayrı kategorilerdir; bu anahtar onları değiştirmez.',
      sysTitle: 'Sistem Uygulamalarını Göster',
      sysSub: 'Ön yüklü uygulamaları listeye dahil et (çekirdek sistem paketleri korunur).',
      searchPh: 'Uygulama adı veya paket ara…',
      backupTitle: 'ROM Değişimi · Yedekle ve Geri Yükle',
      backupDesc: 'Dışa aktar ile listeyi JSON olarak al, telefon dışında sakla. Yeni ROM’da buraya yapıştırıp İçe aktar’a bas; kurulu olmayanlar güvenle atlanır.',
      exportBtn: 'Dışa Aktar',
      copyBtn: 'Metni Kopyala',
      importBtn: 'İçe Aktar',
      restoreTitle: 'Engelleri Kaldırma ve Kaldırma Notu',
      restoreDesc: 'Modülü yalnızca devre dışı bırakmak Android AppOps izinlerini tek başına geri almaz: kapatmadan önce aşağıdaki düğmeyi kullanın (modülü tamamen kaldırmak otomatik geri yükler).',
      restoreBtn: 'Tüm Engelleri Kaldır',
      footer: 'v1.2.0 · İnternet kullanmaz · Sıfır arka plan pil tüketimi',
      statusBlocked: 'Titreşim engelli',
      statusAllowed: 'Modül engeli yok',
      statusMissing: 'Şu an kurulu değil',
      countMsg: n => `${n} uygulama seçili. İşaretli kutu = titreşim engelli.`,
      blockedMsg: 'Titreşim engellendi.',
      unblockedMsg: 'Önceki izin geri yüklendi.',
      hwMuted: 'Kilit ekranı titreşimleri kapatıldı.',
      hwEnabled: 'Kilit ekranı titreşimleri açıldı.',
      reapplied: 'Kurulu uygulamalara kurallar yeniden uygulandı.',
      exported: 'Liste hazır. Metni kopyalayıp telefon dışında saklayın.',
      copied: 'Panoya kopyalandı.',
      selectCopy: 'Metin seçildi — basılı tutup Kopyala seçeneğini kullanın.',
      badBackup: 'Yedek biçimi geçersiz.',
      imported: (a, s, f) => `${a} uygulandı, ${s} kurulu olmadığı için atlandı${f ? `, ${f} hata` : ''}.`,
      confirmRestore: 'Bu modülün tüm titreşim engelleri kaldırılsın mı?',
      restored: 'Tüm engeller kaldırıldı. Modülü artık devre dışı bırakabilirsiniz.',
      noKsu: 'Bu paneli KernelSU / APatch içindeki modül WebUI düğmesinden açın.'
    }
  };

  function t(k) { return i18n[lang][k]; }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k === 'notice') el.innerHTML = t(k);
      else if (typeof t(k) === 'string') el.textContent = t(k);
    });
    $('search').placeholder = t('searchPh');
    render();
  }

  function message(text, isErr) {
    $('message').textContent = text;
    $('message').className = isErr ? 'err' : '';
  }

  function exec(command) {
    return new Promise((resolve, reject) => {
      const name = `vib_cb_${Date.now()}_${counter++}`;
      window[name] = (errno, stdout, stderr) => {
        delete window[name];
        Number(errno) === 0 ? resolve(stdout || '') : reject(new Error((stderr || stdout || `Error: ${errno}`).trim()));
      };
      try { ksu.exec(command, '{}', name); }
      catch (e) { delete window[name]; reject(e); }
    });
  }

  async function run(action, args = []) {
    const allowed = ['list', 'list-all', 'status', 'block', 'unblock', 'apply', 'restore', 'hardware-status', 'hardware-on', 'hardware-off', 'import-batch'];
    if (!allowed.includes(action)) throw new Error('Invalid action.');
    for (const a of args) if (!valid(a)) throw new Error('Invalid package name.');
    const quoted = args.map(a => `'${a}'`).join(' ');
    return exec(`sh ${CTRL} ${action}${quoted ? ' ' + quoted : ''}`);
  }

  async function task(fn) {
    if (busy) return;
    busy = true;
    document.querySelectorAll('button,input[type=checkbox]').forEach(x => { if (x.id !== 'langBtn') x.disabled = true; });
    try { await fn(); }
    catch (e) { message(e.message || String(e), true); }
    finally {
      busy = false;
      document.querySelectorAll('button,input[type=checkbox]').forEach(x => x.disabled = false);
    }
  }

  function render() {
    const locale = lang === 'tr' ? 'tr' : 'en';
    const term = $('search').value.toLocaleLowerCase(locale);
    $('apps').replaceChildren();
    const all = [...new Set([...packages, ...blocked])].sort((a, b) =>
      Number(blocked.has(b)) - Number(blocked.has(a)) || (labels[a] || a).localeCompare(labels[b] || b, locale)
    );
    const frag = document.createDocumentFragment();
    for (const p of all) {
      if (term && !`${labels[p] || ''} ${p}`.toLocaleLowerCase(locale).includes(term)) continue;
      const row = document.createElement('label');
      row.className = 'app';
      const text = document.createElement('div');
      const title = document.createElement('strong');
      const sub = document.createElement('small');
      title.textContent = labels[p] || p;
      sub.textContent = `${p} · ${packages.includes(p) ? (blocked.has(p) ? t('statusBlocked') : t('statusAllowed')) : t('statusMissing')}`;
      text.append(title, sub);
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = blocked.has(p);
      check.disabled = busy;
      check.onchange = () => {
        const enable = check.checked;
        task(async () => {
          try {
            await run(enable ? 'block' : 'unblock', [p]);
            await refresh();
            message(enable ? t('blockedMsg') : t('unblockedMsg'), false);
          } catch (e) { await refresh(); throw e; }
        });
      };
      row.append(text, check);
      frag.append(row);
    }
    $('apps').append(frag);
  }

  async function refresh() {
    const listCmd = $('sysToggle').checked ? 'list-all' : 'list';
    packages = (await run(listCmd)).trim().split(/\r?\n/).filter(valid);
    blocked = new Set((await run('status')).split(/\r?\n/).map(x => x.split('|')[0]).filter(valid));
    try {
      if (typeof ksu.getPackagesInfo === 'function') {
        const missing = packages.filter(p => !labels[p]);
        for (let i = 0; i < missing.length; i += 100) {
          const chunk = missing.slice(i, i + 100);
          for (const item of JSON.parse(ksu.getPackagesInfo(JSON.stringify(chunk)))) {
            if (item && item.appLabel) labels[item.packageName] = item.appLabel;
          }
        }
      }
    } catch (_) {}
    hardware = (await run('hardware-status')).trim() === 'enabled';
    $('hardware').checked = !hardware;
    render();
    message(t('countMsg')(blocked.size), false);
  }

  $('langBtn').onclick = () => {
    lang = lang === 'tr' ? 'en' : 'tr';
    applyLang();
    if (typeof ksu !== 'undefined') message(t('countMsg')(blocked.size), false);
  };

  $('sysToggle').onchange = () => task(refresh);
  $('search').oninput = render;
  $('refresh').onclick = () => task(refresh);

  $('hardware').onchange = () => {
    const mute = !$('hardware').checked;
    task(async () => {
      try {
        await run(mute ? 'hardware-on' : 'hardware-off');
        await refresh();
        message(mute ? t('hwMuted') : t('hwEnabled'), false);
      } catch (e) { await refresh(); throw e; }
    });
  };

  $('apply').onclick = () => task(async () => {
    await run('apply');
    await refresh();
    message(t('reapplied'), false);
  });

  $('export').onclick = () => task(async () => {
    await refresh();
    $('backup').value = JSON.stringify({
      version: 2,
      hardwareFeedbackBlocked: hardware,
      packages: [...blocked].sort()
    }, null, 2);
    message(t('exported'), false);
  });

  $('copy').onclick = () => task(async () => {
    $('backup').focus();
    $('backup').select();
    try { await navigator.clipboard.writeText($('backup').value); message(t('copied'), false); }
    catch (_) {
      if (document.execCommand('copy')) message(t('copied'), false);
      else message(t('selectCopy'), false);
    }
  });

  $('import').onclick = () => task(async () => {
    const raw = $('backup').value.trim();
    if (!raw) throw new Error(t('badBackup'));
    let entries, importedHardware;
    if (raw.startsWith('{')) {
      const data = JSON.parse(raw);
      if (data.version !== 2 || !Array.isArray(data.packages) || typeof data.hardwareFeedbackBlocked !== 'boolean') {
        throw new Error(t('badBackup'));
      }
      entries = data.packages;
      importedHardware = data.hardwareFeedbackBlocked;
    } else {
      entries = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    }
    if (entries.some(p => typeof p !== 'string')) throw new Error(t('badBackup'));
    const items = [...new Set(entries)];
    if (items.length > 1000 || items.some(p => !valid(p))) throw new Error(t('badBackup'));

    let applied = 0, skipped = 0, failed = 0;
    for (let i = 0; i < items.length; i += 50) {
      const out = await run('import-batch', items.slice(i, i + 50));
      out.split(/\r?\n/).forEach(line => {
        const [k, v] = line.split('=');
        if (k === 'applied') applied += Number(v || 0);
        else if (k === 'skipped') skipped += Number(v || 0);
        else if (k === 'failed') failed += Number(v || 0);
      });
    }
    if (importedHardware !== undefined) {
      await run(importedHardware ? 'hardware-on' : 'hardware-off');
    }
    await refresh();
    message(t('imported')(applied, skipped, failed), false);
  });

  $('restore').onclick = () => task(async () => {
    if (!confirm(t('confirmRestore'))) return;
    await run('restore');
    await refresh();
    message(t('restored'), false);
  });

  applyLang();
  if (typeof ksu === 'undefined') message(t('noKsu'), true);
  else task(refresh);
})();
