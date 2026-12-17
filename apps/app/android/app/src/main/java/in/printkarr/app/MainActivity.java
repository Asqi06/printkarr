package in.printkarr.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final long MAX_SHARE_BYTES = 20L * 1024L * 1024L;
    private static final String LIVE_CHANNEL_ID = "printkarr_live_delivery";
    private static final int REQ_POST_NOTIFICATIONS = 4091;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ensureLiveDeliveryChannel();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new LiveDeliveryBridge(), "PrintKarrNative");
        }
        handleShareIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShareIntent(intent);
    }

    private void ensureLiveDeliveryChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                LIVE_CHANNEL_ID,
                "Live Order Tracking",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Silent 5-6s live rider distance and ETA updates in the notification shade");
            channel.setShowBadge(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    private class LiveDeliveryBridge {
        @JavascriptInterface
        public void updateDeliveryNotification(
            final String orderId,
            final String title,
            final String body,
            final int progressPct,
            final boolean isDelivered
        ) {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33) {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(
                            MainActivity.this,
                            new String[] { Manifest.permission.POST_NOTIFICATIONS },
                            REQ_POST_NOTIFICATIONS
                        );
                        return;
                    }
                }
                ensureLiveDeliveryChannel();

                Intent tapIntent = new Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("printkarr://track?order=" + Uri.encode(orderId != null ? orderId : "")),
                    MainActivity.this,
                    MainActivity.class
                );
                tapIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT |
                    (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
                PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 1001, tapIntent, pendingFlags);

                int safeProgress = Math.max(0, Math.min(100, progressPct));
                NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, LIVE_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_launcher_foreground)
                    .setColor(0xFF2440E6)
                    .setContentTitle(title != null ? title : "PrintKarr Live Tracking")
                    .setContentText(body != null ? body : "Tracking your print order")
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
                    .setOnlyAlertOnce(true)
                    .setSilent(true)
                    .setOngoing(!isDelivered)
                    .setAutoCancel(isDelivered)
                    .setContentIntent(pi)
                    .setPriority(NotificationCompat.PRIORITY_LOW);

                if (!isDelivered) {
                    builder.setProgress(100, safeProgress, false);
                } else {
                    builder.setProgress(0, 0, false);
                }

                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) {
                    int notifId = orderId != null ? Math.abs(orderId.hashCode()) % 90000 + 1000 : 1001;
                    nm.notify(notifId, builder.build());
                }
            });
        }

        @JavascriptInterface
        public void clearDeliveryNotification(final String orderId) {
            runOnUiThread(() -> {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) {
                    int notifId = orderId != null ? Math.abs(orderId.hashCode()) % 90000 + 1000 : 1001;
                    nm.cancel(notifId);
                }
            });
        }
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
