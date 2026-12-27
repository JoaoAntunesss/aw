package pt.awdigital.app;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

/** Prepara o canal dos avisos e a ligação ao serviço que os entrega. */
public class App extends Application {
    static final String CANAL = "projeto";
    static boolean podeAvisar;

    @Override public void onCreate() {
        super.onCreate();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CANAL, "O teu projeto", NotificationManager.IMPORTANCE_HIGH);
            c.setDescription("Mensagens da AW e novidades do teu projeto");
            getSystemService(NotificationManager.class).createNotificationChannel(c);
        }
        if (!BuildConfig.FCM_APP.isEmpty()) try {
            FirebaseApp.initializeApp(this, new FirebaseOptions.Builder().setApplicationId(BuildConfig.FCM_APP).setApiKey(BuildConfig.FCM_KEY)
                    .setProjectId("aw-sites-e31c3").setGcmSenderId("235001912200").build());
            podeAvisar = true;
        } catch (Exception e) { android.util.Log.w("AW", "avisos", e); }
    }
}
