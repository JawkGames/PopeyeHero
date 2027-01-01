# WebView köprüsü: AdBridge yansıma ile bulunur, @JavascriptInterface metotları JS'ten çağrılır.
-keep class com.jawk.popeyehero.AdBridge { *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keepattributes JavascriptInterface

-keep class com.jawk.popeyehero.BillingBridge { *; }
