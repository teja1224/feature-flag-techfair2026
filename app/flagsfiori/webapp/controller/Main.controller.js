sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
    "use strict";

    return Controller.extend("com.flagsfiori.controller.Main", {

        onInit: function () {
            // Initial load
            this._fetchFlagsAndData();
        },

        // The reusable method for Init and Refresh button
        _fetchFlagsAndData: async function () {
            const oView = this.getView();
            oView.setBusy(true);

            try {
                // 1. Fetch Flags from CAP
                const oFlagResponse = await fetch("/odata/v4/flag/exportAllFlags()");
                if (!oFlagResponse.ok) throw new Error("Flag Service Unreachable");

                const oFlagData = await oFlagResponse.json();
                const aFlags = JSON.parse(oFlagData.value);

                // 2. Find the "discounts" flag
                const oDiscountFlag = aFlags.flags.find(f => f.id === "discounts");

                // 3. Extract both rates from 'Additional Properties'
                let nHighTierRate = 0; // Above 1000
                let nLowTierRate = 0;  // Below 1000

                if (oDiscountFlag && oDiscountFlag.enabled && oDiscountFlag.metadata) {
                    const oHighProp = oDiscountFlag.metadata.Above_1000;
                    const oLowProp = oDiscountFlag.metadata.Below_1000;

                    nHighTierRate = oHighProp ? parseFloat(oHighProp) : 0;
                    nLowTierRate = oLowProp ? parseFloat(oLowProp) : 0;
                }

                // Save flags to a 'settings' model
                oView.setModel(new JSONModel({
                    activeFlags: aFlags,
                    lastUpdated: new Date().toLocaleTimeString()
                }), "settings");

                // 4. Define Products and apply Conditional Discount
                const aProducts = [
                    // --- Premium Tier (Above 1000) ---
                    { Name: "UltraBook Pro 16", Desc: "M3 Max Chip, 32GB RAM, 1TB SSD", Price: 2499, Currency: "USD" },
                    { Name: "Curved OLED Monitor", Desc: "49-inch Super Ultrawide, 240Hz", Price: 1299, Currency: "USD" },
                    { Name: "Enterprise Server Node", Desc: "Edge Computing Rack Unit", Price: 4500, Currency: "USD" },
                    { Name: "Developer Workstation", Desc: "Liquid Cooled, RTX 4090 GPU", Price: 3200, Currency: "USD" },

                    // --- Standard Tier (Below 1000) ---
                    { Name: "Ergo-Lift Desk", Desc: "Electric height adjustable frame", Price: 450, Currency: "USD" },
                    { Name: "Noise-Cancelling Headphones", Desc: "Wireless Over-Ear, 40h Battery", Price: 350, Currency: "USD" },
                    { Name: "Mechanical Keyboard", Desc: "Custom Gasket Mount, Hot-swappable", Price: 180, Currency: "USD" },
                    { Name: "4K Webcam Pro", Desc: "Auto-focus with Privacy Shutter", Price: 120, Currency: "USD" },
                    { Name: "Smart Office Light", Desc: "App-controlled RGB Desk Lamp", Price: 65, Currency: "USD" },
                    { Name: "USB-C Docking Station", Desc: "Dual 4K Display Support", Price: 210, Currency: "USD" }
                ].map(product => {
                    // Determine which rate to use based on Price
                    const nAppliedRate = (product.Price >= 1000) ? nHighTierRate : nLowTierRate;

                    product.Discount = nAppliedRate;
                    product.FinalPrice = (product.Price * (1 - nAppliedRate / 100)).toFixed(2);

                    // Add a label for the UI to show which tier was applied
                    product.Tier = (product.Price >= 1000) ? "Premium Tier" : "Standard Tier";
                    return product;
                });

                const oCrudFlag = aFlags.flags.find(f => f.id === "crud_flag");
                if (oCrudFlag.enabled === false) {
                    for (let key in oCrudFlag.metadata) {
                        if (oCrudFlag.metadata.hasOwnProperty(key)) {
                            oCrudFlag.metadata[key] = 'N';
                        }
                    }
                }
                // 5. Update Models
                oView.setModel(new JSONModel({
                    Products: aProducts,
                    Rates: { high: nHighTierRate, low: nLowTierRate },
                    CrudFlags: oCrudFlag.metadata
                }));

                oView.setModel(new JSONModel({
                    lastUpdated: new Date().toLocaleTimeString(),
                    isPromoActive: (nHighTierRate > 0 || nLowTierRate > 0)
                }), "settings");

                sap.m.MessageToast.show("Pricing logic updated from BTP.");

            } catch (oError) {
                console.error("Sync failed", oError);
            } finally {
                oView.setBusy(false);
            }
        },

        onRefreshPress: function () {
            this._fetchFlagsAndData();
        }

    });
});