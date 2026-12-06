
import Agent from "../models/Agent.js";
import {
  hasMinLength,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from "../utils/validators.js";

const validateAgentPayload = ({ name, email, whatsappNumber, companyName, country }) => {
  if (!hasMinLength(name, 2)) {
    return "Agent name must be at least 2 characters";
  }
  if (!isValidEmail(email)) {
    return "Please enter a valid agent email address";
  }
  if (!isValidPhone(whatsappNumber)) {
    return "Please enter a valid 10 to 15 digit WhatsApp number";
  }
  if (!hasMinLength(companyName, 2)) {
    return "Agent company name must be at least 2 characters";
  }
  if (!hasMinLength(country, 2)) {
    return "Please select a valid country";
  }
  return null;
};

export const getAgents = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && ["active", "inactive"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const agents = await Agent.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, agents });
  } catch (error) {
    console.error("Get Agents Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch agents",
    });
  }
};

export const getAgentById = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    return res.status(200).json({ success: true, agent });
  } catch (error) {
    console.error("Get Agent Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch agent details",
    });
  }
};

export const createAgent = async (req, res) => {
  try {
    const validationError = validateAgentPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const { name, email, whatsappNumber, companyName, country, status } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await Agent.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An agent with this email already exists",
      });
    }

    const agent = await Agent.create({
      name: name.trim(),
      email: normalizedEmail,
      whatsappNumber: normalizePhone(whatsappNumber),
      companyName: companyName.trim(),
      country: country.trim(),
      status: status && ["active", "inactive"].includes(status) ? status : "active",
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Agent created successfully",
      agent,
    });
  } catch (error) {
    console.error("Create Agent Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create agent",
    });
  }
};

export const updateAgent = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    const validationError = validateAgentPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const { name, email, whatsappNumber, companyName, country, status } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const duplicate = await Agent.findOne({
      email: normalizedEmail,
      _id: { $ne: agent._id },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Another agent with this email already exists",
      });
    }

    agent.name = name.trim();
    agent.email = normalizedEmail;
    agent.whatsappNumber = normalizePhone(whatsappNumber);
    agent.companyName = companyName.trim();
    agent.country = country.trim();

    if (status && ["active", "inactive"].includes(status)) {
      agent.status = status;
    }

    await agent.save();

    return res.status(200).json({
      success: true,
      message: "Agent updated successfully",
      agent,
    });
  } catch (error) {
    console.error("Update Agent Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update agent",
    });
  }
};

export const deleteAgent = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndDelete(req.params.id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Agent deleted successfully",
    });
  } catch (error) {
    console.error("Delete Agent Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete agent",
    });
  }
};
