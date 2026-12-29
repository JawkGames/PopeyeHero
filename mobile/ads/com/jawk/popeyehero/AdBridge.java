package com.jawk.popeyehero;

import android.app.Activity;
import android.os.Handler;
import android.content.pm.ApplicationInfo;
import java.util.concurrent.atomic.AtomicBoolean;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

// AdMob köprüsü: oyun (js/ads.js) window.HeroAds üzerinden çağırır.
// Yalnız Gradle derlemesinde (mobile/gradle) Google Mobile Ads SDK ile derlenir;
// MainActivity bu sınıfı yansıma ile bulur, yoksa oyun reklamsız açılır.
public final class AdBridge {
    private static final long RETRY_FIRST = 30000, RETRY_MAX = 300000;
    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private String interstitialId, rewardedId, regularId;
    private volatile InterstitialAd interstitial;
    private volatile RewardedInterstitialAd rewarded;
    private volatile RewardedAd regular;
    private boolean loadingI, loadingR, loadingRegular, started;
    private long retryI, retryR, retryRegular;

    public AdBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    @JavascriptInterface public void init(final String interstitialUnit, final String rewardedUnit, final String regularUnit) {
        main.post(new Runnable() { public void run() {
            if (started) return;
            started = true;
            boolean debug=(activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE)!=0;
            interstitialId=debug?"ca-app-pub-3940256099942544/1033173712":interstitialUnit;
            rewardedId=debug?"ca-app-pub-3940256099942544/5354046379":rewardedUnit;
            regularId=debug?"ca-app-pub-3940256099942544/5224354917":regularUnit;
            final ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
            consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
                new ConsentInformation.OnConsentInfoUpdateSuccessListener() { public void onConsentInfoUpdateSuccess() {
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity,
                        new com.google.android.ump.ConsentForm.OnConsentFormDismissedListener() {
                            public void onConsentFormDismissed(com.google.android.ump.FormError e) { startAds(consent); }
                        });
                }},
                new ConsentInformation.OnConsentInfoUpdateFailureListener() {
                    public void onConsentInfoUpdateFailure(com.google.android.ump.FormError e) { startAds(consent); }
                });
        }});
    }

    private void startAds(ConsentInformation consent) {
        if (!consent.canRequestAds()) return;
        MobileAds.initialize(activity, status -> { loadInterstitial(); loadRewarded(); loadRegular(); });
    }

    @JavascriptInterface public boolean ready(String type) {
        return "interstitial".equals(type)?interstitial!=null:"regular".equals(type)?regular!=null:rewarded!=null;
    }

    private void loadInterstitial() {
        if (loadingI || interstitial != null || interstitialId == null) return;
        loadingI = true;
        InterstitialAd.load(activity, interstitialId, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(InterstitialAd ad) { loadingI = false; retryI = 0; interstitial = ad; }
            @Override public void onAdFailedToLoad(LoadAdError e) {
                loadingI = false;
                retryI = retryI == 0 ? RETRY_FIRST : Math.min(RETRY_MAX, retryI * 2);
                main.postDelayed(AdBridge.this::loadInterstitial, retryI);
            }
        });
    }

    private void loadRewarded() {
        if (loadingR || rewarded != null || rewardedId == null) return;
        loadingR = true;
        RewardedInterstitialAd.load(activity, rewardedId, new AdRequest.Builder().build(), new RewardedInterstitialAdLoadCallback() {
            @Override public void onAdLoaded(RewardedInterstitialAd ad) { loadingR = false; retryR = 0; rewarded = ad; }
            @Override public void onAdFailedToLoad(LoadAdError e) {
                loadingR = false;
                retryR = retryR == 0 ? RETRY_FIRST : Math.min(RETRY_MAX, retryR * 2);
                main.postDelayed(AdBridge.this::loadRewarded, retryR);
            }
        });
    }

    private void loadRegular() {
        if (loadingRegular || regular != null || regularId == null || regularId.isEmpty()) return;
        loadingRegular = true;
        RewardedAd.load(activity, regularId, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) { loadingRegular=false;retryRegular=0;regular=ad; }
            @Override public void onAdFailedToLoad(LoadAdError e) {
                loadingRegular=false;retryRegular=retryRegular==0?RETRY_FIRST:Math.min(RETRY_MAX,retryRegular*2);
                main.postDelayed(AdBridge.this::loadRegular,retryRegular);
            }
        });
    }

    private void done(final int id, final boolean shown, final boolean reward) {
        main.post(new Runnable() { public void run() {
            web.evaluateJavascript("window.__heroAd&&window.__heroAd(" + id + "," + shown + "," + reward + ")", null);
        }});
    }

    // Reklam kapanınca (ya da gösterilemezse) window.__heroAd(id, gösterildi, ödül) çağrılır.
    @JavascriptInterface public void show(final String type, final int id) {
        main.post(new Runnable() { public void run() {
            final boolean[] earned = {false};
            final AtomicBoolean completed=new AtomicBoolean(false);
            FullScreenContentCallback cb = new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() { if(completed.compareAndSet(false,true)){reload(type);done(id,true,earned[0]);} }
                @Override public void onAdFailedToShowFullScreenContent(AdError e) { if(completed.compareAndSet(false,true)){reload(type);done(id,false,false);} }
            };
            if ("interstitial".equals(type)) {
                InterstitialAd ad = interstitial;
                interstitial = null;
                if (ad == null) { loadInterstitial(); done(id, false, false); return; }
                ad.setFullScreenContentCallback(cb);
                ad.show(activity);
            } else if ("regular".equals(type)) {
                RewardedAd ad=regular;regular=null;
                if(ad==null){loadRegular();done(id,false,false);return;}
                ad.setFullScreenContentCallback(cb);
                ad.show(activity,item->earned[0]=true);
            } else {
                RewardedInterstitialAd ad = rewarded;
                rewarded = null;
                if (ad == null) { loadRewarded(); done(id, false, false); return; }
                ad.setFullScreenContentCallback(cb);
                ad.show(activity, item -> earned[0] = true);
            }
        }});
    }

    private void reload(String type) {
        if ("interstitial".equals(type)) loadInterstitial(); else if("regular".equals(type))loadRegular();else loadRewarded();
    }
}
