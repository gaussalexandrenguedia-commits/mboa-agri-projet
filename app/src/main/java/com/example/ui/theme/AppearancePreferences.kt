package com.example.ui.theme

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color

/** Color presets keep the agricultural severity colors (green/orange/red) independent. */
enum class AppPalette(
    val id: String,
    val labelFr: String,
    val labelEn: String,
    val swatch: Color,
    val lightPrimary: Color,
    val lightSecondary: Color,
    val lightTertiary: Color,
    val lightContainer: Color,
    val lightOnContainer: Color,
    val darkPrimary: Color,
    val darkSecondary: Color,
    val darkTertiary: Color,
    val darkContainer: Color,
    val darkOnContainer: Color
) {
    FOREST(
        "forest", "Forêt", "Forest", Color(0xFF256D45),
        Color(0xFF256D45), Color(0xFFAD5533), Color(0xFF8A6410),
        Color(0xFFDCEFE2), Color(0xFF153B25),
        Color(0xFF79D49A), Color(0xFFF0A17C), Color(0xFFF4C969),
        Color(0xFF244936), Color(0xFFD9F3E1)
    ),
    MANGO(
        "mango", "Mangue", "Mango", Color(0xFFB65D16),
        Color(0xFF9A4E0A), Color(0xFF327153), Color(0xFF8A6410),
        Color(0xFFFFE8CC), Color(0xFF542A08),
        Color(0xFFFFB86A), Color(0xFF83C99C), Color(0xFFF4D16F),
        Color(0xFF50351E), Color(0xFFFFE5C8)
    ),
    OCEAN(
        "ocean", "Océan", "Ocean", Color(0xFF176D82),
        Color(0xFF17677B), Color(0xFF3D7150), Color(0xFF8A6410),
        Color(0xFFD9EFF3), Color(0xFF123A45),
        Color(0xFF78D0DD), Color(0xFF8BD19A), Color(0xFFF4D16F),
        Color(0xFF1E4249), Color(0xFFD8F4F5)
    ),
    HIBISCUS(
        "hibiscus", "Hibiscus", "Hibiscus", Color(0xFF7651A6),
        Color(0xFF694B98), Color(0xFFAD5145), Color(0xFF8A6410),
        Color(0xFFEDE3F7), Color(0xFF35204F),
        Color(0xFFC4A8F1), Color(0xFFF09A84), Color(0xFFF4D16F),
        Color(0xFF40314F), Color(0xFFEDE0FF)
    );

    companion object {
        fun fromId(id: String?): AppPalette = entries.firstOrNull { it.id == id } ?: FOREST
    }
}

enum class AppThemeMode(val id: String) {
    SYSTEM("system"), LIGHT("light"), DARK("dark");

    companion object {
        fun fromId(id: String?): AppThemeMode = entries.firstOrNull { it.id == id } ?: SYSTEM
    }
}

/** Small persistent appearance store, observed directly by Compose through snapshot state. */
object AppearancePreferences {
    private const val PREFS = "mboa_agri_appearance"
    private const val KEY_PALETTE = "palette"
    private const val KEY_MODE = "theme_mode"

    var palette by mutableStateOf(AppPalette.FOREST)
        private set
    var themeMode by mutableStateOf(AppThemeMode.SYSTEM)
        private set

    fun load(context: Context) {
        val preferences = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        palette = AppPalette.fromId(preferences.getString(KEY_PALETTE, AppPalette.FOREST.id))
        themeMode = AppThemeMode.fromId(preferences.getString(KEY_MODE, AppThemeMode.SYSTEM.id))
    }

    fun selectPalette(context: Context, value: AppPalette) {
        palette = value
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_PALETTE, value.id).apply()
    }

    fun selectThemeMode(context: Context, value: AppThemeMode) {
        themeMode = value
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_MODE, value.id).apply()
    }
}
