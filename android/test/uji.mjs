// Ujian APK sebenar dalam emulator: butang volume melalui adb, keadaan dibaca melalui DevTools WebView
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const PKG = 'com.iqbalishak.zikirku', sh = c => execSync('adb ' + c, { encoding: 'utf8', maxBuffer: 5e7, timeout: 60000 }).trim();
const tidur = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('hasil', { recursive: true });
let ws, id = 0, gagal = 0;
async function sambung() {
  let akhir = '';
  for (let i = 0; i < 30; i++) {
    try {
      const sok = 'webview_devtools_remote_' + sh('shell pidof ' + PKG).split(' ')[0];
      sh('forward tcp:9333 localabstract:' + sok);
      const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page');
      ws = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
      akhir = await js(`location.href+' | '+document.title+' | '+document.readyState+' | ZK '+typeof ZK+' | zk '+typeof window.__zk+' | '+navigator.userAgent`);
      if (await js('!!window.__zk')) return;
    } catch (e) { akhir = 'ralat: ' + (e.message || e.type || e); }
    await tidur(2000);
  }
  console.log(sh('logcat -d').split('\n').filter(l => /chromium|AndroidRuntime|zikirku/i.test(l)).slice(-40).join('\n'));
  throw Error('WebView tak dapat disambung: ' + akhir);
}
const js = x => new Promise((r, j) => {
  const n = ++id, h = e => { const m = JSON.parse(e.data); if (m.id !== n) return; ws.removeEventListener('message', h);
    m.result?.exceptionDetails ? j(Error(JSON.stringify(m.result.exceptionDetails))) : r(m.result?.result?.value); };
  ws.addEventListener('message', h);
  ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true, userGesture: true } }));
  setTimeout(() => j(Error('tamat masa: ' + x)), 15000);
});
const kira = () => js(`(()=>{const s=JSON.parse(localStorage.getItem('zikirku-v1'))||{days:{}},k=Object.keys(s.days).sort().pop();return k?(s.days[k].s1||0):0})()`);
const tekan = async (k, n) => { for (let i = n; i > 0; i -= 20) sh('shell input keyevent ' + Array(Math.min(i, 20)).fill(k).join(' ')); await tidur(1500); };
const vol = () => sh('shell cmd media_session volume --stream 3 --get').match(/volume is (\d+)/)?.[1];
const foto = n => writeFileSync(`hasil/${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 5e7, timeout: 60000 }));
const semak = (n, a, b) => { const ok = a === b; if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'} | ${n} | dapat ${a}, jangka ${b}`); };
const bukaApp = () => sh(`shell am start -W -n ${PKG}/.MainActivity`);
try {
  sh('shell settings put global hide_error_dialogs 1'); sh('shell pm disable-user --user 0 com.google.android.apps.nexuslauncher'); await tidur(30000); // biar emulator tenang dahulu
  bukaApp(); await sambung(); await tidur(3000); foto('1-utama');
  const v0 = vol();
  await js(`openC('s1')`); await tidur(800);
  await tekan(24, 100); semak('100 tekanan volume atas', await kira(), 100); foto('2-kaunter');
  semak('Bunyi tak berubah semasa mengira', vol(), v0);
  semak('Getaran sampai ke sistem', /zikirku/.test(sh('shell dumpsys vibrator_manager')), true);
  await tekan(25, 3); semak('3 tekanan volume bawah', await kira(), 97);
  await tekan(25, 100); semak('Tak turun bawah 0', await kira(), 0);
  await js(`document.getElementById('zkHitam').click()`); await tidur(1500); foto('3-hitam');
  await tekan(24, 33); semak('Kira dalam skrin hitam', await kira(), 33);
  semak('Skrin kekal hidup', /KEEP_SCREEN_ON/.test(sh('shell dumpsys window windows').split(PKG + '/').slice(1).join('')), true);
  sh('shell input tap 300 900'); await tidur(900);
  semak('Satu sentuhan tak keluar', await js(`document.getElementById('zkTirai').style.display`), 'grid');
  sh('shell input keyevent 4'); await tidur(1000);
  semak('Butang back keluar skrin hitam', await js(`document.getElementById('zkTirai').style.display`), 'none');
  semak('Kaunter masih terbuka', await js(`document.getElementById('counter').classList.contains('on')`), true);
  await js(`document.getElementById('cInfo').click()`); await tidur(800);
  await tekan(24, 1); semak('Tak mengira semasa dialog terbuka', await kira(), 33);
  sh('shell input keyevent 4'); await tidur(1000);
  await js(`document.getElementById('zkVol').click()`); await tidur(500);
  const v1 = vol(); await tekan(25, 2);
  semak('Suis mati: kiraan kekal', await kira(), 33);
  semak('Suis mati: bunyi berubah', vol() !== v1, true); foto('4-suis-mati');
  await js(`document.getElementById('zkVol').click()`);
  await js(`{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['{"uji":1}']));a.download='uji-zikirku.json';a.click()}`);
  await tidur(2000); semak('Backup masuk folder Download', /uji-zikirku/.test(sh('shell ls /sdcard/Download')), true);
  semak('Service worker aktif', await js(`navigator.serviceWorker.ready.then(r=>!!r.active)`), true);
  await js('location.reload()').catch(() => {}); await tidur(6000);
  sh('shell svc wifi disable'); sh('shell svc data disable'); await tidur(3000); console.log('internet dimatikan');
  sh(`shell am force-stop ${PKG}`); await tidur(1000); bukaApp(); console.log('app dibuka semula'); await sambung(); await tidur(1500);
  semak('Benar-benar offline', await js(`fetch('https://iqbalishak2-dev.github.io/x'+Date.now(),{mode:'no-cors'}).then(()=>false,()=>true)`), true);
  semak('Offline: kiraan kekal', await kira(), 33);
  await js(`openC('s1')`); await tidur(800); await tekan(24, 1);
  semak('Offline: masih boleh mengira', await kira(), 34); foto('5-offline');
} catch (e) { gagal++; console.log('RALAT', e.message); try { foto('ralat'); } catch {} }
writeFileSync('hasil/logcat.txt', sh('logcat -d -t 1500'));
console.log(gagal ? `${gagal} GAGAL` : 'SEMUA LULUS'); process.exit(gagal ? 1 : 0);
