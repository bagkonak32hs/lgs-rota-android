# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# Capacitor & App Plugins
-keep class com.lgsrota.app.** { *; }
-keepclassmembers class com.lgsrota.app.** { *; }

# Google Play Billing Library 7+
-keep class com.android.billingclient.** { *; }
-dontwarn com.android.billingclient.**
