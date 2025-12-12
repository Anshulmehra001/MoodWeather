import { Server, Socket } from 'socket.io'
import { getWeatherManager } from '../services/weather-manager.js'
import { MusicManager } from '../services/music-manager.js'
import { CorrelationAnalysisEngine } from '../services/correlation-engine.js'
import { RealTimeUpdateService } from '../services/real-time-updates.js'
import { logger } from '../utils/logger.js'
import { weatherRecordsToData, musicDataMapToArray } from '../utils/data-adapters.js'

interface ClientSubscription {
  weather: boolean
  music: boolean
  correlations: boolean
  cities: string[]
  regions: string[]
}

const clientSubscriptions = new Map<string, ClientSubscription>()
const correlationEngine = new CorrelationAnalysisEngine()
let realTimeService: RealTimeUpdateService

export function setupWebSocketHandlers(io: Server) {
  // Initialize real-time update service
  realTimeService = new RealTimeUpdateService(io)
  realTimeService.setupWebSocketConnections()
  io.on('connection', (socket: Socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`)

    // Initialize client subscription
    clientSubscriptions.set(socket.id, {
      weather: false,
      music: false,
      correlations: false,
      cities: [],
      regions: [],
    })

    // Handle subscription to weather updates
    socket.on('subscribe:weather', (data: { cities?: string[] }) => {
      const subscription = clientSubscriptions.get(socket.id)
      if (subscription) {
        subscription.weather = true
        subscription.cities = data.cities || []
        clientSubscriptions.set(socket.id, subscription)

        logger.info(
          `Client ${socket.id} subscribed to weather updates for cities: ${data.cities?.join(', ') || 'all'}`
        )

        socket.emit('subscription:confirmed', {
          type: 'weather',
          cities: data.cities || 'all',
        })
      }
    })

    // Handle subscription to music updates
    socket.on('subscribe:music', (data: { regions?: string[] }) => {
      const subscription = clientSubscriptions.get(socket.id)
      if (subscription) {
        subscription.music = true
        subscription.regions = data.regions || []
        clientSubscriptions.set(socket.id, subscription)

        logger.info(
          `Client ${socket.id} subscribed to music updates for regions: ${data.regions?.join(', ') || 'all'}`
        )

        socket.emit('subscription:confirmed', {
          type: 'music',
          regions: data.regions || 'all',
        })
      }
    })

    // Handle subscription to correlation updates
    socket.on('subscribe:correlations', () => {
      const subscription = clientSubscriptions.get(socket.id)
      if (subscription) {
        subscription.correlations = true
        clientSubscriptions.set(socket.id, subscription)

        logger.info(`Client ${socket.id} subscribed to correlation updates`)

        socket.emit('subscription:confirmed', {
          type: 'correlations',
        })
      }
    })

    // Handle unsubscription
    socket.on('unsubscribe', (data: { type: 'weather' | 'music' | 'correlations' }) => {
      const subscription = clientSubscriptions.get(socket.id)
      if (subscription) {
        switch (data.type) {
          case 'weather':
            subscription.weather = false
            subscription.cities = []
            break
          case 'music':
            subscription.music = false
            subscription.regions = []
            break
          case 'correlations':
            subscription.correlations = false
            break
        }
        clientSubscriptions.set(socket.id, subscription)

        logger.info(`Client ${socket.id} unsubscribed from ${data.type} updates`)

        socket.emit('unsubscription:confirmed', {
          type: data.type,
        })
      }
    })

    // Handle request for current data
    socket.on(
      'request:current-data',
      async (data: { type: 'weather' | 'music' | 'correlations' }) => {
        try {
          switch (data.type) {
            case 'weather':
              const weatherManager = getWeatherManager()
              const weatherData = await weatherManager.getCurrentWeatherData()
              socket.emit('data:weather', {
                data: weatherData,
                timestamp: new Date().toISOString(),
              })
              break

            case 'music':
              const musicManager = MusicManager.getInstance()
              const musicData = await musicManager.getAllRegionsMusicData()
              socket.emit('data:music', {
                data: musicData,
                timestamp: new Date().toISOString(),
              })
              break

            case 'correlations':
              const weatherRecordsForCorr = await getWeatherManager().getCurrentWeatherData()
              const musicDataMapForCorr = await MusicManager.getInstance().getAllRegionsMusicData()
              const weatherForCorr = weatherRecordsToData(weatherRecordsForCorr)
              const musicForCorr = musicDataMapToArray(musicDataMapForCorr)
              const correlations = await correlationEngine.analyzeWeatherMusicCorrelation(
                weatherForCorr,
                musicForCorr
              )
              socket.emit('data:correlations', {
                data: correlations,
                timestamp: new Date().toISOString(),
              })
              break
          }
        } catch (error) {
          logger.error(`Error handling current data request for ${data.type}:`, error)
          socket.emit('error', {
            message: `Failed to fetch current ${data.type} data`,
            type: data.type,
            timestamp: new Date().toISOString(),
          })
        }
      }
    )

    // Handle ping for connection health
    socket.on('ping', () => {
      socket.emit('pong', {
        timestamp: new Date().toISOString(),
      })
    })

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`WebSocket client disconnected: ${socket.id}, reason: ${reason}`)
      clientSubscriptions.delete(socket.id)
    })

    // Handle connection errors
    socket.on('error', (error) => {
      logger.error(`WebSocket error for client ${socket.id}:`, error)
    })
  })
}

// Broadcast weather updates to subscribed clients
export function broadcastWeatherUpdate(io: Server, weatherData: any, cityId?: string) {
  for (const [socketId, subscription] of clientSubscriptions) {
    if (subscription.weather) {
      // Check if client is subscribed to this specific city or all cities
      if (subscription.cities.length === 0 || !cityId || subscription.cities.includes(cityId)) {
        io.to(socketId).emit('update:weather', {
          data: weatherData,
          cityId,
          timestamp: new Date().toISOString(),
        })
      }
    }
  }

  logger.debug(
    `Broadcasted weather update to subscribed clients${cityId ? ` for city: ${cityId}` : ''}`
  )
}

// Broadcast music updates to subscribed clients
export function broadcastMusicUpdate(io: Server, musicData: any, region?: string) {
  for (const [socketId, subscription] of clientSubscriptions) {
    if (subscription.music) {
      // Check if client is subscribed to this specific region or all regions
      if (subscription.regions.length === 0 || !region || subscription.regions.includes(region)) {
        io.to(socketId).emit('update:music', {
          data: musicData,
          region,
          timestamp: new Date().toISOString(),
        })
      }
    }
  }

  logger.debug(
    `Broadcasted music update to subscribed clients${region ? ` for region: ${region}` : ''}`
  )
}

// Broadcast correlation updates to subscribed clients
export function broadcastCorrelationUpdate(io: Server, correlationData: any) {
  for (const [socketId, subscription] of clientSubscriptions) {
    if (subscription.correlations) {
      io.to(socketId).emit('update:correlations', {
        data: correlationData,
        timestamp: new Date().toISOString(),
      })
    }
  }

  logger.debug('Broadcasted correlation update to subscribed clients')
}

// Get connection statistics
export function getConnectionStats() {
  const stats = {
    totalConnections: clientSubscriptions.size,
    weatherSubscriptions: 0,
    musicSubscriptions: 0,
    correlationSubscriptions: 0,
    citySubscriptions: new Map<string, number>(),
    regionSubscriptions: new Map<string, number>(),
  }

  for (const subscription of clientSubscriptions.values()) {
    if (subscription.weather) stats.weatherSubscriptions++
    if (subscription.music) stats.musicSubscriptions++
    if (subscription.correlations) stats.correlationSubscriptions++

    subscription.cities.forEach((city) => {
      stats.citySubscriptions.set(city, (stats.citySubscriptions.get(city) || 0) + 1)
    })

    subscription.regions.forEach((region) => {
      stats.regionSubscriptions.set(region, (stats.regionSubscriptions.get(region) || 0) + 1)
    })
  }

  return stats
}
