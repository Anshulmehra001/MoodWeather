import React, { useState } from 'react'
import { format, subDays, subMonths, subYears } from 'date-fns'

interface DateRange {
  startDate: Date
  endDate: Date
}

interface DateRangePickerProps {
  value: DateRange
  onChange: (range: DateRange) => void
  className?: string
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false)

  const presetRanges = [
    {
      label: 'Last 7 days',
      range: {
        startDate: subDays(new Date(), 7),
        endDate: new Date(),
      },
    },
    {
      label: 'Last 30 days',
      range: {
        startDate: subDays(new Date(), 30),
        endDate: new Date(),
      },
    },
    {
      label: 'Last 3 months',
      range: {
        startDate: subMonths(new Date(), 3),
        endDate: new Date(),
      },
    },
    {
      label: 'Last 6 months',
      range: {
        startDate: subMonths(new Date(), 6),
        endDate: new Date(),
      },
    },
    {
      label: 'Last year',
      range: {
        startDate: subYears(new Date(), 1),
        endDate: new Date(),
      },
    },
  ]

  const handlePresetClick = (preset: (typeof presetRanges)[0]) => {
    onChange(preset.range)
    setIsOpen(false)
  }

  const handleCustomDateChange = (field: 'startDate' | 'endDate', dateString: string) => {
    const newDate = new Date(dateString)
    if (!isNaN(newDate.getTime())) {
      onChange({
        ...value,
        [field]: newDate,
      })
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span>
          {format(value.startDate, 'MMM dd, yyyy')} - {format(value.endDate, 'MMM dd, yyyy')}
        </span>
        <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-80 mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
          <div className="p-4">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Quick Select</h3>
              <div className="space-y-1">
                {presetRanges.map((preset, index) => (
                  <button
                    key={index}
                    onClick={() => handlePresetClick(preset)}
                    className="block w-full px-3 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 rounded-md"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Custom Range</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={format(value.startDate, 'yyyy-MM-dd')}
                    onChange={(e) => handleCustomDateChange('startDate', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">End Date</label>
                  <input
                    type="date"
                    value={format(value.endDate, 'yyyy-MM-dd')}
                    onChange={(e) => handleCustomDateChange('endDate', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-4 pt-4 border-t">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
