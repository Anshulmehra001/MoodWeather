import React, { useState, useEffect } from 'react'
import { subMonths } from 'date-fns'
import { Card, ResponsiveGrid } from '../components'
import { useAppContext } from '../context/AppContext'
import { useHistoricalData } from '../hooks/useHistoricalData'
import { DateRangePicker } from '../components/ui/DateRangePicker'
import { DataExport } from '../components/ui/DataExport'
import { HistoricalChart } from '../components/charts/HistoricalChart'
import { SeasonalPatternChart } from '../components/charts/SeasonalPatternChart'
import { TrendAnalysisChart } from '../components/charts/TrendAnalysisChart'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

interface DateRange {
  startDate: Date
  endDate: Date
}

const HistoryPage: React.FC = () => {
  const { state } = useAppContext()
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: subMonths(new Date(), 3),
    endDate: new Date(),
  })

  const {
    historicalData,
    patternAnalysis,
    seasonalPatterns,
    loading,
    error,
    fetchAllData,
    exportData,
  } = useHistoricalData(state.ui.selectedCity || 'london')

  useEffect(() => {
    if (state.ui.selectedCity) {
      fetchAllData(dateRange)
    }
  }, [state.ui.selectedCity, dateRange, fetchAllData])

  const handleDateRangeChange = (newRange: DateRange) => {
    setDateRange(newRange)
  }

  const handleExport = async (dataType: 'weather' | 'music' | 'correlation', range: DateRange) => {
    await exportData(dataType, range)
  }

  const formatHistoricalDataForChart = () => {
    return historicalData.map((point) => ({
      timestamp: point.timeWindow.end,
      correlationStrength: point.correlationStrength,
      weatherCondition: point.weatherCondition,
      musicMoodScore: point.musicMoodScore,
    }))
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Historical Analysis</h2>
        </div>
        <Card>
          <div className="text-center text-red-600 p-8">
            <svg
              className="w-12 h-12 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg font-medium mb-2">Error Loading Historical Data</p>
            <p className="text-sm">{error}</p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Historical Analysis</h2>
        <p className="text-base md:text-lg text-gray-600 mb-8 max-w-2xl mx-auto px-4">
          Explore historical weather-music correlations and discover seasonal patterns and trends
          over time.
        </p>
      </div>

      {/* Date Range Selector */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Analysis Period</h3>
            <p className="text-sm text-gray-600">Select the date range for historical analysis</p>
          </div>
          <DateRangePicker
            value={dateRange}
            onChange={handleDateRangeChange}
            className="w-full sm:w-auto"
          />
        </div>
      </Card>

      {loading ? (
        <Card>
          <div className="flex items-center justify-center h-64">
            <LoadingSpinner size="lg" />
          </div>
        </Card>
      ) : (
        <>
          {/* Historical Correlation Timeline */}
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Historical Correlation Timeline
            </h3>
            {historicalData.length > 0 ? (
              <HistoricalChart
                data={formatHistoricalDataForChart()}
                title={`Weather-Music Correlations for ${state.ui.selectedCity || 'Selected City'}`}
                height={400}
              />
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="text-center text-gray-500">
                  <span className="text-4xl mb-2 block">📈</span>
                  <p>No historical data available for the selected period</p>
                </div>
              </div>
            )}
          </Card>

          <ResponsiveGrid cols={{ sm: 1, md: 2, lg: 2 }} gap="lg">
            {/* Seasonal Patterns */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Seasonal Patterns</h3>
              {seasonalPatterns.length > 0 ? (
                <SeasonalPatternChart
                  patterns={seasonalPatterns}
                  title="Seasonal Correlation Patterns"
                  height={300}
                />
              ) : (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center text-gray-500">
                    <span className="text-4xl mb-2 block">🌱</span>
                    <p>No seasonal patterns detected</p>
                  </div>
                </div>
              )}
            </Card>

            {/* Trend Analysis */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Trend Analysis</h3>
              {patternAnalysis?.patternAnalysis.trendAnalysis ? (
                <TrendAnalysisChart
                  trendAnalysis={patternAnalysis.patternAnalysis.trendAnalysis}
                  historicalData={historicalData.map((d) => d.correlationStrength)}
                  title="Correlation Trend & Prediction"
                  height={300}
                />
              ) : (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center text-gray-500">
                    <span className="text-4xl mb-2 block">📊</span>
                    <p>Insufficient data for trend analysis</p>
                  </div>
                </div>
              )}
            </Card>
          </ResponsiveGrid>

          {/* Pattern Insights */}
          {patternAnalysis && (
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pattern Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {patternAnalysis.patternAnalysis.seasonalPatterns.length}
                  </div>
                  <div className="text-sm text-blue-800">Seasonal Patterns</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 mb-1">
                    {(patternAnalysis.patternAnalysis.correlationStrength * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-green-800">Overall Correlation</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600 mb-1">
                    {patternAnalysis.patternAnalysis.anomalies.length}
                  </div>
                  <div className="text-sm text-purple-800">Anomalies Detected</div>
                </div>
              </div>
            </Card>
          )}

          {/* Data Export */}
          <DataExport dateRange={dateRange} onExport={handleExport} />
        </>
      )}
    </div>
  )
}

export default HistoryPage
