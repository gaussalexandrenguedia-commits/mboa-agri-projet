package com.example

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.util.Log
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.ui.MainViewModel
import com.example.ui.screens.*
import com.example.sync.enqueuePeriodicScanSync
import com.example.ui.theme.AppearancePreferences
import com.example.ui.theme.MyApplicationTheme

class MainActivity : ComponentActivity() {
    private val mainViewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        CrashReporter.install(this)
        super.onCreate(savedInstanceState)
        // Restaurer le thème choisi avant le premier affichage.
        AppearancePreferences.load(this)
        val lastCrash = CrashReporter.getLastCrash(this)
        // La synchronisation périodique est facultative : ne pas empêcher l'écran
        // principal de s'ouvrir si WorkManager n'est temporairement pas initialisé.
        if (lastCrash == null) {
            try {
                enqueuePeriodicScanSync(this)
            } catch (e: Exception) {
                Log.e("MainActivity", "Impossible de programmer la synchronisation périodique", e)
            }
        }
        enableEdgeToEdge()
        setContent {
            var crashReport by remember { mutableStateOf(lastCrash) }
            MyApplicationTheme {
                Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                    val currentCrash = crashReport
                    if (currentCrash != null) {
                        CrashReportScreen(
                            report = currentCrash,
                            onCopy = {
                                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                clipboard.setPrimaryClip(ClipData.newPlainText("MBOA AGRI Crash", currentCrash))
                                Toast.makeText(this, "Rapport copié", Toast.LENGTH_SHORT).show()
                            },
                            onDismiss = {
                                CrashReporter.clearLastCrash(this)
                                crashReport = null
                            },
                            modifier = Modifier.padding(innerPadding)
                        )
                    } else {
                        AppNavigation(
                            viewModel = mainViewModel,
                            modifier = Modifier.padding(innerPadding)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CrashReportScreen(
    report: String,
    onCopy: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "Rapport de crash (diagnostic)",
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.error
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = "Copiez ce message et envoyez-le pour corriger la cause exacte du crash.",
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(modifier = Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Button(onClick = onCopy, modifier = Modifier.weight(1f)) {
                Text("Copier")
            }
            OutlinedButton(onClick = onDismiss, modifier = Modifier.weight(1f)) {
                Text("Continuer")
            }
        }
        Spacer(modifier = Modifier.height(12.dp))
        Text(
            text = report,
            fontFamily = FontFamily.Monospace,
            fontSize = 11.sp,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
        )
    }
}

@Composable
fun AppNavigation(
    viewModel: MainViewModel,
    modifier: Modifier = Modifier
) {
    val navController = rememberNavController()

    NavHost(
        navController = navController,
        startDestination = "auth",
        modifier = modifier
    ) {
        composable("auth") {
            AuthScreen(
                viewModel = viewModel,
                onAuthSuccess = {
                    navController.navigate("dashboard") {
                        popUpTo("auth") { inclusive = true }
                    }
                }
            )
        }

        composable("dashboard") {
            DashboardScreen(
                viewModel = viewModel,
                onNavigateToScan = { navController.navigate("scan") },
                onNavigateToTutorat = { navController.navigate("tutorat") },
                onNavigateToSettings = { navController.navigate("settings") },
                onNavigateToAlert = { navController.navigate("alert") },
                onNavigateToDetail = { scan ->
                    viewModel.currentScanDetail.value = scan
                    navController.navigate("detail")
                },
                onNavigateToChat = { scan ->
                    viewModel.initChatForScan(scan)
                    navController.navigate("chat")
                },
                onLogout = {
                    viewModel.currentUser.value = null
                    navController.navigate("auth") {
                        popUpTo("dashboard") { inclusive = true }
                    }
                }
            )
        }

        composable("alert") {
            AlertScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable("scan") {
            ScanScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.popBackStack() },
                onNavigateToDetail = {
                    navController.navigate("detail") {
                        popUpTo("scan") { inclusive = true }
                    }
                }
            )
        }

        composable("detail") {
            DetailScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.navigate("dashboard") {
                    popUpTo("dashboard") { inclusive = true }
                }},
                onNavigateToChat = {
                    navController.navigate("chat")
                }
            )
        }

        composable("chat") {
            ChatScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable("settings") {
            SettingsScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable("tutorat") {
            TutoratScreen(
                viewModel = viewModel,
                onNavigateBack = { navController.popBackStack() }
            )
        }
    }
}
