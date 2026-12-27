package pt.awdigital.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Message;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.Collections;

/** Uma janela para awdigital.pt/app, com o que a web não consegue fazer: avisos, atualizações, vibração e partilha. */
public class Principal extends Activity {
    private static final int FICHEIROS = 1, AVISOS = 2;
    private static final int FUNDO = 0xFF050A16;
    private static WeakReference<Principal> viva = new WeakReference<>(null);
    private final Uri inicio = Uri.parse(BuildConfig.INICIO);
    private FrameLayout raiz;
    private WebView web;
    private View semRede;
    private JavaScriptReplyProxy ponte;
    private ValueCallback<Uri[]> escolha;
    private Atualizador atualizador;
    private String onde, token;
    private boolean pronta;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        viva = new WeakReference<>(this);
        atualizador = new Atualizador(this);
        onde = destino(getIntent());
        raiz = new FrameLayout(this);
        setContentView(raiz);
        margens();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::recuar);
        criarWeb();
    }

    /** Em todos os Androids, a página fica entre a barra de cima e a de baixo, e encolhe com o teclado. */
    @SuppressWarnings("deprecation")
    private void margens() {
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        raiz.setOnApplyWindowInsetsListener((v, i) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets m = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(m.left, m.top, m.right, m.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void criarWeb() {
        pronta = false; ponte = null;
        web = new WebView(this);
        web.setBackgroundColor(FUNDO);
        web.setAlpha(0f);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false); s.setSupportMultipleWindows(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " AWApp/" + BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        /* A ponte só existe para a nossa origem, e só ouve a página principal. */
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(web, "AWNativo", Collections.singleton(inicio.getScheme() + "://" + inicio.getAuthority()), (v, m, origem, principal, resposta) -> {
                if (!principal || m.getData() == null) return;
                ponte = resposta;
                try { ouvir(new JSONObject(m.getData())); } catch (org.json.JSONException ignored) { }
            });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) return false;
                Uri u = r.getUrl();
                if (inicio.getAuthority().equals(u.getAuthority()) && inicio.getScheme().equals(u.getScheme()) && u.getPath() != null && u.getPath().startsWith("/app/")) return false;
                fora(u); return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) mostrarSemRede(); }
            @Override public void onPageFinished(WebView v, String u) { if (semRede == null) v.postDelayed(Principal.this::revelar, 1200); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { raiz.removeView(v); v.destroy(); criarWeb(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
                if (escolha != null) escolha.onReceiveValue(null);
                escolha = c;
                try { startActivityForResult(p.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE), FICHEIROS); }
                catch (ActivityNotFoundException e) { escolha = null; return false; }
                return true;
            }
            /* window.open: descobre-se o endereço numa janela que nunca se vê e abre-se no navegador */
            @Override public boolean onCreateWindow(WebView v, boolean dialogo, boolean gesto, Message m) {
                if (!gesto) return false;
                WebView t = new WebView(Principal.this);
                t.setWebViewClient(new WebViewClient() { @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { fora(r.getUrl()); w.post(w::destroy); return true; } });
                ((WebView.WebViewTransport) m.obj).setWebView(t); m.sendToTarget(); return true;
            }
        });
        web.setDownloadListener((u, ua, disp, tipo, n) -> {
            if (!u.startsWith("https://")) return;
            try {
                String nome = URLUtil.guessFileName(u, disp, tipo);
                getSystemService(DownloadManager.class).enqueue(new DownloadManager.Request(Uri.parse(u)).setTitle(nome).setMimeType(tipo)
                        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED).setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, nome));
            } catch (Exception e) { fora(Uri.parse(u)); }
        });
        raiz.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(BuildConfig.INICIO);
    }

    private void revelar() { if (web.getAlpha() == 0f) web.animate().alpha(1f).setDuration(420).withEndAction(() -> getWindow().setBackgroundDrawableResource(R.color.fundo)).start(); }

    private void ouvir(JSONObject m) {
        switch (m.optString("a")) {
            case "pronto": pronta = true; revelar(); estado(); if (onde != null) { abrir(onde); onde = null; } atualizador.procurar(false); break;
            case "toque": web.performHapticFeedback(Build.VERSION.SDK_INT >= 27 ? HapticFeedbackConstants.TEXT_HANDLE_MOVE : HapticFeedbackConstants.KEYBOARD_TAP); break;
            case "abrir": fora(Uri.parse(m.optString("url"))); break;
            case "partilhar": startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, m.optString("texto") + "\n" + m.optString("url")), null)); break;
            case "avisos": pedirAvisos(); break;
            case "avisosNao": getSharedPreferences("aw", MODE_PRIVATE).edit().putBoolean("avisos", false).apply(); if (App.podeAvisar) FirebaseMessaging.getInstance().deleteToken(); token = null; break;
            case "atualizacao": atualizador.procurar(m.optBoolean("pedida")); break;
            case "descarrega": atualizador.descarregar(); break;
            case "cancela": atualizador.cancelar(); break;
            case "sair": finish(); break;
            default:
        }
    }
    void dizer(JSONObject m) { if (ponte != null && !isDestroyed()) ponte.postMessage(m.toString()); }
    private void abrir(String s) { try { dizer(new JSONObject().put("a", "abrir").put("onde", s)); } catch (org.json.JSONException ignored) { } }
    private void estado() {
        try { dizer(new JSONObject().put("a", "estado").put("versao", BuildConfig.VERSION_NAME).put("avisos", false)); } catch (org.json.JSONException ignored) { }
        if (getSharedPreferences("aw", MODE_PRIVATE).getBoolean("avisos", false) && temAvisos()) buscarToken();
    }

    /* ---- avisos ---- */
    private boolean temAvisos() { return App.podeAvisar && getSystemService(android.app.NotificationManager.class).areNotificationsEnabled(); }
    private void pedirAvisos() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, AVISOS);
        else ligarAvisos();
    }
    private void ligarAvisos() {
        if (!temAvisos()) { try { dizer(new JSONObject().put("a", "semAvisos")); } catch (org.json.JSONException ignored) { } return; }
        getSharedPreferences("aw", MODE_PRIVATE).edit().putBoolean("avisos", true).apply(); buscarToken();
    }
    private void buscarToken() { FirebaseMessaging.getInstance().getToken().addOnSuccessListener(this::mandarToken); }
    private void mandarToken(String t) { token = t; try { dizer(new JSONObject().put("a", "token").put("token", t)); } catch (org.json.JSONException ignored) { } }
    static void token(String t) { Principal p = viva.get(); if (p != null) p.runOnUiThread(() -> { if (p.pronta && p.getSharedPreferences("aw", MODE_PRIVATE).getBoolean("avisos", false)) p.mandarToken(t); }); }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { if (c == AVISOS) ligarAvisos(); }

    /* ---- sair, voltar, abrir fora ---- */
    private void fora(Uri u) {
        String e = u.getScheme();
        if (e == null || !(e.equals("https") || e.equals("mailto") || e.equals("tel") || e.equals("whatsapp"))) return;
        try { startActivity(new Intent(e.equals("tel") ? Intent.ACTION_DIAL : e.equals("mailto") ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
    }
    private void recuar() { if (pronta && semRede == null) try { dizer(new JSONObject().put("a", "voltar")); } catch (org.json.JSONException ignored) { } else finish(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { recuar(); }
    private static String destino(Intent i) { String s = i.getStringExtra("onde"); return s != null && s.matches("(inicio|raio-x|projeto|seguranca|aprender)(#[\\w-]{1,30})?") ? s : null; }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); String s = destino(i); if (s != null) { if (pronta) abrir(s); else onde = s; } }
    @Override protected void onActivityResult(int c, int r, Intent d) {
        if (c != FICHEIROS || escolha == null) return;
        Uri[] l = WebChromeClient.FileChooserParams.parseResult(r, d);
        if (r == RESULT_OK && d != null && d.getClipData() != null) { l = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < l.length; i++) l[i] = d.getClipData().getItemAt(i).getUri(); }
        escolha.onReceiveValue(l); escolha = null;
    }
    @Override protected void onResume() { super.onResume(); web.onResume(); atualizador.aoVoltar(); }
    @Override protected void onPause() { web.onPause(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() { atualizador.fechar(); raiz.removeAllViews(); web.destroy(); super.onDestroy(); }

    /* ---- sem internet ---- */
    private void mostrarSemRede() {
        if (semRede != null) return;
        float d = getResources().getDisplayMetrics().density;
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER); c.setBackgroundColor(FUNDO); c.setPadding((int) (32 * d), 0, (int) (32 * d), 0);
        TextView t = new TextView(this), s = new TextView(this); Button b = new Button(this, null, 0);
        t.setText("Estás sem internet"); t.setTextSize(28); t.setTextColor(Color.WHITE); t.setTypeface(null, android.graphics.Typeface.BOLD); t.setGravity(Gravity.CENTER);
        s.setText("Liga os dados ou o Wi-Fi e tenta outra vez."); s.setTextSize(17); s.setTextColor(0xFFA9B7D2); s.setGravity(Gravity.CENTER); s.setPadding(0, (int) (10 * d), 0, (int) (28 * d));
        b.setText("Tentar outra vez"); b.setTextSize(17); b.setTextColor(0xFF0B1220); b.setGravity(Gravity.CENTER); b.setPadding((int) (28 * d), 0, (int) (28 * d), 0);
        android.graphics.drawable.GradientDrawable f = new android.graphics.drawable.GradientDrawable(); f.setColor(Color.WHITE); f.setCornerRadius(26 * d); b.setBackground(f);
        b.setOnClickListener(v -> { raiz.removeView(semRede); semRede = null; raiz.removeView(web); web.destroy(); criarWeb(); });
        c.addView(t); c.addView(s); c.addView(b, new LinearLayout.LayoutParams(-2, (int) (52 * d)));
        semRede = c; raiz.addView(c, new FrameLayout.LayoutParams(-1, -1));
    }
}
