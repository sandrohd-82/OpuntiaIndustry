package com.opuntiaindustry.haccpcampo;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

public class MainActivity extends AppCompatActivity {
    private static final String START_URL = "https://www.opuntiaindustry.com/app/dashboard";
    private WebView webView;

    public class NativeBridge {
        @JavascriptInterface
        public String getFcmToken() {
            return getSharedPreferences("opuntia", MODE_PRIVATE).getString("fcm_token", "");
        }

        @JavascriptInterface
        public void requestChatPush() {
            runOnUiThread(() -> chiediPermessoNotifiche());
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        webView.addJavascriptInterface(new NativeBridge(), "OpuntiaNative");
        webView.setWebViewClient(new WebViewClient());
        webView.loadUrl(urlDaIntent(getIntent()));

        chiediPermessoNotifiche();
        registraTokenFirebase();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (webView != null) webView.loadUrl(urlDaIntent(intent));
    }

    private String urlDaIntent(Intent intent) {
        if (intent != null) {
            String href = intent.getStringExtra("href");
            if (href != null && href.startsWith("https://www.opuntiaindustry.com/")) {
                return href;
            }
            if (intent.getData() != null) {
                String data = intent.getData().toString();
                if (data.startsWith("https://www.opuntiaindustry.com/")) {
                    return data;
                }
            }
        }
        return START_URL;
    }

    private void chiediPermessoNotifiche() {
        if (Build.VERSION.SDK_INT < 33) return;
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            == PackageManager.PERMISSION_GRANTED) {
            return;
        }
        ActivityCompat.requestPermissions(
            this,
            new String[] { Manifest.permission.POST_NOTIFICATIONS },
            71
        );
    }

    private void registraTokenFirebase() {
        try {
            Class<?> messaging = Class.forName("com.google.firebase.messaging.FirebaseMessaging");
            Object instance = messaging.getMethod("getInstance").invoke(null);
            Object task = messaging.getMethod("getToken").invoke(instance);
            Object listener = java.lang.reflect.Proxy.newProxyInstance(
                Class.forName("com.google.android.gms.tasks.OnSuccessListener").getClassLoader(),
                new Class<?>[] { Class.forName("com.google.android.gms.tasks.OnSuccessListener") },
                (proxy, method, args) -> {
                    if ("onSuccess".equals(method.getName()) && args != null && args[0] != null) {
                        getSharedPreferences("opuntia", MODE_PRIVATE)
                            .edit()
                            .putString("fcm_token", String.valueOf(args[0]))
                            .apply();
                    }
                    return null;
                }
            );
            task.getClass()
                .getMethod(
                    "addOnSuccessListener",
                    Class.forName("com.google.android.gms.tasks.OnSuccessListener")
                )
                .invoke(task, listener);
        } catch (Throwable ignored) {
            /* senza SDK Firebase il token resta vuoto */
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }
}
