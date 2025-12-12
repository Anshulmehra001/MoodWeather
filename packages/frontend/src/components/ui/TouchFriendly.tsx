import React from 'react'
import { clsx } from 'clsx'

interface TouchFriendlyProps {
  children: React.ReactNode
  className?: string
  onTap?: () => void
  disabled?: boolean
}

export const TouchFriendly: React.FC<TouchFriendlyProps> = ({
  children,
  className,
  onTap,
  disabled = false,
}) => {
  const handleClick = () => {
    if (!disabled && onTap) {
      onTap()
    }
  }

  return (
    <div
      className={clsx(
        'touch-manipulation select-none',
        {
          'cursor-pointer active:scale-95 transition-transform duration-150': onTap && !disabled,
          'opacity-50 cursor-not-allowed': disabled,
          'min-h-[44px] min-w-[44px]': onTap, // Minimum touch target size
        },
        className
      )}
      onClick={handleClick}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap && !disabled ? 0 : undefined}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && onTap && !disabled) {
          e.preventDefault()
          onTap()
        }
      }}
    >
      {children}
    </div>
  )
}
