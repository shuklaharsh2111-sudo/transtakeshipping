
import User from "../models/User.js";

const createAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin credentials missing in .env");
    }

    if (password.length < 8) {
      throw new Error("Admin password must be at least 8 characters");
    }

    const existing = await User.findOne({ role: "admin" });

    if (existing) {
      console.log("Admin account already exists");
      return;
    }

    await User.create({
      name: process.env.ADMIN_NAME || "TranStake Admin",
      email,
      contact: process.env.ADMIN_CONTACT,
      password,
      role: "admin",
    });

    console.log("Initial Admin Created Successfully");
  } catch (error) {
    console.error("Admin Setup Error:", error.message);
    throw error;
  }
};

export default createAdmin;
