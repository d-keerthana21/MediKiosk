import { FormEvent, useState } from "react";

type UserRole = "patient" | "doctor" | "admin";

interface LoginProps {
  onLogin?: (
    role: UserRole,
    email: string
  ) => void;
}

export default function Login({
  onLogin,
}: LoginProps) {
  const [role, setRole] =
    useState<UserRole>("patient");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("123456");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submit = async (
    event: FormEvent
  ) => {
    event.preventDefault();

    setError("");

    const cleanEmail =
      email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError(
        "Please enter your email and password."
      );
      return;
    }

    if (
      role === "patient" &&
      !name.trim()
    ) {
      setError(
        "Enter your name. If the email is new, MediKiosk will create your patient account."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://127.0.0.1:5000/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            email: cleanEmail,
            password,
            role,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Unable to login."
        );
      }

      onLogin?.(
        role,
        cleanEmail
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to MediKiosk."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">
            M
          </div>

          <div>
            <h1>MediKiosk</h1>
            <span>
              Clinical Intake Platform
            </span>
          </div>
        </div>

        <h2 style={{ marginTop: "25px" }}>
          Welcome to MediKiosk
        </h2>

        <p
          style={{
            color:
              "var(--text-secondary)",
            marginTop: "6px",
          }}
        >
          Login to continue
        </p>

        <div
          style={{
            display: "flex",
            gap: "8px",
            marginTop: "20px",
          }}
        >
          {(
            [
              ["patient", "Patient"],
              ["doctor", "Doctor"],
              ["admin", "Admin"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={
                role === id
                  ? "btn btn-primary"
                  : "btn btn-outline"
              }
              style={{
                flex: 1,
              }}
              onClick={() =>
                setRole(id)
              }
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={submit}
          style={{
            marginTop: "20px",
          }}
        >
          {role === "patient" && (
            <div
              style={{
                marginBottom: "12px",
              }}
            >
              <label>
                Name
              </label>

              <input
                className="form-input"
                value={name}
                onChange={(e) =>
                  setName(
                    e.target.value
                  )
                }
                placeholder="Enter your name"
              />

              <small
                style={{
                  display: "block",
                  marginTop: "5px",
                  color:
                    "var(--text-muted)",
                }}
              >
                New email = new account.
                Existing email = old records.
              </small>
            </div>
          )}

          <div
            style={{
              marginBottom: "12px",
            }}
          >
            <label>
              Email
            </label>

            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) =>
                setEmail(
                  e.target.value
                )
              }
              placeholder="Enter email"
              required
            />
          </div>

          <div
            style={{
              marginBottom: "15px",
            }}
          >
            <label>
              Password
            </label>

            <input
              className="form-input"
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(
                  e.target.value
                )
              }
              placeholder="Password"
              required
            />
          </div>

          {role !== "patient" && (
            <div
              style={{
                padding: "10px",
                background:
                  "#f8fafc",
                border:
                  "1px solid var(--border)",
                borderRadius: "9px",
                marginBottom: "12px",
                fontSize: "10px",
              }}
            >
              Demo {role} account:
              <br />
              <strong>
                {role === "doctor"
                  ? "doctor@medikiosk.com"
                  : "admin@medikiosk.com"}
              </strong>
              <br />
              Password:
              <strong> 123456</strong>
            </div>
          )}

          {error && (
            <div
              style={{
                padding: "10px",
                marginBottom: "12px",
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

          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
            }}
          >
            {loading
              ? "Please wait..."
              : "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}