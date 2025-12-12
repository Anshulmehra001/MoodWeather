import { beforeAll, afterAll, vi } from 'vitest'
import '@testing-library/jest-dom'

// Mock WebSocket for tests
const mockWebSocket = {
  send: vi.fn(),
  close: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  readyState: WebSocket.OPEN,
}

// Mock socket.io-client
vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
    connected: true,
  })),
}))

// Mock Chart.js
vi.mock('chart.js', () => ({
  Chart: {
    register: vi.fn(),
  },
  CategoryScale: vi.fn(),
  LinearScale: vi.fn(),
  PointElement: vi.fn(),
  LineElement: vi.fn(),
  Title: vi.fn(),
  Tooltip: vi.fn(),
  Legend: vi.fn(),
  BarElement: vi.fn(),
  TimeScale: vi.fn(),
  Filler: vi.fn(),
  ArcElement: vi.fn(),
}))

// Mock react-chartjs-2
vi.mock('react-chartjs-2', () => ({
  Line: vi.fn(() => 'LineChart'),
  Bar: vi.fn(() => 'BarChart'),
  Scatter: vi.fn(() => 'ScatterChart'),
}))

// Mock D3
vi.mock('d3', () => ({
  select: vi.fn(() => ({
    selectAll: vi.fn(() => ({
      data: vi.fn(() => ({
        enter: vi.fn(() => ({
          append: vi.fn(() => ({
            attr: vi.fn(() => ({
              style: vi.fn(),
              text: vi.fn(),
            })),
            style: vi.fn(),
            text: vi.fn(),
          })),
        })),
        exit: vi.fn(() => ({
          remove: vi.fn(),
        })),
        attr: vi.fn(),
        style: vi.fn(),
        text: vi.fn(),
      })),
    })),
    append: vi.fn(() => ({
      attr: vi.fn(),
      style: vi.fn(),
    })),
    attr: vi.fn(),
    style: vi.fn(),
  })),
  scaleLinear: vi.fn(() => ({
    domain: vi.fn(() => ({
      range: vi.fn(),
    })),
    range: vi.fn(),
  })),
  scaleOrdinal: vi.fn(() => ({
    domain: vi.fn(() => ({
      range: vi.fn(),
    })),
    range: vi.fn(),
  })),
  axisBottom: vi.fn(),
  axisLeft: vi.fn(),
}))

// Mock Leaflet
vi.mock('leaflet', () => ({
  map: vi.fn(() => ({
    setView: vi.fn(),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  })),
  tileLayer: vi.fn(() => ({
    addTo: vi.fn(),
  })),
  marker: vi.fn(() => ({
    addTo: vi.fn(),
    bindPopup: vi.fn(),
  })),
  icon: vi.fn(),
  Icon: {
    Default: {
      prototype: {},
      mergeOptions: vi.fn(),
    },
  },
}))

// Mock react-leaflet
vi.mock('react-leaflet', () => ({
  MapContainer: vi.fn(() => 'MapContainer'),
  TileLayer: vi.fn(() => 'TileLayer'),
  Marker: vi.fn(() => 'Marker'),
  Popup: vi.fn(() => 'Popup'),
}))

beforeAll(() => {
  // Setup global mocks
  global.WebSocket = mockWebSocket as any

  // Mock ResizeObserver
  global.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }))

  // Mock IntersectionObserver
  global.IntersectionObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }))
})

afterAll(() => {
  vi.clearAllMocks()
})
