import { FormEvent, useState } from "react";

interface DoctorDashboardProps {
  onLogout?: () => void;
  onPatientSelect?: (email: string) => void;
}

interface Patient {
  name: string;
  email: string;
}

export default function DoctorDashboard({
  onLogout,
  onPatientSelect,
}: DoctorDashboardProps) {
  const [email, setEmail] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const searchPatient = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    const clean =
      email.trim().toLowerCase();

    if (!clean) {
      setError(
        "Enter the patient's email."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/patients/${encodeURIComponent(
            clean
          )}/records`
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.message ||
            "Patient not found."
        );
      }

      onPatientSelect?.(
        clean
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Patient not found."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-page">

      <header className="dashboard-header">
        <div className="dashboard-header-inner">

          <div className="dashboard-brand">
            <div className="dashboard-brand-icon">
              M
            </div>

            <div>
              <h1>MediKiosk</h1>
              <span>
                Doctor Portal
              </span>
            </div>
          </div>

          <button
            className="btn btn-outline"
            onClick={onLogout}
          >
            Logout
          </button>

        </div>
      </header>

      <main className="dashboard-main">

        <span className="dashboard-eyebrow">
          Doctor Portal
        </span>

        <h2 className="dashboard-title">
          Patient Records 🩺
        </h2>

        <p className="dashboard-subtitle">
          Search for a patient to view
          their complete clinical history.
        </p>

        <section
          className="content-card"
          style={{
            marginTop: "20px",
          }}
        >

          <h2>
            Search Patient
          </h2>

          <p>
            Enter the patient's registered
            email address.
          </p>

          <form
            onSubmit={
              searchPatient
            }
            style={{
              display: "flex",
              gap: "10px",
              marginTop: "15px",
              flexWrap: "wrap",
            }}
          >

            <input
              className="form-input"
              style={{
                flex: "1 1 300px",
              }}
              type="email"
              value={email}
              onChange={(e) =>
                setEmail(
                  e.target.value
                )
              }
              placeholder="patient@email.com"
            />

            <button
              className="btn btn-primary"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Searching..."
                : "Search Patient"}
            </button>

          </form>

          {error && (
            <div
              style={{
                marginTop: "12px",
                padding: "10px",
                background:
                  "#fef2f2",
                color:
                  "#b91c1c",
                borderRadius: "8px",
                fontSize: "11px",
              }}
            >
              {error}
            </div>
          )}

        </section>

        <section
          className="content-card"
          style={{
            marginTop: "18px",
          }}
        >
          <h2>
            Doctor capabilities
          </h2>

          <div
            style={{
              marginTop: "12px",
              display: "grid",
              gap: "8px",
            }}
          >
            <div>
              🩺 View current health
              issues
            </div>

            <div>
              📋 View past medical
              records
            </div>

            <div>
              ✏️ Edit current health
              issue
            </div>

            <div>
              💊 Add medication and
              treatment
            </div>

            <div>
              📝 Add doctor notes
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}