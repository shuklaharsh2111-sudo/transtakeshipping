
import { useEffect, useState } from "react";
import { Users, UserPlus } from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";

import "../styles/AdminEmployees.css";

export default function AdminEmployees() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api("/auth/me");
        setUser(response.user);
      } catch (error) {
        console.error("User fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="employees-loading">
        Loading employees page...
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="employees-page">

        <div className="employees-header">
          <div className="employees-heading">
            <div className="employees-icon">
              <Users size={23} />
            </div>

            <div>
              <h1>Employees</h1>
              <p>Manage your company employees and their roles.</p>
            </div>
          </div>

          <button
            className="add-employee-button"
            type="button"
          >
            <UserPlus size={19} />
            <span>Add New Employee</span>
          </button>
        </div>

        <div className="employees-content">
          <div className="employees-empty-icon">
            <Users size={34} />
          </div>

          <h2>Employee Management</h2>

          <p>
            Your employee management section is ready.
            You can add and manage employees from here.
          </p>
        </div>

      </div>
    </DashboardLayout>
  );
}
