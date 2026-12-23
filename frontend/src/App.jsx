import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import OrganizerRoute from "./components/OrganizerRoute";
import Login from './pages/Login';
import MyProfile from "./pages/MyProfile";
import Cars from "./pages/Cars";
import Home from "./pages/Home";
import ManagerRoom from "./pages/ManagerRoom";
import FestivalHistory from "./pages/FestivalHistory";
import FestivalForm from "./pages/FestivalForm";
import FestivalDetail from "./pages/FestivalDetail";
import ApplicationsOrganizer from "./pages/ApplicationsOrganizer";
import ApplicationDetail from "./pages/ApplicationDetailOrganizer";
import CarDetail from "./pages/CarDetail";
import ApplicationCreate from "./pages/ApplicationCreate";
import Notifications from "./pages/Notifications";
import NotificationDetail from "./pages/NotificationDetail";
import Register from "./pages/Register";
import NotificationTemplates from "./pages/NotificationTemplates";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          

          <Route element={<Layout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route index element={<Home />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/my-profile" element={<MyProfile />} />
              <Route path="/cars" element={<Cars />} />
              <Route path="/cars/:id" element={<CarDetail />} />
              <Route path="/application/create" element={<ApplicationCreate />} />
            </Route>

            <Route element={<OrganizerRoute />}>
              <Route path="/manager-room" element={<ManagerRoom />} />
              <Route path="/festivals/history" element={<FestivalHistory />} />
              <Route path="/festivals/create" element={<FestivalForm />} />
              <Route path="/festivals/edit/:id" element={<FestivalForm />} />
              <Route path="/festivals/:id" element={<FestivalDetail />} />
              <Route path="/applications" element={<ApplicationsOrganizer />} />
              <Route path="/applications/:id" element={<ApplicationDetail />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/notifications/templates" element={<NotificationTemplates />} />
              <Route path="/notifications/:id/detail" element={<NotificationDetail />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}