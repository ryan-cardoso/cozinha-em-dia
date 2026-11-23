package br.com.cozinhaemdia.app;

import android.net.Uri;
import android.util.Base64;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class ExportBridge {
    private static final long MAX_SIZE = 200L*1024*1024;
    private static final int MAX_BLOCK = 48*1024;
    private enum Stage { IDLE, PICKING, WRITING }

    private final MainActivity activity;
    private final ExecutorService writer = Executors.newSingleThreadExecutor();
    // Picker state belongs to the UI thread and the open stream belongs to the writer thread.
    private Stage stage = Stage.IDLE;
    private JavaScriptReplyProxy pickerReply;
    private long expectedSize;
    private OutputStream output;
    private long remaining;

    ExportBridge(MainActivity activity) { this.activity=activity; }

    void attach(WebView view) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(view,"CozinhaArquivo",Collections.singleton(MainActivity.ORIGIN),
            (source,message,origin,mainFrame,reply) -> {
                String contents=message.getData();
                if (mainFrame && MainActivity.ORIGIN.equals(origin.toString()) && contents!=null) receive(contents,reply);
            });
    }

    private void receive(String message,JavaScriptReplyProxy reply) {
        try {
            if (message.length()>MAX_BLOCK*4/3+100) throw new IllegalArgumentException();
            JSONObject value=new JSONObject(message);
            switch (value.getString("action")) {
                case "start": start(value,reply);break;
                case "write": write(value.getString("data"),reply);break;
                case "finish": finish(reply);break;
                case "abort": abort();break;
                default: respond(reply,"error");
            }
        } catch (Exception ignored) {
            if (stage!=Stage.IDLE && pickerReply==reply) abort();
            respond(reply,"error");
        }
    }

    private void start(JSONObject value,JavaScriptReplyProxy reply) throws Exception {
        String name=value.getString("filename");
        long size=value.getLong("size");
        if (stage!=Stage.IDLE || size<=0 || size>MAX_SIZE ||
            !name.matches("cozinha-em-dia-[a-z0-9-]{1,82}\\.(ced|json|csv|xlsx)")) {
            respond(reply,"error");return;
        }
        String mime=name.endsWith(".json")?"application/json":name.endsWith(".csv")?"text/csv":
            name.endsWith(".xlsx")?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"application/octet-stream";
        stage=Stage.PICKING;
        pickerReply=reply;
        expectedSize=size;
        try { activity.chooseDestination(name,mime); }
        catch (RuntimeException error) {
            stage=Stage.IDLE;
            pickerReply=null;
            respond(reply,"error");
        }
    }

    void onDestination(Uri uri) {
        if (stage!=Stage.PICKING) return;
        JavaScriptReplyProxy reply=pickerReply;
        pickerReply=null;
        if (uri==null || !"content".equals(uri.getScheme())) {
            stage=Stage.IDLE;
            respond(reply,"cancelled");
            return;
        }
        long size=expectedSize;
        stage=Stage.WRITING;
        writer.execute(() -> {
            try {
                output=activity.getContentResolver().openOutputStream(uri,"wt");
                if (output==null) throw new IOException();
                remaining=size;
                respond(reply,"ok");
            } catch (IOException | RuntimeException error) { fail(reply); }
        });
    }

    private void write(String data,JavaScriptReplyProxy reply) {
        if (stage!=Stage.WRITING) {respond(reply,"error");return;}
        writer.execute(() -> {
            try {
                byte[] bytes=Base64.decode(data,Base64.NO_WRAP);
                if (output==null || bytes.length==0 || bytes.length>MAX_BLOCK || bytes.length>remaining) throw new IOException();
                output.write(bytes);
                remaining-=bytes.length;
                respond(reply,"ok");
            } catch (IOException | RuntimeException error) {fail(reply);}
        });
    }

    private void finish(JavaScriptReplyProxy reply) {
        if (stage!=Stage.WRITING) {respond(reply,"error");return;}
        writer.execute(() -> {
            try {
                if (output==null || remaining!=0) throw new IOException();
                output.close();
                output=null;
                end(reply,"ok");
            } catch (IOException | RuntimeException error) {fail(reply);}
        });
    }

    private void fail(JavaScriptReplyProxy reply) {
        closeStream();
        end(reply,"error");
    }

    private void abort() {
        stage=Stage.IDLE;
        pickerReply=null;
        writer.execute(this::closeStream);
    }

    private void closeStream() {
        if (output!=null) {try {output.close();} catch (IOException ignored) {} output=null;}
        remaining=0;
    }

    private void end(JavaScriptReplyProxy reply,String text) {
        activity.runOnUiThread(() -> {stage=Stage.IDLE;post(reply,text);});
    }

    private void respond(JavaScriptReplyProxy reply,String text) {
        activity.runOnUiThread(() -> post(reply,text));
    }

    private void post(JavaScriptReplyProxy reply,String text) {
        if (activity.isDestroyed()) return;
        try {reply.postMessage(text);} catch (RuntimeException ignored) {}
    }

    void close() {
        writer.execute(this::closeStream);
        writer.shutdown();
    }
}
