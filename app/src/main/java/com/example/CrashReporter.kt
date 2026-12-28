package com.example

import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Typeface
import android.util.Log
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Gestionnaire temporaire de diagnostic de crash au démarrage.
 * Enregistre la dernière exception non gérée (stack trace complète) avant
 * l'arrêt de l'application, puis l'affiche dans une fenêtre de dialogue à la
 * réouverture afin que l'utilisateur puisse la copier et l'envoyer.
 *
 * Ne masque jamais l'erreur : l'exception est toujours transmise au
 * gestionnaire par défaut d'Android après enregistrement.
 */
object CrashReporter {
    private const val PREFS_NAME = "mboa_agri_crash_log"
    private const val KEY_LAST_CRASH = "last_crash_trace"
    private const val CRASH_FILE_NAME = "last_crash_log.txt"
    private const val TAG = "CrashReporter"

    @Volatile
    private var installed = false

    fun install(context: Context) {
        if (installed) return
        installed = true
        val appContext = context.applicationContext
        val previousHandler = Thread.getDefaultUncaughtExceptionHandler()

        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            try {
                val timestamp = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.FRANCE)
                    .format(Date())
                val trace = buildString {
                    appendLine("=== MBOA AGRI CRASH REPORT ===")
                    appendLine("Date   : $timestamp")
                    appendLine("Thread : ${thread.name}")
                    appendLine("Erreur : ${throwable.javaClass.name}: ${throwable.message}")
                    appendLine()
                    append(Log.getStackTraceString(throwable))
                }
                // commit() est synchrone : indispensable avant la fin du processus.
                appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_LAST_CRASH, trace)
                    .commit()
                runCatching {
                    File(appContext.filesDir, CRASH_FILE_NAME).writeText(trace)
                }
                Log.e(TAG, trace)
            } catch (ignored: Throwable) {
                // Ne pas bloquer la propagation de l'exception d'origine.
            } finally {
                previousHandler?.uncaughtException(thread, throwable)
            }
        }
    }

    fun getLastCrash(context: Context): String? {
        val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val fromPrefs = prefs.getString(KEY_LAST_CRASH, null)
        if (!fromPrefs.isNullOrBlank()) return fromPrefs

        val file = File(context.applicationContext.filesDir, CRASH_FILE_NAME)
        return if (file.exists()) runCatching { file.readText() }.getOrNull()?.takeIf { it.isNotBlank() } else null
    }

    fun clearLastCrash(context: Context) {
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_LAST_CRASH)
            .commit()
        runCatching {
            File(context.applicationContext.filesDir, CRASH_FILE_NAME).delete()
        }
    }

    fun showLastCrashIfAny(activity: Activity) {
        val crash = getLastCrash(activity) ?: return

        val textView = TextView(activity).apply {
            text = crash
            textSize = 11f
            typeface = Typeface.MONOSPACE
            setTextIsSelectable(true)
            setPadding(32, 24, 32, 24)
        }
        val scrollView = ScrollView(activity).apply {
            addView(textView)
        }

        AlertDialog.Builder(activity)
            .setTitle("Rapport de crash (diagnostic)")
            .setView(scrollView)
            .setPositiveButton("Copier") { _, _ ->
                val clipboard = activity.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                clipboard?.setPrimaryClip(ClipData.newPlainText("MBOA AGRI Crash", crash))
                Toast.makeText(activity, "Rapport copié dans le presse-papiers", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("Effacer") { dialog, _ ->
                clearLastCrash(activity)
                dialog.dismiss()
            }
            .setCancelable(true)
            .show()
    }
}
