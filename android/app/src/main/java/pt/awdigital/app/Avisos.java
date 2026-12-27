package pt.awdigital.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/** Recebe os avisos do servidor da AW e mostra-os. Tocar abre a app no sítio certo. */
public class Avisos extends FirebaseMessagingService {
    @Override public void onNewToken(String t) { Principal.token(t); }

    @Override public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        String titulo = d.get("titulo"), texto = d.get("texto"), onde = d.get("onde");
        if (titulo == null) return;
        Intent i = new Intent(this, Principal.class).putExtra("onde", onde == null ? "projeto" : onde).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        String grupo = d.get("grupo") == null ? "aw" : d.get("grupo");
        PendingIntent p = PendingIntent.getActivity(this, grupo.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, App.CANAL) : new Notification.Builder(this).setPriority(Notification.PRIORITY_HIGH);
        b.setSmallIcon(R.drawable.ic_aviso).setColor(0xFF2F4BE0).setContentTitle(titulo).setContentText(texto).setStyle(new Notification.BigTextStyle().bigText(texto)).setContentIntent(p).setAutoCancel(true);
        getSystemService(NotificationManager.class).notify(grupo.hashCode(), b.build());
    }
}
