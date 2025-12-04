require("colors");
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Category = require("./models/Category");
const Product = require("./models/Product");
const User = require("./models/User");
const Order = require("./models/Order");
const Review = require("./models/Review");
const Notification = require("./models/Notification");
const Wallet = require("./models/Wallet");
const Store = require("./models/Store");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected".bgGreen);
  } catch (error) {
    console.error(`Error: ${error.message}`.bgRed);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data
    await Category.deleteMany();
    await Product.deleteMany();
    await User.deleteMany();
    await Order.deleteMany();
    await Review.deleteMany();
    await Notification.deleteMany();
    await Wallet.deleteMany();
    await Store.deleteMany();
    console.log("Cleared existing data".yellow);

    // Create categories
    const categories = await Category.create([
      {
        name: "Burgers",
        description: "Delicious handcrafted burgers",
        isActive: true,
        image: {
          url: "https://placehold.co/400x300/ff6b6b/white?text=Burgers",
        },
      },
      {
        name: "Sandwiches",
        description: "Fresh and tasty sandwiches",
        isActive: true,
        image: {
          url: "https://placehold.co/400x300/4ecdc4/white?text=Sandwiches",
        },
      },
      {
        name: "Chicken",
        description: "Grilled and fried chicken meals",
        isActive: true,
        image: {
          url: "https://placehold.co/400x300/f7b801/white?text=Chicken",
        },
      },
      {
        name: "Sides",
        description: "Perfect side dishes",
        isActive: true,
        image: {
          url: "https://placehold.co/400x300/95e1d3/white?text=Sides",
        },
      },
      {
        name: "Drinks",
        description: "Refreshing beverages",
        isActive: true,
        image: {
          url: "https://placehold.co/400x300/ff9ff3/white?text=Drinks",
        },
      },
    ]);

    console.log("Categories created".green);

    // Create default store
    const store = await Store.create({
      name: "Crazy Dragon Amsterdam",
      storeId: "CD-AMS-001",
      address: {
        street: "Damrak 50",
        city: "Amsterdam",
        state: "North Holland",
        postalCode: "1012 LM",
        country: "Netherlands",
        fullAddress: "Damrak 50, 1012 LM Amsterdam, Netherlands",
      },
      location: {
        type: "Point",
        coordinates: [4.9041, 52.3676], // [longitude, latitude] - Amsterdam center
      },
      contact: {
        phone: "+31 20 123 4567",
        email: "info@crazydragon.nl",
      },
      deliverySettings: {
        radiusKm: 20,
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
            { maxKm: 20, fee: 5.5 },
          ],
        },
      },
      operatingHours: {
        monday: { open: "11:00", close: "22:00", isOpen: true },
        tuesday: { open: "11:00", close: "22:00", isOpen: true },
        wednesday: { open: "11:00", close: "22:00", isOpen: true },
        thursday: { open: "11:00", close: "22:00", isOpen: true },
        friday: { open: "11:00", close: "23:00", isOpen: true },
        saturday: { open: "11:00", close: "23:00", isOpen: true },
        sunday: { open: "12:00", close: "21:00", isOpen: true },
      },
      isActive: true,
      coverageArea: {
        cities: [
          "Amsterdam",
          "Haarlem",
          "Zaandam",
          "Purmerend",
          "Hoofddorp",
          "Amstelveen",
          "Hilversum",
          "Alkmaar",
        ],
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
    });

    console.log("Store created".green);

    // Create products
    const products = [
      // Burgers
      {
        name: "Smash Beef Burger",
        slug: "smash-beef-burger",
        description:
          "Double beef, cheddar, onion, lettuce, gherkin, tomato and mayo",
        price: 11.75,
        category: categories[0]._id,
        image: {
          url: "https://placehold.co/600x400/ff6b6b/white?text=Smash+Beef+Burger",
        },
        menuOptions: [
          {
            name: "With fries and Coca-Cola 330ml",
            price: 3.95,
            items: ["Medium Fries", "Coca-Cola 330ml"],
          },
          {
            name: "With fries and Coca-Cola Zero Sugar 330ml",
            price: 3.95,
            items: ["Medium Fries", "Coca-Cola Zero Sugar 330ml"],
          },
          {
            name: "With 3 wings, fries, and Coca-Cola 330ml",
            price: 5.5,
            items: ["3 Chicken Wings", "Medium Fries", "Coca-Cola 330ml"],
          },
        ],
        addons: [
          { name: "Dragon truffle sauce", price: 2.5, category: "sauce" },
          { name: "Dragon cheese sauce", price: 2.5, category: "sauce" },
          { name: "Extra cheese", price: 1.5, category: "extra" },
          { name: "Extra bacon", price: 2.0, category: "extra" },
        ],
        stock: 100,
        isAvailable: true,
        isFeatured: true,
      },
      {
        name: "Classic Cheeseburger",
        slug: "classic-cheeseburger",
        description:
          "Beef patty, cheese, lettuce, tomato, pickles, and special sauce",
        price: 9.5,
        category: categories[0]._id,
        image: {
          url: "https://placehold.co/600x400/ff6b6b/white?text=Cheeseburger",
        },
        menuOptions: [
          {
            name: "With fries and drink",
            price: 3.95,
            items: ["Fries", "Soft Drink"],
          },
        ],
        addons: [
          { name: "Bacon", price: 1.5, category: "extra" },
          { name: "Avocado", price: 2.0, category: "extra" },
        ],
        stock: 100,
        isAvailable: true,
        isFeatured: true,
      },

      // Sandwiches
      {
        name: "Chicken Sub Sandwich",
        slug: "chicken-sub-sandwich",
        description: "Grilled chicken, lettuce, corn, pickle, and mayo",
        price: 12.5,
        category: categories[1]._id,
        image: {
          url: "https://placehold.co/600x400/4ecdc4/white?text=Chicken+Sub",
        },
        menuOptions: [
          {
            name: "With fries and Coca-Cola Zero Sugar 330ml",
            price: 3.95,
            items: ["Medium Fries", "Coca-Cola Zero Sugar 330ml"],
          },
          {
            name: "With fries and Fanta Orange 330ml",
            price: 3.95,
            items: ["Medium Fries", "Fanta Orange 330ml"],
          },
        ],
        addons: [
          { name: "Dragon truffle sauce", price: 2.5, category: "sauce" },
          { name: "Dragon cheese sauce", price: 2.5, category: "sauce" },
        ],
        stock: 80,
        isAvailable: true,
        isFeatured: true,
      },

      // Chicken
      {
        name: "Crispy Chicken Wings",
        slug: "crispy-chicken-wings",
        description: "8 pieces of crispy fried chicken wings",
        price: 10.95,
        category: categories[2]._id,
        image: {
          url: "https://placehold.co/600x400/f7b801/white?text=Chicken+Wings",
        },
        addons: [
          { name: "BBQ Sauce", price: 0.5, category: "sauce" },
          { name: "Hot Sauce", price: 0.5, category: "sauce" },
          { name: "Garlic Mayo", price: 0.75, category: "sauce" },
        ],
        stock: 50,
        isAvailable: true,
      },
      {
        name: "Grilled Chicken Breast",
        slug: "grilled-chicken-breast",
        description: "Tender grilled chicken breast with herbs",
        price: 13.5,
        category: categories[2]._id,
        image: {
          url: "https://placehold.co/600x400/f7b801/white?text=Grilled+Chicken",
        },
        menuOptions: [
          {
            name: "With rice and salad",
            price: 4.5,
            items: ["Jasmine Rice", "Mixed Salad"],
          },
        ],
        stock: 60,
        isAvailable: true,
      },

      // Sides
      {
        name: "Chips",
        slug: "chips",
        description: "Crispy golden fries",
        price: 3.0,
        category: categories[3]._id,
        image: {
          url: "https://placehold.co/600x400/95e1d3/white?text=Chips",
        },
        stock: 200,
        isAvailable: true,
      },
      {
        name: "6 Mozzarella Sticks",
        slug: "6-mozzarella-sticks",
        description: "Breaded mozzarella cheese sticks",
        price: 4.7,
        category: categories[3]._id,
        image: {
          url: "https://placehold.co/600x400/95e1d3/white?text=Mozzarella+Sticks",
        },
        addons: [{ name: "Marinara Sauce", price: 0.5, category: "sauce" }],
        stock: 100,
        isAvailable: true,
      },
      {
        name: "Onion Rings",
        slug: "onion-rings",
        description: "Crispy fried onion rings",
        price: 3.5,
        category: categories[3]._id,
        image: {
          url: "https://placehold.co/600x400/95e1d3/white?text=Onion+Rings",
        },
        stock: 150,
        isAvailable: true,
      },

      // Drinks
      {
        name: "Coca-Cola 330ml",
        slug: "coca-cola-330ml",
        description: "Classic Coca-Cola",
        price: 2.55,
        category: categories[4]._id,
        image: {
          url: "https://placehold.co/600x400/ff9ff3/white?text=Coca-Cola",
        },
        stock: 500,
        isAvailable: true,
      },
      {
        name: "Coca-Cola Zero Sugar 330ml",
        slug: "coca-cola-zero-sugar-330ml",
        description: "Zero sugar Coca-Cola",
        price: 2.55,
        category: categories[4]._id,
        image: {
          url: "https://placehold.co/600x400/ff9ff3/white?text=Coke+Zero",
        },
        stock: 500,
        isAvailable: true,
      },
      {
        name: "Fanta Orange 330ml",
        slug: "fanta-orange-330ml",
        description: "Orange flavored soda",
        price: 2.55,
        category: categories[4]._id,
        image: {
          url: "https://placehold.co/600x400/ff9ff3/white?text=Fanta",
        },
        stock: 400,
        isAvailable: true,
      },
    ];

    const createdProducts = await Product.insertMany(products);
    console.log("Products created".green);

    // Update products with recommended addons (after all products are created)
    // Burgers recommend: Drinks, Fries, Onion Rings
    await Product.findByIdAndUpdate(createdProducts[0]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[9]._id, // Coca-Cola Zero
        createdProducts[5]._id, // Chips
        createdProducts[7]._id, // Onion Rings
      ],
    });

    await Product.findByIdAndUpdate(createdProducts[1]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[10]._id, // Fanta
        createdProducts[5]._id, // Chips
      ],
    });

    // Sandwich recommends: Drinks, Sides
    await Product.findByIdAndUpdate(createdProducts[2]._id, {
      recommendedAddons: [
        createdProducts[9]._id, // Coca-Cola Zero
        createdProducts[10]._id, // Fanta
        createdProducts[5]._id, // Chips
        createdProducts[6]._id, // Mozzarella Sticks
      ],
    });

    // Chicken Wings recommend: Drinks, Sides
    await Product.findByIdAndUpdate(createdProducts[3]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[5]._id, // Chips
        createdProducts[7]._id, // Onion Rings
      ],
    });

    // Grilled Chicken recommends: Drinks
    await Product.findByIdAndUpdate(createdProducts[4]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[9]._id, // Coca-Cola Zero
        createdProducts[10]._id, // Fanta
      ],
    });

    // Sides recommend: Drinks
    await Product.findByIdAndUpdate(createdProducts[5]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[9]._id, // Coca-Cola Zero
      ],
    });

    await Product.findByIdAndUpdate(createdProducts[6]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[10]._id, // Fanta
      ],
    });

    await Product.findByIdAndUpdate(createdProducts[7]._id, {
      recommendedAddons: [
        createdProducts[8]._id, // Coca-Cola
        createdProducts[9]._id, // Coca-Cola Zero
      ],
    });

    console.log("Recommended addons linked to products".green);

    // Create users
    const users = await User.create([
      {
        name: "Admin User",
        email: "admin@crazydragon.com",
        password: "Admin@123",
        phone: "+31612345678",
        role: "admin",
        emailVerified: true,
        isActive: true,
        addresses: [
          {
            label: "Home",
            street: "Damrak 1",
            city: "Amsterdam",
            postalCode: "1012 LG",
            country: "Netherlands",
            isDefault: true,
          },
        ],
      },
      {
        name: "Super Admin",
        email: "superadmin@crazydragon.com",
        password: "Super@123",
        phone: "+31612345679",
        role: "super_admin",
        emailVerified: true,
        isActive: true,
      },
      {
        name: "Kitchen Staff",
        email: "kitchen@crazydragon.com",
        password: "Kitchen@123",
        phone: "+31612345680",
        role: "kitchen_staff",
        emailVerified: true,
        isActive: true,
      },
      {
        name: "Delivery Driver",
        email: "delivery@crazydragon.com",
        password: "Delivery@123",
        phone: "+31612345681",
        role: "delivery_staff",
        emailVerified: true,
        isActive: true,
      },
      {
        name: "John Doe",
        email: "john@example.com",
        password: "User@123",
        phone: "+31612345682",
        role: "user",
        emailVerified: true,
        isActive: true,
        addresses: [
          {
            label: "Home",
            street: "Prinsengracht 263",
            city: "Amsterdam",
            postalCode: "1016 GV",
            country: "Netherlands",
            isDefault: true,
          },
          {
            label: "Office",
            street: "Weteringschans 165",
            city: "Amsterdam",
            postalCode: "1017 XD",
            country: "Netherlands",
            isDefault: false,
          },
        ],
        preferences: {
          notifications: {
            email: true,
            push: true,
            sms: false,
          },
          language: "en",
        },
      },
      {
        name: "Jane Smith",
        email: "jane@example.com",
        password: "User@123",
        phone: "+31612345683",
        role: "user",
        emailVerified: true,
        isActive: true,
        addresses: [
          {
            label: "Home",
            street: "Leidsestraat 77",
            city: "Amsterdam",
            postalCode: "1017 NX",
            country: "Netherlands",
            isDefault: true,
          },
        ],
      },
      {
        name: "Bob Wilson",
        email: "bob@example.com",
        password: "User@123",
        phone: "+31612345684",
        role: "user",
        emailVerified: true,
        isActive: true,
        addresses: [
          {
            label: "Home",
            street: "Kalverstraat 92",
            city: "Amsterdam",
            postalCode: "1012 PH",
            country: "Netherlands",
            isDefault: true,
          },
        ],
      },
    ]);

    console.log("Users created".green);

    // Create wallets for users
    const wallets = await Wallet.create([
      {
        user: users[4]._id, // John Doe
        balance: 25.5,
        transactions: [
          {
            type: "credit",
            amount: 25.5,
            description: "Refund for order cancellation",
            transactionId: "REFUND_001",
          },
        ],
      },
      {
        user: users[5]._id, // Jane Smith
        balance: 10.0,
        transactions: [
          {
            type: "credit",
            amount: 10.0,
            description: "Welcome bonus",
            transactionId: "BONUS_001",
          },
        ],
      },
      {
        user: users[6]._id, // Bob Wilson
        balance: 0,
        transactions: [],
      },
    ]);

    console.log("Wallets created".green);

    // Create sample orders
    const orders = await Order.create([
      // Delivered order for John Doe
      {
        user: users[4]._id,
        items: [
          {
            product: createdProducts[0]._id,
            name: createdProducts[0].name,
            quantity: 2,
            price: createdProducts[0].price,
            image: createdProducts[0].image.url,
            selectedMenuOption: createdProducts[0].menuOptions[0],
            selectedAddons: [createdProducts[0].addons[0]],
            subtotal:
              (createdProducts[0].price +
                createdProducts[0].menuOptions[0].price +
                createdProducts[0].addons[0].price) *
              2,
          },
          {
            product: createdProducts[5]._id,
            name: createdProducts[5].name,
            quantity: 1,
            price: createdProducts[5].price,
            image: createdProducts[5].image.url,
            subtotal: createdProducts[5].price,
          },
        ],
        customerInfo: {
          firstName: "John",
          lastName: "Doe",
          email: users[4].email,
          phone: users[4].phone,
        },
        deliveryInfo: {
          type: "delivery",
          address: users[4].addresses[0],
          scheduledTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          phone: users[4].phone,
        },
        pricing: {
          subtotal: 42.5,
          deliveryFee: 3.5,
          tax: 4.6,
          discount: 0,
          total: 50.6,
        },
        payment: {
          method: "ideal",
          status: "paid",
          paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          transactionId: "pi_test_123456",
        },
        status: "delivered",
        deliveredAt: new Date(
          Date.now() - 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000
        ),
        statusHistory: [
          {
            status: "pending",
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            updatedBy: users[4]._id,
          },
          {
            status: "accepted",
            timestamp: new Date(
              Date.now() - 2 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000
            ),
            updatedBy: users[0]._id,
          },
          {
            status: "confirmed",
            timestamp: new Date(
              Date.now() - 2 * 24 * 60 * 60 * 1000 + 10 * 60 * 1000
            ),
            updatedBy: users[2]._id,
          },
          {
            status: "out_for_delivery",
            timestamp: new Date(
              Date.now() - 2 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000
            ),
            updatedBy: users[3]._id,
          },
          {
            status: "delivered",
            timestamp: new Date(
              Date.now() - 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000
            ),
            updatedBy: users[3]._id,
          },
        ],
        assignedTo: {
          kitchen: users[2]._id,
          delivery: users[3]._id,
        },
        printStatus: {
          kitchenPrinted: true,
          receiptPrinted: true,
          printedAt: new Date(
            Date.now() - 2 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000
          ),
        },
      },

      // Pending order for Jane Smith
      {
        user: users[5]._id,
        items: [
          {
            product: createdProducts[1]._id,
            name: createdProducts[1].name,
            quantity: 1,
            price: createdProducts[1].price,
            image: createdProducts[1].image.url,
            selectedMenuOption: createdProducts[1].menuOptions[0],
            subtotal:
              createdProducts[1].price +
              createdProducts[1].menuOptions[0].price,
          },
          {
            product: createdProducts[8]._id,
            name: createdProducts[8].name,
            quantity: 2,
            price: createdProducts[8].price,
            image: createdProducts[8].image.url,
            subtotal: createdProducts[8].price * 2,
          },
        ],
        customerInfo: {
          firstName: "Jane",
          lastName: "Smith",
          email: users[5].email,
          phone: users[5].phone,
        },
        deliveryInfo: {
          type: "collection",
          scheduledTime: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
          phone: users[5].phone,
        },
        pricing: {
          subtotal: 18.55,
          deliveryFee: 0,
          tax: 1.86,
          discount: 0,
          total: 20.41,
        },
        payment: {
          method: "card",
          status: "paid",
          paidAt: new Date(),
          transactionId: "pi_test_789012",
        },
        status: "pending",
        statusHistory: [
          {
            status: "pending",
            timestamp: new Date(),
            updatedBy: users[5]._id,
          },
        ],
      },

      // Preparing order for Bob Wilson
      {
        user: users[6]._id,
        items: [
          {
            product: createdProducts[3]._id,
            name: createdProducts[3].name,
            quantity: 2,
            price: createdProducts[3].price,
            image: createdProducts[3].image.url,
            selectedAddons: [
              { name: "BBQ Sauce", price: 0.5, category: "sauce" },
              { name: "Hot Sauce", price: 0.5, category: "sauce" },
            ],
            subtotal: (createdProducts[3].price + 0.5 + 0.5) * 2,
          },
          {
            product: createdProducts[5]._id,
            name: createdProducts[5].name,
            quantity: 2,
            price: createdProducts[5].price,
            image: createdProducts[5].image.url,
            subtotal: createdProducts[5].price * 2,
          },
        ],
        customerInfo: {
          firstName: "Bob",
          lastName: "Wilson",
          email: users[6].email,
          phone: users[6].phone,
        },
        deliveryInfo: {
          type: "delivery",
          address: users[6].addresses[0],
          scheduledTime: new Date(Date.now() + 45 * 60 * 1000),
          phone: users[6].phone,
        },
        pricing: {
          subtotal: 29.9,
          deliveryFee: 3.5,
          tax: 3.34,
          discount: 2.0,
          total: 34.74,
        },
        payment: {
          method: "ideal",
          status: "paid",
          paidAt: new Date(Date.now() - 15 * 60 * 1000),
          transactionId: "pi_test_345678",
        },
        status: "confirmed",
        estimatedDeliveryTime: new Date(Date.now() + 45 * 60 * 1000),
        statusHistory: [
          {
            status: "pending",
            timestamp: new Date(Date.now() - 15 * 60 * 1000),
            updatedBy: users[6]._id,
          },
          {
            status: "accepted",
            timestamp: new Date(Date.now() - 10 * 60 * 1000),
            updatedBy: users[0]._id,
          },
          {
            status: "confirmed",
            timestamp: new Date(Date.now() - 5 * 60 * 1000),
            updatedBy: users[2]._id,
          },
        ],
        assignedTo: {
          kitchen: users[2]._id,
          delivery: users[3]._id,
        },
        preparationTime: {
          started: new Date(Date.now() - 5 * 60 * 1000),
        },
        printStatus: {
          kitchenPrinted: true,
          receiptPrinted: false,
          printedAt: new Date(Date.now() - 10 * 60 * 1000),
        },
      },
    ]);

    console.log("Orders created".green);

    // Create reviews for delivered order
    const reviews = await Review.create([
      {
        user: users[4]._id,
        product: createdProducts[0]._id,
        order: orders[0]._id,
        rating: 5,
        comment:
          "Amazing burger! Best I've had in Amsterdam. The truffle sauce is incredible!",
        isVerifiedPurchase: true,
        helpfulCount: 12,
      },
      {
        user: users[4]._id,
        product: createdProducts[5]._id,
        order: orders[0]._id,
        rating: 4,
        comment: "Good crispy fries, but could use a bit more salt.",
        isVerifiedPurchase: true,
        helpfulCount: 5,
        adminResponse: {
          response: "Thank you for your feedback! We'll work on the seasoning.",
          respondedBy: users[0]._id,
          respondedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      },
    ]);

    console.log("Reviews created".green);

    // Update product ratings
    for (const review of reviews) {
      const product = await Product.findById(review.product);
      const allReviews = await Review.find({ product: review.product });
      const avgRating =
        allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
      product.rating = avgRating;
      product.numReviews = allReviews.length;
      await product.save();
    }

    // Create notifications
    const notifications = await Notification.create([
      {
        user: users[4]._id,
        type: "order_delivered",
        title: "Order Delivered",
        message: `Your order #${orders[0].orderNumber} has been delivered successfully`,
        data: {
          orderId: orders[0]._id,
          orderNumber: orders[0].orderNumber,
        },
        priority: "high",
        isRead: true,
      },
      {
        user: users[4]._id,
        type: "review_reminder",
        title: "Rate Your Order",
        message: "How was your experience? Leave a review!",
        data: {
          orderId: orders[0]._id,
          orderNumber: orders[0].orderNumber,
        },
        priority: "low",
        isRead: true,
      },
      {
        user: users[5]._id,
        type: "order_placed",
        title: "Order Placed Successfully",
        message: `Your order #${orders[1].orderNumber} has been placed successfully`,
        data: {
          orderId: orders[1]._id,
          orderNumber: orders[1].orderNumber,
          total: orders[1].pricing.total,
        },
        priority: "high",
        isRead: false,
      },
      {
        user: users[6]._id,
        type: "order_preparing",
        title: "Order Being Prepared",
        message: `Your order #${orders[2].orderNumber} is being prepared`,
        data: {
          orderId: orders[2]._id,
          orderNumber: orders[2].orderNumber,
        },
        priority: "medium",
        isRead: false,
      },
      {
        user: users[6]._id,
        type: "order_accepted",
        title: "Order Accepted",
        message: `Your order #${orders[2].orderNumber} has been accepted and will be ready in approximately 35 minutes`,
        data: {
          orderId: orders[2]._id,
          orderNumber: orders[2].orderNumber,
          estimatedTime: 35,
        },
        priority: "high",
        isRead: true,
      },
    ]);

    console.log("Notifications created".green);

    console.log("\n✅ Database seeded successfully!".bgGreen.white);
    console.log(
      `
📊 Summary:
- ${categories.length} categories
- ${createdProducts.length} products
- ${users.length} users (Admin, Super Admin, Kitchen Staff, Delivery Staff, 3 Customers)
- ${wallets.length} wallets
- ${orders.length} orders (1 delivered, 1 pending, 1 preparing)
- ${reviews.length} reviews
- ${notifications.length} notifications

👤 Test Accounts:
- Admin: admin@crazydragon.com / Admin@123
- Super Admin: superadmin@crazydragon.com / Super@123
- Kitchen: kitchen@crazydragon.com / Kitchen@123
- Delivery: delivery@crazydragon.com / Delivery@123
- Customer 1: john@example.com / User@123 (has wallet balance: €25.50)
- Customer 2: jane@example.com / User@123 (has wallet balance: €10.00)
- Customer 3: bob@example.com / User@123

🎯 Ready to test all features!
    `.cyan
    );

    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`.bgRed);
    console.error(error);
    process.exit(1);
  }
};

seedData();
