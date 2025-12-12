import React, { useState } from 'react'
import { format } from 'date-fns'
import { Button } from './Button'

interface DateRange {
  startDate: Date
  endDate: Date
}

interface DataExportProps {
  dateRange: DateRange
  onExport: (dataType: 'weather' | 'music' | 'correlation', dateRange: DateRange) => Promise<void>
  className?: string
}

export const DataExport: React.FC<DataExportProps> = ({ dateRange, onExport, className = '' }) => {
  const [isExporting, setIsExporting] = useState(false)
  const [exportType, setExportType] = useState<'weather' | 'music' | 'correlation'>('correlation')

  const handleExport = async () => {
    try {
      setIsExporting(true)
      await onExport(exportType, dateRange)
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setIsExporting(false)
    }
  }

  const getExportDescription = (type: string) => {
    switch (type) {
      case 'weather':
        return 'Weather data including temperature, humidity, pressure, and conditions'
      case 'music':
        return 'Music data including mood scores, genres, and listening patterns'
      case 'correlation':
        return 'Correlation analysis results between weather and music data'
      default:
        return ''
    }
  }

  return (
    <div className={`bg-white p-6 rounded-lg border border-gray-200 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Export Historical Data</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span>JSON Format</span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Data Type</label>
          <select
            value={exportType}
            onChange={(e) => setExportType(e.target.value as any)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="correlation">Correlation Data</option>
            <option value="weather">Weather Data</option>
            <option value="music">Music Data</option>
          </select>
          <p className="mt-1 text-xs text-gray-500">{getExportDescription(exportType)}</p>
        </div>

        <div className="bg-gray-50 p-3 rounded-md">
          <div className="text-sm text-gray-700">
            <div className="font-medium mb-1">Export Range:</div>
            <div>
              {format(dateRange.startDate, 'MMM dd, yyyy')} -{' '}
              {format(dateRange.endDate, 'MMM dd, yyyy')}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-xs text-gray-500">Data will be downloaded as a JSON file</div>
          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center space-x-2"
          >
            {isExporting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span>Export Data</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
