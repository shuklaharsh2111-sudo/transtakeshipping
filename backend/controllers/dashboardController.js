
import User from "../models/User.js";
import Customer from "../models/Customer.js";
import Enquiry from "../models/Enquiry.js";
import Shipment from "../models/Shipment.js";

const countByField = (items, field) => {
  return items.reduce((acc, item) => {
    const key = item[field] || "unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
};

export const getDashboardOverview = async (req, res) => {
  try {
    const role = req.user?.role;

    if (!role) {
      return res.status(401).json({
        success: false,
        message: "User role not found"
      });
    }

    const [
      totalEmployees,
      totalCustomers,
      activeShipments,
      pendingEnquiries,
      recentUsers,
      recentCustomers,
      recentEnquiries,
      recentShipments
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: "admin" } }),
      Customer.countDocuments(),
      Shipment.countDocuments({
        status: { $in: ["booked", "in_transit", "customs_clearance"] }
      }),
      Enquiry.countDocuments({
        status: { $in: ["pending", "in_progress"] }
      }),
      role === "admin" || role === "telecaller" || role === "customer_service"
        ? User.find({ role: { $ne: "admin" } })
            .select("name role createdAt")
            .sort({ createdAt: -1 })
            .limit(3)
        : [],
      Customer.find()
        .select("companyName contactPerson createdAt")
        .sort({ createdAt: -1 })
        .limit(3),
      Enquiry.find()
        .select("customerName origin destination status createdAt")
        .sort({ createdAt: -1 })
        .limit(3),
      Shipment.find()
        .select("trackingNumber customerName status createdAt")
        .sort({ createdAt: -1 })
        .limit(3)
    ]);

    const employeeActivities = recentUsers.map((u) => ({
      id: `employee-${u._id}`,
      type: "Employee",
      title: u.name,
      meta: `Role: ${u.role.replace("_", " ")}`,
      createdAt: u.createdAt
    }));

    let recentActivity = [];

    if (role === "admin") {
      recentActivity = [
        ...employeeActivities,
        ...recentCustomers.map((c) => ({
          id: `customer-${c._id}`,
          type: "Customer",
          title: c.companyName,
          meta: `Contact: ${c.contactPerson || "Not available"}`,
          createdAt: c.createdAt
        })),
        ...recentEnquiries.map((e) => ({
          id: `enquiry-${e._id}`,
          type: "Enquiry",
          title: `${e.customerName} (${e.origin} → ${e.destination})`,
          meta: `Status: ${e.status.replace("_", " ")}`,
          createdAt: e.createdAt
        })),
        ...recentShipments.map((s) => ({
          id: `shipment-${s._id}`,
          type: "Shipment",
          title: `${s.trackingNumber} — ${s.customerName}`,
          meta: `Status: ${s.status.replace("_", " ")}`,
          createdAt: s.createdAt
        }))
      ];
    } else if (role === "finance") {
      recentActivity = [
        ...recentCustomers.map((c) => ({
          id: `customer-${c._id}`,
          type: "Customer",
          title: c.companyName,
          meta: `Contact: ${c.contactPerson || "Not available"}`,
          createdAt: c.createdAt
        }))
      ];
    } else if (role === "telecaller") {
      recentActivity = [
        ...employeeActivities,
        ...recentEnquiries.map((e) => ({
          id: `enquiry-${e._id}`,
          type: "Enquiry",
          title: `${e.customerName} (${e.origin} → ${e.destination})`,
          meta: `Status: ${e.status.replace("_", " ")}`,
          createdAt: e.createdAt
        })),
        ...recentCustomers.map((c) => ({
          id: `customer-${c._id}`,
          type: "Customer",
          title: c.companyName,
          meta: `Contact: ${c.contactPerson || "Not available"}`,
          createdAt: c.createdAt
        }))
      ];
    } else if (role === "customer_service") {
      recentActivity = [
        ...employeeActivities,
        ...recentCustomers.map((c) => ({
          id: `customer-${c._id}`,
          type: "Customer",
          title: c.companyName,
          meta: `Contact: ${c.contactPerson || "Not available"}`,
          createdAt: c.createdAt
        })),
        ...recentShipments.map((s) => ({
          id: `shipment-${s._id}`,
          type: "Shipment",
          title: `${s.trackingNumber} — ${s.customerName}`,
          meta: `Status: ${s.status.replace("_", " ")}`,
          createdAt: s.createdAt
        }))
      ];
    }

    recentActivity = recentActivity
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    return res.status(200).json({
      success: true,
      stats: {
        totalEmployees,
        totalCustomers,
        activeShipments,
        pendingEnquiries
      },
      recentActivity
    });
  } catch (error) {
    console.error("Dashboard Overview Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard overview"
    });
  }
};

export const getReports = async (req, res) => {
  try {
    const [users, customers, enquiries, shipments] = await Promise.all([
      User.find({ role: { $ne: "admin" } }).select("role status createdAt"),
      Customer.find().select("status country createdAt"),
      Enquiry.find().select("status serviceType createdAt"),
      Shipment.find().select("status mode createdAt")
    ]);

    return res.status(200).json({
      success: true,
      reports: {
        summary: {
          totalEmployees: users.length,
          activeEmployees: users.filter((u) => u.status === "active").length,
          totalCustomers: customers.length,
          activeCustomers: customers.filter((c) => c.status === "active").length,
          totalEnquiries: enquiries.length,
          convertedEnquiries: enquiries.filter((e) => e.status === "converted").length,
          totalShipments: shipments.length,
          deliveredShipments: shipments.filter((s) => s.status === "delivered").length
        },
        employeesByRole: countByField(users, "role"),
        enquiriesByStatus: countByField(enquiries, "status"),
        enquiriesByService: countByField(enquiries, "serviceType"),
        shipmentsByStatus: countByField(shipments, "status"),
        shipmentsByMode: countByField(shipments, "mode")
      }
    });
  } catch (error) {
    console.error("Get Reports Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load reports"
    });
  }
};
