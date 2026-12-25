import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import OrganizerRoute from "./components/OrganizerRoute";
import Login from './pages/Auth/Login';
import MyProfile from "./pages/Auth/MyProfile";
import Cars from "./pages/Cars/Cars";
import Home from "./pages/Home";
import ManagerRoom from "./pages/ManagerRoom";
import FestivalHistory from "./pages/Festivals/FestivalHistory";
import FestivalForm from "./pages/Festivals/FestivalForm";
import FestivalDetail from "./pages/Festivals/FestivalDetail";
import ApplicationsOrganizer from "./pages/Applications/ApplicationsOrganizer";
import ApplicationDetail from "./pages/Applications/ApplicationDetailOrganizer";
import CarDetail from "./pages/Cars/CarDetail";
import ApplicationCreate from "./pages/Applications/ApplicationCreate";
import Notifications from "./pages/Notifications/Notifications";
import NotificationDetail from "./pages/Notifications/NotificationDetail";
import Register from "./pages/Auth/Register";
import NotificationTemplates from "./pages/Notifications/NotificationTemplates";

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