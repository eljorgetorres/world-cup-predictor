import { LINEUPS } from '../data/lineups.js';
import { PLAYER_WIKI } from '../data/playerWiki.js';

const teamPhotoRequests = new Map();

async function fetchPhotoBatch(entries) {
  if (!entries.length) return {};

  const wikiToName = Object.fromEntries(entries.map(({ playerName, wikiTitle }) => [wikiTitle, playerName]));
  const titles = entries.map(({ wikiTitle }) => wikiTitle).join('|');

  try {
    const response = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=pageimages&format=json&pithumbsize=100&origin=*&redirects=1`
    );
    if (!response.ok) return {};

    const { query } = await response.json();
    if (!query?.pages) return {};

    const resolvedMap = { ...wikiToName };
    for (const { from, to } of [...(query.normalized ?? []), ...(query.redirects ?? [])]) {
      if (resolvedMap[from]) resolvedMap[to] = resolvedMap[from];
    }

    const photos = {};
    for (const page of Object.values(query.pages)) {
      if (page.thumbnail?.source && resolvedMap[page.title]) {
        photos[resolvedMap[page.title]] = page.thumbnail.source;
      }
    }
    return photos;
  } catch {
    return {};
  }
}

async function loadTeamPhotos(teamId) {
  const starting = LINEUPS[teamId]?.starting ?? [];
  const entries = starting.map(({ name }) => ({
    playerName: name,
    wikiTitle: PLAYER_WIKI[name] ?? name,
  }));
  const photos = await fetchPhotoBatch(entries);
  const fallbackEntries = entries
    .filter(({ playerName }) => !photos[playerName])
    .map(({ playerName }) => ({ playerName, wikiTitle: `${playerName} (footballer)` }));

  return { ...photos, ...await fetchPhotoBatch(fallbackEntries) };
}

export function fetchTeamPhotos(teamId) {
  if (!teamPhotoRequests.has(teamId)) {
    teamPhotoRequests.set(teamId, loadTeamPhotos(teamId));
  }
  return teamPhotoRequests.get(teamId);
}
