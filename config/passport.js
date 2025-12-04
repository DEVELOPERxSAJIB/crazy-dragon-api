const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const FacebookStrategy = require("passport-facebook").Strategy;
const User = require("../models/User");
const { createJsonWebToken } = require("../helper/jsonWebToken");

// Serialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserialize user
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google OAuth Strategy - Always register the strategy
console.log("🔑 Initializing Google OAuth Strategy...");
console.log(
  "Google Client ID:",
  process.env.GOOGLE_CLIENT_ID ? "✅ Set" : "❌ Missing"
);
console.log(
  "Google Client Secret:",
  process.env.GOOGLE_CLIENT_SECRET ? "✅ Set" : "❌ Missing"
);

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    "google",
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${process.env.BASE_URL}/api/v1/auth/google/callback`,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log(
            "📧 Google OAuth callback received for:",
            profile.emails[0].value
          );

          // Check if user already exists
          let user = await User.findOne({ email: profile.emails[0].value });

          if (user) {
            // User exists, update Google ID if not set
            if (!user.googleId) {
              user.googleId = profile.id;
              await user.save();
            }
            if (process.env.NODE_ENV === "DEVELOPMENT") {
              console.log("✅ Existing user logged in:", user.email);
            }
            return done(null, user);
          }

          // Create new user
          user = await User.create({
            name: profile.displayName,
            email: profile.emails[0].value,
            googleId: profile.id,
            avatar: {
              url: profile.photos[0]?.value || "",
            },
            emailVerified: true, // Google accounts are already verified
            password: Math.random().toString(36).slice(-8), // Random password for OAuth users
          });

          if (process.env.NODE_ENV === "DEVELOPMENT") {
            console.log("✅ New user created via Google:", user.email);
          }
          done(null, user);
        } catch (error) {
          console.error("❌ Google OAuth error:", error);
          done(error, null);
        }
      }
    )
  );
  console.log("✅ Google OAuth Strategy registered successfully");
} else {
  console.warn(
    "⚠️  Google OAuth credentials not configured. Social login disabled."
  );
}

// Facebook OAuth Strategy - Always register the strategy
console.log("🔑 Initializing Facebook OAuth Strategy...");
console.log(
  "Facebook App ID:",
  process.env.FACEBOOK_APP_ID ? "✅ Set" : "❌ Missing"
);
console.log(
  "Facebook App Secret:",
  process.env.FACEBOOK_APP_SECRET ? "✅ Set" : "❌ Missing"
);

if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(
    "facebook",
    new FacebookStrategy(
      {
        clientID: process.env.FACEBOOK_APP_ID,
        clientSecret: process.env.FACEBOOK_APP_SECRET,
        callbackURL: `${process.env.BASE_URL}/api/v1/auth/facebook/callback`,
        profileFields: ["id", "displayName", "emails", "photos"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log(
            "📧 Facebook OAuth callback received for:",
            profile.emails?.[0]?.value
          );

          // Check if user already exists
          let user = await User.findOne({ email: profile.emails[0].value });

          if (user) {
            // User exists, update Facebook ID if not set
            if (!user.facebookId) {
              user.facebookId = profile.id;
              await user.save();
            }
            if (process.env.NODE_ENV === "DEVELOPMENT") {
              console.log("✅ Existing user logged in:", user.email);
            }
            return done(null, user);
          }

          // Create new user
          user = await User.create({
            name: profile.displayName,
            email: profile.emails[0].value,
            facebookId: profile.id,
            avatar: {
              url: profile.photos[0]?.value || "",
            },
            emailVerified: true, // Facebook accounts are already verified
            password: Math.random().toString(36).slice(-8), // Random password for OAuth users
          });

          if (process.env.NODE_ENV === "DEVELOPMENT") {
            console.log("✅ New user created via Facebook:", user.email);
          }
          done(null, user);
        } catch (error) {
          console.error("❌ Facebook OAuth error:", error);
          done(error, null);
        }
      }
    )
  );
  console.log("✅ Facebook OAuth Strategy registered successfully");
} else {
  console.warn(
    "⚠️  Facebook OAuth credentials not configured. Social login disabled."
  );
}

module.exports = passport;
