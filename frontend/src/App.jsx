import React, { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NotFound from './pages/NotFound.jsx'
import CustomCursor from './components/CustomCursor.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

export default function App() {
  const [analysisData, setAnalysisData] = useState(null)
  return (
    <ErrorBoundary>
      <CustomCursor />
      <Routes>
        <Route path="/"          element={<LandingPage setAnalysisData={setAnalysisData}/>}/>
        <Route path="/dashboard" element={<Dashboard   analysisData={analysisData}/>}/>
        <Route path="*"          element={<NotFound/>}/>
      </Routes>
    </ErrorBoundary>
  )
}
