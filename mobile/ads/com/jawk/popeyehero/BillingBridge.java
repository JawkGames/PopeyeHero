package com.jawk.popeyehero;

import android.app.Activity;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryPurchasesParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.QueryProductDetailsParams;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.List;

/**
 * Play Billing catalog preflight. Read-only until the server-side wallet,
 * purchase-token verification and subscription entitlement service are connected.
 * No purchase token or financial credential traverses the WebView.
 */
public final class BillingBridge {
    private static final String[] INAPP_IDS = {"hero_gems_1000","hero_gems_2000",
            "hero_gems_5000","hero_gems_10000","hero_gems_20000","hero_gems_50000","hero.costume.vampire","hero.costume.inferno","hero.costume.astral"};
    private static final String SUB_ID = "hero_no_ads_monthly";
    private static final String BASE_PLAN = "monthly";
    private final Activity activity;
    private final WebView web;
    private BillingClient client;
    private final Map<String,ProductDetails> details = new HashMap<>();
    // Deliberately absent in this release. An implementation must perform
    // authenticated, server-side token validation and an idempotent wallet grant,
    // then consume/acknowledge via the server. No client-only fallback.
    interface VerifiedCommerce {
        boolean ready();
        long subscriptionUntil();
        void verifyAndFulfill(List<Purchase> purchases);
        String obfuscatedAccountId();
    }
    private final VerifiedCommerce commerce = null;
    private boolean connecting, destroyed;

    public BillingBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    // The dormant checkout preflight must not accept localStorage flags as entitlements.
    @JavascriptInterface public boolean checkoutEnabled() { return commerce != null && commerce.ready(); }
    @JavascriptInterface public long verifiedAdFreeUntil() { return commerce != null ? commerce.subscriptionUntil() : 0L; }

    @JavascriptInterface public void queryCatalog() {
        activity.runOnUiThread(() -> {
            if (destroyed) return;
            if (client == null) {
                client = BillingClient.newBuilder(activity)
                        .setListener((result, purchases) -> {
                            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK
                                    && purchases != null && checkoutEnabled())
                                commerce.verifyAndFulfill(purchases);
                            // Never acknowledge or credit an unverified purchase.
                        })
                        .enablePendingPurchases(PendingPurchasesParams.newBuilder()
                                .enableOneTimeProducts().build())
                        .build();
            }
            if (client.isReady()) { fetchCatalog(); return; }
            if (connecting) return;
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    connecting = false;
                    if (destroyed) return;
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) { fetchCatalog(); refreshOwned(); }
                    else publish("unavailable", new JSONArray());
                }
                @Override public void onBillingServiceDisconnected() {
                    connecting = false;
                    if (!destroyed) publish("unavailable", new JSONArray());
                }
            });
        });
    }

    private void fetchCatalog() {
        final JSONArray products = new JSONArray();
        query(BillingClient.ProductType.INAPP, INAPP_IDS, products, () ->
                query(BillingClient.ProductType.SUBS, new String[]{SUB_ID}, products,
                        () -> publish(products.length() > 0 ? "ready" : "unavailable", products)));
    }

    private void query(String type, String[] ids, JSONArray products, Runnable next) {
        if (destroyed || client == null || !client.isReady()) {
            if (!destroyed) next.run();
            return;
        }
        List<QueryProductDetailsParams.Product> request = new ArrayList<>();
        for (String id : ids) request.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id).setProductType(type).build());
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
                .setProductList(request).build(), (result, response) -> activity.runOnUiThread(() -> {
            if (destroyed) return;
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && response != null) {
                for (ProductDetails product : response.getProductDetailsList()) {
                    try {
                        String price = null;
                        if (BillingClient.ProductType.INAPP.equals(type)) {
                            ProductDetails.OneTimePurchaseOfferDetails offer = product.getOneTimePurchaseOfferDetails();
                            if (offer != null) price = offer.getFormattedPrice();
                        } else if (product.getSubscriptionOfferDetails() != null) {
                            for (ProductDetails.SubscriptionOfferDetails offer : product.getSubscriptionOfferDetails()) {
                                if (!BASE_PLAN.equals(offer.getBasePlanId()) || offer.getOfferId() != null) continue;
                                for (ProductDetails.PricingPhase phase : offer.getPricingPhases().getPricingPhaseList()) {
                                    if ("P1M".equals(phase.getBillingPeriod())
                                            && phase.getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING) {
                                        price = phase.getFormattedPrice(); break;
                                    }
                                }
                            }
                        }
                        if (price != null) { details.put(product.getProductId(), product); products.put(new JSONObject()
                                .put("id", product.getProductId()).put("price", price)); }
                    } catch (Exception ignored) {}
                }
            }
            next.run();
        }));
    }

    // Prepared checkout path stays unreachable until VerifiedCommerce is supplied.
    // Only a whitelisted, current Play ProductDetails can be used.
    @JavascriptInterface public void launchPurchase(String id) {
        activity.runOnUiThread(() -> {
            if (destroyed || !checkoutEnabled() || client == null || !client.isReady()) return;
            ProductDetails product = details.get(id);
            if (product == null) return;
            BillingFlowParams.ProductDetailsParams.Builder item =
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
            if (SUB_ID.equals(id)) {
                String token = null;
                if (product.getSubscriptionOfferDetails() != null)
                    for (ProductDetails.SubscriptionOfferDetails offer : product.getSubscriptionOfferDetails())
                        if (BASE_PLAN.equals(offer.getBasePlanId()) && offer.getOfferId() == null)
                            token = offer.getOfferToken();
                if (token == null) return;
                item.setOfferToken(token);
            } else {
                boolean known = false;
                for (String sku : INAPP_IDS) if (sku.equals(id)) known = true;
                if (!known) return;
                ProductDetails.OneTimePurchaseOfferDetails offer = product.getOneTimePurchaseOfferDetails();
                if (offer == null) return;
                String token = offer.getOfferToken();
                if (token != null && !token.isEmpty()) item.setOfferToken(token);
            }
            String account = commerce.obfuscatedAccountId();
            if (account == null || account.isEmpty() || account.length() > 64) return;
            client.launchBillingFlow(activity,BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(java.util.Collections.singletonList(item.build()))
                    .setObfuscatedAccountId(account).build());
        });
    }

    public void refreshOwned() {
        if (destroyed || !checkoutEnabled() || client == null || !client.isReady()) return;
        for (String type : new String[]{BillingClient.ProductType.INAPP, BillingClient.ProductType.SUBS})
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(type).build(),
                (result, purchases) -> {
                    if (!destroyed && checkoutEnabled()
                        && result.getResponseCode() == BillingClient.BillingResponseCode.OK)
                        commerce.verifyAndFulfill(purchases);
                });
    }

    private void publish(String state, JSONArray products) {
        if (destroyed) return;
        try {
            String raw = new JSONObject().put("state", state).put("products", products).toString();
            web.evaluateJavascript("window.__heroBillingCatalog?.(" + JSONObject.quote(raw) + ")", null);
        } catch (Exception ignored) {}
    }

    public void destroy() {
        destroyed = true;
        if (client != null) { client.endConnection(); client = null; }
    }
}
