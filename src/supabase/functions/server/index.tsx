import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Create Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-9741f83a/health", (c) => {
  return c.json({ status: "ok" });
});

// User signup endpoint
app.post("/make-server-9741f83a/signup", async (c) => {
  try {
    const { name, email, password, birthdate, gender } = await c.req.json();

    if (!name || !email || !password || !birthdate || !gender) {
      return c.json({ error: "Name, email, password, birthdate, and gender are required" }, 400);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return c.json({ error: "Invalid email format" }, 400);
    }

    // Validate password strength
    if (password.length < 8) {
      return c.json({ error: "Password must be at least 8 characters long" }, 400);
    }

    // Validate birthdate (must be at least 13 years old)
    const birthYear = new Date(birthdate).getFullYear();
    const currentYear = new Date().getFullYear();
    const age = currentYear - birthYear;
    if (age < 13) {
      return c.json({ error: "You must be at least 13 years old to create an account" }, 400);
    }

    // Validate gender
    const validGenders = ['male', 'female', 'non-binary', 'prefer-not-to-say'];
    if (!validGenders.includes(gender)) {
      return c.json({ error: "Invalid gender selection" }, 400);
    }

    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { 
        name,
        birthdate,
        gender
      },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.error("Signup error:", error);
      return c.json({ error: error.message || "Failed to create user" }, 400);
    }

    console.log("User created successfully:", data.user?.email);
    return c.json({ 
      message: "User created successfully",
      user: {
        id: data.user?.id,
        email: data.user?.email,
        name: data.user?.user_metadata?.name,
        birthdate: data.user?.user_metadata?.birthdate,
        gender: data.user?.user_metadata?.gender
      }
    });

  } catch (error) {
    console.error("Signup endpoint error:", error);
    return c.json({ error: "Internal server error during signup" }, 500);
  }
});

// Protected route helper
const requireAuth = async (c: any, next: any) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: "Authorization token required" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user) {
      console.error("Auth verification error:", error);
      return c.json({ error: "Invalid or expired token" }, 401);
    }

    // Add user to context for use in protected routes
    c.set('user', user);
    await next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return c.json({ error: "Authentication failed" }, 401);
  }
};

// Example protected endpoint for user data
app.get("/make-server-9741f83a/user-data", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    
    // Get user-specific data from KV store
    const userData = await kv.get(`user:${user.id}:profile`);
    
    return c.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || 'User',
        birthdate: user.user_metadata?.birthdate,
        gender: user.user_metadata?.gender
      },
      profile: userData || {}
    });
  } catch (error) {
    console.error("User data error:", error);
    return c.json({ error: "Failed to fetch user data" }, 500);
  }
});

// Save user profile data
app.post("/make-server-9741f83a/user-data", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    const profileData = await c.req.json();
    
    // Save user-specific data to KV store
    await kv.set(`user:${user.id}:profile`, profileData);
    
    return c.json({ message: "Profile data saved successfully" });
  } catch (error) {
    console.error("Save user data error:", error);
    return c.json({ error: "Failed to save user data" }, 500);
  }
});

// Update user profile information
app.put("/make-server-9741f83a/update-profile", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    const { name, birthdate, gender } = await c.req.json();

    if (!name || !birthdate || !gender) {
      return c.json({ error: "Name, birthdate, and gender are required" }, 400);
    }

    // Validate birthdate (must be at least 13 years old)
    const birthYear = new Date(birthdate).getFullYear();
    const currentYear = new Date().getFullYear();
    const age = currentYear - birthYear;
    if (age < 13) {
      return c.json({ error: "You must be at least 13 years old" }, 400);
    }

    // Validate gender
    const validGenders = ['male', 'female', 'non-binary', 'prefer-not-to-say'];
    if (!validGenders.includes(gender)) {
      return c.json({ error: "Invalid gender selection" }, 400);
    }

    // Update user metadata
    const { data, error } = await supabase.auth.admin.updateUserById(
      user.id,
      {
        user_metadata: {
          ...user.user_metadata,
          name,
          birthdate,
          gender
        }
      }
    );

    if (error) {
      console.error("Profile update error:", error);
      return c.json({ error: error.message || "Failed to update profile" }, 400);
    }

    return c.json({ 
      message: "Profile updated successfully",
      user: {
        id: data.user?.id,
        email: data.user?.email,
        name: data.user?.user_metadata?.name,
        birthdate: data.user?.user_metadata?.birthdate,
        gender: data.user?.user_metadata?.gender
      }
    });

  } catch (error) {
    console.error("Update profile endpoint error:", error);
    return c.json({ error: "Internal server error during profile update" }, 500);
  }
});

// Get user preferences
app.get("/make-server-9741f83a/preferences", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    
    // Get user preferences from KV store
    const storedPreferences = await kv.get(`user:${user.id}:preferences`);
    
    // Default preferences for BadyetMate Philippines
    const defaultPreferences = {
      currency: "PHP",
      locale: "en-PH",
      theme: "light",
      showCurrencySymbol: true,
      decimalPlaces: 2,
      thousandsSeparator: ",",
      budgetPeriod: "monthly",
      notifications: {
        budgetAlerts: true,
        goalReminders: true,
        debtReminders: true,
        weeklyReports: true,
        pushNotifications: true,
        emailNotifications: false
      },
      privacy: {
        shareUsageData: false,
        shareFinancialInsights: false,
        allowAnalytics: true
      },
      display: {
        showBalance: true,
        hideAmountsInRecents: false,
        compactView: false
      },
      budgetCategories: [
        "Food & Dining",
        "Transportation",
        "Utilities",
        "Entertainment",
        "Healthcare",
        "Education",
        "Shopping",
        "Savings",
        "Debt Payments",
        "Emergency Fund"
      ]
    };
    
    // Merge stored preferences with defaults
    const mergedPreferences = storedPreferences 
      ? { ...defaultPreferences, ...storedPreferences }
      : defaultPreferences;
    
    return c.json({
      preferences: mergedPreferences
    });
  } catch (error) {
    console.error("Get preferences error:", error);
    return c.json({ error: "Failed to fetch preferences" }, 500);
  }
});

// Update user preferences
app.post("/make-server-9741f83a/preferences", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    const preferences = await c.req.json();
    
    // Save preferences to KV store
    await kv.set(`user:${user.id}:preferences`, preferences);
    
    return c.json({ message: "Preferences updated successfully" });
  } catch (error) {
    console.error("Update preferences error:", error);
    return c.json({ error: "Failed to update preferences" }, 500);
  }
});

// Change password
app.post("/make-server-9741f83a/change-password", requireAuth, async (c) => {
  try {
    const user = c.get('user');
    const { currentPassword, newPassword } = await c.req.json();

    if (!currentPassword || !newPassword) {
      return c.json({ error: "Current password and new password are required" }, 400);
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return c.json({ error: "New password must be at least 8 characters long" }, 400);
    }

    // Verify current password by attempting to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword
    });

    if (signInError) {
      return c.json({ error: "Current password is incorrect" }, 400);
    }

    // Update password
    const { error } = await supabase.auth.admin.updateUserById(
      user.id,
      { password: newPassword }
    );

    if (error) {
      console.error("Password change error:", error);
      return c.json({ error: error.message || "Failed to change password" }, 400);
    }

    return c.json({ message: "Password changed successfully" });

  } catch (error) {
    console.error("Change password endpoint error:", error);
    return c.json({ error: "Internal server error during password change" }, 500);
  }
});

Deno.serve(app.fetch);