import React, { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { ChartContainer } from '../charts/ChartContainer'
import { CorrelationResult } from '../../../../../packages/shared/src/types/correlation'

interface CorrelationHeatmapProps {
  correlations: CorrelationResult[]
  onCitySelect?: (cityId: string) => void
  selectedCity?: string | null
}

export const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({
  correlations,
  onCitySelect,
  selectedCity,
}) => {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!correlations.length || !svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const margin = { top: 40, right: 80, bottom: 60, left: 80 }
    const width = 600 - margin.left - margin.right
    const height = 400 - margin.bottom - margin.top

    const g = svg
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Group correlations by city and weather pattern
    const heatmapData: Array<{
      cityId: string
      weatherPattern: string
      correlation: number
      confidence: number
    }> = []

    correlations.forEach((corr) => {
      heatmapData.push({
        cityId: corr.cityId,
        weatherPattern: corr.weatherPattern,
        correlation: corr.correlationCoefficient,
        confidence: corr.confidence,
      })
    })

    // Get unique cities and weather patterns
    const cities = Array.from(new Set(heatmapData.map((d) => d.cityId)))
    const weatherPatterns = Array.from(new Set(heatmapData.map((d) => d.weatherPattern)))

    // Create scales
    const xScale = d3.scaleBand().domain(weatherPatterns).range([0, width]).padding(0.1)

    const yScale = d3.scaleBand().domain(cities).range([0, height]).padding(0.1)

    // Color scale for correlation strength
    const colorScale = d3.scaleSequential(d3.interpolateRdYlBu).domain([1, -1]) // Reverse domain for better color mapping

    // Create heatmap cells
    g.selectAll('.heatmap-cell')
      .data(heatmapData)
      .enter()
      .append('rect')
      .attr('class', 'heatmap-cell')
      .attr('x', (d) => xScale(d.weatherPattern) || 0)
      .attr('y', (d) => yScale(d.cityId) || 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('fill', (d) => colorScale(d.correlation))
      .attr('stroke', (d) => (selectedCity === d.cityId ? '#000' : 'none'))
      .attr('stroke-width', (d) => (selectedCity === d.cityId ? 2 : 0))
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
        // Tooltip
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
          Correlation: ${(d.correlation * 100).toFixed(1)}%<br/>
          Confidence: ${(d.confidence * 100).toFixed(1)}%
        `
          )
          .style('left', event.pageX + 10 + 'px')
          .style('top', event.pageY - 10 + 'px')

        d3.select(this).attr('opacity', 0.8)
      })
      .on('mouseout', function () {
        d3.selectAll('.tooltip').remove()
        d3.select(this).attr('opacity', 1)
      })
      .on('click', (_event, d) => {
        if (onCitySelect) {
          onCitySelect(d.cityId)
        }
      })

    // Add X axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .style('text-anchor', 'end')
      .attr('dx', '-.8em')
      .attr('dy', '.15em')
      .attr('transform', 'rotate(-45)')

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
      .text('Cities')

    g.append('text')
      .attr('transform', `translate(${width / 2}, ${height + margin.bottom - 10})`)
      .style('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Weather Patterns')

    // Add color legend
    const legendWidth = 200
    const legendHeight = 10

    const legend = g.append('g').attr('transform', `translate(${width - legendWidth}, -30)`)

    const legendScale = d3.scaleLinear().domain([-1, 1]).range([0, legendWidth])

    const legendAxis = d3
      .axisTop(legendScale)
      .ticks(5)
      .tickFormat((d) => `${((d as number) * 100).toFixed(0)}%`)

    // Create gradient for legend
    const gradient = svg
      .append('defs')
      .append('linearGradient')
      .attr('id', 'correlation-gradient')
      .attr('x1', '0%')
      .attr('x2', '100%')

    gradient
      .selectAll('stop')
      .data(d3.range(-1, 1.1, 0.1))
      .enter()
      .append('stop')
      .attr('offset', (d) => `${((d + 1) / 2) * 100}%`)
      .attr('stop-color', (d) => colorScale(d))

    legend
      .append('rect')
      .attr('width', legendWidth)
      .attr('height', legendHeight)
      .style('fill', 'url(#correlation-gradient)')

    legend.append('g').call(legendAxis)

    legend
      .append('text')
      .attr('x', legendWidth / 2)
      .attr('y', -15)
      .style('text-anchor', 'middle')
      .style('font-size', '10px')
      .text('Correlation Strength')
  }, [correlations, selectedCity, onCitySelect])

  return (
    <ChartContainer
      title="Weather-Music Correlation Heatmap"
      subtitle="Color intensity shows correlation strength between weather patterns and music mood"
    >
      <svg ref={svgRef} className="w-full h-full" />
    </ChartContainer>
  )
}
