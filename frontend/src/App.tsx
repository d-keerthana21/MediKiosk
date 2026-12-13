import { useState } from "react";
import Login from "./Login";
import PatientDashboard from "./PatientDashboard";
import NewProblem from "./NewProblem";
import DoctorDashboard from "./DoctorDashboard";
import AdminDashboard from "./AdminDashboard";
import PatientDetails from "./PatientDetails";

type UserRole = "patient" | "doctor" | "admin";

type Page =
  | "login"
  | "patient"
  | "new-problem"
  | "doctor"
  | "admin"
  | "patient-details";

function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [page, setPage] = useState<Page>("login");
  const [userEmail, setUserEmail] = useState("");

  const handleLogin = (
    selectedRole: UserRole,
    email: string
  ) => {
    setRole(selectedRole);
    setUserEmail(email.trim().toLowerCase());

    if (selectedRole === "patient") {
      setPage("patient");
    } else if (selectedRole === "doctor") {
      setPage("doctor");
    } else {
      setPage("admin");
    }
  };

  const logout = () => {
    setRole(null);
    setUserEmail("");
    setPage("login");
  };

  if (!role || page === "login") {
    return <Login onLogin={handleLogin} />;
  }

  if (page === "patient") {
    return (
      <PatientDashboard
        email={userEmail}
        onNewProblem={() =>
          setPage("new-problem")
        }
        onLogout={logout}
      />
    );
  }

  if (page === "new-problem") {
    return (
      <NewProblem
        patientEmail={userEmail}
        onBack={() => setPage("patient")}
        onSubmit={() => setPage("patient")}
      />
    );
  }

  if (page === "doctor") {
    return (
      <DoctorDashboard
        onLogout={logout}
        onPatientSelect={(email) => {
          setUserEmail(email);
          setPage("patient-details");
        }}
      />
    );
  }

  if (page === "patient-details") {
    return (
      <PatientDetails
        email={userEmail}
        onBack={() => setPage("doctor")}
      />
    );
  }

  if (page === "admin") {
    return (
      <AdminDashboard
        onLogout={logout}
      />
    );
  }

  return <Login onLogin={handleLogin} />;
}

export default App;