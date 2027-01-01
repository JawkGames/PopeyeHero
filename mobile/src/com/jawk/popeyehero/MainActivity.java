package com.jawk.popeyehero;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView game;
    private Object billingBridge;

    // Same-origin HTTPS lets modules, fetch and localStorage work offline.
    // The APK has no network permission and never passes requests to a server.
    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }

    private static String mime(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": case "map": return "application/json";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "otf": return "font/otf";
            case "glb": return "model/gltf-binary";
            case "gltf": return "model/gltf+json";
            case "wasm": return "application/wasm";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "avif": return "image/avif";
            case "svg": return "image/svg+xml";
            case "ogg": return "audio/ogg";
            case "mp3": return "audio/mpeg";
            case "m4a": return "audio/mp4";
            case "wav": return "audio/wav";
            default: return "application/octet-stream";
        }
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404,
                "Not Found", Collections.<String,String>emptyMap(), null);
    }

    private final class OfflineClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !local(request.getUrl());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if (!local(uri) || path == null || !path.startsWith("/") ||
                    path.contains("..") || path.indexOf('\\') >= 0) return missing();
            path = path.length() == 1 ? "index.html" : path.substring(1);
            try {
                InputStream data = getAssets().open(path);
                String type = mime(path);
                String charset = type.startsWith("text/") || type.endsWith("json") ? "UTF-8" : null;
                return new WebResourceResponse(type, charset, 200, "OK",
                        Collections.singletonMap("Cache-Control", "no-store"), data);
            } catch (IOException ex) {
                return missing();
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        game = new WebView(this);
        game.setBackgroundColor(0xff43bee6);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        WebSettings options = game.getSettings();
        options.setAllowFileAccess(false);
        options.setAllowContentAccess(false);
        options.setBlockNetworkLoads(true);
        options.setJavaScriptEnabled(true);
        options.setDomStorageEnabled(true);
        options.setMediaPlaybackRequiresUserGesture(false);
        options.setSupportZoom(false);
        options.setTextZoom(100);
        game.setWebChromeClient(new WebChromeClient());
        game.setWebViewClient(new OfflineClient());
        attachAds();
        attachBilling();
        setContentView(game);
        immersive();
        game.loadUrl(START);
    }

    // AdMob köprüsü (AdBridge) yalnız Gradle derlemesinde vardır; offline build.sh'de oyun reklamsız açılır.
    private void attachAds() {
        try {
            Object bridge = Class.forName("com.jawk.popeyehero.AdBridge")
                .getConstructor(Activity.class, WebView.class).newInstance(this, game);
            game.addJavascriptInterface(bridge, "HeroAds");
        } catch (Throwable ignored) {
        }
    }

    // Play catalog is optional; the offline APK remains buildable without Billing.
    private void attachBilling() {
        try {
            billingBridge = Class.forName("com.jawk.popeyehero.BillingBridge")
                .getConstructor(Activity.class, WebView.class).newInstance(this, game);
            game.addJavascriptInterface(billingBridge, "HeroBilling");
        } catch (Throwable ignored) {}
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    private void dispatch(String event) {
        if (game != null) game.evaluateJavascript(
            "window.dispatchEvent(new Event('" + event + "'))", null);
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        dispatch("androidback");
    }
    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        immersive();
        dispatch("androidresume");
        if (billingBridge != null) {
            try { billingBridge.getClass().getMethod("refreshOwned").invoke(billingBridge); }
            catch (Throwable ignored) {}
        }
    }
    @Override protected void onPause() {
        dispatch("androidpause");
        game.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        if (billingBridge != null) {
            try { billingBridge.getClass().getMethod("destroy").invoke(billingBridge); }
            catch (Throwable ignored) {}
            billingBridge = null;
        }
        game.stopLoading();
        game.destroy();
        game = null;
        super.onDestroy();
    }
}
