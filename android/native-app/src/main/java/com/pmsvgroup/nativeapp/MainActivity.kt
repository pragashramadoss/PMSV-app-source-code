package com.pmsvgroup.nativeapp

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.*
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    private val model: PmsvViewModel by viewModels()
    private var alertEnabled by mutableStateOf(false)
    private var alertAllowed by mutableStateOf(false)
    private var navigation by mutableStateOf(Pair("home", 0L))
    private val permission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        alertAllowed = granted && Alerts.allowed(this)
        alertEnabled = Alerts.enabled(this)
        Alerts.reconcile(this)
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT))
        if (savedInstanceState == null) acceptIntent(intent)
        else navigation = (savedInstanceState.getString("navigationScreen") ?: "home") to savedInstanceState.getLong("navigationToken")
        setContent {
            val state by model.state.collectAsStateWithLifecycle()
            PmsvTheme {
                PmsvApp(state, navigation, model::refresh, model::toggleSaved,
                    openTool = { title, url -> ToolActivity.open(this, title, url) },
                    openSource = { item -> if (Links.isPmsv(item.url)) ToolActivity.open(this, item.source, item.url)
                        else runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(item.url))) } },
                    share = { item -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"; putExtra(Intent.EXTRA_TEXT, "${item.title}\n${item.url}")
                    }, "Share PMSV update")) },
                    alertsEnabled = alertEnabled, alertsAllowed = alertAllowed,
                    toggleAlerts = { value ->
                        if (!value) { Alerts.setEnabled(this, false); alertEnabled = false }
                        else {
                            Alerts.setEnabled(this, true)
                            alertEnabled = true
                            alertAllowed = Alerts.allowed(this)
                            if (!alertAllowed) {
                                if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                                    permission.launch(Manifest.permission.POST_NOTIFICATIONS)
                                else openSettings()
                            }
                        }
                    },
                    testAlert = { Alerts.previewLatest(this) },
                    openNotificationSettings = ::openSettings)
            }
        }
    }
    override fun onResume() {
        super.onResume()
        Alerts.reconcile(this)
        alertEnabled = Alerts.enabled(this)
        alertAllowed = Alerts.allowed(this)
        model.refreshIfStale()
    }
    override fun onSaveInstanceState(outState: Bundle) {
        outState.putString("navigationScreen", navigation.first)
        outState.putLong("navigationToken", navigation.second)
        super.onSaveInstanceState(outState)
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); acceptIntent(intent) }
    private fun acceptIntent(intent: Intent) {
        val screen = intent.getStringExtra("screen").takeIf { it in listOf("home", "updates", "blogs", "saved", "settings") } ?: "home"
        navigation = screen to System.nanoTime()
    }
    private fun openSettings() { startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)) }
}
