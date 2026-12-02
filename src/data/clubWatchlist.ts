import type { ClubBttsProfile } from '../types';

/**
 * 2026/27 Club-Level BTTS Specialist Watchlist (Home & Away Venue Splits).
 * Used strictly as a Radar Priority Badge & Hard-Exclusion Confirmation—never as an
 * artificial xG multiplier—to prevent small-sample streak overfitting.
 */
export const CLUB_BTTS_WATCHLIST_2026: ClubBttsProfile[] = [
  {
    club: 'FC Groningen',
    league: 'Netherlands Eredivisie',
    overallBttsPct: 92,
    recordLabel: '12/13 matches',
    homeBttsPct: 83,
    awayBttsPct: 100,
    perfectAwayBtts: true,
    note: '92% overall BTTS with 100% Away BTTS split.',
  },
  {
    club: 'FC Utrecht',
    league: 'Netherlands Eredivisie',
    overallBttsPct: 92,
    recordLabel: '12/13 matches',
    homeBttsPct: 100,
    awayBttsPct: 83,
    perfectHomeBtts: true,
    note: '92% overall BTTS with 100% Home BTTS split.',
  },
  {
    club: 'PSV Eindhoven',
    league: 'Netherlands Eredivisie',
    overallBttsPct: 85,
    recordLabel: '11/13 matches',
    homeBttsPct: 71,
    awayBttsPct: 100,
    perfectAwayBtts: true,
    zeroFts: true,
    note: '85% BTTS, 100% Away BTTS, 0% Failed to Score.',
  },
  {
    club: 'Sparta Rotterdam',
    league: 'Netherlands Eredivisie',
    overallBttsPct: 85,
    recordLabel: '11/13 matches',
    homeBttsPct: 71,
    awayBttsPct: 100,
    perfectAwayBtts: true,
    note: '85% overall BTTS with 100% Away BTTS split.',
  },
  {
    club: 'NEC Nijmegen',
    league: 'Netherlands Eredivisie',
    overallBttsPct: 85,
    recordLabel: '11/13 matches',
    homeBttsPct: 100,
    awayBttsPct: 71,
    perfectHomeBtts: true,
    note: '85% overall BTTS with 100% Home BTTS split.',
  },
  {
    club: 'ADO Den Haag',
    league: 'Netherlands Eerste Divisie',
    overallBttsPct: 84,
    recordLabel: '100% Home split',
    homeBttsPct: 100,
    awayBttsPct: 68,
    perfectHomeBtts: true,
    note: '100% Home BTTS specialist in Dutch football.',
  },
  {
    club: 'FC Augsburg',
    league: 'Germany Bundesliga',
    overallBttsPct: 86,
    recordLabel: '9/11 matches (82–90%)',
    homeBttsPct: 83,
    awayBttsPct: 90,
    note: '83% Home / 80–100% Away BTTS split in Bundesliga.',
  },
  {
    club: 'FC Zürich',
    league: 'Switzerland Super League',
    overallBttsPct: 87,
    recordLabel: '13/15 matches',
    homeBttsPct: 100,
    awayBttsPct: 75,
    perfectHomeBtts: true,
    note: '86–87% BTTS overall with 100% Home BTTS.',
  },
  {
    club: 'FC Thun',
    league: 'Switzerland Super League',
    overallBttsPct: 76,
    recordLabel: '11/15 matches',
    homeBttsPct: 57,
    awayBttsPct: 100,
    perfectAwayBtts: true,
    note: '100% Away BTTS with active 7-match BTTS streak.',
  },
  {
    club: 'FC Vaduz',
    league: 'Switzerland Challenge League',
    overallBttsPct: 87,
    recordLabel: '13/15 matches',
    homeBttsPct: 75,
    awayBttsPct: 100,
    perfectAwayBtts: true,
    note: '86–87% BTTS overall with 100% Away BTTS.',
  },
  {
    club: 'Melbourne City',
    league: 'Australia A-League',
    overallBttsPct: 100,
    recordLabel: '100% season BTTS',
    homeBttsPct: 100,
    awayBttsPct: 100,
    perfectHomeBtts: true,
    perfectAwayBtts: true,
    note: '100% BTTS — watch for small-sample mean reversion.',
  },
  {
    club: 'Melbourne Victory',
    league: 'Australia A-League',
    overallBttsPct: 100,
    recordLabel: '100% season BTTS',
    homeBttsPct: 100,
    awayBttsPct: 100,
    perfectHomeBtts: true,
    perfectAwayBtts: true,
    note: '100% BTTS — watch for small-sample mean reversion.',
  },
];

function normalizeClubName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findClubWatchlistProfile(clubName: string): ClubBttsProfile | null {
  const target = normalizeClubName(clubName);
  if (!target) return null;
  for (const profile of CLUB_BTTS_WATCHLIST_2026) {
    const candidate = normalizeClubName(profile.club);
    if (candidate === target || target.includes(candidate) || candidate.includes(target)) {
      return profile;
    }
  }
  return null;
}
