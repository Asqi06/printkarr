package in.printkarr.app;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final long MAX_SHARE_BYTES = 20L * 1024L * 1024L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleShareIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShareIntent(intent);
    }

    private void handleShareIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) {
            return;
        }
        final Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null) {
            return;
        }
        final String mime = intent.getType() != null ? intent.getType() : "application/pdf";

        Executors.newSingleThreadExecutor().execute(() -> {
            try {
                String name = resolveFileName(uri, mime);
                byte[] bytes = readBytesLimited(uri, MAX_SHARE_BYTES);
                if (bytes == null || bytes.length == 0) {
                    return;
                }
                String b64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
                JSONObject payload = new JSONObject();
                payload.put("name", name);
                payload.put("mime", mime);
                payload.put("base64", b64);
                final String jsonStr = payload.toString();

                runOnUiThread(() -> {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        String js =
                            "window.__PK_PENDING_SHARE__ = " + jsonStr + ";" +
                            "window.dispatchEvent(new CustomEvent('pk-shared-file', { detail: " + jsonStr + " }));";
                        getBridge().getWebView().evaluateJavascript(js, null);
                    }
                });
            } catch (Exception ignored) {
                // Ignore malformed or oversized share URIs safely
            }
        });
    }

    private String resolveFileName(Uri uri, String mime) {
        String fallback = mime.startsWith("image/") ? "shared-photo.jpg" : "shared-document.pdf";
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String found = cursor.getString(idx);
                    if (found != null && !found.trim().isEmpty()) {
                        return found.trim();
                    }
                }
            }
        } catch (Exception ignored) {}
        return fallback;
    }

    private byte[] readBytesLimited(Uri uri, long maxBytes) {
        try (InputStream in = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (in == null) return null;
            byte[] buf = new byte[16384];
            long total = 0;
            int n;
            while ((n = in.read(buf)) != -1) {
                total += n;
                if (total > maxBytes) return null;
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        } catch (Exception e) {
            return null;
        }
    }
}
