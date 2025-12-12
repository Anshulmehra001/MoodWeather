import React from 'react'
import { clsx } from 'clsx'

interface ResponsiveGridProps {
  children: React.ReactNode
  cols?: {
    sm?: number
    md?: number
    lg?: number
    xl?: number
  }
  gap?: 'sm' | 'md' | 'lg'
  className?: string
}

const gapClasses = {
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  children,
  cols = { sm: 1, md: 2, lg: 3 },
  gap = 'md',
  className,
}) => {
  const gridClasses = clsx(
    'grid',
    gapClasses[gap],
    {
      [`grid-cols-${cols.sm || 1}`]: cols.sm,
      [`md:grid-cols-${cols.md || 2}`]: cols.md,
      [`lg:grid-cols-${cols.lg || 3}`]: cols.lg,
      [`xl:grid-cols-${cols.xl || cols.lg || 3}`]: cols.xl || cols.lg,
    },
    className
  )

  return <div className={gridClasses}>{children}</div>
}
