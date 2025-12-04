/**
 * Store Seeder
 * Initialize database with default Crazy Dragon stores
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Store = require("../models/Store");
const connectDB = require("../config/connectDB");

// Default stores configuration
const STORES = [
  {
    name: "Crazy Dragon Nijkerk",
    storeId: "nijkerk-001",
    address: {
      street: "Berencamperweg",
      city: "Nijkerk",
      state: "Gelderland",
      postalCode: "3861 MA",
      country: "Netherlands",
      fullAddress: "Berencamperweg, 3861 MA Nijkerk, Netherlands",
    },
    location: {
      type: "Point",
      coordinates: [5.4813, 52.2215], // [longitude, latitude]
    },
    contact: {
      phone: "+31 12 345 6789",
      email: "nijkerk@crazydragon.nl",
    },
    deliverySettings: {
      radiusKm: 15,
      deliveryFee: 2.5,
      minimumOrderAmount: 10,
      estimatedDeliveryTime: {
        min: 30,
        max: 45,
      },
      distanceBasedFees: {
        enabled: true,
        tiers: [
          { maxKm: 5, fee: 2.5 },
          { maxKm: 10, fee: 3.5 },
          { maxKm: 15, fee: 4.5 },
        ],
      },
    },
    operatingHours: {
      monday: { open: "10:00", close: "22:00", isOpen: true },
      tuesday: { open: "10:00", close: "22:00", isOpen: true },
      wednesday: { open: "10:00", close: "22:00", isOpen: true },
      thursday: { open: "10:00", close: "22:00", isOpen: true },
      friday: { open: "10:00", close: "23:00", isOpen: true },
      saturday: { open: "11:00", close: "23:00", isOpen: true },
      sunday: { open: "12:00", close: "21:00", isOpen: true },
    },
    isActive: true,
    coverageArea: {
      cities: ["Nijkerk", "Putten", "Hoevelaken", "Barneveld"],
      districts: [],
      postalCodes: ["3861", "3862", "3881", "3882", "3870"],
    },
    excludedAreas: {
      cities: [],
      districts: [],
      postalCodes: [],
    },
    settings: {
      allowPickup: true,
      allowDelivery: true,
      showOnWebsite: true,
    },
    stats: {
      totalOrders: 0,
      activeOrders: 0,
      rating: 4.5,
      reviewCount: 0,
    },
  },
  // Add more stores as needed
  // {
  //   name: "Crazy Dragon Utrecht",
  //   storeId: "utrecht-001",
  //   ...
  // },
];

async function seedStores() {
  try {
    // Connect to database
    await connectDB();
    console.log("Connected to database");

    // Check if stores already exist
    const existingStores = await Store.find({});

    if (existingStores.length > 0) {
      console.log(
        `\n⚠️  Database already has ${existingStores.length} store(s):`
      );
      existingStores.forEach((store) => {
        console.log(`   - ${store.name} (${store.storeId})`);
      });

      const readline = require("readline").createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      readline.question(
        "\nDo you want to delete existing stores and reseed? (yes/no): ",
        async (answer) => {
          readline.close();

          if (answer.toLowerCase() === "yes" || answer.toLowerCase() === "y") {
            await Store.deleteMany({});
            console.log("✅ Deleted existing stores");
            await insertStores();
          } else {
            console.log("❌ Seeding cancelled");
            process.exit(0);
          }
        }
      );
    } else {
      await insertStores();
    }
  } catch (error) {
    console.error("❌ Seeding error:", error);
    process.exit(1);
  }
}

async function insertStores() {
  try {
    // Insert stores
    const createdStores = await Store.insertMany(STORES);

    console.log(`\n✅ Successfully seeded ${createdStores.length} store(s):`);
    createdStores.forEach((store) => {
      console.log(`\n📍 ${store.name}`);
      console.log(`   ID: ${store._id}`);
      console.log(`   Store ID: ${store.storeId}`);
      console.log(`   Address: ${store.address.fullAddress}`);
      console.log(
        `   Coordinates: [${store.location.coordinates[0]}, ${store.location.coordinates[1]}]`
      );
      console.log(`   Delivery Radius: ${store.deliverySettings.radiusKm}km`);
      console.log(`   Active: ${store.isActive ? "✓" : "✗"}`);
    });

    console.log("\n🎉 Store seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error inserting stores:", error);
    process.exit(1);
  }
}

// Run seeder
seedStores();
