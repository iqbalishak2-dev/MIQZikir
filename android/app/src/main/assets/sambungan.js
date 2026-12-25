/* Sambungan Zikirku web <-> APK. Hanya guna id elemen: #counter #tap #cUndo #dlg .cbot */
(() => {
  if (window.__zk) { window.__zk.semak(); return; }
  const $ = id => document.getElementById(id), kaunter = $('counter'), dlg = $('dlg');
  if (!kaunter || !$('tap') || !$('cUndo') || !dlg) { ZK.aktif(false); ZK.takPadan(); return; }

  // Getaran web dihantar ke telefon, dikuatkan supaya terasa tanpa melihat skrin
  const getar = p => { ZK.getar((Array.isArray(p) ? p.map(x => x * 3) : [Math.max(40, p)]).join(',')); return true; };
  Object.defineProperty(navigator, 'vibrate', { value: getar, configurable: true });

  // WebView tak boleh simpan fail blob sendiri: hantar ke folder Download
  const klik = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.startsWith('blob:')) {
      const nama = this.download;
      fetch(this.href).then(r => r.text()).then(t => ZK.simpan(nama, t));
    } else klik.call(this);
  };

  let hidup = true, hitam = false, sentuh = 0;
  try { hidup = localStorage.getItem('zikirku-apk-volume') !== '0'; } catch (e) {}

  const baris = document.createElement('div');
  baris.className = 'cbot'; baris.style.paddingTop = '0';
  const bVol = document.createElement('button'), bHitam = document.createElement('button');
  bVol.id = 'zkVol'; bHitam.id = 'zkHitam'; bHitam.textContent = 'Skrin hitam';
  baris.append(bVol, bHitam); kaunter.append(baris);

  const tirai = document.createElement('div');
  tirai.id = 'zkTirai';
  tirai.style.cssText = 'position:fixed;inset:0;z-index:99;background:#000;display:none;place-content:center;text-align:center;font-size:15px;color:#8a8a8a;padding:24px';
  tirai.innerHTML = '<span style="transition:opacity 1s">Kira dengan butang volume.<br>Tekan skrin dua kali untuk keluar.</span>';
  document.body.append(tirai);
  const nota = tirai.firstChild; let tm;

  const buka = () => kaunter.classList.contains('on') && !dlg.open;
  function setHitam(v) {
    if (v === hitam) return;
    hitam = v; tirai.style.display = v ? 'grid' : 'none'; ZK.hitam(v);
    clearTimeout(tm); nota.style.opacity = 1;
    if (v) tm = setTimeout(() => nota.style.opacity = 0, 4000);
  }
  function semak() {
    if (hitam && !buka()) setHitam(false);
    bVol.textContent = 'Butang volume: ' + (hidup ? 'Hidup' : 'Mati');
    bVol.setAttribute('aria-pressed', hidup);
    ZK.aktif(hidup && buka());
  }
  function setVol(v) {
    hidup = v; try { localStorage.setItem('zikirku-apk-volume', v ? '1' : '0'); } catch (e) {}
    semak();
  }
  bVol.onclick = () => setVol(!hidup);
  bHitam.onclick = () => { if (!hidup) setVol(true); setHitam(true); };
  tirai.onclick = e => {
    if (e.timeStamp - sentuh < 450) { sentuh = 0; setHitam(false); }
    else { sentuh = e.timeStamp; nota.style.opacity = 1; clearTimeout(tm); tm = setTimeout(() => nota.style.opacity = 0, 2500); }
  };
  const mo = new MutationObserver(semak);
  mo.observe(kaunter, { attributes: true, attributeFilter: ['class'] });
  mo.observe(dlg, { attributes: true, attributeFilter: ['open'] });

  window.__zk = {
    semak,
    keluarHitam: () => setHitam(false),
    volume(arah) {
      if (!hidup || !buka()) return;
      if (arah > 0) $('tap').click();
      else { $('cUndo').click(); ZK.getar('30,70,30'); }
    }
  };
  semak();
})();
