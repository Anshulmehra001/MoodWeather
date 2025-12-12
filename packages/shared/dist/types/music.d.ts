export interface Track {
    trackId: string;
    name: string;
    artist: string;
    genre: string;
    audioFeatures: {
        valence: number;
        energy: number;
        danceability: number;
        acousticness: number;
        tempo: number;
    };
    popularity: number;
}
export interface MusicRecord {
    id: string;
    region: string;
    tracks: Track[];
    aggregatedMood: {
        happiness: number;
        energy: number;
        calmness: number;
    };
    timestamp: Date;
}
export interface MusicData {
    region: string;
    topTracks: Track[];
    genreDistribution: GenreStats[];
    averageMoodScore: number;
    listeningVolume: number;
    timestamp: Date;
}
export interface GenreStats {
    genre: string;
    count: number;
    percentage: number;
}
//# sourceMappingURL=music.d.ts.map