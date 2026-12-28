package com.example

import android.app.Application
import android.content.Context

class MboaAgriApp : Application() {
    override fun attachBaseContext(base: Context) {
        super.attachBaseContext(base)
        // Installer le CrashReporter le plus tôt possible dans le cycle de vie,
        // avant même l'initialisation des ContentProviders (ex: WorkManager / Room).
        CrashReporter.install(this)
    }

    override fun onCreate() {
        super.onCreate()
        CrashReporter.install(this)
    }
}
