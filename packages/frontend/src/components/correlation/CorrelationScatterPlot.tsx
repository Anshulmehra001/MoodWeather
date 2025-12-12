import React, { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { ChartContainer } from '../charts/ChartContainer'
import { CorrelationResult } from '../../../../../packages/shared/src/types/correlation'

interface CorrelationScatterPlotProps {
  correlations: CorrelationResult[]
  significantCorrelations: CorrelationResult[]
}

export const CorrelationScatterPlot: React.FC<CorrelationScatterPlotProps> = ({
  correlations,
  significantCorrelations,
}) => {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!correlations.length || !svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const margin = { top: 20, right: 80, bottom: 60, left: 60 }
    const width = 600 - margin.left - margin.right
    const height = 400 - margin.top - margin.bottom

    const g = svg
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Create scales
    const xScale = d3
      .scaleLinear()
      .domain(d3.extent(correlations, (d) => d.musicMoodScore) as [number, number])
      .range([0, width])
      .nice()

    const yScale = d3
      .scaleLinear()
      .domain(d3.extent(correlations, (d) => d.correlationCoefficient) as [number, number])
      .range([height, 0])
      .nice()

    // Size scale based on confidence
    const sizeScale = d3
      .scaleLinear()
      .domain(d3.extent(correlations, (d) => d.confidence) as [number, number])
      .range([3, 12])

    // Color scale for weather patterns
    const weatherPatterns = Array.from(new Set(correlations.map((d) => d.weatherPattern)))
    const colorScale = d3.scaleOrdinal(d3.schemeCategory10).domain(weatherPatterns)

    // Create significance threshold lines
    g.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', yScale(0.6))
      .attr('y2', yScale(0.6))
      .attr('stroke', '#e74c3c')
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.7)

    g.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', yScale(-0.6))
      .attr('y2', yScale(-0.6))
      .attr('stroke', '#e74c3c')
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.7)

    // Add significance threshold labels
    g.append('text')
      .attr('x', width - 5)
      .attr('y', yScale(0.6) - 5)
      .attr('text-anchor', 'end')
      .style('font-size', '10px')
      .style('fill', '#e74c3c')
      .text('Significance Threshold (+0.6)')

    g.append('text')
      .attr('x', width - 5)
      .attr('y', yScale(-0.6) + 15)
      .attr('text-anchor', 'end')
      .style('font-size', '10px')
      .style('fill', '#e74c3c')
      .text('Significance Threshold (-0.6)')

    // Create set of significant correlation IDs for quick lookup
    const significantIds = new Set(
      significantCorrelations.map((c) => `${c.cityId}-${c.weatherPattern}`)
    )

    // Add scatter plot points
    g.selectAll('.correlation-point')
      .data(correlations)
      .enter()
      .append('circle')
      .attr('class', 'correlation-point')
      .attr('cx', (d) => xScale(d.musicMoodScore))
      .attr('cy', (d) => yScale(d.correlationCoefficient))
      .attr('r', (d) => sizeScale(d.confidence))
      .attr('fill', (d) => colorScale(d.weatherPattern))
      .attr('stroke', (d) => {
        const isSignificant = significantIds.has(`${d.cityId}-${d.weatherPattern}`)
        return isSignificant ? '#2c3e50' : 'none'
      })
      .attr('stroke-width', (d) => {
        const isSignificant = significantIds.has(`${d.cityId}-${d.weatherPattern}`)
        return isSignificant ? 2 : 0
      })
      .attr('opacity', 0.7)
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
        const isSignificant = significantIds.has(`${d.cityId}-${d.weatherPattern}`)

        const tooltip = d3
          .select('body')
          .append('div')
          .attr('class', 'tooltip')
          .style('position', 'absolute')
          .style('background', 'rgba(0, 0, 0, 0.8)')
          .style('color', 'white')
          .style('padding', '8px')
          .style('border-radius', '4px')
          .style('font-size', '12px')
          .style('pointer-events', 'none')
          .style('z-index', '1000')

        tooltip
          .html(
            `
          <strong>${d.cityId}</strong><br/>
          Weather: ${d.weatherPattern}<br/>
          Mood Score: ${d.musicMoodScore.toFixed(2)}<br/>
          Correlation: ${(d.correlationCoefficient * 100).toFixed(1)}%<br/>
          Confidence: ${(d.confidence * 100).toFixed(1)}%<br/>
          ${isSignificant ? '<strong>Significant Pattern</strong>' : ''}
        `
          )
          .style('left', event.pageX + 10 + 'px')
          .style('top', event.pageY - 10 + 'px')

        d3.select(this)
          .attr('opacity', 1)
          .attr('r', sizeScale(d.confidence) * 1.2)
      })
      .on('mouseout', function (_event, d) {
        d3.selectAll('.tooltip').remove()
        d3.select(this).attr('opacity', 0.7).attr('r', sizeScale(d.confidence))
      })

    // Add X axis
    g.append('g').attr('transform', `translate(0,${height})`).call(d3.axisBottom(xScale))

    // Add Y axis
    g.append('g').call(d3.axisLeft(yScale))

    // Add axis labels
    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', 0 - margin.left)
      .attr('x', 0 - height / 2)
      .attr('dy', '1em')
      .style('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Correlation Coefficient')

    g.append('text')
      .attr('transform', `translate(${width / 2}, ${height + margin.bottom - 10})`)
      .style('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Music Mood Score')

    // Add legend for weather patterns
    const legend = g.append('g').attr('transform', `translate(${width + 10}, 20)`)

    const legendItems = legend
      .selectAll('.legend-item')
      .data(weatherPatterns)
      .enter()
      .append('g')
      .attr('class', 'legend-item')
      .attr('transform', (_d, i) => `translate(0, ${i * 20})`)

    legendItems
      .append('circle')
      .attr('cx', 6)
      .attr('cy', 6)
      .attr('r', 6)
      .attr('fill', (d) => colorScale(d))

    legendItems
      .append('text')
      .attr('x', 16)
      .attr('y', 6)
      .attr('dy', '0.35em')
      .style('font-size', '10px')
      .text((d) => d)

    // Add legend title
    legend
      .append('text')
      .attr('x', 0)
      .attr('y', -5)
      .style('font-size', '10px')
      .style('font-weight', 'bold')
      .text('Weather Patterns')
  }, [correlations, significantCorrelations])

  return (
    <ChartContainer
      title="Correlation Scatter Plot"
      subtitle="Relationship between music mood and correlation strength (size = confidence)"
    >
      <svg ref={svgRef} className="w-full h-full" />
    </ChartContainer>
  )
}
