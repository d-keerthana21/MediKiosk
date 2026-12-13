import {
  FormEvent,
  useEffect,
  useState,
} from "react";

interface PatientDetailsProps {
  email: string;
  onBack?: () => void;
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

export default function PatientDetails({
  email,
  onBack,
}: PatientDetailsProps) {
  const [patient, setPatient] =
    useState<any>(null);

  const [records, setRecords] =
    useState<Record[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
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
      diagnosis: "",
      treatment: "",
      medication: "",
      doctor_notes: "",
    });

  const load = async () => {
    try {
      setLoading(true);

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/patients/${encodeURIComponent(
            email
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
            "Unable to load patient."
        );
      }

      setPatient(data.patient);
      setRecords(data.records);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load patient."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [email]);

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
      diagnosis:
        record.diagnosis || "",
      treatment:
        record.treatment || "",
      medication:
        record.medication || "",
      doctor_notes:
        record.doctor_notes || "",
    });
  };

  const save = async (
    event: FormEvent
  ) => {
    event.preventDefault();

    if (editing === null) return;

    try {
      setMessage("");
      setError("");

      const response =
        await fetch(
          `http://127.0.0.1:5000/api/health-records/${editing}`,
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
            "Unable to save."
        );
      }

      setMessage(
        "Current health issue and doctor notes saved successfully."
      );

      setEditing(null);

      await load();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save."
      );
    }
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <main className="dashboard-main">
          <div className="content-card">
            Loading patient...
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
                Patient Clinical Record
              </span>
            </div>
          </div>

          <button
            className="btn btn-outline"
            onClick={onBack}
          >
            ← Back
          </button>

        </div>
      </header>

      <main className="dashboard-main">

        {error && (
          <div
            className="content-card"
            style={{
              color: "#b91c1c",
            }}
          >
            {error}
          </div>
        )}

        {message && (
          <div
            className="content-card"
            style={{
              color:
                "var(--primary-dark)",
              marginBottom: "15px",
            }}
          >
            ✓ {message}
          </div>
        )}

        {patient && (
          <section className="content-card">
            <span className="dashboard-eyebrow">
              Patient
            </span>

            <h2
              style={{
                marginTop: "5px",
              }}
            >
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
              Age: {patient.age || "—"}{" "}
              | Blood Group:{" "}
              {patient.blood_group ||
                "—"}
            </p>
          </section>
        )}

        <section
          style={{
            marginTop: "18px",
          }}
        >
          {records.map(
            (record) => (
              <div
                className="content-card"
                key={record.id}
                style={{
                  marginBottom:
                    "15px",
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
                        ? "Current health issue"
                        : "Past health issue"}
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
                    marginTop: "8px",
                  }}
                >
                  <strong>
                    Duration:
                  </strong>{" "}
                  {record.duration ||
                    "Not provided"}
                </p>

                <p
                  style={{
                    marginTop: "8px",
                  }}
                >
                  <strong>
                    Severity:
                  </strong>{" "}
                  {record.severity ||
                    "Not provided"}
                </p>

                {record.diagnosis && (
                  <p
                    style={{
                      marginTop:
                        "8px",
                    }}
                  >
                    <strong>
                      Diagnosis:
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
                      Doctor Notes:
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
                      Medical Documents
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

                {record.status ===
                  "current" && (
                  <>
                    {editing !==
                      record.id && (
                      <button
                        className="btn btn-primary"
                        style={{
                          marginTop:
                            "15px",
                        }}
                        onClick={() =>
                          startEdit(
                            record
                          )
                        }
                      >
                        ✏️ Edit Current
                        Problem / Add
                        Notes
                      </button>
                    )}

                    {editing ===
                      record.id && (
                      <form
                        onSubmit={save}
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
                          [
                            "diagnosis",
                            "Diagnosis",
                          ],
                          [
                            "treatment",
                            "Treatment",
                          ],
                          [
                            "medication",
                            "Medication",
                          ],
                          [
                            "doctor_notes",
                            "Doctor Notes",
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
                                rows={
                                  key ===
                                  "doctor_notes"
                                    ? 4
                                    : 2
                                }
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

              </div>
            )
          )}

          {records.length === 0 && (
            <div className="content-card">
              No health records found.
            </div>
          )}
        </section>

      </main>
    </div>
  );
}