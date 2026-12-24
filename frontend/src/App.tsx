/**
 * Point d'entrée de l'application : la session (AuthProvider) et les routes (URL → page).
 */
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import SpaceLayout from './components/SpaceLayout'
import { AuthProvider } from './context/AuthContext'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import UploadPage from './pages/UploadPage'
import MyFilesPage from './pages/MyFilesPage'
import DownloadPage from './pages/DownloadPage'

/** Pages publiques et upload : mise en page Layout ; « Mon espace » : mise en page SpaceLayout.
 *  Upload et « Mon espace » passent par ProtectedRoute (connexion obligatoire). */
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Pages publiques */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/download/:token" element={<DownloadPage />} />

            {/* Pages réservées aux utilisateurs connectés */}
            <Route element={<ProtectedRoute />}>
              <Route path="/upload" element={<UploadPage />} />
            </Route>
          </Route>

          {/* « Mon espace » : connecté obligatoire */}
          <Route element={<ProtectedRoute />}>
            <Route element={<SpaceLayout />}>
              <Route path="/files" element={<MyFilesPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
