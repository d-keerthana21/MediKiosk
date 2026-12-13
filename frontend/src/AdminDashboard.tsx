import {
  ChangeEvent,
  FormEvent,
  useState,
} from "react";

interface AdminDashboardProps {
  onLogout?: () => void;
}

interface Document {
  id: number;
  file_name: string;
  url: string;
}

interface Record {
  id: number;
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

export default function AdminDashboard({
  onLogout,
}: AdminDashboardProps) {

  const [email, setEmail] =
    useState("");

  const [patient, setPatient] =
    useState<any>(null);

  const [records, setRecords] =
    useState<Record[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [editing, setEditing] =
    useState<number | null>(null);

  const [form, setForm] =
    useState({
      problem: "",
      symptoms: "",
      duration: "",
      severity: "",
      additional_details: "",
    });

  const search = async (
    e?: FormEvent
  ) => {
    e?.preventDefault();

    const clean =
      email.trim().toLowerCase();

    if (!clean) {
      setError(
        "Enter a patient email."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/admin/patients/${encodeURIComponent(
            clean
          )}`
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

      setPatient(data.patient);
      setRecords(data.records);

    } catch (err) {
      setPatient(null);
      setRecords([]);

      setError(
        err instanceof Error
          ? err.message
          : "Patient not found."
      );
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (
    record: Record
  ) => {
    setEditing(record.id);

    setForm({
      problem:
        record.problem || "",
      symptoms:
        record.symptoms || "",
      duration:
        record.duration || "",
      severity:
        record.severity || "",
      additional_details:
        record.additional_details ||
        "",
    });
  };

  const saveEdit = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    if (editing === null) return;

    try {
      setError("");
      setMessage("");

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/admin/health-records/${editing}`,
          {
            method: "PUT",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify(
              form
            ),
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.message ||
            "Unable to update."
        );
      }

      setEditing(null);

      setMessage(
        "Current health issue updated."
      );

      await search();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update."
      );
    }
  };

  const upload = async (
    recordId: number,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) return;

    const formData =
      new FormData();

    formData.append(
      "file",
      file
    );

    try {
      setError("");
      setMessage("");

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/admin/health-records/${recordId}/upload`,
          {
            method: "POST",
            body: formData,
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.message ||
            "Upload failed."
        );
      }

      setMessage(
        `${file.name} uploaded successfully.`
      );

      await search();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Upload failed."
      );
    }

    event.target.value = "";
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
                Administration Portal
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
          System Administration
        </span>

        <h2 className="dashboard-title">
          Administrator Dashboard ⚙️
        </h2>

        <p className="dashboard-subtitle">
          Search patients, manage their
          current clinical information and
          upload medical documents.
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
            Search using the patient's
            registered email address.
          </p>

          <form
            onSubmit={search}
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "15px",
            }}
          >

            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) =>
                setEmail(
                  e.target.value
                )
              }
              placeholder="patient@email.com"
              style={{
                flex:
                  "1 1 300px",
              }}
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
                borderRadius: "8px",
                background:
                  "#fef2f2",
                color:
                  "#b91c1c",
                fontSize: "11px",
              }}
            >
              {error}
            </div>
          )}

          {message && (
            <div
              style={{
                marginTop: "12px",
                padding: "10px",
                borderRadius: "8px",
                background:
                  "#f0fdfa",
                color:
                  "var(--primary-dark)",
                fontSize: "11px",
              }}
            >
              ✓ {message}
            </div>
          )}

        </section>

        {patient && (
          <section
            className="content-card"
            style={{
              marginTop: "18px",
            }}
          >
            <span className="dashboard-eyebrow">
              Patient Found
            </span>

            <h2>
              {patient.name}
            </h2>

            <p>
              {patient.email}
            </p>

            <p
              style={{
                marginTop: "5px",
              }}
            >
              Age:{" "}
              {patient.age || "—"}{" "}
              | Gender:{" "}
              {patient.gender || "—"}{" "}
              | Blood Group:{" "}
              {patient.blood_group ||
                "—"}
            </p>
          </section>
        )}

        {records.map(
          (record) => (
            <section
              className="content-card"
              key={record.id}
              style={{
                marginTop: "15px",
              }}
            >

              <div className="content-card-header">

                <div>
                  <h2>
                    {record.problem}
                  </h2>

                  <p>
                    {record.status ===
                    "current"
                      ? "Current Health Issue"
                      : "Past Health Issue"}
                  </p>
                </div>

                <span
                  className={
                    record.status ===
                    "current"
                      ? "badge badge-current"
                      : "badge badge-past"
                  }
                >
                  {record.status}
                </span>

              </div>

              <p>
                <strong>
                  Symptoms:
                </strong>{" "}
                {record.symptoms ||
                  "Not provided"}
              </p>

              <p
                style={{
                  marginTop: "7px",
                }}
              >
                <strong>
                  Diagnosis:
                </strong>{" "}
                {record.diagnosis ||
                  "Not provided"}
              </p>

              <p
                style={{
                  marginTop: "7px",
                }}
              >
                <strong>
                  Medication:
                </strong>{" "}
                {record.medication ||
                  "Not provided"}
              </p>

              <p
                style={{
                  marginTop: "7px",
                }}
              >
                <strong>
                  Doctor Notes:
                </strong>{" "}
                {record.doctor_notes ||
                  "No notes"}
              </p>

              {record.status ===
                "current" && (
                <>
                  {editing !==
                    record.id && (
                    <div
                      style={{
                        display:
                          "flex",
                        gap: "8px",
                        flexWrap:
                          "wrap",
                        marginTop:
                          "15px",
                      }}
                    >
                      <button
                        className="btn btn-primary"
                        onClick={() =>
                          startEdit(
                            record
                          )
                        }
                      >
                        ✏️ Edit Current
                        Problem
                      </button>

                      <label className="btn btn-outline">
                        📎 Upload X-ray /
                        BP Report
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.gif,.webp,.pdf"
                          style={{
                            display:
                              "none",
                          }}
                          onChange={(
                            e
                          ) =>
                            upload(
                              record.id,
                              e
                            )
                          }
                        />
                      </label>
                    </div>
                  )}

                  {editing ===
                    record.id && (
                    <form
                      onSubmit={
                        saveEdit
                      }
                      style={{
                        marginTop:
                          "18px",
                        paddingTop:
                          "15px",
                        borderTop:
                          "1px solid var(--border)",
                      }}
                    >

                      <h3>
                        Edit Current
                        Health Issue
                      </h3>

                      {[
                        [
                          "problem",
                          "Problem",
                        ],
                        [
                          "symptoms",
                          "Symptoms",
                        ],
                        [
                          "duration",
                          "Duration",
                        ],
                        [
                          "severity",
                          "Severity",
                        ],
                        [
                          "additional_details",
                          "Additional Details",
                        ],
                      ].map(
                        ([key, label]) => (
                          <div
                            key={key}
                            style={{
                              marginTop:
                                "10px",
                            }}
                          >
                            <label>
                              {label}
                            </label>

                            <textarea
                              className="form-input"
                              rows={2}
                              value={
                                form[
                                  key as keyof typeof form
                                ]
                              }
                              onChange={(
                                e
                              ) =>
                                setForm(
                                  {
                                    ...form,
                                    [key]:
                                      e
                                        .target
                                        .value,
                                  }
                                )
                              }
                            />
                          </div>
                        )
                      )}

                      <div
                        style={{
                          display:
                            "flex",
                          gap: "8px",
                          marginTop:
                            "15px",
                        }}
                      >
                        <button
                          className="btn btn-primary"
                          type="submit"
                        >
                          Save Changes
                        </button>

                        <button
                          className="btn btn-outline"
                          type="button"
                          onClick={() =>
                            setEditing(
                              null
                            )
                          }
                        >
                          Cancel
                        </button>
                      </div>

                    </form>
                  )}
                </>
              )}

              {record.documents?.length >
                0 && (
                <div
                  style={{
                    marginTop:
                      "15px",
                    paddingTop:
                      "12px",
                    borderTop:
                      "1px solid var(--border)",
                  }}
                >
                  <strong>
                    Uploaded Medical
                    Documents
                  </strong>

                  {record.documents.map(
                    (doc) => (
                      <div
                        key={doc.id}
                        style={{
                          marginTop:
                            "7px",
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

            </section>
          )
        )}

      </main>
    </div>
  );
}