import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ConfigProvider } from './contexts/ConfigContext'
import { ThemeProvider } from './contexts/ThemeContext'
import Login from './pages/Login'
import Tasks from './pages/Tasks'
import TaskEditor from './pages/TaskEditor'
import Accounts from './pages/Accounts'
import Runs from './pages/Runs'
import SendEmail from './pages/SendEmail'
import Templates from './pages/Templates'
import BulkSchedule from './pages/BulkSchedule'
import Queue from './pages/Queue'
import Docs from './pages/Docs'
import Profile from './pages/Profile'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<PrivateRoute><Tasks /></PrivateRoute>} />
      <Route path="/send-email" element={<PrivateRoute><SendEmail /></PrivateRoute>} />
      <Route path="/bulk" element={<PrivateRoute><BulkSchedule /></PrivateRoute>} />
      <Route path="/templates" element={<PrivateRoute><Templates /></PrivateRoute>} />
      <Route path="/queue" element={<PrivateRoute><Queue /></PrivateRoute>} />
      <Route path="/docs" element={<PrivateRoute><Docs /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="/tasks/new" element={<PrivateRoute><TaskEditor /></PrivateRoute>} />
      <Route path="/tasks/:id" element={<PrivateRoute><TaskEditor /></PrivateRoute>} />
      <Route path="/tasks/:id/runs" element={<PrivateRoute><Runs /></PrivateRoute>} />
      <Route path="/accounts" element={<PrivateRoute><Accounts /></PrivateRoute>} />
    </Routes>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ConfigProvider>
            <AppRoutes />
          </ConfigProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
