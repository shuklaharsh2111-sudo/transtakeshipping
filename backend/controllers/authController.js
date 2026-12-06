
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
    hasMinLength,
    isStrongPassword,
    isValidEmail,
    isValidPhone,
    normalizePhone,
} from "../utils/validators.js";

// GENERATE JWT TOKEN
const generateToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};

// SESSION COOKIE OPTIONS
// maxAge intentionally nahi diya hai,
// taaki cookie browser session cookie rahe.
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};

// LOGIN
export const login = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({
                success: false,
                message: "Email/contact and password are required",
            });
        }

        const user = await User.findOne({
            $or: [
                { email: identifier.toLowerCase().trim() },
                { contact: identifier.trim() },
            ],
        }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid login credentials",
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive",
            });
        }

        // IMPORTANT: Generate token before setting cookie
        const token = generateToken(user._id);

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again.",
        });
    }
};

// CURRENT USER
export const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            contact: req.user.contact,
            role: req.user.role,
            status: req.user.status,
        },
    });
};

// LOGOUT
export const logout = async (req, res) => {
    res.clearCookie("token", cookieOptions);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
};

// ADMIN CREATES EMPLOYEE
export const createUser = async (req, res) => {
    try {
        const { name, email, contact, password, role } = req.body;

        if (!name?.trim() || !email?.trim() || !contact?.trim() || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (!hasMinLength(name, 2)) {
            return res.status(400).json({
                success: false,
                message: "Full name must be at least 2 characters",
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }

        if (!isValidPhone(contact)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10 to 15 digit contact number",
            });
        }

        const allowedRoles = [
            "telecaller",
            "finance",
            "customer_service",
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee role",
            });
        }

        if (!isStrongPassword(password)) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and include both a letter and a number",
            });
        }

        const cleanContact = normalizePhone(contact);

        const existing = await User.findOne({
            $or: [
                { email: email.toLowerCase().trim() },
                { contact: cleanContact },
            ],
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email or contact already registered",
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            contact: cleanContact,
            password,
            role,
            createdBy: req.user._id,
        });

        return res.status(201).json({
            success: true,
            message: "Employee created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                contact: user.contact,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("Create User Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create employee",
        });
    }
};

// ADMIN VIEW ALL EMPLOYEES
export const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("-password")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            users,
        });

    } catch (error) {
        console.error("Get Users Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch employees",
        });
    }
};

// ADMIN TOGGLE EMPLOYEE STATUS
export const toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Employee not found",
            });
        }

        if (user.role === "admin") {
            return res.status(400).json({
                success: false,
                message: "Cannot deactivate admin account",
            });
        }

        user.status = user.status === "active" ? "inactive" : "active";
        await user.save();

        return res.status(200).json({
            success: true,
            message: `Employee marked as ${user.status}`,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                contact: user.contact,
                role: user.role,
                status: user.status,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error("Toggle User Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update employee status",
        });
    }
};

// ADMIN UPDATES EMPLOYEE / TELECALLER
export const updateUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Employee not found",
            });
        }

        if (user.role === "admin") {
            return res.status(400).json({
                success: false,
                message: "Cannot modify admin account from employee management",
            });
        }

        const { name, email, contact, password, role, status } = req.body;

        if (!name?.trim() || !email?.trim() || !contact?.trim() || !role) {
            return res.status(400).json({
                success: false,
                message: "Name, email, contact, and role are required",
            });
        }

        if (!hasMinLength(name, 2)) {
            return res.status(400).json({
                success: false,
                message: "Full name must be at least 2 characters",
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }

        if (!isValidPhone(contact)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10 to 15 digit contact number",
            });
        }

        const allowedRoles = ["telecaller", "finance", "customer_service"];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee role",
            });
        }

        if (password && !isStrongPassword(password)) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and include both a letter and a number",
            });
        }

        const cleanEmail = email.toLowerCase().trim();
        const cleanContact = normalizePhone(contact);

        const existing = await User.findOne({
            _id: { $ne: user._id },
            $or: [{ email: cleanEmail }, { contact: cleanContact }],
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email or contact already registered to another employee",
            });
        }

        user.name = name.trim();
        user.email = cleanEmail;
        user.contact = cleanContact;
        user.role = role;
        if (status && ["active", "inactive"].includes(status)) {
            user.status = status;
        }
        if (password) {
            user.password = password;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Employee updated successfully",
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                contact: user.contact,
                role: user.role,
                status: user.status,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error("Update User Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update employee",
        });
    }
};
