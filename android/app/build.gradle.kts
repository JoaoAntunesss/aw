import java.util.Properties
plugins { id("com.android.application") }
// A chave de assinatura só existe no PC de quem publica: local.properties (KEYSTORE, KEYSTORE_PASS, KEY_ALIAS), que não vai para o Git.
val chaves = Properties().apply { val f = rootProject.file("local.properties"); if (f.exists()) f.inputStream().use { load(it) } }
android {
    namespace = "pt.awdigital.app"
    compileSdk = 35
    defaultConfig { applicationId = "pt.awdigital.app"; minSdk = 24; targetSdk = 35; versionCode = 4 - (System.getenv("AW_TESTE")?.toInt() ?: 0); versionName = "1.0.3" + (if (System.getenv("AW_TESTE") != null) "-teste" else "")
        buildConfigField("String", "FCM_APP", "\"${chaves.getProperty("FCM_APP", "")}\""); buildConfigField("String", "FCM_KEY", "\"${chaves.getProperty("FCM_KEY", "")}\"")
        buildConfigField("String", "INICIO", "\"${chaves.getProperty("INICIO", "https://awdigital.pt/app/")}\"") }
    buildFeatures { buildConfig = true }
    val ks = chaves.getProperty("KEYSTORE")
    if (ks != null) signingConfigs { create("aw") { storeFile = file(ks); storePassword = chaves.getProperty("KEYSTORE_PASS"); keyAlias = chaves.getProperty("KEY_ALIAS"); keyPassword = chaves.getProperty("KEYSTORE_PASS") } }
    buildTypes { release { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt")); signingConfig = signingConfigs.findByName("aw") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_11; targetCompatibility = JavaVersion.VERSION_11 }
}
dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.firebase:firebase-messaging:24.1.0")
}
