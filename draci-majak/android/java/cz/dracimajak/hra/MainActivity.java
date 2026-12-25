package cz.dracimajak.hra;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;

/** Tenký obal: hra je jeden HTML soubor v assets, sem patří jen hlas, vibrace, uložení a celá obrazovka. */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private static final String PAGE = "file:///android_asset/index.html";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean voiceReady = false;
    private volatile String voiceState = "načítá se";
    private volatile int utterance = 0;
    /** Věta vyžádaná dřív, než se hlas načetl. */
    private volatile String waiting = null;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 18, 56));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !url.startsWith(PAGE);
            }
        });
        web.addJavascriptInterface(new Bridge(), "DraciMajak");
        setContentView(web);
        fullscreen();
        tts = new TextToSpeech(this, this);
        web.loadUrl(PAGE);
    }

    @Override
    public void onInit(int status) {
        if (status != TextToSpeech.SUCCESS || tts == null) { voiceState = "převod textu na řeč není dostupný"; return; }
        int r = tts.setLanguage(new Locale("cs", "CZ"));
        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) { voiceState = "chybí čeština"; return; }
        tts.setSpeechRate(0.95f);
        tts.setPitch(1.12f);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { finished(id); }
            @Override public void onError(String id) { finished(id); }
        });
        voiceState = "čeština připravena";
        voiceReady = true;
        String first = waiting;
        waiting = null;
        if (first != null) tts.speak(first, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(utterance));
    }

    /** Konec věty hlásíme hře jen tehdy, když ji mezitím nenahradila novější. */
    private void finished(final String id) {
        ui.post(new Runnable() {
            @Override public void run() {
                if (web != null && id != null && id.equals(String.valueOf(utterance))) web.evaluateJavascript("window.__voiceDone&&window.__voiceDone()", null);
            }
        });
    }

    private void fullscreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) fullscreen(); }
    @Override protected void onPause() { if (tts != null) tts.stop(); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); fullscreen(); }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__back?window.__back():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) { if (!"true".equals(handled)) moveTaskToBack(true); }
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        if (web != null) { web.removeJavascriptInterface("DraciMajak"); web.destroy(); web = null; }
        super.onDestroy();
    }

    private SharedPreferences store() { return getSharedPreferences("hra", Context.MODE_PRIVATE); }

    /** Metody volané z hry (běží mimo hlavní vlákno). */
    public class Bridge {
        @JavascriptInterface public void speak(String text) {
            final int id = ++utterance;
            TextToSpeech t = tts;
            if (voiceReady && t != null) t.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id));
            else waiting = text;
        }
        @JavascriptInterface public void stop() { utterance++; waiting = null; TextToSpeech t = tts; if (t != null) t.stop(); }
        @JavascriptInterface public String voiceState() { return voiceState; }
        @JavascriptInterface public void save(String json) { store().edit().putString("stav", json).apply(); }
        @JavascriptInterface public String load() { return store().getString("stav", ""); }
        @JavascriptInterface @SuppressWarnings("deprecation") public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) v.vibrate(Math.max(1, Math.min(ms, 120)));
        }
    }
}
