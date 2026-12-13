import {
  FormEvent,
  useState,
} from "react";

interface NewProblemProps {
  patientEmail: string;
  onBack?: () => void;
  onSubmit?: () => void;
}

export default function NewProblem({
  patientEmail,
  onBack,
  onSubmit,
}: NewProblemProps) {

  const [form, setForm] =
    useState({
      problem: "",
      symptoms: "",
      duration: "",
      severity: "",
      additional_details: "",
    });

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submit = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    if (!form.problem.trim()) {
      setError(
        "Please enter the health problem."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response =
        await fetch(
          "http://127.0.0.1:5000/api/health-records",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              patient_email:
                patientEmail,
              problem:
                form.problem,
              symptoms:
                form.symptoms,
              duration:
                form.duration,
              severity:
                form.severity,
              additional_details:
                form.additional_details,
              status: "current",
            }),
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
            "Unable to save problem."
        );
      }

      onSubmit?.();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save problem."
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
                New Health Problem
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

        <span className="dashboard-eyebrow">
          Patient Portal
        </span>

        <h2 className="dashboard-title">
          Report a New Problem
        </h2>

        <p className="dashboard-subtitle">
          Tell your healthcare team about
          your current concern.
        </p>

        <form
          className="content-card"
          style={{
            marginTop: "20px",
          }}
          onSubmit={submit}
        >

          <label>
            Problem
          </label>

          <input
            className="form-input"
            value={form.problem}
            onChange={(e) =>
              setForm({
                ...form,
                problem:
                  e.target.value,
              })
            }
            placeholder="e.g. Fever, headache, chest pain"
          />

          <label
            style={{
              display: "block",
              marginTop: "12px",
            }}
          >
            Symptoms
          </label>

          <textarea
            className="form-input"
            rows={3}
            value={form.symptoms}
            onChange={(e) =>
              setForm({
                ...form,
                symptoms:
                  e.target.value,
              })
            }
            placeholder="Describe your symptoms"
          />

          <label
            style={{
              display: "block",
              marginTop: "12px",
            }}
          >
            Duration
          </label>

          <input
            className="form-input"
            value={form.duration}
            onChange={(e) =>
              setForm({
                ...form,
                duration:
                  e.target.value,
              })
            }
            placeholder="e.g. 3 days"
          />

          <label
            style={{
              display: "block",
              marginTop: "12px",
            }}
          >
            Severity
          </label>

          <select
            className="form-select"
            value={form.severity}
            onChange={(e) =>
              setForm({
                ...form,
                severity:
                  e.target.value,
              })
            }
          >
            <option value="">
              Select severity
            </option>
            <option value="Mild">
              Mild
            </option>
            <option value="Moderate">
              Moderate
            </option>
            <option value="Severe">
              Severe
            </option>
          </select>

          <label
            style={{
              display: "block",
              marginTop: "12px",
            }}
          >
            Additional Details
          </label>

          <textarea
            className="form-input"
            rows={4}
            value={
              form.additional_details
            }
            onChange={(e) =>
              setForm({
                ...form,
                additional_details:
                  e.target.value,
              })
            }
            placeholder="Anything else your doctor should know"
          />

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
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: "flex",
              gap: "8px",
              marginTop: "18px",
            }}
          >
            <button
              className="btn btn-primary"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : "Submit Problem"}
            </button>

            <button
              className="btn btn-outline"
              type="button"
              onClick={onBack}
            >
              Cancel
            </button>
          </div>

        </form>

      </main>
    </div>
  );
}