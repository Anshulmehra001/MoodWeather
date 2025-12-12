import React from 'react'
import { clsx } from 'clsx'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  children: React.ReactNode
}

const variantClasses = {
  primary: 'bg-primary-600 hover:bg-primary-700 text-white',
  secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-800',
  outline: 'border border-gray-300 hover:bg-gray-50 text-gray-700',
  ghost: 'hover:bg-gray-100 text-gray-600',
}

const sizeClasses = {
  sm: 'px-3 py-2 text-sm min-h-[36px]', // Increased min height for touch
  md: 'px-4 py-2.5 text-sm min-h-[44px]', // Standard touch target size
  lg: 'px-6 py-3 text-base min-h-[48px]', // Larger touch target
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}) => {
  return (
    <button
      className={clsx(
        'font-medium rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed',
        'touch-manipulation active:scale-95 transform transition-transform',
        'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
          <span>Loading...</span>
        </div>
      ) : (
        children
      )}
    </button>
  )
}
