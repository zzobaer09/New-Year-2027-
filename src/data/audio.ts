export interface MusicTrack {
  id: string;
  title: string;
  url: string;
}

/**
 * Single looping background soundtrack for Midnight Sky 2027.
 */
export const BGM_TRACK: MusicTrack = {
  id: 'constellations',
  title: 'Constellations',
  url: '/assets/aistudio/Constellations_4c11b5e6.mp3',
};

export const BGM_TRACK_URL = BGM_TRACK.url;

export const FIREWORKS_SFX_URL = '';
