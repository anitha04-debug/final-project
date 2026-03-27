import { Routes, Route} from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Apply from "./pages/Apply";
import Applications from "./pages/Applications";
import Analytics from "./pages/Analytics";
import ModelTraining from "./pages/ModelTraining";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

export default function App() {
  return (
    <Routes>

      {/* Login & Signup */}
      <Route path="/" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Dashboard Layout */}
      <Route path="/dashboard" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="apply" element={<Apply />} />
        <Route path="applications" element={<Applications />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="training" element={<ModelTraining />} />
      </Route>

    </Routes>
  );
}
