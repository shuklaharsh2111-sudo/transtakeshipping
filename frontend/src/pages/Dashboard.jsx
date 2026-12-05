
import { useEffect, useState } from "react";

import {
  Users,
  Phone,
  Wallet,
  Headset,
  Plus,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";

const roleNames = {
  admin: "Administrator",
  telecaller: "Telecaller",
  finance: "Finance",
  customer_service: "Customer Service",
};

export default function Dashboard({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    contact: "",
    password: "",
    role: "telecaller",
  });

  const loadUsers = async () => {
    if (user.role !== "admin") return;

    setLoading(true);

    try {
      const data = await api("/auth/users");
      setUsers(data.users);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [user.role]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const data = await api("/auth/users", {
        method: "POST",
        body: JSON.stringify(form),
      });

      setMessage(data.message);

      setForm({
        name: "",
        email: "",
        contact: "",
        password: "",
        role: "telecaller",
      });

      setShowForm(false);
      loadUsers();

    } catch (error) {
      setMessage(error.message);
    }
  };

  const isAdmin = user.role === "admin";

  const stats = [
    {
      label: "Total Employees",
      value: users.length,
      icon: Users,
    },
    {
      label: "Telecallers",
      value: users.filter((u) => u.role === "telecaller").length,
      icon: Phone,
    },
    {
      label: "Finance Team",
      value: users.filter((u) => u.role === "finance").length,
      icon: Wallet,
    },
    {
      label: "Customer Service",
      value: users.filter((u) => u.role === "customer_service").length,
      icon: Headset,
    },
  ];

  return (
    <DashboardLayout user={user}>

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            OVERVIEW
          </span>

          <h1>Welcome, {user.name}</h1>

          <p>
            Here's what's happening in your workspace.
          </p>
        </div>

        {isAdmin && (
          <button
            className="primary-button"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus size={19} />
            Add Employee
          </button>
        )}
      </div>

      {message && (
        <div className="notice-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {isAdmin ? (
        <>
          <div className="stats-grid">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div className="stat-card" key={item.label}>
                  <div className="stat-icon">
                    <Icon size={23} />
                  </div>

                  <div>
                    <p>{item.label}</p>
                    <h2>{item.value}</h2>
                  </div>
                </div>
              );
            })}
          </div>

          {showForm && (
            <div className="content-card employee-form-card">

              <div className="card-heading">
                <div>
                  <h2>Add New Employee</h2>
                  <p>Create an employee login account.</p>
                </div>

                <button
                  className="icon-button"
                  onClick={() => setShowForm(false)}
                >
                  ×
                </button>
              </div>

              <form
                className="employee-form"
                onSubmit={handleCreateUser}
              >
                <div className="employee-fields">

                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="Employee name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      placeholder="employee@example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label>Contact Number</label>
                    <input
                      required
                      value={form.contact}
                      onChange={(e) =>
                        setForm({ ...form, contact: e.target.value })
                      }
                      placeholder="Contact number"
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder="Minimum 8 characters"
                    />
                  </div>

                  <div className="form-group">
                    <label>Employee Role</label>
                    <select
                      value={form.role}
                      onChange={(e) =>
                        setForm({ ...form, role: e.target.value })
                      }
                    >
                      <option value="telecaller">Telecaller</option>
                      <option value="finance">Finance</option>
                      <option value="customer_service">
                        Customer Service
                      </option>
                    </select>
                  </div>

                </div>

                <button className="primary-button" type="submit">
                  Create Employee Account
                </button>
              </form>
            </div>
          )}

          <div className="content-card">

            <div className="card-heading">
              <div>
                <h2>Employee Management</h2>
                <p>All registered company employees.</p>
              </div>

              <button
                className="icon-button"
                onClick={loadUsers}
                disabled={loading}
              >
                <RefreshCw size={18} />
              </button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th>Role</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((employee) => (
                    <tr key={employee._id}>
                      <td>
                        <strong>{employee.name}</strong>
                      </td>

                      <td>{employee.email}</td>

                      <td>{employee.contact}</td>

                      <td>
                        <span className="role-badge">
                          {roleNames[employee.role]}
                        </span>
                      </td>

                      <td>
                        <span className="status-badge">
                          {employee.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!loading && users.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </>
      ) : (
        <div className="content-card role-welcome">
          <div className="stat-icon">
            <Users size={28} />
          </div>

          <span className="page-eyebrow">
            {roleNames[user.role]?.toUpperCase()}
          </span>

          <h2>Your workspace is ready.</h2>

          <p>
            Welcome to TranStake Shipping Solutions.
            Your {roleNames[user.role]} workspace has been created.
            Operational modules will be added next.
          </p>
        </div>
      )}

    </DashboardLayout>
  );
}
