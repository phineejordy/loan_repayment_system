import { useState } from "react";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import SharedViewPage from "./pages/SharedViewPage";
import EditableLoanTable from "./components/EditableLoanTable";

export default function App() {
  const path = window.location.pathname;

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("salcra_staff_profile") || "null");
      const demo = localStorage.getItem("salcra_demo_user") || "";
      if (saved) return saved;
      if (demo) return { fullName: demo.split("@")[0], email: demo, role: "Data Entry" };
    } catch {
      // ignore
    }
    return null;
  });

  const handleLogout = () => {
    try {
      localStorage.removeItem("salcra_demo_user");
      localStorage.removeItem("salcra_staff_profile");
      localStorage.removeItem("salcra_user_role");
    } catch {
      // ignore
    }
    setCurrentUser(null);
  };

  if (path === "/view") {
    return <SharedViewPage />;
  }

  if (path === "/register") {
    return (
      <RegisterPage
        onRegisterSuccess={(profile) => {
          setCurrentUser(profile);
        }}
      />
    );
  }

  if (path === "/login") {
    return (
      <LoginPage
        onLoginSuccess={(profile) => {
          setCurrentUser(profile);
        }}
      />
    );
  }

  if (!currentUser) {
    return (
      <LoginPage
        onLoginSuccess={(profile) => {
          setCurrentUser(profile);
        }}
      />
    );
  }

  return (
    <EditableLoanTable
      user={{ displayName: currentUser.fullName, email: currentUser.email }}
      role={currentUser.role || "Data Entry"}
      onLogout={handleLogout}
    />
  );
}
