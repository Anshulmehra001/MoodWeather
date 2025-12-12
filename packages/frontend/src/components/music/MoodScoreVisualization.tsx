import React, { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { MusicRecord } from '../../../../../packages/shared/src/types/music'

interface MoodScoreVisualizationProps {
  musicData: MusicRecord
  className?: string
  width?: number
  height?: number
}

export const MoodScoreVisualization: React.FC<MoodScoreVisualizationProps> = ({
  musicData,
  className = '',
  width = 300,
  height = 300,
}) => {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current || !musicData) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove() // Clear previous render

    const margin = { top: 20, right: 20, bottom: 20, left: 20 }
    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom
    const radius = Math.min(innerWidth, innerHeight) / 2

    const g = svg.append('g').attr('transform', `translate(${width / 2}, ${height / 2})`)

    // Data for the radar chart
    const moodData = [
      { axis: 'Happiness', value: musicData.aggregatedMood.happiness },
      { axis: 'Energy', value: musicData.aggregatedMood.energy },
      { axis: 'Calmness', value: musicData.aggregatedMood.calmness },
    ]

    const angleSlice = (Math.PI * 2) / moodData.length

    // Create scales
    const rScale = d3
      .scaleLinear()
      .domain([0, 1])
      .range([0, radius * 0.8])

    // Create the background circles
    const levels = 5
    for (let level = 1; level <= levels; level++) {
      g.append('circle')
        .attr('r', (radius * 0.8 * level) / levels)
        .attr('fill', 'none')
        .attr('stroke', '#e5e7eb')
        .attr('stroke-width', 1)
        .attr('opacity', 0.5)
    }

    // Create axis lines and labels
    moodData.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2
      const x = Math.cos(angle) * radius * 0.9
      const y = Math.sin(angle) * radius * 0.9

      // Axis line
      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', x)
        .attr('y2', y)
        .attr('stroke', '#9ca3af')
        .attr('stroke-width', 1)

      // Axis label
      g.append('text')
        .attr('x', x * 1.1)
        .attr('y', y * 1.1)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .attr('fill', '#374151')
        .text(d.axis)
    })

    // Create the radar area
    const line = d3
      .line<{ axis: string; value: number }>()
      .x((d, i) => {
        const angle = angleSlice * i - Math.PI / 2
        return Math.cos(angle) * rScale(d.value)
      })
      .y((d, i) => {
        const angle = angleSlice * i - Math.PI / 2
        return Math.sin(angle) * rScale(d.value)
      })
      .curve(d3.curveLinearClosed)

    // Add the area
    g.append('path')
      .datum(moodData)
      .attr('d', line)
      .attr('fill', 'rgba(147, 51, 234, 0.2)')
      .attr('stroke', 'rgb(147, 51, 234)')
      .attr('stroke-width', 2)

    // Add dots for each data point
    moodData.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2
      const x = Math.cos(angle) * rScale(d.value)
      const y = Math.sin(angle) * rScale(d.value)

      g.append('circle')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', 4)
        .attr('fill', 'rgb(147, 51, 234)')
        .attr('stroke', 'white')
        .attr('stroke-width', 2)

      // Add value labels
      g.append('text')
        .attr('x', x * 1.2)
        .attr('y', y * 1.2)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('fill', 'rgb(147, 51, 234)')
        .text(`${Math.round(d.value * 100)}%`)
    })

    // Add center title
    g.append('text')
      .attr('x', 0)
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .attr('fill', '#1f2937')
      .text('Mood Profile')

    g.append('text')
      .attr('x', 0)
      .attr('y', 10)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#6b7280')
      .text(musicData.region)
  }, [musicData, width, height])

  return (
    <div className={`bg-white p-4 rounded-lg shadow-sm border ${className}`}>
      <svg ref={svgRef} width={width} height={height} className="overflow-visible" />
    </div>
  )
}
