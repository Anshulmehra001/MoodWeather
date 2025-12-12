import React, { createContext, useContext, useReducer, ReactNode } from 'react'

// Types
interface WeatherData {
  cityId: string
  cityName: string
  temperature: number
  humidity: number
  condition: string
  timestamp: Date
}

interface MusicData {
  region: string
  moodScore: number
  topGenres: string[]
  listeningVolume: number
  timestamp: Date
}

interface CorrelationData {
  cityId: string
  correlationStrength: number
  significance: number
  weatherCondition: string
  musicMoodScore: number
  timestamp: Date
}

interface AppState {
  weather: {
    data: WeatherData[]
    loading: boolean
    error: string | null
  }
  music: {
    data: MusicData[]
    loading: boolean
    error: string | null
  }
  correlations: {
    data: CorrelationData[]
    loading: boolean
    error: string | null
  }
  ui: {
    activeTab: string
    isMobileMenuOpen: boolean
    selectedCity: string | null
  }
}

// Actions
type AppAction =
  | { type: 'SET_WEATHER_LOADING'; payload: boolean }
  | { type: 'SET_WEATHER_DATA'; payload: WeatherData[] }
  | { type: 'SET_WEATHER_ERROR'; payload: string | null }
  | { type: 'SET_MUSIC_LOADING'; payload: boolean }
  | { type: 'SET_MUSIC_DATA'; payload: MusicData[] }
  | { type: 'SET_MUSIC_ERROR'; payload: string | null }
  | { type: 'SET_CORRELATIONS_LOADING'; payload: boolean }
  | { type: 'SET_CORRELATIONS_DATA'; payload: CorrelationData[] }
  | { type: 'SET_CORRELATIONS_ERROR'; payload: string | null }
  | { type: 'SET_ACTIVE_TAB'; payload: string }
  | { type: 'SET_MOBILE_MENU_OPEN'; payload: boolean }
  | { type: 'SET_SELECTED_CITY'; payload: string | null }

// Initial state
const initialState: AppState = {
  weather: {
    data: [],
    loading: false,
    error: null,
  },
  music: {
    data: [],
    loading: false,
    error: null,
  },
  correlations: {
    data: [],
    loading: false,
    error: null,
  },
  ui: {
    activeTab: 'dashboard',
    isMobileMenuOpen: false,
    selectedCity: null,
  },
}

// Reducer
const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_WEATHER_LOADING':
      return {
        ...state,
        weather: { ...state.weather, loading: action.payload },
      }
    case 'SET_WEATHER_DATA':
      return {
        ...state,
        weather: { ...state.weather, data: action.payload, loading: false, error: null },
      }
    case 'SET_WEATHER_ERROR':
      return {
        ...state,
        weather: { ...state.weather, error: action.payload, loading: false },
      }
    case 'SET_MUSIC_LOADING':
      return {
        ...state,
        music: { ...state.music, loading: action.payload },
      }
    case 'SET_MUSIC_DATA':
      return {
        ...state,
        music: { ...state.music, data: action.payload, loading: false, error: null },
      }
    case 'SET_MUSIC_ERROR':
      return {
        ...state,
        music: { ...state.music, error: action.payload, loading: false },
      }
    case 'SET_CORRELATIONS_LOADING':
      return {
        ...state,
        correlations: { ...state.correlations, loading: action.payload },
      }
    case 'SET_CORRELATIONS_DATA':
      return {
        ...state,
        correlations: { ...state.correlations, data: action.payload, loading: false, error: null },
      }
    case 'SET_CORRELATIONS_ERROR':
      return {
        ...state,
        correlations: { ...state.correlations, error: action.payload, loading: false },
      }
    case 'SET_ACTIVE_TAB':
      return {
        ...state,
        ui: { ...state.ui, activeTab: action.payload },
      }
    case 'SET_MOBILE_MENU_OPEN':
      return {
        ...state,
        ui: { ...state.ui, isMobileMenuOpen: action.payload },
      }
    case 'SET_SELECTED_CITY':
      return {
        ...state,
        ui: { ...state.ui, selectedCity: action.payload },
      }
    default:
      return state
  }
}

// Context
const AppContext = createContext<{
  state: AppState
  dispatch: React.Dispatch<AppAction>
} | null>(null)

// Provider
interface AppProviderProps {
  children: ReactNode
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState)

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>
}

// Hook
export const useAppContext = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider')
  }
  return context
}
