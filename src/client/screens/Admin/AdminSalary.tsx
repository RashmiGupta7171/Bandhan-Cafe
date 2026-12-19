import React, { useEffect, useState } from "react";
import { Loader } from "../../components/Loader";
import { Employee, StaffPayment } from "../../../types";

type PaymentType = StaffPayment["type"];

interface PaymentForm {
  date: string;
  name: string;
  description: string;
  type: PaymentType;
  amount: string;
}

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const createEmptyForm = (): PaymentForm => ({
  date: getToday(),
  name: "",
  description: "",
  type: "salary",
  amount: "",
});

const formatAmount = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const AdminSalary: React.FC = () => {
  const [payments, setPayments] = useState<StaffPayment[]>([]);
  const [activeEmployees, setActiveEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingPayment, setEditingPayment] = useState<StaffPayment | null>(
    null,
  );
  const [formData, setFormData] = useState<PaymentForm>(createEmptyForm);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const [paymentsResponse, employeesResponse] = await Promise.all([
          fetch("/api/admin/staff-payments"),
          fetch("/api/admin/employees"),
        ]);
        const [paymentsResult, employeesResult] = await Promise.all([
          paymentsResponse.json(),
          employeesResponse.json(),
        ]);

        if (!paymentsResponse.ok) {
          throw new Error(
            paymentsResult?.error || "Failed to fetch staff payments",
          );
        }
        if (!employeesResponse.ok || employeesResult?.success !== true) {
          throw new Error(
            employeesResult?.error || "Failed to fetch employees",
          );
        }
        if (
          !Array.isArray(paymentsResult?.payments) ||
          !Array.isArray(employeesResult?.data)
        ) {
          throw new Error("Invalid staff payments or employees response");
        }

        setPayments(paymentsResult.payments);
        setActiveEmployees(
          employeesResult.data.filter(
            (employee: Employee) => employee.status === "active",
          ),
        );
      } catch (fetchError) {
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to fetch staff payments",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  const filteredPayments = selectedEmployee
    ? payments.filter((payment) => payment.name === selectedEmployee)
    : payments;

  const handleEdit = (payment: StaffPayment) => {
    setError("");
    setSuccess("");
    setEditingPayment(payment);
    setFormData({
      date: payment.date,
      name: payment.name,
      description: payment.description,
      type: payment.type,
      amount: String(payment.amount),
    });
  };

  const handleCancelEdit = () => {
    setEditingPayment(null);
    setFormData(createEmptyForm());
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      setSaving(true);
      const response = await fetch(
        editingPayment
          ? `/api/admin/staff-payments/${editingPayment.id}`
          : "/api/admin/staff-payments",
        {
          method: editingPayment ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            name: formData.name,
            description: formData.description.trim(),
            amount: Number(formData.amount),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          result?.error ||
            `Failed to ${editingPayment ? "update" : "save"} payment`,
        );
      }

      setPayments((currentPayments) =>
        editingPayment
          ? currentPayments.map((payment) =>
              payment.id === editingPayment.id ? result.payment : payment,
            )
          : [result.payment, ...currentPayments],
      );
      setSuccess(editingPayment ? "Payment updated." : "Payment recorded.");
      setEditingPayment(null);
      setFormData(createEmptyForm());
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save payment",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (payment: StaffPayment) => {
    if (
      !window.confirm(
        `Delete this ${payment.type === "salary" ? "salary payment" : "food expense"} for ${payment.name}?`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    try {
      setSaving(true);
      const response = await fetch(
        `/api/admin/staff-payments/${payment.id}`,
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error || "Failed to delete payment");
      }

      setPayments((currentPayments) =>
        currentPayments.filter((item) => item.id !== payment.id),
      );
      if (editingPayment?.id === payment.id) {
        setEditingPayment(null);
        setFormData(createEmptyForm());
      }
      setSuccess("Payment deleted.");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete payment",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Staff Payments</h1>
        <p className="admin-page-subtitle">
          Record salaries and food expenses paid to staff
        </p>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {success && (
        <div className="admin-alert admin-alert-success">{success}</div>
      )}

      {loading ? (
        <Loader />
      ) : (
        <>
          <div className="admin-card">
            <h2 className="admin-card-title">
              {editingPayment ? "Edit Payment" : "Record a Payment"}
            </h2>
            <form className="admin-form" onSubmit={handleSubmit}>
              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label" htmlFor="payment-type">
                    Payment Type
                  </label>
                  <select
                    id="payment-type"
                    className="admin-form-select"
                    value={formData.type}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        type: event.target.value as PaymentType,
                      }))
                    }
                  >
                    <option value="salary">Salary</option>
                    <option value="personal">Food Expense</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label" htmlFor="payment-date">
                    Date
                  </label>
                  <input
                    id="payment-date"
                    type="date"
                    className="admin-form-input"
                    value={formData.date}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        date: event.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label" htmlFor="payment-name">
                    Employee
                  </label>
                  <select
                    id="payment-name"
                    className="admin-form-select"
                    value={formData.name}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Select an active employee</option>
                    {editingPayment &&
                      !activeEmployees.some(
                        (employee) => employee.name === editingPayment.name,
                      ) && (
                        <option value={editingPayment.name}>
                          {editingPayment.name}
                        </option>
                      )}
                    {activeEmployees.map((employee) => (
                      <option key={employee.id} value={employee.name}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label" htmlFor="payment-amount">
                    Amount (₹)
                  </label>
                  <input
                    id="payment-amount"
                    type="number"
                    className="admin-form-input"
                    value={formData.amount}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        amount: event.target.value,
                      }))
                    }
                    min="1"
                    step="1"
                    required
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label
                  className="admin-form-label"
                  htmlFor="payment-description"
                >
                  Description
                </label>
                <textarea
                  id="payment-description"
                  className="admin-form-textarea"
                  value={formData.description}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={3}
                  required
                />
              </div>

              <div className="admin-btn-group">
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={
                    saving || (!editingPayment && activeEmployees.length === 0)
                  }
                >
                  {editingPayment ? "Save Changes" : "Record Payment"}
                </button>
                {editingPayment && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={handleCancelEdit}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="admin-card">
            <h2 className="admin-card-title">Payment History</h2>
            <div
              className="admin-form-group"
              style={{ maxWidth: 360, marginBottom: 16 }}
            >
              <label
                className="admin-form-label"
                htmlFor="payment-employee-filter"
              >
                Filter by employee
              </label>
              <select
                id="payment-employee-filter"
                className="admin-form-select"
                value={selectedEmployee}
                onChange={(event) => setSelectedEmployee(event.target.value)}
              >
                <option value="">All employees</option>
                {activeEmployees.map((employee) => (
                  <option key={employee.id} value={employee.name}>
                    {employee.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        {new Date(`${payment.date}T00:00:00`).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td>{payment.name}</td>
                      <td>{payment.description}</td>
                      <td>
                        {payment.type === "salary" ? "Salary" : "Food Expense"}
                      </td>
                      <td>{formatAmount(payment.amount)}</td>
                      <td>
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="admin-action-btn admin-edit-btn"
                            onClick={() => handleEdit(payment)}
                            disabled={saving}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn admin-delete-btn"
                            onClick={() => handleDelete(payment)}
                            disabled={saving}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredPayments.length === 0 && (
              <div className="admin-empty-state">
                <p>
                  {payments.length === 0
                    ? "No payments have been recorded yet."
                    : "No payments found for this employee."}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {saving && <Loader />}
    </>
  );
};

export default AdminSalary;
