import { useEffect, useState } from "react";

interface PatientDashboardProps {
  email: string;
  onNewProblem?: () => void;
  onLogout?: () => void;
}

interface Patient {
  id: number;
  name: string;
  email: string;
  age: number;
  gender: string;
  phone: string;
  blood_group: string;
  created_at: string;
}

interface Document {
  id: number;
  file_name: string;
  url: string;
}

interface HealthRecord {
  id: number;
  patient_id: number;
  problem: string;
  symptoms: string;
  duration: string;
  severity: string;
  additional_details: string;
  diagnosis: string;
  treatment: string;
  medication: string;
  doctor_notes: string;
  status: "current" | "past";
  created_at: string;
  documents: Document[];
}

export default function PatientDashboard({
  email,
  onNewProblem,
  onLogout,
}: PatientDashboardProps) {
  const [patient, setPatient] =
    useState<Patient | null>(null);

  const [records, setRecords] =
    useState<HealthRecord[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [showHistory, setShowHistory] =
    useState(false);

  const loadRecords = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `http://127.0.0.1:5000/api/patients/${encodeURIComponent(
          email
        )}/records`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Unable to load records."
        );
      }

      setPatient(data.patient);
      setRecords(data.records);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [email]);

  const current =
    records.filter(
      (r) => r.status === "current"
    );

  const past =
    records.filter(
      (r) => r.status === "past"
    );

  const formatDate = (
    value: string
  ) => {
    const date = new Date(
      value.replace(" ", "T")
    );

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <main className="dashboard-main">
          <div className="content-card">
            <div className="empty-state">
              <h3>
                Loading your records...
              </h3>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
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
                  Patient Portal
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
          <div className="content-card">
            <div className="empty-state">
              <h3>
                Unable to load records
              </h3>

              <p>{error}</p>

              <button
                className="btn btn-primary"
                style={{
                  marginTop: "15px",
                }}
                onClick={loadRecords}
              >
                Retry
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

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
                Patient Portal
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
          Patient Portal
        </span>

        <h2 className="dashboard-title">
          Welcome back
          {patient
            ? `, ${patient.name}`
            : ""}{" "}
          👋
        </h2>

        <p className="dashboard-subtitle">
          View your health concerns,
          medical history and information
          added by your doctor.
        </p>

        <section
          className="content-card"
          style={{
            marginTop: "20px",
          }}
        >
          <div className="content-card-header">
            <div>
              <h2>
                My Profile
              </h2>

              <p>
                Registered patient
                information
              </p>
            </div>
          </div>

          {patient && (
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Name</h3>
                <strong>
                  {patient.name}
                </strong>
              </div>

              <div className="stat-card">
                <h3>Email</h3>
                <strong
                  style={{
                    fontSize: "13px",
                    wordBreak:
                      "break-word",
                  }}
                >
                  {patient.email}
                </strong>
              </div>

              <div className="stat-card">
                <h3>Age</h3>
                <strong>
                  {patient.age || "—"}
                </strong>
              </div>

              <div className="stat-card">
                <h3>Blood Group</h3>
                <strong>
                  {patient.blood_group ||
                    "—"}
                </strong>
              </div>
            </div>
          )}
        </section>

        <section
          className="stats-grid"
          style={{
            marginTop: "18px",
          }}
        >
          <div className="stat-card">
            <div className="stat-card-icon">
              🩺
            </div>

            <h3>
              Current Problems
            </h3>

            <strong>
              {current.length}
            </strong>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon">
              📋
            </div>

            <h3>Past Records</h3>

            <strong>
              {past.length}
            </strong>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon">
              📎
            </div>

            <h3>Documents</h3>

            <strong>
              {records.reduce(
                (total, record) =>
                  total +
                  (record.documents
                    ?.length || 0),
                0
              )}
            </strong>
          </div>
        </section>

        <section className="content-grid">

          <div className="content-card">

            <div className="content-card-header">
              <div>
                <h2>
                  Current Health Concerns
                </h2>

                <p>
                  Your active health issues
                </p>
              </div>

              <button
                className="btn btn-primary"
                onClick={
                  onNewProblem
                }
              >
                + New Problem
              </button>
            </div>

            {current.length === 0 ? (
              <div className="empty-state">
                <h3>
                  No current problems
                </h3>

                <p>
                  You can report a new
                  health concern.
                </p>
              </div>
            ) : (
              current.map(
                (record) => (
                  <div
                    className="problem-item"
                    key={record.id}
                  >
                    <div className="problem-item-header">
                      <div>
                        <div className="problem-item-title">
                          {record.problem}
                        </div>

                        <div className="problem-item-meta">
                          Submitted{" "}
                          {formatDate(
                            record.created_at
                          )}
                        </div>
                      </div>

                      <span className="badge badge-current">
                        Current
                      </span>
                    </div>

                    {record.symptoms && (
                      <p
                        style={{
                          marginTop:
                            "10px",
                        }}
                      >
                        <strong>
                          Symptoms:
                        </strong>{" "}
                        {record.symptoms}
                      </p>
                    )}

                    {record.diagnosis && (
                      <p
                        style={{
                          marginTop:
                            "8px",
                        }}
                      >
                        <strong>
                          Doctor diagnosis:
                        </strong>{" "}
                        {record.diagnosis}
                      </p>
                    )}

                    {record.treatment && (
                      <p
                        style={{
                          marginTop:
                            "8px",
                        }}
                      >
                        <strong>
                          Treatment:
                        </strong>{" "}
                        {record.treatment}
                      </p>
                    )}

                    {record.medication && (
                      <p
                        style={{
                          marginTop:
                            "8px",
                        }}
                      >
                        <strong>
                          Medication:
                        </strong>{" "}
                        {record.medication}
                      </p>
                    )}

                    {record.doctor_notes && (
                      <p
                        style={{
                          marginTop:
                            "8px",
                        }}
                      >
                        <strong>
                          Doctor notes:
                        </strong>{" "}
                        {record.doctor_notes}
                      </p>
                    )}

                    {record.documents?.length >
                      0 && (
                      <div
                        style={{
                          marginTop:
                            "12px",
                          paddingTop:
                            "12px",
                          borderTop:
                            "1px solid var(--border)",
                        }}
                      >
                        <strong>
                          Medical documents
                        </strong>

                        {record.documents.map(
                          (doc) => (
                            <div
                              key={doc.id}
                              style={{
                                marginTop:
                                  "6px",
                              }}
                            >
                              <a
                                href={`http://127.0.0.1:5000${doc.url}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                📎{" "}
                                {doc.file_name}
                              </a>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )
              )
            )}
          </div>

          <div className="content-card">

            <div className="content-card-header">
              <div>
                <h2>
                  Quick Actions
                </h2>
              </div>
            </div>

            <button
              className="btn btn-primary"
              style={{
                width: "100%",
                marginBottom: "10px",
              }}
              onClick={
                onNewProblem
              }
            >
              + Report a New Problem
            </button>

            <button
              className="btn btn-outline"
              style={{
                width: "100%",
              }}
              onClick={() =>
                setShowHistory(
                  !showHistory
                )
              }
            >
              📖{" "}
              {showHistory
                ? "Hide Medical History"
                : "View Medical History"}
            </button>

          </div>
        </section>

        {showHistory && (
          <section
            className="content-card"
            style={{
              marginTop: "18px",
            }}
          >
            <div className="content-card-header">
              <div>
                <h2>
                  Medical History
                </h2>

                <p>
                  Previous health issues
                  and doctor information
                </p>
              </div>
            </div>

            {past.length === 0 ? (
              <div className="empty-state">
                <h3>
                  No past records
                </h3>
              </div>
            ) : (
              past.map(
                (record) => (
                  <div
                    className="history-item"
                    key={record.id}
                  >
                    <div className="history-item-header">
                      <div>
                        <div className="history-item-title">
                          {record.problem}
                        </div>

                        <div className="history-item-meta">
                          {formatDate(
                            record.created_at
                          )}
                        </div>
                      </div>

                      <span className="badge badge-past">
                        Past
                      </span>
                    </div>

                    {record.diagnosis && (
                      <p>
                        <strong>
                          Diagnosis:
                        </strong>{" "}
                        {record.diagnosis}
                      </p>
                    )}

                    {record.treatment && (
                      <p>
                        <strong>
                          Treatment:
                        </strong>{" "}
                        {record.treatment}
                      </p>
                    )}

                    {record.medication && (
                      <p>
                        <strong>
                          Medication:
                        </strong>{" "}
                        {record.medication}
                      </p>
                    )}

                    {record.doctor_notes && (
                      <p>
                        <strong>
                          Doctor notes:
                        </strong>{" "}
                        {record.doctor_notes}
                      </p>
                    )}
                  </div>
                )
              )
            )}
          </section>
        )}

      </main>
    </div>
  );
}