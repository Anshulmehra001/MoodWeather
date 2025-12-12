import React from 'react'
import { clsx } from 'clsx'

interface CardProps {
  children: React.ReactNode
  className?: string
  title?: string
  subtitle?: string
  loading?: boolean
  error?: string
  onClick?: () => void
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  title,
  subtitle,
  loading = false,
  error,
  onClick,
}) => {
  return (
    <div className={clsx('card', className)} onClick={onClick}>
      {(title || subtitle) && (
        <div className="mb-4">
          {title && <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>}
          {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <span className="text-2xl mb-2 block">⚠️</span>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  )
}
