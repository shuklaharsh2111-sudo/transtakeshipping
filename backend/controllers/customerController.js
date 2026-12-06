import Customer from "../models/Customer.js";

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
    const {
      companyName,
      contactPerson,
      email,
      phone,
      gstNumber,
      address,
      city,
      country,
    } = req.body;

    if (!companyName?.trim() || !contactPerson?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name, contact person, email, and phone are required",
      });
    }

    const customer = await Customer.create({
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      gstNumber: gstNumber?.trim() || "",
      address: address?.trim() || "",
      city: city?.trim() || "",
      country: country?.trim() || "India",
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

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    if (!companyName?.trim() || !contactPerson?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name, contact person, email, and phone are required",
      });
    }

    customer.companyName = companyName.trim();
    customer.contactPerson = contactPerson.trim();
    customer.email = email.toLowerCase().trim();
    customer.phone = phone.trim();
    customer.gstNumber = gstNumber?.trim() || "";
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
