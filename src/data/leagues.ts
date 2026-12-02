import type { BlacklistedLeague, BookmakerName, BookmakerOdds, LeagueIntelligence } from '../types';

/**
 * Active leagues hosting the 12 Exclusive Core BTTS Teams.
 */
export const INITIAL_LEAGUE_INTELLIGENCE_2026: Record<string, LeagueIntelligence> = {
  'Netherlands Eredivisie': {
    rank: 1,
    country: 'Netherlands',
    tier: 'Core League',
    bttsPct: 71.0,
    baseMult: 1.16,
    prime1GG: true,
    prime2GG: true,
    awayGoalsPerGame: 1.54,
    profile:
      '71% League BTTS — Hosts 5 Core Clubs: FC Groningen (92%), FC Utrecht (92%), PSV Eindhoven (85%), Sparta Rotterdam (85%), NEC Nijmegen (85%).',
  },
  'Switzerland Super League': {
    rank: 2,
    country: 'Switzerland',
    tier: 'Core League',
    bttsPct: 67.5,
    baseMult: 1.15,
    prime1GG: true,
    prime2GG: true,
    awayGoalsPerGame: 1.44,
    profile:
      '67%–68% League BTTS — Hosts FC Zürich (86–87% / 100% Home BTTS) and FC Thun (73–79% / 100% Away BTTS, 7-match streak).',
  },
  'Australia A-League': {
    rank: 3,
    country: 'Australia',
    tier: 'Core League',
    bttsPct: 65.0,
    baseMult: 1.14,
    prime1GG: true,
    prime2GG: true,
    awayGoalsPerGame: 1.45,
    profile:
      'Hosts Melbourne City (100% BTTS) and Melbourne Victory (100% BTTS); high-tempo open transitions.',
  },
  'Germany Bundesliga': {
    rank: 4,
    country: 'Germany',
    tier: 'Core League',
    bttsPct: 60.0,
    baseMult: 1.13,
    prime1GG: true,
    prime2GG: true,
    awayGoalsPerGame: 1.46,
    profile:
      'Hosts FC Augsburg (82%–90% BTTS; 9/11 matches; 83% Home / 80%–100% Away BTTS).',
  },
  'Netherlands Eerste Divisie': {
    rank: 5,
    country: 'Netherlands',
    tier: 'Core Venue Division',
    bttsPct: 65.0,
    baseMult: 1.13,
    prime1GG: true,
    prime2GG: false,
    awayGoalsPerGame: 1.4,
    profile: 'Hosts ADO Den Haag (100% Home BTTS specialist).',
  },
  'Switzerland Challenge League': {
    rank: 6,
    country: 'Switzerland',
    tier: 'Core Venue Division',
    bttsPct: 64.0,
    baseMult: 1.13,
    prime1GG: false,
    prime2GG: true,
    awayGoalsPerGame: 1.38,
    profile: 'Hosts FC Vaduz (86%–87% BTTS; 13/15 matches; 100% Away BTTS).',
  },
};

export const BLACKLISTED_LEAGUES: BlacklistedLeague[] = [
  {
    name: 'Algeria Ligue 1',
    under25Stat: '77.5% Under 2.5 Goals',
    reason: 'Auto-blocked low-scoring defensive division (no Core BTTS Clubs).',
  },
  {
    name: 'Iran Pro League & Azadegan League',
    under25Stat: '66%–69% Under 2.5 Goals',
    reason: 'Auto-blocked tactical conservatism (no Core BTTS Clubs).',
  },
  {
    name: 'Morocco Botola Pro & Egypt Premier League',
    under25Stat: '63%–66% Under 2.5 Goals',
    reason: 'Auto-blocked high clean-sheet division (no Core BTTS Clubs).',
  },
  {
    name: 'Argentina Primera División & Primera Nacional',
    under25Stat: '62%–67% Under 2.5 Goals',
    reason: 'Auto-blocked low-scoring physical division (no Core BTTS Clubs).',
  },
];

export const NEUTRAL_LEAGUES: string[] = [];

export const BOOKMAKER_ODDS_OFFSET: Record<BookmakerName, BookmakerOdds> = {
  'Betwinner Ghana': { fav: 0.0, dog05: 0.0, btts: 0.0, favbtts: 0.0 },
  SportyBet: { fav: -0.02, dog05: -0.03, btts: -0.02, favbtts: -0.05 },
  '1xBet': { fav: 0.01, dog05: 0.02, btts: 0.01, favbtts: 0.04 },
};
