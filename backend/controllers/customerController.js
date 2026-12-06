import Customer from "../models/Customer.js";
import {
  hasMinLength,
  isValidEmail,
  isValidGST,
  isValidPhone,
  normalizePhone,
} from "../utils/validators.js";

const validateCustomerPayload = (body) => {
  const { companyName, contactPerson, email, phone, gstNumber } = body;

  if (!hasMinLength(companyName, 2)) {
    return "Company name must be at least 2 characters";
  }
  if (!hasMinLength(contactPerson, 2)) {
    return "Contact person name must be at least 2 characters";
  }
  if (!isValidEmail(email)) {
    return "Please enter a valid email address";
  }
  if (!isValidPhone(phone)) {
    return "Please enter a valid 10 to 15 digit phone number";
  }
  if (gstNumber?.trim() && !isValidGST(gstNumber)) {
    return "Please enter a valid 15-character GST number (e.g. 27ABCDE1234F1Z5)";
  }
  return null;
};

export const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, customers });
  } catch (error) {
    console.error("Get Customers Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch customers",
    });
  }
};

export const createCustomer = async (req, res) => {
  try {
    const validationError = validateCustomerPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstNumber,
      address,
      city,
      country,
      status,
    } = req.body;

    const customer = await Customer.create({
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      email: email.toLowerCase().trim(),
      phone: normalizePhone(phone),
      gstNumber: gstNumber?.trim().toUpperCase() || "",
      address: address?.trim() || "",
      city: city?.trim() || "",
      country: country?.trim() || "India",
      status: status && ["active", "inactive"].includes(status) ? status : "active",
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      customer,
    });
  } catch (error) {
    console.error("Create Customer Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create customer",
    });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const validationError = validateCustomerPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstNumber,
      address,
      city,
      country,
      status,
    } = req.body;

    customer.companyName = companyName.trim();
    customer.contactPerson = contactPerson.trim();
    customer.email = email.toLowerCase().trim();
    customer.phone = normalizePhone(phone);
    customer.gstNumber = gstNumber?.trim().toUpperCase() || "";
    customer.address = address?.trim() || "";
    customer.city = city?.trim() || "";
    customer.country = country?.trim() || "India";
    if (status && ["active", "inactive"].includes(status)) {
      customer.status = status;
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      customer,
    });
  } catch (error) {
    console.error("Update Customer Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update customer",
    });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete Customer Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete customer",
    });
  }
};
