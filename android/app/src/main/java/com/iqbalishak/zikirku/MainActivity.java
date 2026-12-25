package com.iqbalishak.zikirku;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Membuka Zikirku web dan menyambungkan butang volume kepada kiraan. */
public class MainActivity extends Activity {
    private static final String HOS = "iqbalishak2-dev.github.io";
    private static final String LALUAN = "/MIQZikir/";
    private static final String URL_APP = "https://" + HOS + LALUAN;
    private static final int PILIH_FAIL = 1;

    private FrameLayout akar;
    private WebView web;
    private String sambungan;
    private volatile boolean volumeAktif;
    private boolean volumeDitelan, hitam;
    private ValueCallback<Uri[]> failDipilih;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        try (InputStream in = getAssets().open("sambungan.js")) {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
            sambungan = o.toString("UTF-8");
        } catch (IOException e) { throw new IllegalStateException(e); }

        akar = new FrameLayout(this);
        akar.setBackgroundColor(getColor(R.color.hijau));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            akar.setOnApplyWindowInsetsListener((v, in) -> {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                if (hitam) v.setPadding(0, 0, 0, 0);
                else v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(akar);

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.hijau));
        akar.addView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Jambatan(), "ZK");
        web.setWebViewClient(new Klien());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (failDipilih != null) failDipilih.onReceiveValue(null);
                failDipilih = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, PILIH_FAIL); return true; }
                catch (ActivityNotFoundException e) { failDipilih = null; return false; }
            }
        });
        web.loadUrl(URL_APP);
    }

    @Override protected void onActivityResult(int kod, int hasil, Intent data) {
        if (kod != PILIH_FAIL || failDipilih == null) return;
        failDipilih.onReceiveValue(hasil == RESULT_OK && data != null && data.getData() != null
                ? new Uri[]{data.getData()} : null);
        failDipilih = null;
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) {
                if (e.getRepeatCount() > 0) { if (volumeDitelan) return true; }
                else {
                    volumeDitelan = volumeAktif;
                    if (volumeAktif) js("__zk.volume(" + (k == KeyEvent.KEYCODE_VOLUME_UP ? 1 : -1) + ")");
                }
            }
            if (volumeDitelan) return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override public void onBackPressed() {
        if (hitam) js("__zk.keluarHitam()");
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onStop() { web.onPause(); super.onStop(); }
    @Override protected void onDestroy() { akar.removeAllViews(); web.destroy(); super.onDestroy(); }

    private void js(String kod) { web.evaluateJavascript(kod, null); }

    private void setHitam(boolean v) {
        hitam = v;
        akar.setBackgroundColor(v ? Color.BLACK : getColor(R.color.hijau));
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.screenBrightness = v ? 0.01f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        getWindow().setAttributes(p);
        if (v) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (v) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(v ? View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
        }
        akar.requestApplyInsets();
    }

    private final class Jambatan {
        @JavascriptInterface public void aktif(boolean v) { volumeAktif = v; }
        @JavascriptInterface public void hitam(boolean v) { runOnUiThread(() -> setHitam(v)); }
        @JavascriptInterface public void getar(String corak) {
            Vibrator g = getSystemService(Vibrator.class);
            if (g == null || !g.hasVibrator()) return;
            String[] a = corak.split(",");
            long[] t = new long[a.length + 1];
            for (int i = 0; i < a.length; i++) t[i + 1] = Math.min(1000, Math.max(0, (long) Double.parseDouble(a[i])));
            g.vibrate(VibrationEffect.createWaveform(t, -1));
        }
        @JavascriptInterface public void takPadan() {
            runOnUiThread(() -> Toast.makeText(MainActivity.this,
                    "Butang volume perlukan versi APK baru", Toast.LENGTH_LONG).show());
        }
        @JavascriptInterface public void simpan(String nama, String isi) {
            String mesej;
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, nama);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new IOException("insert");
                try (OutputStream o = getContentResolver().openOutputStream(u)) {
                    if (o == null) throw new IOException("buka");
                    o.write(isi.getBytes(StandardCharsets.UTF_8));
                }
                mesej = "Disimpan dalam folder Download";
            } catch (Exception e) { mesej = "Gagal simpan. Guna Salin backup."; }
            String m = mesej;
            runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_LONG).show());
        }
    }

    private final class Klien extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame()) return false;
            Uri u = r.getUrl();
            if ("https".equals(u.getScheme()) && HOS.equals(u.getHost())
                    && u.getPath() != null && u.getPath().startsWith(LALUAN)) return false;
            if ("https".equals(u.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                catch (ActivityNotFoundException e) { Toast.makeText(MainActivity.this, "Tiada app untuk membuka link", Toast.LENGTH_SHORT).show(); }
            }
            return true;
        }
        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) {
            volumeAktif = false;
            if (hitam) setHitam(false);
        }
        @Override public void onPageFinished(WebView v, String url) {
            if (url != null && url.startsWith(URL_APP)) js("if(document.getElementById('counter')){" + sambungan + "}");
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            android.util.Log.w("Zikirku", "Gagal muat: " + e.getErrorCode() + " " + e.getDescription());
            v.loadDataWithBaseURL(URL_APP, "<meta name=viewport content='width=device-width'>"
                    + "<body style='background:#0f2e2a;color:#f6f1e6;font:18px sans-serif;display:grid;place-content:center;text-align:center;min-height:90vh;padding:24px'>"
                    + "<p>Zikirku perlukan internet untuk kali pertama dibuka.</p>"
                    + "<p><a style='color:#e6c36a' href='" + URL_APP + "'>Cuba lagi</a></p>"
                    + "<script>setTimeout(function(){location.replace('" + URL_APP + "')},5000)</script>", "text/html", "utf-8", URL_APP);
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }
}
