import React, { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { ChartContainer } from '../charts/ChartContainer'
import { CorrelationResult } from '../../../../../packages/shared/src/types/correlation'

interface CorrelationTimelineProps {
  correlations: CorrelationResult[]
  selectedCity?: string | null
}

export const CorrelationTimeline: React.FC<CorrelationTimelineProps> = ({
  correlations,
  selectedCity,
}) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h')

  useEffect(() => {
    if (!correlations.length || !svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const margin = { top: 20, right: 20, bottom: 60, left: 60 }
    const width = 800 - margin.left - margin.right
    const height = 300 - margin.top - margin.bottom

    const g = svg
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Filter data based on selected city and time range
    let filteredData = correlations

    if (selectedCity) {
      filteredData = correlations.filter((d) => d.cityId === selectedCity)
    }

    // Group data by time intervals
    const now = new Date()
    const timeData: Array<{
      time: Date
      avgCorrelation: number
      count: number
      maxCorrelation: number
      minCorrelation: number
    }> = []

    // Create time buckets based on selected range
    let timeInterval: d3.TimeInterval
    let timeExtent: [Date, Date]

    switch (timeRange) {
      case '24h':
        timeInterval = d3.timeHour
        timeExtent = [d3.timeHour.offset(now, -24), now]
        break
      case '7d':
        timeInterval = d3.timeHour.every(6)!
        timeExtent = [d3.timeDay.offset(now, -7), now]
        break
      case '30d':
        timeInterval = d3.timeDay
        timeExtent = [d3.timeDay.offset(now, -30), now]
        break
    }

    // Generate time buckets
    const timeBuckets = timeInterval.range(timeExtent[0], timeExtent[1])

    timeBuckets.forEach((bucketTime) => {
      const bucketEnd = timeInterval.offset(bucketTime, 1)
      const bucketCorrelations = filteredData.filter((d) => {
        const corrTime = new Date(d.timestamp)
        return corrTime >= bucketTime && corrTime < bucketEnd
      })

      if (bucketCorrelations.length > 0) {
        const correlationValues = bucketCorrelations.map((d) => d.correlationCoefficient)
        timeData.push({
          time: bucketTime,
          avgCorrelation: d3.mean(correlationValues) || 0,
          count: bucketCorrelations.length,
          maxCorrelation: d3.max(correlationValues) || 0,
          minCorrelation: d3.min(correlationValues) || 0,
        })
      }
    })

    if (timeData.length === 0) {
      // Show "no data" message
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .style('font-size', '14px')
        .style('fill', '#666')
        .text('No correlation data available for selected time range')
      return
    }

    // Create scales
    const xScale = d3.scaleTime().domain(timeExtent).range([0, width])

    const yScale = d3
      .scaleLinear()
      .domain(d3.extent(timeData, (d) => d.avgCorrelation) as [number, number])
      .range([height, 0])
      .nice()

    // Create line generator
    const line = d3
      .line<(typeof timeData)[0]>()
      .x((d) => xScale(d.time))
      .y((d) => yScale(d.avgCorrelation))
      .curve(d3.curveMonotoneX)

    // Create area generator for confidence band
    const area = d3
      .area<(typeof timeData)[0]>()
      .x((d) => xScale(d.time))
      .y0((d) => yScale(d.minCorrelation))
      .y1((d) => yScale(d.maxCorrelation))
      .curve(d3.curveMonotoneX)

    // Add confidence band
    g.append('path')
      .datum(timeData)
      .attr('class', 'confidence-band')
      .attr('d', area)
      .style('fill', '#3498db')
      .style('opacity', 0.2)

    // Add zero line
    g.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', yScale(0))
      .attr('y2', yScale(0))
      .attr('stroke', '#666')
      .attr('stroke-dasharray', '3,3')
      .attr('opacity', 0.5)

    // Add main correlation line
    g.append('path')
      .datum(timeData)
      .attr('class', 'correlation-line')
      .attr('d', line)
      .style('fill', 'none')
      .style('stroke', '#3498db')
      .style('stroke-width', 2)

    // Add data points
    g.selectAll('.timeline-point')
      .data(timeData)
      .enter()
      .append('circle')
      .attr('class', 'timeline-point')
      .attr('cx', (d) => xScale(d.time))
      .attr('cy', (d) => yScale(d.avgCorrelation))
      .attr('r', (d) => Math.sqrt(d.count) + 2)
      .attr('fill', '#3498db')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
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
          <strong>${d3.timeFormat('%Y-%m-%d %H:%M')(d.time)}</strong><br/>
          Avg Correlation: ${(d.avgCorrelation * 100).toFixed(1)}%<br/>
          Range: ${(d.minCorrelation * 100).toFixed(1)}% - ${(d.maxCorrelation * 100).toFixed(1)}%<br/>
          Data Points: ${d.count}
        `
          )
          .style('left', event.pageX + 10 + 'px')
          .style('top', event.pageY - 10 + 'px')

        d3.select(this).attr('r', Math.sqrt(d.count) + 4)
      })
      .on('mouseout', function (_event, d) {
        d3.selectAll('.tooltip').remove()
        d3.select(this).attr('r', Math.sqrt(d.count) + 2)
      })

    // Add X axis
    const xAxis = d3.axisBottom(xScale)

    if (timeRange === '24h') {
      xAxis.tickFormat((domainValue) => d3.timeFormat('%H:%M')(domainValue as Date))
    } else if (timeRange === '7d') {
      xAxis.tickFormat((domainValue) => d3.timeFormat('%m/%d %H:%M')(domainValue as Date))
    } else {
      xAxis.tickFormat((domainValue) => d3.timeFormat('%m/%d')(domainValue as Date))
    }

    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis)
      .selectAll('text')
      .style('text-anchor', 'end')
      .attr('dx', '-.8em')
      .attr('dy', '.15em')
      .attr('transform', 'rotate(-45)')

    // Add Y axis
    g.append('g').call(
      d3.axisLeft(yScale).tickFormat((d) => `${((d as number) * 100).toFixed(0)}%`)
    )

    // Add axis labels
    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('y', 0 - margin.left)
      .attr('x', 0 - height / 2)
      .attr('dy', '1em')
      .style('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Average Correlation')

    g.append('text')
      .attr('transform', `translate(${width / 2}, ${height + margin.bottom - 10})`)
      .style('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Time')
  }, [correlations, selectedCity, timeRange])

  return (
    <ChartContainer
      title={`Correlation Timeline ${selectedCity ? `- ${selectedCity}` : '(All Cities)'}`}
      subtitle="Correlation strength over time with confidence bands"
    >
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTimeRange('24h')}
          className={`px-3 py-1 text-sm rounded ${
            timeRange === '24h'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          24 Hours
        </button>
        <button
          onClick={() => setTimeRange('7d')}
          className={`px-3 py-1 text-sm rounded ${
            timeRange === '7d'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          7 Days
        </button>
        <button
          onClick={() => setTimeRange('30d')}
          className={`px-3 py-1 text-sm rounded ${
            timeRange === '30d'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          30 Days
        </button>
      </div>
      <svg ref={svgRef} className="w-full h-full" />
    </ChartContainer>
  )
}
