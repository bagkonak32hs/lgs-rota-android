package com.lgsrota.app;

import android.app.Activity;
import androidx.annotation.NonNull;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final List<String> SUB_PRODUCT_IDS = Arrays.asList("lgsrota_pro", "lgsrota_premium");
    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall;
    private final Map<String, ProductDetails> cachedDetails = new ConcurrentHashMap<>();

    @Override
    public void load() {
        super.load();
        billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(
                        PendingPurchasesParams.newBuilder().enableOneTimeProducts().enablePrepaidPlans().build()
                )
                .build();
    }

    private void ensureConnected(Runnable onReady, PluginCall call) {
        if (billingClient.isReady()) {
            onReady.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    onReady.run();
                } else {
                    call.reject("Google Play Billing bağlantısı kurulamadı: " + result.getDebugMessage(),
                            "BILLING_UNAVAILABLE");
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Reconnect on next operation
            }
        });
    }

    @PluginMethod
    public void getOfferings(PluginCall call) {
        ensureConnected(() -> {
            List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
            for (String id : SUB_PRODUCT_IDS) {
                productList.add(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build());
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(productList)
                    .build();

            billingClient.queryProductDetailsAsync(params, (billingResult, queryResult) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Ürünler alınamadı: " + billingResult.getDebugMessage(), "QUERY_FAILED");
                    return;
                }

                JSArray products = new JSArray();
                List<ProductDetails> productDetailsList = queryResult.getProductDetailsList();
                for (ProductDetails pd : productDetailsList) {
                    cachedDetails.put(pd.getProductId(), pd);
                    JSObject pObj = new JSObject();
                    pObj.put("productId", pd.getProductId());
                    pObj.put("title", pd.getTitle());
                    pObj.put("description", pd.getDescription());

                    JSArray offersArr = new JSArray();
                    List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
                    if (offers != null) {
                        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                            JSObject oObj = new JSObject();
                            oObj.put("basePlanId", offer.getBasePlanId());
                            oObj.put("offerId", offer.getOfferId());
                            oObj.put("offerToken", offer.getOfferToken());

                            JSArray phasesArr = new JSArray();
                            for (ProductDetails.PricingPhase phase : offer.getPricingPhases().getPricingPhaseList()) {
                                JSObject phObj = new JSObject();
                                phObj.put("formattedPrice", phase.getFormattedPrice());
                                phObj.put("priceAmountMicros", phase.getPriceAmountMicros());
                                phObj.put("priceCurrencyCode", phase.getPriceCurrencyCode());
                                phObj.put("billingPeriod", phase.getBillingPeriod());
                                phObj.put("recurrenceMode", phase.getRecurrenceMode());
                                phasesArr.put(phObj);
                            }
                            oObj.put("pricingPhases", phasesArr);
                            offersArr.put(oObj);
                        }
                    }
                    pObj.put("offers", offersArr);
                    products.put(pObj);
                }

                JSObject ret = new JSObject();
                ret.put("products", products);
                call.resolve(ret);
            });
        }, call);
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String basePlanId = call.getString("basePlanId");
        String preferredOfferId = call.getString("offerId");
        String userId = call.getString("userId");
        String oldPurchaseToken = call.getString("oldPurchaseToken");

        if (productId == null || basePlanId == null || userId == null) {
            call.reject("productId, basePlanId ve userId zorunludur", "INVALID_ARGS");
            return;
        }

        ensureConnected(() -> {
            ProductDetails pd = cachedDetails.get(productId);
            if (pd == null) {
                call.reject("Ürün detayı yüklenemedi, lütfen tekrar deneyin", "PRODUCT_NOT_FOUND");
                return;
            }

            ProductDetails.SubscriptionOfferDetails chosenOffer = null;
            List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
            if (offers != null) {
                for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                    if (!basePlanId.equals(offer.getBasePlanId())) continue;
                    if (preferredOfferId != null && preferredOfferId.equals(offer.getOfferId())) {
                        chosenOffer = offer;
                        break;
                    }
                    if (chosenOffer == null || offer.getOfferId() == null) {
                        chosenOffer = offer;
                    }
                }
            }

            if (chosenOffer == null) {
                call.reject("Seçilen plan bulunamadı", "OFFER_NOT_FOUND");
                return;
            }

            BillingFlowParams.ProductDetailsParams productDetailsParams =
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                            .setProductDetails(pd)
                            .setOfferToken(chosenOffer.getOfferToken())
                            .build();

            BillingFlowParams.Builder flowBuilder = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(List.of(productDetailsParams))
                    .setObfuscatedAccountId(userId);

            if (oldPurchaseToken != null && !oldPurchaseToken.isEmpty()) {
                flowBuilder.setSubscriptionUpdateParams(
                        BillingFlowParams.SubscriptionUpdateParams.newBuilder()
                                .setOldPurchaseToken(oldPurchaseToken)
                                .setSubscriptionReplacementMode(
                                        BillingFlowParams.SubscriptionUpdateParams.ReplacementMode.CHARGE_PRORATED_PRICE
                                )
                                .build()
                );
            }

            Activity activity = getActivity();
            if (activity == null) {
                call.reject("Activity bulunamadı", "NO_ACTIVITY");
                return;
            }

            pendingPurchaseCall = call;
            activity.runOnUiThread(() -> {
                BillingResult res = billingClient.launchBillingFlow(activity, flowBuilder.build());
                if (res.getResponseCode() != BillingClient.BillingResponseCode.OK && pendingPurchaseCall != null) {
                    PluginCall c = pendingPurchaseCall;
                    pendingPurchaseCall = null;
                    c.reject("Satın alma başlatılamadı: " + res.getDebugMessage(),
                            mapResponseCode(res.getResponseCode()));
                }
            });
        }, call);
    }

    @PluginMethod
    public void restore(PluginCall call) {
        ensureConnected(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.SUBS)
                    .build();

            billingClient.queryPurchasesAsync(params, (billingResult, purchases) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Abonelikler sorgulanamadı: " + billingResult.getDebugMessage(), "QUERY_FAILED");
                    return;
                }
                JSArray arr = new JSArray();
                for (Purchase p : purchases) {
                    arr.put(purchaseToJson(p));
                }
                JSObject ret = new JSObject();
                ret.put("purchases", arr);
                call.resolve(ret);
            });
        }, call);
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult billingResult, List<Purchase> purchases) {
        if (pendingPurchaseCall == null) return;
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;

        int code = billingResult.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase p = purchases.get(0);
            call.resolve(purchaseToJson(p));
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            call.reject("Satın alma kullanıcı tarafından iptal edildi", "USER_CANCELED");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            call.reject("Bu aboneliğe zaten sahipsiniz", "ITEM_ALREADY_OWNED");
        } else {
            call.reject("Satın alma hatası: " + billingResult.getDebugMessage(), mapResponseCode(code));
        }
    }

    private JSObject purchaseToJson(Purchase p) {
        JSObject obj = new JSObject();
        obj.put("purchaseToken", p.getPurchaseToken());
        obj.put("orderId", p.getOrderId());
        obj.put("purchaseState", p.getPurchaseState()); // 1 = PURCHASED, 2 = PENDING
        obj.put("acknowledged", p.isAcknowledged());
        obj.put("autoRenewing", p.isAutoRenewing());
        obj.put("purchaseTime", p.getPurchaseTime());
        JSArray pids = new JSArray();
        for (String id : p.getProducts()) pids.put(id);
        obj.put("productIds", pids);
        return obj;
    }

    private String mapResponseCode(int code) {
        switch (code) {
            case BillingClient.BillingResponseCode.USER_CANCELED:
                return "USER_CANCELED";
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED:
                return "ITEM_ALREADY_OWNED";
            case BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE:
            case BillingClient.BillingResponseCode.NETWORK_ERROR:
                return "NETWORK_ERROR";
            case BillingClient.BillingResponseCode.BILLING_UNAVAILABLE:
                return "BILLING_UNAVAILABLE";
            default:
                return "BILLING_ERROR";
        }
    }
}
