/* Pink Rainbows Fantasy Android app: the shared web game in a WebView.
   Copyright (C) 2026 Carol and Josh. GPL-3.0-or-later. */
package com.carolweeks.pinkrainbowsfantasy;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.pinkrainbows.local";
    private static final int PICK_SONG = 7;
    private WebView web;
    private TextToSpeech tts;
    private ValueCallback<Uri[]> songCallback;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        web.setWebViewClient(new AssetClient());
        web.setWebChromeClient(new SongPicker());
        web.addJavascriptInterface(new SpeechBridge(), "AppNative");
        setContentView(web);
        tts = new TextToSpeech(this, r -> { if (r == TextToSpeech.SUCCESS) tts.setLanguage(Locale.getDefault()); });
        if (state != null) web.restoreState(state);
        else web.loadUrl("https://" + HOST + "/www/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { if (tts != null) tts.stop(); if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); if (web != null) web.destroy(); super.onDestroy(); }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK_SONG && songCallback != null) {
            Uri uri = (result == RESULT_OK && data != null) ? data.getData() : null;
            songCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
            songCallback = null;
            return;
        }
        super.onActivityResult(request, result, data);
    }

    /** "Add my own song": opens the phone's file chooser for one audio file. */
    private class SongPicker extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (songCallback != null) songCallback.onReceiveValue(null);
            songCallback = callback;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("audio/*");
            try { startActivityForResult(Intent.createChooser(i, "Choose a song"), PICK_SONG); }
            catch (Exception e) { songCallback = null; callback.onReceiveValue(null); return false; }
            return true;
        }
    }

    private class SpeechBridge {
        @JavascriptInterface public void speak(String text, float rate, boolean urgent) {
            if (tts == null) return;
            tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
            tts.speak(text, urgent ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, "pink-rainbows");
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); }
    }

    /** Serves the game from the app's own files; every outside address is blocked. */
    private class AssetClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            String scheme = req.getUrl().getScheme();
            if ("blob".equals(scheme) || "content".equals(scheme)) return null;
            if (!HOST.equals(req.getUrl().getHost()))
                return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", null, null);
            String path = req.getUrl().getPath();
            if (path == null || path.contains(".."))
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
            try {
                InputStream in = getAssets().open(path.substring(1));
                return new WebResourceResponse(mime(path), "utf-8", in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
            }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return !HOST.equals(req.getUrl().getHost()); }
        private String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "application/javascript";
            if (p.endsWith(".css")) return "text/css";
            return "application/octet-stream";
        }
    }
}
