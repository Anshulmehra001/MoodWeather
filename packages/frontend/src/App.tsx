import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Layout } from './components'
import RealTimeDataProvider from './components/RealTimeDataProvider'

// Pages
import DashboardPage from './pages/DashboardPage'
import { WeatherPage } from './pages/WeatherPage'
import { MusicPage } from './pages/MusicPage'
import { CorrelationPage } from './pages/CorrelationPage'
import { InsightsPage } from './pages/InsightsPage'
import HistoryPage from './pages/HistoryPage'

function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RealTimeDataProvider>
          <Router>
            <Layout>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/weather" element={<WeatherPage />} />
                <Route path="/music" element={<MusicPage />} />
                <Route path="/correlations" element={<CorrelationPage />} />
                <Route path="/insights" element={<InsightsPage />} />
                <Route path="/history" element={<HistoryPage />} />
              </Routes>
            </Layout>
          </Router>
        </RealTimeDataProvider>
      </AppProvider>
    </ErrorBoundary>
  )
}

export default App
