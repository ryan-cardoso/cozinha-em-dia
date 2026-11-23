package br.com.cozinhaemdia.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String APP_ROOT = "/assets/web/";
    private static final int OPEN_FILE = 21;
    private static final int CREATE_FILE = 22;

    private WebView browser;
    private ValueCallback<Uri[]> selectedFiles;
    private ExportBridge exports;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout content = new FrameLayout(this);
        content.setBackgroundColor(Color.rgb(247,248,243));
        if (Build.VERSION.SDK_INT >= 35) {
            content.setOnApplyWindowInsetsListener((view,insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        browser = new WebView(this);
        content.addView(browser,new FrameLayout.LayoutParams(-1,-1));
        setContentView(content);
        content.requestApplyInsets();

        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // The system picker grants access to the document selected by the user.
        settings.setAllowContentAccess(true);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        WebViewAssetLoader documents = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                return !isAppUri(request.getUrl());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                if (isAppUri(request.getUrl()) && "GET".equals(request.getMethod())) {
                    WebResourceResponse response = documents.shouldInterceptRequest(request.getUrl());
                    if (response != null && response.getMimeType() != null) {
                        String path = request.getUrl().getPath();
                        if (path != null && (path.endsWith(".mjs") || path.endsWith(".js"))) {
                            response.setMimeType("text/javascript");
                            response.setEncoding("UTF-8");
                        }
                        return response;
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not found",
                    Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        browser.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams request) {
                if (selectedFiles != null) selectedFiles.onReceiveValue(null);
                selectedFiles = result;
                try {
                    startActivityForResult(request.createIntent(),OPEN_FILE);
                } catch (ActivityNotFoundException error) {
                    selectedFiles.onReceiveValue(null);
                    selectedFiles=null;
                    Toast.makeText(MainActivity.this,"O seletor de arquivos não está disponível.",Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });

        exports = new ExportBridge(this);
        exports.attach(browser);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::goBack);
        }
        if (state == null || browser.restoreState(state) == null) browser.loadUrl(ORIGIN+APP_ROOT+"index.html");
    }

    private boolean isAppUri(Uri uri) {
        String path=uri.getPath();
        return "https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getHost()) &&
            uri.getPort()==-1 && path!=null && path.startsWith(APP_ROOT) && !path.contains("..") && !path.contains("\\");
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        browser.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if (request==OPEN_FILE && selectedFiles!=null) {
            ValueCallback<Uri[]> callback=selectedFiles;
            selectedFiles=null;
            callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
        }
        if (request==CREATE_FILE) exports.onDestination(result==RESULT_OK && data!=null ? data.getData() : null);
    }

    void chooseDestination(String filename,String mimeType) {
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mimeType).putExtra(Intent.EXTRA_TITLE,filename);
        startActivityForResult(intent,CREATE_FILE);
    }

    @Override public void onBackPressed() { goBack(); }

    private void goBack() {
        browser.evaluateJavascript(
            "(function(){const d=document.querySelector('dialog[open]');if(d){d.querySelector('[data-action=close-dialog]').click();return true;}return false;})()",
            closed -> { if (!"true".equals(closed)) { if (browser.canGoBack()) browser.goBack(); else finish(); } }
        );
    }

    @Override protected void onDestroy() {
        if (selectedFiles!=null) selectedFiles.onReceiveValue(null);
        exports.close();
        browser.destroy();
        super.onDestroy();
    }
}
