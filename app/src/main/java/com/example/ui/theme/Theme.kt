package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

@Composable
fun MyApplicationTheme(content: @Composable () -> Unit) {
    val palette = AppearancePreferences.palette
    val darkTheme = when (AppearancePreferences.themeMode) {
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
        AppThemeMode.LIGHT -> false
        AppThemeMode.DARK -> true
    }
    val colors = if (darkTheme) {
        darkColorScheme(
            primary = palette.darkPrimary,
            onPrimary = Color(0xFF14241A),
            primaryContainer = palette.darkContainer,
            onPrimaryContainer = palette.darkOnContainer,
            secondary = palette.darkSecondary,
            onSecondary = Color(0xFF17241B),
            secondaryContainer = EcoDarkCard,
            onSecondaryContainer = EcoDarkText,
            tertiary = palette.darkTertiary,
            onTertiary = Color(0xFF332500),
            background = EcoDarkBg,
            onBackground = EcoDarkText,
            surface = EcoDarkSurface,
            onSurface = EcoDarkText,
            surfaceVariant = EcoDarkCard,
            onSurfaceVariant = Color(0xFFC1D2C6),
            outline = Color(0xFF71877A),
            surfaceTint = palette.darkPrimary
        )
    } else {
        lightColorScheme(
            primary = palette.lightPrimary,
            onPrimary = Color.White,
            primaryContainer = palette.lightContainer,
            onPrimaryContainer = palette.lightOnContainer,
            secondary = palette.lightSecondary,
            onSecondary = Color.White,
            secondaryContainer = EcoLightCard,
            onSecondaryContainer = Color(0xFF25392D),
            tertiary = palette.lightTertiary,
            onTertiary = Color.White,
            background = EcoLightBg,
            onBackground = Color(0xFF17231B),
            surface = EcoLightSurface,
            onSurface = Color(0xFF17231B),
            surfaceVariant = EcoLightCard,
            onSurfaceVariant = Color(0xFF33493B),
            outline = Color(0xFF7E9184),
            surfaceTint = palette.lightPrimary
        )
    }

    MaterialTheme(
        colorScheme = colors,
        typography = Typography,
        content = content
    )
}
