package pt.awdigital.app;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Atualizações dentro da app: descarrega com barra e entrega ao instalador do Android, que só aceita a mesma assinatura. */
final class Atualizador {
    private static final String BASE = "https://awdigital.pt/app/", FEITO = "pt.awdigital.app.INSTALADO";
    private static final long CADA = 12 * 3600_000L;
    private final Principal a;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile boolean ocupado, cancelado;
    private boolean esperaAutorizacao;
    private long tamanho, codigo;
    private BroadcastReceiver fim;

    Atualizador(Principal p) { a = p; }

    void procurar(boolean pedida) {
        android.content.SharedPreferences p = a.getSharedPreferences("aw", Context.MODE_PRIVATE);
        if (ocupado || (!pedida && System.currentTimeMillis() - p.getLong("vista", 0) < CADA)) return;
        new Thread(() -> {
            JSONObject r = new JSONObject();
            try {
                r.put("a", "versao").put("pedida", pedida);
                HttpURLConnection c = abrir(BASE + "versao.json?t=" + System.currentTimeMillis());
                if (c.getResponseCode() == 404) r.put("nova", false);
                else {
                    JSONObject j = new JSONObject(new String(ler(c.getInputStream(), 20000), "UTF-8"));
                    tamanho = j.optLong("tamanho"); codigo = j.optLong("codigo");
                    r.put("nova", j.optInt("codigo") > BuildConfig.VERSION_CODE).put("versao", j.optString("versao")).put("notas", j.optString("notas"));
                }
                p.edit().putLong("vista", System.currentTimeMillis()).apply();
            } catch (Exception e) { try { r.put("nova", false).put("erro", "Não consegui procurar. Vê a ligação à internet."); } catch (Exception ignored) { } }
            ui.post(() -> { if (pedida || r.optBoolean("nova")) a.dizer(r); });
        }).start();
    }

    void descarregar() {
        if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
            esperaAutorizacao = true;
            a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName())));
            return;
        }
        if (ocupado) return;
        ocupado = true; cancelado = false; progresso(0);
        new Thread(() -> {
            PackageInstaller pi = a.getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                HttpURLConnection c = abrir(BASE + "AW.apk?v=" + codigo);
                long total = c.getContentLengthLong() > 0 ? c.getContentLengthLong() : tamanho, lido = 0;
                tamanho = total;
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(a.getPackageName());
                id = pi.createSession(sp);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = c.getInputStream(); OutputStream out = s.openWrite("AW.apk", 0, -1)) {
                        byte[] b = new byte[65536]; int n, ult = -1;
                        while ((n = in.read(b)) > 0) {
                            if (cancelado) throw new InterruptedException();
                            out.write(b, 0, n); lido += n;
                            int pct = total > 0 ? (int) Math.min(100, lido * 100 / total) : 0;
                            if (pct != ult) { ult = pct; progresso(pct); }
                        }
                        if (total > 0 && lido < total) throw new java.io.IOException("incompleto");
                        s.fsync(out);
                    }
                    ouvir(); // antes de pedir: a resposta do Android pode ser imediata
                    s.commit(PendingIntent.getBroadcast(a, id, new Intent(FEITO).setPackage(a.getPackageName()), Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_UPDATE_CURRENT).getIntentSender());
                }
            } catch (Exception e) {
                if (id >= 0) try { pi.abandonSession(id); } catch (Exception ignored) { }
                acaba(cancelado ? "Atualização cancelada." : "A transferência falhou. Tenta outra vez.");
            }
            ocupado = false;
        }).start();
    }

    void cancelar() { cancelado = true; }
    void aoVoltar() { if (esperaAutorizacao) { esperaAutorizacao = false; if (Build.VERSION.SDK_INT < 26 || a.getPackageManager().canRequestPackageInstalls()) descarregar(); } }
    synchronized void fechar() { cancelado = true; if (fim != null) { a.unregisterReceiver(fim); fim = null; } }

    @SuppressWarnings("deprecation")
    private synchronized void ouvir() {
        if (fim != null) return;
        fim = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) {
            int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent k = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (k != null && !a.isDestroyed()) a.startActivity(k);
            } else if (s == PackageInstaller.STATUS_FAILURE_ABORTED) acaba("Atualização cancelada.");
            else if (s != PackageInstaller.STATUS_SUCCESS) acaba("O Android não aceitou esta atualização.");
        } };
        IntentFilter f = new IntentFilter(FEITO);
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(fim, f, Context.RECEIVER_NOT_EXPORTED); else a.registerReceiver(fim, f);
    }
    private void progresso(int pct) { ui.post(() -> { try { a.dizer(new JSONObject().put("a", "progresso").put("pct", pct).put("mb", String.format(new java.util.Locale("pt", "PT"), "%.1f", tamanho / 1e6))); } catch (Exception ignored) { } }); }
    private void acaba(String t) { ui.post(() -> { try { a.dizer(new JSONObject().put("a", "progresso").put("erro", t)); } catch (Exception ignored) { } }); }
    private static HttpURLConnection abrir(String u) throws Exception { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(12000); c.setReadTimeout(20000); return c; }
    private static byte[] ler(InputStream in, int max) throws Exception { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0 && o.size() < max) o.write(b, 0, n); in.close(); return o.toByteArray(); }
}
