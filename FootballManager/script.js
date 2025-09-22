/* script.js - kompletna logika (ažurirano) */
/* Pravilo 0:3, realistične cene omladinaca, budžet povezan sa teams/superliga.js, inbox badge, sve funkcionalnosti ostaju. */

/* ---------- Konfiguracija ---------- */
const MAX_TEAM_SIZE = 24;
const ACADEMY_DEFAULT_SIZE = 12;
const MAX_PROMOTE_PER_SEASON = 5;
const ACADEMY_MAX_PER_POS = 6;
const ACADEMY_MAX_GK = 4;
const DEFAULT_MIN_TOTAL = 11;
const DEFAULT_MIN_GK = 2;
const DEFAULT_NEED_4 = true;
const FIXED_ROUNDS = 14;
const LIVE_SPEEDS = { '1s':1000, '05s':500 };

/* ---------- DOM refs ---------- */
const mainMenu = document.getElementById('main-menu');
const createManagerSection = document.getElementById('create-manager');
const leagueSelectSection = document.getElementById('league-select');
const teamSelectSection = document.getElementById('team-select');
const dashboardSection = document.getElementById('dashboard');
const settingsSection = document.getElementById('settings-section');

const managerForm = document.getElementById('manager-form');
const inputFirst = document.getElementById('first-name');
const inputLast = document.getElementById('last-name');
const inputImage = document.getElementById('manager-image');
const btnCreateBack = document.getElementById('btn-create-back');
const btnSuperliga = document.getElementById('btn-superliga');
const teamButtonsContainer = document.getElementById('team-buttons');
const btnTeamBack = document.getElementById('btn-team-back');

const managerPic = document.getElementById('manager-pic');
const welcomeText = document.getElementById('welcome-text');
const managerFullname = document.getElementById('manager-fullname');
const teamNameEl = document.getElementById('team-name');

const btnSave = document.getElementById('btn-save');
const btnDelete = document.getElementById('btn-delete');

const modalDelete = document.getElementById('modal-delete');
const modalYes = document.getElementById('modal-yes');
const modalNo = document.getElementById('modal-no');

const modalPlayer = document.getElementById('modal-player');
const modalPlayerContent = document.getElementById('modal-player-content');
const modalPlayerClose = document.getElementById('modal-player-close');

const modalOffer = document.getElementById('modal-offer');
const modalOfferContent = document.getElementById('modal-offer-content');
const modalOfferCancel = document.getElementById('modal-offer-cancel');

const modalLive = document.getElementById('modal-live');
const liveTeamsEl = document.getElementById('live-teams');
const liveTimerEl = document.getElementById('live-timer');
const liveStadiumEl = document.getElementById('live-stadium');
const liveEventsEl = document.getElementById('live-events');
const btnLiveSimulate = document.getElementById('btn-live-simulate');
const btnLiveClose = document.getElementById('btn-live-close');
const halfTacticControls = document.getElementById('half-tactic-controls');
const liveHalfTactic = document.getElementById('live-half-tactic');
const btnLiveContinue = document.getElementById('btn-live-continue');

const tabButtons = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');

const leagueTableBody = document.querySelector('#league-table tbody');
const playersGrid = document.getElementById('players-grid');
const avgStatsBox = document.getElementById('avg-stats');

const seasonDisplay = document.getElementById('seasonDisplay');
const roundDisplay = document.getElementById('roundDisplay');
const btnSimulateRound = document.getElementById('btn-simulate-round');
const btnSimulateSeason = document.getElementById('btn-simulate-season');
const btnResetTable = document.getElementById('btn-reset-table');
const btnPlayMatch = document.getElementById('btn-play-match');

const tacticTabSelect = document.getElementById('tactic-tab-select');
const btnSaveTactic = document.getElementById('btn-save-tactic');

const nextMatchContent = document.getElementById('next-match-content');
const matchLogContent = document.getElementById('match-log-content');

const transfersList = document.getElementById('transfers-list');
const inboxList = document.getElementById('inbox-list');
const inboxBadge = document.getElementById('inbox-badge');

const managerBudgetInput = document.getElementById('managerBudgetInput');
const btnUpdateBudget = document.getElementById('btn-update-budget');

const liveSpeed1 = document.getElementById('live-speed-1');
const liveSpeed05 = document.getElementById('live-speed-05');
const livePause = document.getElementById('live-pause');

const settingsSaveBtn = document.getElementById('settings-save');
const settingsBackBtn = document.getElementById('settings-back');
const settingsMinGk = document.getElementById('setting-min-gk');
const settingsMinTotal = document.getElementById('setting-min-total');
const settingsNeed4 = document.getElementById('setting-need-4');

const financeContent = document.getElementById('finance-content');
const transactionsList = document.getElementById('transactions-list');

const academyGrid = document.getElementById('academy-grid');
const academyInfo = document.getElementById('academy-info');

/* ---------- State ---------- */
let teamsData = null;
let currentManager = null;
let currentTeam = null;
let leagueTable = null;
let fixtures = null;
let inbox = [];
let allOffers = [];
let seasonNumber = 1;
let liveIntervalRef = null;
let LIVE_MINUTE_MS = LIVE_SPEEDS['1s'];
let liveData = null;
let livePaused = false;
let reservedFunds = 0; // reserved from currentTeam.budget
let settings = { minGK: DEFAULT_MIN_GK, minTotal: DEFAULT_MIN_TOTAL, need4: DEFAULT_NEED_4 };
let transactionHistory = [];

/* ---------- Utilities ---------- */
const uid = () => 'id_' + Math.random().toString(36).slice(2,9);
const escapeHtml = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function showModal(modalEl){ modalEl.classList.add('show'); modalEl.setAttribute('aria-hidden','false'); }
function hideModal(modalEl){ modalEl.classList.remove('show'); modalEl.setAttribute('aria-hidden','true'); }
function formatMoney(n) {
  if (n === undefined || n === null) return '-';
  if (Math.abs(n) >= 1000000) return (Math.round(n/100000)/10)+'M';
  if (Math.abs(n) >= 1000) return Math.round(n/1000)+'k';
  return n.toString();
}
function saveAllState(){
  try{
    if (teamsData) localStorage.setItem('fm_teams', JSON.stringify(teamsData));
    if (leagueTable) localStorage.setItem('fm_leagueTable', JSON.stringify(leagueTable));
    if (fixtures) localStorage.setItem('fm_fixtures', JSON.stringify(fixtures));
    if (currentManager) localStorage.setItem('fm_manager', JSON.stringify(currentManager));
    if (currentTeam) localStorage.setItem('fm_teamName', currentTeam.name);
    if (inbox) localStorage.setItem('fm_inbox', JSON.stringify(inbox));
    if (allOffers) localStorage.setItem('fm_allOffers', JSON.stringify(allOffers));
    localStorage.setItem('fm_seasonNumber', seasonNumber);
    localStorage.setItem('fm_reserved', reservedFunds);
    localStorage.setItem('fm_settings', JSON.stringify(settings));
    localStorage.setItem('fm_transactions', JSON.stringify(transactionHistory));
    if (liveData) localStorage.setItem('fm_liveSession', JSON.stringify(liveData));
    else localStorage.removeItem('fm_liveSession');
  }catch(e){ console.warn('saveAllState err', e); }
}
function loadAllState(){
  try{
    if (localStorage.getItem('fm_teams')) teamsData = JSON.parse(localStorage.getItem('fm_teams'));
    if (localStorage.getItem('fm_leagueTable')) leagueTable = JSON.parse(localStorage.getItem('fm_leagueTable'));
    if (localStorage.getItem('fm_fixtures')) fixtures = JSON.parse(localStorage.getItem('fm_fixtures'));
    if (localStorage.getItem('fm_manager')) currentManager = JSON.parse(localStorage.getItem('fm_manager'));
    if (localStorage.getItem('fm_teamName') && teamsData) {
      const tn = localStorage.getItem('fm_teamName');
      currentTeam = teamsData.find(t => t.name === tn) || null;
    }
    if (localStorage.getItem('fm_inbox')) inbox = JSON.parse(localStorage.getItem('fm_inbox')) || [];
    if (localStorage.getItem('fm_allOffers')) allOffers = JSON.parse(localStorage.getItem('fm_allOffers')) || [];
    if (localStorage.getItem('fm_seasonNumber')) seasonNumber = Number(localStorage.getItem('fm_seasonNumber')) || 1;
    if (localStorage.getItem('fm_reserved')) reservedFunds = Number(localStorage.getItem('fm_reserved')) || 0;
    if (localStorage.getItem('fm_settings')) settings = JSON.parse(localStorage.getItem('fm_settings'));
    if (localStorage.getItem('fm_transactions')) transactionHistory = JSON.parse(localStorage.getItem('fm_transactions')) || [];
    if (localStorage.getItem('fm_liveSession')) {
      const savedLive = JSON.parse(localStorage.getItem('fm_liveSession'));
      liveData = savedLive;
    }
  }catch(e){ console.warn('loadAllState err', e); }
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-new').addEventListener('click', () => showSection(createManagerSection));
  document.getElementById('btn-settings').addEventListener('click', () => {
    loadSettingsUI();
    showSection(settingsSection);
  });
  document.getElementById('btn-about').addEventListener('click', () => alert('O igri: demo manager.'));

  btnCreateBack.addEventListener('click', () => { createManagerSection.classList.add('hidden'); mainMenu.classList.remove('hidden'); });

  managerForm.addEventListener('submit', e => {
    e.preventDefault();
    const first = inputFirst.value.trim();
    const last = inputLast.value.trim();
    if (!first || !last) { alert('Unesi ime i prezime!'); return; }
    const file = inputImage.files && inputImage.files[0];
    if (file) {
      const fr = new FileReader();
      fr.onload = () => {
        currentManager = { firstName: first, lastName: last, image: fr.result, budget: 0 };
        localStorage.setItem('fm_tempManager', JSON.stringify(currentManager));
        showSection(leagueSelectSection);
      };
      fr.readAsDataURL(file);
    } else {
      currentManager = { firstName: first, lastName: last, image: 'images/default.png', budget: 0 };
      localStorage.setItem('fm_tempManager', JSON.stringify(currentManager));
      showSection(leagueSelectSection);
    }
  });

  btnSuperliga.addEventListener('click', () => {
    loadTeamsData();
    populateTeamsFromArray();
    showSection(teamSelectSection);
  });
  btnTeamBack.addEventListener('click', () => showSection(leagueSelectSection));

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      panels.forEach(p => p.classList.remove('active'));
      const panel = document.getElementById('panel-' + tab);
      if (panel) panel.classList.add('active');
      if (tab === 'finance') renderFinance();
      if (tab === 'tactics') loadTacticsUI();
      if (tab === 'inbox') { renderInbox('all'); markAllInboxRead(); updateInboxBadge(); }
      if (tab === 'academy') renderAcademy();
    });
  });

  btnSave.addEventListener('click', () => { if (!currentManager || !currentTeam) { alert('Nema podataka za čuvanje.'); return; } saveAllState(); alert('Sačuvano.'); });
  btnDelete.addEventListener('click', () => showModal(modalDelete));
  modalNo.addEventListener('click', () => hideModal(modalDelete));
  modalYes.addEventListener('click', doDeleteAccount);

  btnSimulateRound.addEventListener('click', simulateRound);
  btnSimulateSeason.addEventListener('click', simulateSeason);
  btnResetTable.addEventListener('click', resetLeagueTable);
  btnPlayMatch.addEventListener('click', playLiveForNextMatch);

  modalPlayerClose.addEventListener('click', () => hideModal(modalPlayer));
  modalOfferCancel.addEventListener('click', () => hideModal(modalOffer));

  liveSpeed1.addEventListener('click', () => setLiveSpeed('1s'));
  liveSpeed05.addEventListener('click', () => setLiveSpeed('05s'));
  livePause.addEventListener('click', () => toggleLivePause());

  btnUpdateBudget.addEventListener('click', () => {
    if (currentManager && currentTeam) {
      const val = Number(managerBudgetInput.value || currentManager.budget || currentTeam.budget || 0);
      currentTeam.budget = val;
      currentManager.budget = val;
      saveAllState();
      alert('Budžet tima ažuriran.');
      populateLeagueTable();
      renderFinance();
    } else alert('Izaberi tim prvo.');
  });

  btnLiveSimulate.addEventListener('click', () => { if (liveData && !liveData.applied) finishLiveImmediately(); });
  btnLiveClose.addEventListener('click', () => { clearLiveInterval(); if (liveData && !liveData.applied) {
    const fh = (liveData.events||[]).filter(e=>e.type==='goal' && e.team===liveData.match.home).length;
    const fa = (liveData.events||[]).filter(e=>e.type==='goal' && e.team===liveData.match.away).length;
    const saved = { match: liveData.match, finalHome: fh, finalAway: fa, events: liveData.events, applied: true };
    localStorage.setItem('fm_liveSession', JSON.stringify(saved));
    applySingleMatchResult(liveData.match, { homeGoals: fh, awayGoals: fa, events: liveData.events });
    if (currentTeam && (liveData.match.home === currentTeam.name || liveData.match.away === currentTeam.name)) {
      // store info but do not put automatic penalties to inbox; it's safe
      inbox.unshift({ id: uid(), type:'info', text: `Meč ${liveData.match.home} - ${liveData.match.away} automatski završen. Rezultat: ${fh}-${fa}`, timestamp: Date.now() });
    }
    populateLeagueTable();
    populatePlayersGrid(currentTeam ? currentTeam.players : []);
    refreshInboxUI();
    saveAllState();
  } hideModal(modalLive); });

  btnSaveTactic.addEventListener('click', () => {
    if (!currentTeam) { alert('Izaberi tim prvo.'); return; }
    currentTeam.tactics = tacticTabSelect.value;
    saveAllState();
    alert('Taktika sačuvana za tvoj tim.');
    populateLeagueTable();
  });

  btnLiveContinue.addEventListener('click', () => {
    if (!liveData) return;
    const choice = liveHalfTactic.value;
    if (currentTeam && currentTeam.name === liveData.home.name) currentTeam.tactics = choice;
    if (currentTeam && currentTeam.name === liveData.away.name) currentTeam.tactics = choice;
    halfTacticControls.style.display = 'none';
    livePaused = false;
    startLiveInterval();
    saveAllState();
  });

  settingsSaveBtn.addEventListener('click', () => {
    settings.minGK = Math.max(1, Number(settingsMinGk.value || DEFAULT_MIN_GK));
    settings.minTotal = Math.max(7, Number(settingsMinTotal.value || DEFAULT_MIN_TOTAL));
    settings.need4 = (settingsNeed4.value === 'true');
    saveAllState();
    alert('Podešavanja sačuvana.');
    showSection(mainMenu);
  });
  settingsBackBtn.addEventListener('click', () => showSection(mainMenu));

  document.querySelectorAll('.inbox-filter').forEach(btn => btn.addEventListener('click', (ev) => {
    const f = btn.dataset.filter;
    renderInbox(f);
  }));

  loadAllState();
  if (!teamsData) loadTeamsData();
  if (!leagueTable) initLeagueTableIfMissing();
  if (!fixtures) initFixturesIfMissing();

  if (currentManager && currentTeam) { syncManagerWithTeamBudget(); openDashboard(); mainMenu.classList.add('hidden'); } else { mainMenu.classList.remove('hidden'); }

  refreshInboxUI();
  updateInboxBadge();
});

/* ---------- Settings UI ---------- */
function loadSettingsUI() {
  settingsMinGk.value = settings.minGK || DEFAULT_MIN_GK;
  settingsMinTotal.value = settings.minTotal || DEFAULT_MIN_TOTAL;
  settingsNeed4.value = (settings.need4 ? 'true' : 'false');
}

/* ---------- Load teams (uses teams/superliga.js window.teams) ---------- */
function loadTeamsData() {
  const saved = localStorage.getItem('fm_teams');
  if (saved) {
    try { teamsData = JSON.parse(saved); return; } catch(e){ console.warn(e); }
  }
  if (typeof window.teams === 'undefined') {
    alert('teams array nije učitan! Proveri teams/superliga.js');
    teamsData = [];
    return;
  }
  const raw = window.teams || [];
  teamsData = raw.map(team => {
    const players = (team.players||[]).map(p => ({
      id: uid(),
      name: p.name,
      position: p.position,
      rating: Number(p.rating) || 60,
      potential: p.potential || Math.min(95, Number(p.rating || 60) + 6 + Math.floor(Math.random()*6)),
      age: p.age || 20,
      image: p.image || 'images/default.png',
      games_played: 0,
      goals: 0,
      yellows: 0,
      reds: 0,
      suspendedRounds: 0,
      retirement_age: 35 + Math.floor(Math.random()*6),
      is_retiring: false,
      potentialRevealed: true
    }));
    const teamObj = {
      id: uid(),
      name: team.name,
      stadium: team.stadium || '',
      logo: team.logo || 'images/default.png',
      budget: team.budget || (1500000 + Math.round(Math.random()*5000000)),
      team_potential: team.team_potential || Math.round((players.reduce((s,p)=>s+p.rating,0)/Math.max(1,players.length)) + (Math.random()*10 - 3)),
      transfer_policy: (team.team_potential && team.team_potential>82) ? 'star' : (team.team_potential && team.team_potential>75) ? 'balanced' : 'develop',
      prestige: Math.round(players.reduce((s,p)=>s+p.rating,0)/Math.max(1,players.length)),
      tactics: team.tactics || 'balanced',
      players,
      promotionsThisSeason: 0,
      maxPlayers: team.maxPlayers || MAX_TEAM_SIZE,
      academy: [],
      offersSentThisSeason: []
    };
    teamObj.academy = team.academy && Array.isArray(team.academy) && team.academy.length ? team.academy.map(y=>({
      id: uid(), name: y.name, position: y.position, rating: y.rating||50, potential: y.potential||(y.rating?y.rating+8:65), age: y.age||15, image:y.image||'images/default.png', potentialRevealed:false
    })) : generateYouthForTeam(teamObj, ACADEMY_DEFAULT_SIZE);
    return teamObj;
  });
  saveAllState();
}

/* generate youth (puno ime prezime) */
function generateYouthForTeam(team, count) {
  const positions = ['Golman','Odbrana','Sredina','Napad'];
  const out = [];
  const posCount = { Golman:0, Odbrana:0, Sredina:0, Napad:0 };
  const firstNames = ['Aleksa','Milo','Stefan','Petar','Luka','Marko','Nikola','Đorđe','Filip','Ivan','Bogdan','Nemanja','Vuk','Todor','Andrej','Jovan','Miloš','Darko','Dragan','Milan','Uroš','Radovan'];
  const surnames = ['Janković','Petrović','Marković','Nikolić','Stojanović','Kovačević','Ilić','Milić','Đurić','Popović','Ristić','Lukić','Milutinović','Matić','Božić','Jovanović','Savić','Vuković','Vasiljević','Tomić'];
  let tries = 0;
  while (out.length < count && tries < count*12) {
    tries++;
    const pos = positions[Math.floor(Math.random()*positions.length)];
    if (pos === 'Golman' && posCount.Golman >= ACADEMY_MAX_GK) continue;
    if (pos !== 'Golman' && posCount[pos] >= ACADEMY_MAX_PER_POS) continue;
    const age = 15 + Math.floor(Math.random()*5); // 15-19
    // baseline: rating 35-58, potential 45-75, rare high talents
    let rating = 35 + Math.floor(Math.random()*24);
    let potential = rating + 6 + Math.floor(Math.random()*14);
    if (Math.random() < 0.06) {
      rating = 50 + Math.floor(Math.random()*20);
      potential = rating + 12 + Math.floor(Math.random()*18);
    }
    potential = Math.min(98, potential);
    const name = `${firstNames[Math.floor(Math.random()*firstNames.length)]} ${surnames[Math.floor(Math.random()*surnames.length)]}`;
    out.push({ id: uid(), name, position: pos, rating, potential, age, image:'images/default.png', potentialRevealed:false });
    posCount[pos] = (posCount[pos]||0) + 1;
  }
  return out;
}

/* ---------- Populate team selection (fix selection bug) ---------- */
function populateTeamsFromArray() {
  teamButtonsContainer.innerHTML = '';
  if (!Array.isArray(teamsData) || teamsData.length === 0) {
    teamButtonsContainer.textContent = 'Nema timova (teamsData nije učitan).';
    return;
  }
  teamsData.forEach(team => {
    const b = document.createElement('button');
    b.className = 'secondary';
    const img = document.createElement('img');
    img.src = team.logo || 'images/default.png';
    img.style.width = '28px';
    img.style.height = '28px';
    img.style.objectFit = 'contain';
    img.style.marginRight = '8px';
    b.appendChild(img);
    b.appendChild(document.createTextNode(team.name));
    b.addEventListener('click', () => {
      const tmp = localStorage.getItem('fm_tempManager');
      if (tmp && !currentManager) currentManager = JSON.parse(tmp);
      if (!currentManager) { alert('Napravi menadžera pre izbora tima.'); return; }
      currentTeam = teamsData.find(t => t.name === team.name);
      if (!currentTeam) { alert('Tim nije pronađen.'); return; }
      // sync manager budget with team budget on selection
      syncManagerWithTeamBudget();
      initLeagueTableIfMissing();
      initFixturesIfMissing();
      openDashboard();
    });
    teamButtonsContainer.appendChild(b);
  });
}

/* ---------- Fixtures ---------- */
function initFixturesIfMissing() {
  const saved = localStorage.getItem('fm_fixtures');
  if (saved) {
    try { fixtures = JSON.parse(saved); fixtures = fixtures.filter(f => f.round <= FIXED_ROUNDS); return; } catch (e) { console.warn(e); }
  }
  const names = teamsData.map(t => t.name);
  let all = generateDoubleRoundRobin(names);
  all = all.filter(f => f.round <= FIXED_ROUNDS);
  fixtures = all;
  saveAllState();
}
function generateDoubleRoundRobin(teamNames) {
  const teams = teamNames.slice();
  const hasBye = teams.length % 2 === 1;
  if (hasBye) teams.push('__BYE__');
  const n = teams.length;
  const roundsEach = n - 1;
  const arr = teams.slice();
  const firstHalf = [];
  for (let r = 0; r < roundsEach; r++) {
    for (let i = 0; i < n/2; i++) {
      const home = arr[i], away = arr[n - 1 - i];
      if (home !== '__BYE__' && away !== '__BYE__') firstHalf.push({ round: r + 1, home, away });
    }
    arr.splice(1, 0, arr.pop());
  }
  const secondHalf = firstHalf.map(m => ({ round: m.round + roundsEach, home: m.away, away: m.home }));
  return [...firstHalf, ...secondHalf];
}

/* ---------- League table ---------- */
function initLeagueTableIfMissing() {
  const saved = localStorage.getItem('fm_leagueTable');
  if (saved) {
    try {
      leagueTable = JSON.parse(saved);
      const names = leagueTable.map(r => r.name);
      teamsData.forEach(t => { if (!names.includes(t.name)) leagueTable.push(makeLeagueRow(t.name)); });
      return;
    } catch (err) { console.warn(err); }
  }
  leagueTable = teamsData.map(t => makeLeagueRow(t.name));
  saveAllState();
}
function makeLeagueRow(name) {
  return { name, points:0, played:0, won:0, drawn:0, lost:0, gf:0, ga:0, season:seasonNumber, round:1 };
}
function populateLeagueTable() {
  leagueTableBody.innerHTML = '';
  const sorted = [...leagueTable].sort((a,b) => (b.points - a.points) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) || a.name.localeCompare(b.name));
  sorted.forEach((r, idx) => {
    const teamObj = teamsData.find(t=>t.name===r.name);
    const logo = teamObj && teamObj.logo ? teamObj.logo : 'images/default.png';
    const gd = (r.gf - r.ga);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx+1}</td>
      <td style="text-align:left;padding-left:8px">${escapeHtml(r.name)}</td>
      <td><img class="club-logo" src="${logo}" alt="${r.name} logo"></td>
      <td>${r.points}</td>
      <td>${r.played}</td>
      <td>${r.won}</td>
      <td>${r.drawn}</td>
      <td>${r.lost}</td>
      <td>${r.gf}</td>
      <td>${r.ga}</td>
      <td>${gd}</td>
      <td>${teamObj ? formatMoney(teamObj.budget) : '-'}</td>
    `;
    leagueTableBody.appendChild(tr);
  });
  if (leagueTable && leagueTable.length > 0) {
    seasonDisplay.textContent = seasonNumber;
    roundDisplay.textContent = leagueTable[0].round || 1;
  }
  renderNextMatchBox();
}

/* ---------- Next match ---------- */
function renderNextMatchBox() {
  if (!currentTeam) { nextMatchContent.innerHTML = 'Nije izabran tim.'; return; }
  if (!fixtures) { nextMatchContent.innerHTML = 'Raspored nije kreiran.'; return; }
  const currRound = (leagueTable && leagueTable[0]) ? leagueTable[0].round : 1;
  let found = fixtures.find(f => f.round === currRound && (f.home === currentTeam.name || f.away === currentTeam.name));
  if (!found) found = fixtures.find(f => (f.home === currentTeam.name || f.away === currentTeam.name));
  if (!found) { nextMatchContent.innerHTML = 'Nema predstojećih mečeva.'; return; }
  const homeTeam = teamsData.find(t=>t.name===found.home);
  const awayTeam = teamsData.find(t=>t.name===found.away);
  const isHome = found.home === currentTeam.name;
  const stadiumText = homeTeam ? homeTeam.stadium : 'Nepoznato';
  nextMatchContent.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap">
      <img src="${homeTeam.logo || 'images/default.png'}" class="logo" alt="home">
      <div style="text-align:left">
        <div style="font-weight:700">Kolo ${found.round}: ${escapeHtml(found.home)} — ${escapeHtml(found.away)}</div>
        <div style="color:#cfcfcf">Igraš: <strong>${isHome ? 'Domaćin' : 'Gost'}</strong></div>
        <div style="color:#cfcfcf">Stadion: <strong>${escapeHtml(stadiumText)}</strong></div>
        <div style="color:#cfcfcf">Taktika: <strong>${currentTeam ? (currentTeam.tactics || 'balanced') : '-'}</strong></div>
      </div>
      <img src="${awayTeam.logo || 'images/default.png'}" class="logo" alt="away">
    </div>
  `;
}

/* ---------- Squad helpers & rules ---------- */
function availableCounts(team) {
  if (!team) return { Golman:0, Odbrana:0, Sredina:0, Napad:0, total:0 };
  const counts = { Golman:0, Odbrana:0, Sredina:0, Napad:0, total:0 };
  team.players.forEach(p => {
    if ((p.suspendedRounds || 0) > 0) return;
    counts.total++;
    if (p.position === 'Golman') counts.Golman++;
    if (p.position === 'Odbrana') counts.Odbrana++;
    if (p.position === 'Sredina') counts.Sredina++;
    if (p.position === 'Napad') counts.Napad++;
  });
  return counts;
}
function hasMinimumSquadWithSettings(team) {
  if (!team) return false;
  const c = availableCounts(team);
  if (c.Golman < (settings.minGK||DEFAULT_MIN_GK)) return false;
  if (c.total < (settings.minTotal||DEFAULT_MIN_TOTAL)) return false;
  if (settings.need4) {
    if (c.Odbrana < 4 || c.Sredina < 4 || c.Napad < 4) return false;
  }
  return true;
}
function calcAverages(players) {
  const defs = players.filter(p => p.position === 'Golman' || p.position === 'Odbrana').map(p=>Number(p.rating));
  const mids = players.filter(p => p.position === 'Sredina').map(p=>Number(p.rating));
  const atts = players.filter(p => p.position === 'Napad').map(p=>Number(p.rating));
  const avg = arr => arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0;
  return { defAvg:+avg(defs).toFixed(1), midAvg:+avg(mids).toFixed(1), attAvg:+avg(atts).toFixed(1) };
}
function pickScorer(teamData) {
  const available = teamData.players.filter(p => (p.suspendedRounds||0) === 0);
  const attackers = available.filter(p => p.position === 'Napad');
  const mids = available.filter(p => p.position === 'Sredina');
  const defs = available.filter(p => p.position === 'Odbrana' || p.position === 'Golman');
  const pool = [];
  attackers.forEach(p => pool.push(...Array(6).fill(p)));
  mids.forEach(p => pool.push(...Array(3).fill(p)));
  defs.forEach(p => pool.push(p));
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random()*pool.length)];
}
function computeSquadPenalty(team) {
  const c = availableCounts(team);
  const missing = Math.max(0, 11 - c.total);
  const penalty = Math.max(0.45, 1 - missing * 0.06);
  return { penalty, missing, available: c.total, gk: c.Golman };
}

/* ---------- Player evolution & retirement ---------- */
function evolvePlayerAfterGames(player, playedCountIncrement=1) {
  player.games_played = (player.games_played||0) + playedCountIncrement;
  const threshold = 10;
  if (player.games_played % threshold === 0) {
    const age = player.age || 20;
    const gap = (player.potential||player.rating) - player.rating;
    if (gap <= 0) {
      if (age >= 35) player.rating = Math.max(40, player.rating - 1);
      else if (age >= 31) player.rating = Math.max(40, player.rating - 0.5);
    } else {
      let growth = 0;
      if (age >= 15 && age <= 19) growth = 0.9 + Math.random()*0.6;
      else if (age >= 20 && age <= 25) growth = 0.4 + Math.random()*0.4;
      else if (age >= 26 && age <= 30) growth = 0.05 + Math.random()*0.2;
      else if (age >= 31 && age <= 35) growth = -0.2 - Math.random()*0.6;
      else growth = -0.5 - Math.random()*0.8;
      const goalBonus = Math.min(4, (player.goals || 0) / 15);
      const delta = Math.max(-3, Math.min(3, Math.round((growth + goalBonus) * (gap>0 ? 1 : 0.5))));
      player.rating = Math.round(Math.max(35, Math.min(player.potential || 99, player.rating + delta)));
    }
  }
}

/* ---------- Match simulation ---------- */
function tacticModifiers(tactic) {
  switch(tactic) {
    case 'attacking': return { attack: 1.12, defense: 0.92 };
    case 'defensive': return { attack: 0.90, defense: 1.12 };
    case 'counter': return { attack: 1.04, defense: 1.03 };
    default: return { attack: 1.00, defense: 1.00 };
  }
}

function simulateMatch(homeTeamObj, awayTeamObj, currentRound) {
  const home = teamsData.find(t=>t.name===homeTeamObj.name);
  const away = teamsData.find(t=>t.name===awayTeamObj.name);
  if (!home || !away) return { homeGoals:0, awayGoals:0, events:[] };

  const homePlayers = home.players;
  const awayPlayers = away.players;

  const homeAvg = calcAverages(homePlayers);
  const awayAvg = calcAverages(awayPlayers);

  let homeAttackPower = (homeAvg.attAvg * 0.8) + (homeAvg.midAvg * 0.25);
  let awayAttackPower = (awayAvg.attAvg * 0.8) + (awayAvg.midAvg * 0.25);

  let homeDefensePower = (homeAvg.defAvg * 0.9) + (homeAvg.midAvg * 0.15);
  let awayDefensePower = (awayAvg.defAvg * 0.9) + (awayAvg.midAvg * 0.15);

  const homeT = tacticModifiers(home.tactics || 'balanced');
  const awayT = tacticModifiers(away.tactics || 'balanced');

  homeAttackPower *= homeT.attack;
  homeDefensePower *= homeT.defense;
  awayAttackPower *= awayT.attack;
  awayDefensePower *= awayT.defense;

  const homePenaltyObj = computeSquadPenalty(home);
  const awayPenaltyObj = computeSquadPenalty(away);
  homeAttackPower *= homePenaltyObj.penalty;
  homeDefensePower *= homePenaltyObj.penalty;
  awayAttackPower *= awayPenaltyObj.penalty;
  awayDefensePower *= awayPenaltyObj.penalty;

  const homeLuck = (Math.random()*0.32)+0.92;
  const awayLuck = (Math.random()*0.32)+0.92;

  const events = [];
  let homeGoals = 0, awayGoals = 0;

  if (homePenaltyObj.missing > 0) events.push({ minute:0, type:'note', text: `${home.name} igra sa ${homePenaltyObj.available}/11 igrača (nedostaje ${homePenaltyObj.missing}).`});
  if (awayPenaltyObj.missing > 0) events.push({ minute:0, type:'note', text: `${away.name} igra sa ${awayPenaltyObj.available}/11 igrača (nedostaje ${awayPenaltyObj.missing}).`});

  const firstHalfExtra = Math.floor(Math.random()*4);
  const secondHalfExtra = Math.floor(Math.random()*4);
  const firstHalfTotal = 45 + firstHalfExtra;
  const secondHalfTotal = 45 + secondHalfExtra;
  const base = 0.0075;

  function runMinutes(start, end) {
    for (let minute = start; minute <= end; minute++) {
      if (Math.random() < 0.007) {
        const team = Math.random() < 0.5 ? home : away;
        const candidates = team.players.filter(p => (p.suspendedRounds||0) === 0);
        if (candidates.length) {
          const p = candidates[Math.floor(Math.random()*candidates.length)];
          p.yellows = (p.yellows||0) + 1;
          events.push({ minute, type:'yellow', team: team.name, player: p.name, text: `${team.name}: žuti karton — ${p.name}` });
          if (p.yellows % 5 === 0) {
            p.suspendedRounds = (p.suspendedRounds||0) + 1;
            events.push({ minute, type:'susp', team:team.name, player:p.name, text:`${p.name} suspendovan zbog 5 žutih.`});
          }
        }
      }

      const homeChanceRate = base * (homeAttackPower / Math.max(1, awayDefensePower)) * homeLuck * (1 + (minute/200));
      const awayChanceRate = base * (awayAttackPower / Math.max(1, homeDefensePower)) * awayLuck * (1 + (minute/200));

      if (Math.random() < homeChanceRate) {
        const shotQuality = 0.18 + (homeAttackPower - awayDefensePower)/160 + Math.random()*0.34;
        const convProb = Math.min(0.95, Math.max(0.06, shotQuality));
        if (Math.random() < convProb) {
          homeGoals++;
          const scorer = pickScorer(home);
          if (scorer) { scorer.goals = (scorer.goals||0) + 1; }
          events.push({ minute, type:'goal', team: home.name, player: scorer ? scorer.name : null, text: `GOL! ${home.name} — ${scorer ? scorer.name : 'Nepoznato'} (${minute}')`});
        } else {
          if (Math.random() < 0.55) events.push({ minute, type:'big_chance', team: home.name, text: `Velika šansa za ${home.name} (${minute}')`});
          else events.push({ minute, type:'chance', team: home.name, text: `${home.name} šut — promašaj (${minute}')`});
        }
      }

      if (Math.random() < awayChanceRate) {
        const shotQuality = 0.18 + (awayAttackPower - homeDefensePower)/160 + Math.random()*0.34;
        const convProb = Math.min(0.95, Math.max(0.06, shotQuality));
        if (Math.random() < convProb) {
          awayGoals++;
          const scorer = pickScorer(away);
          if (scorer) { scorer.goals = (scorer.goals||0) + 1; }
          events.push({ minute, type:'goal', team: away.name, player: scorer ? scorer.name : null, text: `GOL! ${away.name} — ${scorer ? scorer.name : 'Nepoznato'} (${minute}')`});
        } else {
          if (Math.random() < 0.55) events.push({ minute, type:'big_chance', team: away.name, text: `Velika šansa za ${away.name} (${minute}')`});
          else events.push({ minute, type:'chance', team: away.name, text: `${away.name} šut — promašaj (${minute}')`});
        }
      }

      if (Math.random() < 0.0012) {
        const team = Math.random() < 0.5 ? home : away;
        const available = team.players.filter(p => (p.suspendedRounds||0) === 0);
        if (available.length) {
          const p = available[Math.floor(Math.random()*available.length)];
          p.reds = (p.reds||0) + 1;
          p.suspendedRounds = (p.suspendedRounds||0) + 1;
          events.push({ minute, type:'red', team: team.name, player: p.name, text: `${team.name}: direktan crveni — ${p.name} (${minute}')` });
        }
      }

      if (homeGoals + awayGoals >= 12 && Math.random() < 0.96) break;
    }
  }

  runMinutes(1, firstHalfTotal);
  events.push({ minute:firstHalfTotal, type:'halftime', text: `Poluvreme: ${home.name} ${homeGoals} - ${awayGoals} ${away.name}. Sudija produžio ${firstHalfExtra} minuta.` });

  runMinutes(46, 45 + secondHalfExtra + 45);
  events.push({ minute:90 + secondHalfExtra, type:'fulltime', text: `KRAJ: ${home.name} ${homeGoals} - ${awayGoals} ${away.name}. Sudija produžio ${secondHalfExtra} minuta u drugom poluvremenu.` });

  home.players.forEach(p => { if ((p.suspendedRounds||0) === 0) evolvePlayerAfterGames(p, 1); });
  away.players.forEach(p => { if ((p.suspendedRounds||0) === 0) evolvePlayerAfterGames(p, 1); });

  return { homeGoals, awayGoals, events, firstHalfExtra, secondHalfExtra };
}

/* ---------- Round simulation with 0:3 rule ---------- */
function simulateRound() {
  if (!fixtures || !leagueTable) { alert('Raspored ili tabela nisu inicijalizovani.'); return; }
  const currentRound = leagueTable[0].round || 1;
  const matches = fixtures.filter(f => f.round === currentRound);
  if (!matches.length) { alert(`Nema mečeva za kolo ${currentRound}.`); return; }

  removeRetiredPlayers();

  const roundResults = [];
  const skippedMatches = [];

  // AI attempts to fill squads
  ensureAIMinimumSquads();

  matches.forEach(match => {
    const home = teamsData.find(t=>t.name===match.home);
    const away = teamsData.find(t=>t.name===match.away);
    if (!home || !away) return;

    const homeOk = hasMinimumSquadWithSettings(home);
    const awayOk = hasMinimumSquadWithSettings(away);

    // If both fail -> 0:0 both get 1 point
    if (!homeOk && !awayOk) {
      const homeRow = leagueTable.find(r => r.name === match.home);
      const awayRow = leagueTable.find(r => r.name === match.away);
      homeRow.played++; awayRow.played++;
      homeRow.drawn++; awayRow.drawn++;
      homeRow.points += 1; awayRow.points += 1;
      roundResults.push({ match, res: { homeGoals:0, awayGoals:0, events: [{minute:0,type:'note',text:'Oba tima nisu imala dovoljan sastav. Rezultat 0:0.'}] } });
      return;
    }

    // If one fails -> that team loses 0:3
    if (!homeOk && awayOk) {
      const homeRow = leagueTable.find(r => r.name === match.home);
      const awayRow = leagueTable.find(r => r.name === match.away);
      homeRow.played++; awayRow.played++;
      homeRow.lost++; awayRow.won++;
      awayRow.points += 3;
      homeRow.gf += 0; homeRow.ga += 3;
      awayRow.gf += 3; awayRow.ga += 0;
      // If currentTeam is home (manager), alert (NOT inbox)
      if (currentTeam && currentTeam.name === home.name) {
        alert('Nemate dovoljno igrača — izgubili ste 0:3.');
      }
      roundResults.push({ match, res: { homeGoals:0, awayGoals:3, events:[{minute:0,type:'note',text:'Domaćin nije imao dovoljan sastav — automatski 0:3.'}]} });
      return;
    }
    if (homeOk && !awayOk) {
      const homeRow = leagueTable.find(r => r.name === match.home);
      const awayRow = leagueTable.find(r => r.name === match.away);
      homeRow.played++; awayRow.played++;
      homeRow.won++; awayRow.lost++;
      homeRow.points += 3;
      homeRow.gf += 3; homeRow.ga += 0;
      awayRow.gf += 0; awayRow.ga += 3;
      if (currentTeam && currentTeam.name === away.name) {
        alert('Nemate dovoljno igrača — izgubili ste 0:3.');
      }
      roundResults.push({ match, res: { homeGoals:3, awayGoals:0, events:[{minute:0,type:'note',text:'Gost nije imao dovoljan sastav — automatski 0:3.'}]} });
      return;
    }

    // both ok => full simulation
    const res = simulateMatch({ name: home.name }, { name: away.name }, leagueTable[0].round);
    const homeRow = leagueTable.find(r => r.name === match.home);
    const awayRow = leagueTable.find(r => r.name === match.away);
    if (!homeRow || !awayRow) return;

    homeRow.played++; awayRow.played++;
    homeRow.gf = (homeRow.gf || 0) + res.homeGoals;
    homeRow.ga = (homeRow.ga || 0) + res.awayGoals;
    awayRow.gf = (awayRow.gf || 0) + res.awayGoals;
    awayRow.ga = (awayRow.ga || 0) + res.homeGoals;

    if (res.homeGoals > res.awayGoals) { homeRow.points += 3; homeRow.won++; awayRow.lost++; }
    else if (res.awayGoals > res.homeGoals) { awayRow.points += 3; awayRow.won++; homeRow.lost++; }
    else { homeRow.drawn++; awayRow.drawn++; homeRow.points +=1; awayRow.points +=1; }

    roundResults.push({ match, res });
  });

  processPendingOffersOnRound();
  processAIPromotionsDuringSeason();

  teamsData.forEach(team => team.players.forEach(p => { if (p.suspendedRounds && p.suspendedRounds > 0) p.suspendedRounds = Math.max(0, p.suspendedRounds - 1); }));

  leagueTable.forEach(r => r.round = (r.round || 1) + 1);
  saveAllState();
  populateLeagueTable();

  if (currentTeam) {
    const my = roundResults.find(rr => rr.match.home === currentTeam.name || rr.match.away === currentTeam.name);
    if (my) renderMatchLog(my.match, my.res);
    else {
      const sk = skippedMatches.find(s => s.match.home === currentTeam.name || s.match.away === currentTeam.name);
      if (sk) matchLogContent.innerHTML = `<div class="match-event">Meč vašeg tima nije odigran: ${escapeHtml(sk.reason)}</div>`;
      else matchLogContent.innerHTML = '<div class="match-event">Simulirano kolo; vaš tim nije igrao ili je meč preskočen.</div>';
    }
  } else {
    if (roundResults.length) {
      matchLogContent.innerHTML = roundResults.map(rr => `<div class="match-event"><span class="minute">K${rr.match.round}</span> ${escapeHtml(rr.match.home)} ${rr.res.homeGoals} - ${rr.res.awayGoals} ${escapeHtml(rr.match.away)}</div>`).join('');
    } else matchLogContent.innerHTML = '<div class="match-event">Nije odigran nijedan meč (prema pravilima).</div>';
  }

  generateAIOffers();

  populatePlayersGrid(currentTeam ? currentTeam.players : []);
  renderAcademy();
  refreshTransfersUI();
  refreshInboxUI();
}

/* ---------- Pending offers processing (manager offers require explicit accept) ---------- */
function processPendingOffersOnRound() {
  let changed = false;
  for (let i = allOffers.length - 1; i >= 0; i--) {
    const offer = allOffers[i];
    if (!offer || offer.status !== 'pending') continue;
    offer.roundsElapsed = (offer.roundsElapsed || 0) + 1;

    const seller = teamsData.find(t => t.name === offer.to);
    const buyer = teamsData.find(t => t.name === offer.from);
    const playerOnSeller = seller ? seller.players.find(p => p.id === offer.playerId) : null;

    if (!playerOnSeller) {
      offer.status = 'expired';
      if (currentTeam && offer.from === currentTeam.name) {
        reservedFunds = Math.max(0, reservedFunds - (offer.amount||0));
        inbox.unshift({ id: uid(), type:'info', text: `Ponuda za ${offer.playerName} je poništena (igrač nije više dostupan). Novac je vraćen.`, timestamp: Date.now(), _isNew:true });
      }
      allOffers.splice(i,1);
      changed = true;
      continue;
    }

    // If seller is manager's team -> do NOT auto-execute. Notify manager via inbox (offer item).
    if (currentTeam && offer.to === currentTeam.name) {
      const existing = inbox.find(x => x.offerId === offer.id);
      if (!existing) {
        inbox.unshift(Object.assign({ offerId: offer.id, type:'offer', roundsRemaining: Math.max(0, 2 - offer.roundsElapsed), _isNew:true }, offer));
      } else {
        existing.roundsRemaining = Math.max(0, 2 - offer.roundsElapsed);
      }

      if (offer.roundsElapsed >= 2) {
        offer.status = 'expired';
        if (currentTeam && offer.from === currentTeam.name) {
          reservedFunds = Math.max(0, reservedFunds - (offer.amount||0));
          inbox.unshift({ id: uid(), type:'info', text: `Tvoja ponuda za ${offer.playerName} ka ${offer.to} je istekla. Novac ti je vraćen.`, timestamp: Date.now(), _isNew:true });
        } else if (currentTeam) {
          inbox.unshift({ id: uid(), type:'info', text: `Ponuda od ${offer.from} za ${offer.playerName} je istekla.`, timestamp: Date.now(), _isNew:true });
        }
        allOffers.splice(i,1);
        changed = true;
      }
      continue;
    }

    // Seller is AI -> auto process (with youth caution)
    if (offer.roundsElapsed === offer.decisionAt) {
      const sellerMin = computeSellerMinPrice(playerOnSeller, seller);
      let acceptProb = 0.18 + (offer.amount / Math.max(1, sellerMin)) * 0.6;
      acceptProb = Math.min(0.96, Math.max(0.03, acceptProb));
      const importance = computePlayerImportance(playerOnSeller, seller); // 0..1
      // if youth, increase importance to reduce acceptance
      const youthPenalty = (playerOnSeller.age <= 19) ? 0.18 : 0;
      acceptProb *= (1 - Math.min(0.75, (importance + youthPenalty) * 0.65));
      acceptProb *= (0.85 + ((seller.prestige||70)/160));

      if (Math.random() < acceptProb) {
        const success = executeTransfer(seller, buyer, playerOnSeller, offer.amount, true);
        offer.status = 'accepted';
        const idxInbox = inbox.findIndex(x => x.offerId === offer.id);
        if (idxInbox !== -1) inbox.splice(idxInbox,1);
        allOffers.splice(i,1);
        changed = true;
        continue;
      } else {
        offer.status = 'rejected';
        if (currentTeam && offer.from === currentTeam.name) {
          reservedFunds = Math.max(0, reservedFunds - (offer.amount||0));
          inbox.unshift({ id: uid(), type:'info', text: `Vaša ponuda za ${offer.playerName} je odbijena od strane ${offer.to}. Ne možete ponovo nuditi za ovog igrača u tekućoj sezoni.`, timestamp: Date.now(), _isNew:true });
        }
        allOffers.splice(i,1);
        changed = true;
        continue;
      }
    }

    if (offer.roundsElapsed >= 2) {
      offer.status = 'expired';
      if (currentTeam && offer.from === currentTeam.name) {
        reservedFunds = Math.max(0, reservedFunds - (offer.amount||0));
        inbox.unshift({ id: uid(), type:'info', text: `Tvoja ponuda za ${offer.playerName} ka ${offer.to} je istekla. Novac ti je vraćen.`, timestamp: Date.now(), _isNew:true });
      } else if (currentTeam && offer.to === currentTeam.name) {
        inbox.unshift({ id: uid(), type:'info', text: `Ponuda od ${offer.from} za ${offer.playerName} je istekla.`, timestamp: Date.now(), _isNew:true });
      }
      allOffers.splice(i,1);
      changed = true;
      continue;
    }
  }
  if (changed) saveAllState();
}

/* ---------- Offer modal & sending offers (manager) ---------- */
function showOfferModal(seller, player) {
  const suggested = computePlayerPrice(player);
  const sellerMin = computeSellerMinPrice(player, seller);
  modalOfferContent.innerHTML = `
    <h3>Ponuda za ${escapeHtml(player.name)}</h3>
    <p>Tim: ${escapeHtml(seller.name)} • Pozicija: ${escapeHtml(player.position)} • Godine: ${player.age} • Ocena: ${player.rating}</p>
    <p>Procena cene: <strong>${formatMoney(suggested)}</strong> • <em>Minimalno od prodavca:</em> <strong>${formatMoney(sellerMin)}</strong></p>
    <div style="margin-top:8px">
      <label>Unesi ponudu (u celim dinarima): <input id="offerAmount" type="number" value="${Math.max(sellerMin, suggested)}" style="width:200px"></label>
    </div>
    <div style="margin-top:8px"><button id="offer-send" class="secondary">Pošalji ponudu</button></div>
    <p class="muted small">Napomena: ponude za omladince i jako mlade igrače imaju ograničenja.</p>
  `;
  showModal(modalOffer);

  document.getElementById('offer-send').addEventListener('click', () => {
    const amount = Number(document.getElementById('offerAmount').value || 0);
    hideModal(modalOffer);
    if (!currentTeam) { alert('Izaberi svoj tim.'); return; }
    if (amount <= 0) { alert('Nevalidna ponuda.'); return; }

    const buyerTeam = currentTeam;
    const sellerTeam = seller;

    const maxAllowed = computeMaxAllowedOffer(player);
    if (amount > maxAllowed) {
      alert(`Ponuda je previsoka za ovog igrača. Maksimum koji je dozvoljen za ovaj profil igrača je ${formatMoney(maxAllowed)}.`);
      return;
    }

    if (buyerTeam.offersSentThisSeason && buyerTeam.offersSentThisSeason.includes(player.id)) {
      alert('Već ste slali ponudu za ovog igrača u tekućoj sezoni. Moraćete sačekati sledeću sezonu.');
      return;
    }

    const pending = countPendingOutgoingBuysForTeam(buyerTeam.name);
    const totalAfter = buyerTeam.players.length + pending + 1;
    if (totalAfter > buyerTeam.maxPlayers) {
      alert(`Ne možeš poslati ponudu — tim bi prekoračio limit igrača (${buyerTeam.maxPlayers}). Trenutno igrača: ${buyerTeam.players.length}, rezervisanih ponuda: ${pending}.`);
      return;
    }

    if ((buyerTeam.budget - reservedFunds) < amount) { alert('Tim nema dovoljno raspoloživog budžeta (rezervisani iznosi se oduzimaju).'); return; }

    reservedFunds += amount;
    const decisionAt = (Math.random() < 0.5) ? 1 : 2;
    const offerObj = {
      id: uid(),
      from: buyerTeam.name,
      to: sellerTeam.name,
      playerId: player.id,
      playerName: player.name,
      amount,
      status: 'pending',
      roundsElapsed: 0,
      decisionAt,
      timestamp: Date.now()
    };
    allOffers.unshift(offerObj);

    buyerTeam.offersSentThisSeason = buyerTeam.offersSentThisSeason || [];
    buyerTeam.offersSentThisSeason.push(player.id);

    const inboxObj = Object.assign({ offerId: offerObj.id, type:'offer', roundsRemaining:2, _isNew:true }, offerObj);
    inbox.unshift(inboxObj);
    markInboxNew();
    saveAllState();
    alert('Ponuda poslata — prodavac će odlučiti nakon 1 ili 2 kola (ako je prodavac AI). Ako je vaš tim prodavac, dobićete poruku u sandučetu.');
  });
}

/* compute maximum allowed for safety */
function computeMaxAllowedOffer(player) {
  const base = computePlayerPrice(player);
  if (player.age <= 19) {
    if (player.rating <= 50) return Math.round(base * 1.2);
    return Math.round(base * 2.4);
  }
  if (player.rating >= 90) return Math.round(base * 2.8);
  if (player.rating >= 80) return Math.round(base * 1.8);
  return Math.round(base * 1.4);
}

/* ---------- Execute transfer (budžeti iz teamsData su authoritative) ---------- */
function executeTransfer(seller, buyer, player, amount, visibleToManager=false) {
  const idx = seller.players.findIndex(p=>p.id===player.id);
  if (idx === -1) { return false; }

  const pendingBuysBuyer = countPendingIncomingBuysForTeam(buyer.name);
  if ((buyer.players.length + pendingBuysBuyer) > buyer.maxPlayers) {
    return false;
  }

  // Check buyer budget
  if ((buyer.budget || 0) < amount) {
    return false;
  }

  const pl = seller.players.splice(idx,1)[0];

  // Deduct buyer budget and add to seller budget
  buyer.budget = Math.max(0, (buyer.budget || 0) - amount);
  seller.budget = (seller.budget || 0) + amount;

  // If buyer is currentTeam, sync currentManager budget with team
  if (currentTeam && buyer.name === currentTeam.name) {
    currentManager.budget = buyer.budget;
    // if reservedFunds were used, reduce reserved accordingly
    reservedFunds = Math.max(0, reservedFunds - amount);
    transactionHistory.unshift({ id:uid(), type:'buy', text: `Kupili ste ${pl.name} od ${seller.name} za ${formatMoney(amount)}`, amount: -amount, timestamp: Date.now() });
  } else {
    // buyer is AI: record transaction in seller/buyer club but not in your manager history
    if (seller.name === (currentTeam ? currentTeam.name : null)) {
      // your club sold a player to AI
      currentManager.budget = seller.budget; // sync manager with club
      transactionHistory.unshift({ id:uid(), type:'sell', text: `Prodali ste ${pl.name} timu ${buyer.name} za ${formatMoney(amount)}`, amount: +amount, timestamp: Date.now() });
    }
  }

  pl.suspendedRounds = 0;
  pl.potentialRevealed = true;
  buyer.players.push(pl);

  saveAllState();
  populateLeagueTable();
  refreshTransfersUI();
  refreshInboxUI();
  populatePlayersGrid(currentTeam ? currentTeam.players : []);
  return true;
}

/* ---------- Transfers UI ---------- */
function refreshTransfersUI() {
  transfersList.innerHTML = '';
  const allPlayers = [];
  teamsData.forEach(team => {
    team.players.forEach(player => allPlayers.push({ team, player }));
  });

  const listPlayers = allPlayers.filter(e => !(currentTeam && e.team.name === currentTeam.name));

  listPlayers.forEach(entry => {
    const { team, player } = entry;
    const price = computePlayerPrice(player);
    const div = document.createElement('div');
    div.className = 'transfer-row';
    div.innerHTML = `
      <div style="display:flex;gap:10px;align-items:center">
        <img src="${player.image || team.logo}" alt="${escapeHtml(player.name)}" style="width:48px;height:48px;border-radius:6px;object-fit:cover">
        <div>
          <div style="font-weight:700">${escapeHtml(player.name)} <small class="muted">(${escapeHtml(player.position)})</small></div>
          <div class="muted small">${escapeHtml(team.name)} • ${player.age}g • O: ${player.rating} • Pot: ${player.potential || '-'}</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <div class="muted small">${formatMoney(price)}</div>
        <button class="buy-btn" data-team="${escapeHtml(team.name)}" data-player="${escapeHtml(player.id)}">Kupi</button>
      </div>
    `;
    transfersList.appendChild(div);
  });

  document.querySelectorAll('.buy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const teamName = btn.dataset.team;
      const playerId = btn.dataset.player;
      const seller = teamsData.find(t=>t.name===teamName);
      const player = seller.players.find(p=>p.id===playerId);
      if (!player) { alert('Igrač nestao.'); return; }
      showOfferModal(seller, player);
    });
  });
}

/* ---------- Price helpers (realističnije za omladince) ---------- */
function computePlayerPrice(player) {
  const rating = player.rating || 50;
  const potential = player.potential || rating;
  const age = player.age || 25;
  // If youth <=19, base lower to get ~100-200k for rating ~50
  if (age <= 19) {
    let base = Math.round(rating * 3000); // rating 50 -> 150k
    // potential increases multiplier
    const potFactor = 1 + Math.max(0, (potential - rating)) / 60;
    // position premium
    const posMul = (player.position === 'Napad') ? 1.25 : (player.position === 'Sredina' ? 1.1 : (player.position === 'Golman' ? 1.05 : 1.0));
    let price = Math.round(base * potFactor * posMul);
    // some rare talents much pricier
    if (potential >= 85 && rating >= 65) price = Math.round(price * (3 + Math.random()*3)); // can reach millions for elite young stars
    return Math.max(30000, price);
  }
  // standard players
  const base = rating * 85000;
  const ageFactor = Math.max(0.4, (35 - age)/20 + 0.5);
  const potentialFactor = 1 + (((potential || rating) - rating) / 40);
  const price = Math.round(base * ageFactor * potentialFactor);
  return Math.max(20000, price);
}
function computeSellerMinPrice(player, seller) {
  const base = computePlayerPrice(player);
  let factor = 0.75;
  if (seller.transfer_policy === 'star') factor = 0.92;
  else if (seller.transfer_policy === 'balanced') factor = 0.82;
  else factor = 0.68;
  if (player.rating >= 85) factor += 0.08;
  if (player.age <= 22) factor += 0.04;
  return Math.max(30000, Math.round(base * factor));
}

/* ---------- Inbox ---------- */
function refreshInboxUI() {
  renderInbox('all');
  updateInboxBadge();
}
function renderInbox(filter='all') {
  inboxList.innerHTML = '';
  if (!currentTeam) { inboxList.innerHTML = '<div class="muted">Napravi i izaberi tim da vidiš sanduče.</div>'; return;}
  const filtered = inbox.filter(it => {
    const involved = (it.from === currentTeam.name) || (it.to === currentTeam.name) || it.type === 'info' || it.type === 'retire';
    if (!involved) return false;
    if (filter === 'all') return true;
    if (filter === 'offer') return it.type === 'offer';
    if (filter === 'info') return it.type === 'info' || it.type === 'retire';
    return true;
  }).sort((a,b)=>b.timestamp - a.timestamp);

  if (!filtered.length) { inboxList.innerHTML = '<div class="muted">Nema poruka za tvoj tim.</div>'; return; }

  filtered.forEach(item => {
    const div = document.createElement('div');
    div.className = 'inbox-item';
    if (item._isNew) div.classList.add('inbox-new');
    let leftHtml = `<div><strong>${escapeHtml(item.text || (item.playerName ? item.playerName : 'Poruka'))}</strong></div>`;
    let rightHtml = `<div class="muted small">${new Date(item.timestamp).toLocaleString()}</div>`;
    if (item.type === 'offer' && item.to === currentTeam.name) {
      leftHtml = `<div><strong>${escapeHtml(item.from)}</strong> nudi <strong>${formatMoney(item.amount)}</strong> za <strong>${escapeHtml(item.playerName)}</strong></div>`;
      rightHtml = `<div><button class="inbox-accept" data-id="${item.offerId || item.id}">Prihvati</button><button class="inbox-reject" data-id="${item.offerId || item.id}">Odbij</button></div>`;
    } else if (item.type === 'offer' && item.from === currentTeam.name) {
      leftHtml = `<div>Poslali ste ponudu za <strong>${escapeHtml(item.playerName)}</strong> ka <strong>${escapeHtml(item.to)}</strong></div>`;
      rightHtml = `<div class="muted small">${item.roundsRemaining ? item.roundsRemaining+' kola pre isteka' : ''}</div>`;
    } else if (item.type === 'info' || item.type === 'retire') {
      leftHtml = `<div>${escapeHtml(item.text)}</div>`;
    }
    div.innerHTML = `<div style="flex:1">${leftHtml}</div><div style="min-width:180px;text-align:right">${rightHtml}</div>`;
    inboxList.appendChild(div);
  });

  document.querySelectorAll('.inbox-accept').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.id;
    const idx = allOffers.findIndex(x => x.id === id);
    if (idx === -1) { alert('Ponuda više ne postoji.'); const iidx = inbox.findIndex(x => x.offerId === id); if (iidx!==-1) inbox.splice(iidx,1); saveAllState(); renderInbox('all'); updateInboxBadge(); return; }
    const of = allOffers[idx];
    if (!currentTeam || of.to !== currentTeam.name) { alert('Nije vaša ponuda za prihvatanje.'); return; }
    const seller = teamsData.find(t=>t.name===of.to);
    const buyer = teamsData.find(t=>t.name===of.from);
    const pl = seller.players.find(p=>p.id===of.playerId);
    if (!pl) { alert('Igrač više nije dostupan.'); allOffers.splice(idx,1); const iidx = inbox.findIndex(x=>x.offerId===id); if (iidx!==-1) inbox.splice(iidx,1); saveAllState(); renderInbox('all'); updateInboxBadge(); return; }
    if ((buyer.budget || 0) < of.amount && buyer.name !== (currentTeam ? currentTeam.name : '')) {
      alert(`${buyer.name} nema dovoljno novca. Ne može se finalizovati.`);
      of.status = 'rejected';
      allOffers.splice(idx,1);
      const iidx = inbox.findIndex(x => x.offerId === id); if (iidx!==-1) inbox.splice(iidx,1);
      saveAllState(); renderInbox('all'); updateInboxBadge();
      return;
    }
    const success = executeTransfer(seller, buyer, pl, of.amount, true);
    if (success) {
      allOffers.splice(idx,1);
      const iidx = inbox.findIndex(x => x.offerId === id); if (iidx!==-1) inbox.splice(iidx,1);
      saveAllState();
      renderInbox('all'); updateInboxBadge();
      alert('Prihvatili ste ponudu i transfer je završen.');
    } else {
      alert('Transfer nije mogao biti završen (proveri mesta u timu ili budžete).');
    }
  }));

  document.querySelectorAll('.inbox-reject').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.id;
    const idx = allOffers.findIndex(x => x.id === id);
    if (idx !== -1) {
      const of = allOffers[idx];
      if (of.from === (currentTeam ? currentTeam.name : '')) {
        reservedFunds = Math.max(0, reservedFunds - (of.amount||0));
        inbox.unshift({ id: uid(), type:'info', text: `Tvoja ponuda za ${of.playerName} je odbijena. Novac je vraćen.`, timestamp: Date.now(), _isNew:true });
      }
      allOffers.splice(idx,1);
    }
    const iidx = inbox.findIndex(x=>x.offerId===id); if (iidx!==-1) inbox.splice(iidx,1);
    saveAllState();
    renderInbox('all'); updateInboxBadge();
  }));
}

function markInboxNew() { if (!inbox.length) return; inbox[0]._isNew = true; saveAllState(); updateInboxBadge(); }
function markAllInboxRead() { inbox.forEach(i => i._isNew = false); saveAllState(); updateInboxBadge(); }
function updateInboxBadge() {
  const unread = inbox.filter(i => i._isNew && ((i.from === (currentTeam ? currentTeam.name : null)) || (i.to === (currentTeam ? currentTeam.name : null)) || i.type === 'info')).length;
  if (unread > 0) { inboxBadge.textContent = unread; inboxBadge.classList.remove('hidden'); } else { inboxBadge.classList.add('hidden'); }
}
function markAllInboxReadOnOpen() { markAllInboxRead(); updateInboxBadge(); }

/* ---------- AI offers & trades (aggressive) ---------- */
function generateAIOffers(force=false) {
  const ais = teamsData.filter(t => t.name !== (currentTeam ? currentTeam.name : null));
  if (ais.length < 2) return;
  const actions = force ? ais.length * 2 : (2 + Math.floor(Math.random()*ais.length));
  for (let i=0;i<actions;i++) {
    const modeRand = Math.random();
    if (modeRand < 0.6) {
      const buyer = ais[Math.floor(Math.random()*ais.length)];
      const targetFromPlayer = Math.random() < 0.45 && currentTeam;
      let possibleSellers = teamsData.filter(t=> t.name !== buyer.name);
      if (targetFromPlayer && currentTeam) {
        possibleSellers = [currentTeam, ...possibleSellers.filter(s=>s.name !== currentTeam.name)];
      }
      const seller = possibleSellers[Math.floor(Math.random()*possibleSellers.length)];
      if (!seller || !seller.players.length) continue;
      const pl = seller.players[Math.floor(Math.random()*seller.players.length)];
      const base = computePlayerPrice(pl);
      let multiplier = 0.55 + Math.random()*0.6;
      if (pl.age <= 19 && pl.rating <= 55) multiplier = 0.45 + Math.random()*0.45;
      if (pl.rating >= 85) multiplier = 0.8 + Math.random()*1.0;
      const offerAmount = Math.round(base * multiplier);
      if ((buyer.budget||0) < offerAmount) continue;
      const pendingBuyer = countPendingIncomingBuysForTeam(buyer.name);
      if ((buyer.players.length + pendingBuyer) >= buyer.maxPlayers) continue;
      const decisionAt = (Math.random() < 0.5) ? 1 : 2;
      const offerObj = { id: uid(), from: buyer.name, to: seller.name, playerId: pl.id, playerName: pl.name, amount: offerAmount, status:'pending', roundsElapsed:0, decisionAt, timestamp: Date.now() };
      allOffers.unshift(offerObj);
      if (seller.name === (currentTeam ? currentTeam.name : null)) {
        inbox.unshift(Object.assign({offerId: offerObj.id, type:'offer', roundsRemaining:2, _isNew:true}, offerObj));
        markInboxNew();
      }
    } else {
      const a = ais[Math.floor(Math.random()*ais.length)];
      let b = ais[Math.floor(Math.random()*ais.length)];
      if (a === b) continue;
      if (!a.players.length || !b.players.length) continue;
      const seller = a;
      const buyer = b;
      const pl = seller.players[Math.floor(Math.random()*seller.players.length)];
      const base = computePlayerPrice(pl);
      let multiplier = 0.5 + Math.random()*0.9;
      if (pl.rating >=85) multiplier = 0.9 + Math.random()*1.1;
      if (pl.age <= 19 && pl.rating <= 55) multiplier = 0.45 + Math.random()*0.5;
      const offerAmount = Math.round(base * multiplier);
      if ((buyer.budget || 0) < offerAmount) continue;
      const pendingBuyer = countPendingIncomingBuysForTeam(buyer.name);
      if ((buyer.players.length + pendingBuyer) >= buyer.maxPlayers) continue;
      const offerObj = { id: uid(), from: buyer.name, to: seller.name, playerId: pl.id, playerName: pl.name, amount: offerAmount, status:'pending', roundsElapsed:0, decisionAt:(Math.random()<0.5?1:2), timestamp:Date.now() };
      allOffers.unshift(offerObj);
    }
  }
  saveAllState();
  refreshTransfersUI();
  refreshInboxUI();
}

/* ---------- Count pending offers ---------- */
function countPendingOutgoingBuysForTeam(teamName) {
  return allOffers.filter(o => o.from === teamName && o.status === 'pending').length;
}
function countPendingIncomingBuysForTeam(teamName) {
  return allOffers.filter(o => o.to === teamName && o.status === 'pending').length;
}

/* ---------- Seller importance calculation ---------- */
function computePlayerImportance(player, team) {
  const ratings = team.players.map(p=>p.rating);
  const avg = ratings.reduce((a,b)=>a+b,0)/Math.max(1,ratings.length);
  const std = Math.sqrt(ratings.map(x=>Math.pow(x-avg,2)).reduce((a,b)=>a+b,0)/Math.max(1,ratings.length));
  const z = std ? (player.rating - avg)/std : (player.rating > avg ? 1 : 0);
  let val = Math.min(1, Math.max(0, (z + 1) / 3));
  if (player.rating >= 85) val = Math.max(val, 0.9);
  if ((player.games_played||0) > 40) val = Math.max(val, 0.75);
  if ((player.potential||0) > player.rating + 6 && player.age <= 24) val = Math.max(val, 0.7);
  if (player.age <= 19) val = Math.min(1, val + 0.15); // youth are often considered important (prospects)
  return Math.min(1, val);
}

/* ---------- AI ensures minimum squads before rounds ---------- */
function ensureAIMinimumSquads() {
  teamsData.forEach(team => {
    if (currentTeam && team.name === currentTeam.name) return;
    const counts = availableCounts(team);
    if (counts.Golman < 2) {
      const candidate = team.academy.find(a=>a.position==='Golman');
      if (candidate && canPromoteYouth(team, candidate)) promoteYouth(team, candidate.id);
      else attemptAIBuyPosition(team, 'Golman');
    }
    ['Odbrana','Sredina','Napad'].forEach(pos => {
      if (counts[pos] < 4) {
        const candidate = team.academy.find(a=>a.position===pos);
        if (candidate && canPromoteYouth(team, candidate)) promoteYouth(team, candidate.id);
        else attemptAIBuyPosition(team, pos);
      }
    });
  });
}
function attemptAIBuyPosition(team, pos) {
  const sellers = teamsData.filter(t=>t.name !== team.name && t.players.some(p=>p.position===pos));
  if (!sellers.length) return;
  const seller = sellers[Math.floor(Math.random()*sellers.length)];
  const player = seller.players.find(p=>p.position===pos);
  if (!player) return;
  const price = computePlayerPrice(player);
  if ((team.budget || 0) < price*0.5) return;
  const offer = { id: uid(), from: team.name, to: seller.name, playerId: player.id, playerName: player.name, amount: Math.round(price*(0.6+Math.random()*0.6)), status:'pending', roundsElapsed:0, decisionAt:(Math.random()<0.6?1:2), timestamp:Date.now() };
  allOffers.unshift(offer);
}

/* ---------- Academy UI & logic ---------- */
function renderAcademy() {
  academyGrid.innerHTML = '';
  academyInfo.innerHTML = '';
  if (!currentTeam) { academyInfo.innerHTML = '<div class="muted">Izaberi tim da vidiš omladinsku školu.</div>'; return; }
  const team = teamsData.find(t => t.name === currentTeam.name);
  if (!team) { academyInfo.innerHTML = '<div class="muted">Tim nije pronađen.</div>'; return; }

  const pendingIncomingBuys = countPendingOutgoingBuysForTeam(team.name);
  const infoHtml = `
    <div><strong>Omladinska škola: ${team.academy.length} igrača</strong></div>
    <div class="muted small">Promovisano ovog sezona: ${team.promotionsThisSeason || 0} / ${MAX_PROMOTE_PER_SEASON}</div>
    <div class="muted small">Prvi tim sada ima: ${team.players.length} igrača (max ${team.maxPlayers}). Rezervisane/čekajuće kupovine: ${pendingIncomingBuys}</div>
  `;
  academyInfo.innerHTML = infoHtml;

  if (!team.academy || team.academy.length === 0) {
    academyGrid.innerHTML = '<div class="muted">Nema omladinaca.</div>';
    return;
  }

  team.academy.forEach(y => {
    const wrap = document.createElement('div');
    wrap.className = 'academy-card';
    wrap.innerHTML = `
      <div class="academy-top">
        <img src="${y.image || 'images/default.png'}" alt="${escapeHtml(y.name)}">
      </div>
      <div class="academy-meta">${escapeHtml(y.name)}<div class="muted small">${escapeHtml(y.position)} • ${y.age}g</div></div>
      <div class="muted small" style="text-align:center">Ocena: <strong>${y.rating}</strong> • Potencijal: <strong>${y.potentialRevealed ? y.potential : 'Skriveno'}</strong></div>
    `;
    const action = document.createElement('div');
    action.style.width = '100%';
    action.style.display = 'flex';
    action.style.justifyContent = 'center';
    action.style.marginTop = '6px';
    const promoteBtn = document.createElement('button');
    promoteBtn.className = 'promote-btn';
    promoteBtn.textContent = 'Promoviši u prvi tim';
    promoteBtn.disabled = !canPromoteYouth(team, y);
    promoteBtn.addEventListener('click', () => {
      if (!confirm(`Promoviši ${y.name} (${y.position}) u prvi tim?`)) return;
      const ok = promoteYouth(team, y.id);
      if (ok) {
        renderAcademy();
        populatePlayersGrid(team.players);
        saveAllState();
        alert(`${y.name} je promovisan u prvi tim.`);
      } else {
        alert('Ne možeš promovisati tog igrača (pravila).');
      }
    });
    action.appendChild(promoteBtn);
    wrap.appendChild(action);
    academyGrid.appendChild(wrap);
  });
}

/* Checks whether we can promote youth now */
function canPromoteYouth(team, youth) {
  if (!team) return false;
  if (team.promotionsThisSeason >= MAX_PROMOTE_PER_SEASON) return false;
  const currentCount = team.players.length;
  const pending = countPendingOutgoingBuysForTeam(team.name);
  if ((currentCount + pending + 1) > team.maxPlayers) return false;
  const pos = youth.position;
  const countPos = team.players.filter(p => p.position === pos).length;
  if (pos === 'Golman' && countPos >= 4) return false;
  if (pos !== 'Golman' && countPos >= 6) return false;
  return true;
}

/* Promote youth to first team */
function promoteYouth(team, youthId) {
  const idx = team.academy.findIndex(y => y.id === youthId);
  if (idx === -1) return false;
  const y = team.academy[idx];
  if (!canPromoteYouth(team, y)) return false;
  y.potentialRevealed = true;
  const newPlayer = {
    id: uid(),
    name: y.name,
    position: y.position,
    rating: y.rating,
    potential: y.potential,
    age: y.age,
    image: y.image || 'images/default.png',
    games_played: 0,
    goals: 0,
    yellows: 0,
    reds: 0,
    suspendedRounds: 0,
    retirement_age: 35 + Math.floor(Math.random()*6),
    is_retiring: false,
    potentialRevealed: true
  };
  team.players.push(newPlayer);
  team.academy.splice(idx,1);
  team.promotionsThisSeason = (team.promotionsThisSeason || 0) + 1;
  saveAllState();
  return true;
}

/* ---------- AI promotions during season ---------- */
function processAIPromotionsDuringSeason() {
  teamsData.forEach(team => {
    if (currentTeam && team.name === currentTeam.name) return;
    if (team.players.length < Math.min(18, team.maxPlayers - 2) && team.academy.length > 0 && (team.promotionsThisSeason || 0) < MAX_PROMOTE_PER_SEASON) {
      const candidate = team.academy.slice().sort((a,b)=>b.rating - a.rating)[0];
      if (candidate && Math.random() < 0.60) { if (canPromoteYouth(team, candidate)) promoteYouth(team, candidate.id); }
    } else {
      const candidate = team.academy.slice().sort((a,b)=>b.potential - a.potential)[0];
      if (candidate && candidate.potential >= 78 && Math.random() < 0.20 && (team.promotionsThisSeason||0) < MAX_PROMOTE_PER_SEASON) {
        if (canPromoteYouth(team, candidate)) promoteYouth(team, candidate.id);
      }
    }
  });
}

/* ---------- Live match functions ---------- */
function playLiveForNextMatch() {
  if (!currentTeam) { alert('Napravi i izaberi menadžera i tim.'); return; }
  const currRound = (leagueTable && leagueTable[0]) ? leagueTable[0].round || 1 : 1;
  const match = fixtures.find(f => f.round === currRound && (f.home === currentTeam.name || f.away === currentTeam.name));
  if (!match) { alert('Nema meča vašeg tima u ovom kolu.'); return; }

  const home = teamsData.find(t=>t.name===match.home);
  const away = teamsData.find(t=>t.name===match.away);
  if (!home || !away) { alert('Greška u rasporedu.'); return; }

  if (!hasMinimumSquadWithSettings(home) || !hasMinimumSquadWithSettings(away)) {
    // if one team missing -> auto 0:3 or both -> 0:0 handled in simulateRound; we show message to manager and return
    simulateRound(); // will process whole round (including this match)
    return;
  }

  const fullResult = simulateMatch({ name: home.name }, { name: away.name }, match.round);

  liveData = {
    match,
    events: fullResult.events || [],
    currentMinute: 0,
    totalMinutes: 90 + (fullResult.secondHalfExtra || 0),
    firstHalfEnd: 45 + (fullResult.firstHalfExtra || 0),
    half: 1,
    home, away,
    applied: false,
    finalHome: fullResult.homeGoals,
    finalAway: fullResult.awayGoals
  };

  liveTeamsEl.innerHTML = `<img src="${home.logo}" class="logo"> ${escapeHtml(home.name)} <span style="color:#cfcfcf">vs</span> ${escapeHtml(away.name)} <img src="${away.logo}" class="logo">`;
  liveStadiumEl.textContent = `Stadion: ${home.stadium || 'Nepoznato'}`;
  liveEventsEl.innerHTML = '';
  liveTimerEl.textContent = `0'`;
  showModal(modalLive);

  localStorage.setItem('fm_liveSession', JSON.stringify({
    match: liveData.match,
    finalHome: liveData.finalHome,
    finalAway: liveData.finalAway,
    events: liveData.events,
    applied: false
  }));

  livePaused = false;
  startLiveInterval();
}
function startLiveInterval(){
  if (liveIntervalRef) clearInterval(liveIntervalRef);
  liveIntervalRef = setInterval(() => {
    if (!liveData || livePaused) return;
    stepLiveMinute();
  }, LIVE_MINUTE_MS);
}
function stepLiveMinute(){
  if (!liveData) return;
  liveData.currentMinute++;
  const m = liveData.currentMinute;
  liveTimerEl.textContent = `${m}'`;
  const evs = (liveData.events || []).filter(e => e.minute === m);
  evs.forEach(ev => {
    liveEventsEl.innerHTML += `<div class="match-event"><span class="minute">${ev.minute}'</span> ${escapeHtml(ev.text)}</div>`;
  });

  if (m === liveData.firstHalfEnd) {
    liveEventsEl.innerHTML += `<div class="match-event"><span class="minute">${m}'</span> Poluvreme — možete promeniti taktiku ovde.</div>`;
    halfTacticControls.style.display = 'flex';
    if (currentTeam) liveHalfTactic.value = currentTeam.tactics || 'balanced';
    livePaused = true;
    localStorage.setItem('fm_liveSession', JSON.stringify({
      match: liveData.match,
      finalHome: liveData.finalHome,
      finalAway: liveData.finalAway,
      events: liveData.events,
      applied: false
    }));
    return;
  }

  if (m >= liveData.totalMinutes) {
    if (!liveData.applied) {
      const finalHome = liveData.finalHome;
      const finalAway = liveData.finalAway;
      liveEventsEl.innerHTML += `<div class="match-event" style="font-weight:700">KRAJ: ${escapeHtml(liveData.match.home)} ${finalHome} - ${finalAway} ${escapeHtml(liveData.match.away)}</div>`;
      applySingleMatchResult(liveData.match, { homeGoals: finalHome, awayGoals: finalAway, events: liveData.events });
      liveData.applied = true;
      localStorage.removeItem('fm_liveSession');
      populateLeagueTable();
      populatePlayersGrid(currentTeam ? currentTeam.players : []);
      refreshInboxUI();
      saveAllState();
    }
    clearLiveInterval();
    return;
  }
}
function finishLiveImmediately() {
  if (!liveData) return;
  const finalHome = liveData.finalHome;
  const finalAway = liveData.finalAway;
  liveEventsEl.innerHTML += `<div class="match-event" style="font-weight:700">KRAJ: ${escapeHtml(liveData.match.home)} ${finalHome} - ${finalAway} ${escapeHtml(liveData.match.away)}</div>`;
  applySingleMatchResult(liveData.match, { homeGoals: finalHome, awayGoals: finalAway, events: liveData.events });
  liveData.applied = true;
  localStorage.removeItem('fm_liveSession');
  populateLeagueTable();
  populatePlayersGrid(currentTeam ? currentTeam.players : []);
  refreshInboxUI();
  saveAllState();
  clearLiveInterval();
}
function clearLiveInterval() {
  if (liveIntervalRef) { clearInterval(liveIntervalRef); liveIntervalRef = null; }
}
function setLiveSpeed(key) {
  if (!LIVE_SPEEDS[key]) return;
  LIVE_MINUTE_MS = LIVE_SPEEDS[key];
  if (liveIntervalRef) startLiveInterval();
  alert(`Live brzina postavljena: ${key}`);
}
function toggleLivePause() {
  livePaused = !livePaused;
  alert(livePaused ? 'Live pauziran.' : 'Live nastavljen.');
}

/* ---------- Apply match result (for live/manual) ---------- */
function applySingleMatchResult(match, res) {
  const homeRow = leagueTable.find(r => r.name === match.home);
  const awayRow = leagueTable.find(r => r.name === match.away);
  if (!homeRow || !awayRow) return;

  homeRow.played++; awayRow.played++;
  homeRow.gf = (homeRow.gf || 0) + res.homeGoals;
  homeRow.ga = (homeRow.ga || 0) + res.awayGoals;
  awayRow.gf = (awayRow.gf || 0) + res.awayGoals;
  awayRow.ga = (awayRow.ga || 0) + res.homeGoals;

  if (res.homeGoals > res.awayGoals) { homeRow.points += 3; homeRow.won++; awayRow.lost++; }
  else if (res.awayGoals > res.homeGoals) { awayRow.points += 3; awayRow.won++; homeRow.lost++; }
  else { homeRow.drawn++; awayRow.drawn++; homeRow.points +=1; awayRow.points +=1; }

  leagueTable.forEach(r => r.round = (r.round || 1) + 1);
  saveAllState();
}

/* ---------- Season processing ---------- */
function simulateSeason() {
  const totalRounds = Math.max(...fixtures.map(f=>f.round));
  const startRound = leagueTable[0].round || 1;
  for (let r = startRound; r <= totalRounds; r++) {
    leagueTable.forEach(row => row.round = r);
    simulateRound();
  }
  endOfSeasonProcessing();
}

function endOfSeasonProcessing() {
  teamsData.forEach(team => {
    const removeIds = [];
    team.players.forEach(p => {
      p.age = (p.age||0) + 1;
      if (p.age >= (p.retirement_age || 38)) removeIds.push(p.id);
    });
    removeIds.forEach(id => {
      const idx = team.players.findIndex(x => x.id === id);
      if (idx !== -1) {
        const pl = team.players.splice(idx,1)[0];
        if (currentTeam && team.name === currentTeam.name) {
          inbox.unshift({ id: uid(), type: 'retire', team: team.name, playerId: pl.id, playerName: pl.name, text: `${pl.name} (${team.name}) je završio karijeru (starost ${pl.age}).`, timestamp: Date.now(), _isNew:true });
        }
      }
    });

    const newAcademy = [];
    team.academy.forEach(y => {
      y.age = (y.age || 15) + 1;
      if (y.age >= 20) {
        // removed permanently -> will be replaced
      } else newAcademy.push(y);
    });
    const toAdd = ACADEMY_DEFAULT_SIZE - newAcademy.length;
    const replacements = generateYouthForTeam(team, toAdd);
    team.academy = [...newAcademy, ...replacements];

    team.promotionsThisSeason = 0;
    team.offersSentThisSeason = [];
    team.team_potential = Math.max(30, Math.min(99, team.team_potential + (Math.random()*2 - 1)));
  });

  generateAIOffers(true);

  seasonNumber++;
  leagueTable.forEach(r => {
    r.points = 0; r.played = 0; r.won = 0; r.drawn = 0; r.lost = 0; r.gf = 0; r.ga = 0; r.season = seasonNumber; r.round = 1;
  });

  saveAllState();
  populateLeagueTable();
  refreshInboxUI();
  alert('Sezona završena. Omladinci su odrastali, promotacije resetovane.');
}

/* ---------- Render match log ---------- */
function renderMatchLog(match, res) {
  const homeTeam = teamsData.find(t=>t.name===match.home);
  const awayTeam = teamsData.find(t=>t.name===match.away);
  let header = `<div style="font-weight:700;margin-bottom:8px">${escapeHtml(match.home)} ${res.homeGoals} - ${res.awayGoals} ${escapeHtml(match.away)} (kolo ${match.round})</div>`;
  header += `<div style="color:#cfcfcf;margin-bottom:8px">Stadion: <strong>${escapeHtml(homeTeam ? homeTeam.stadium : 'Nepoznato')}</strong></div>`;
  const eventsHtml = (res.events || []).map(ev => {
    const minute = ev.minute;
    let text = escapeHtml(ev.text || '');
    if (ev.player) text = text.replace(escapeHtml(ev.player), `<strong>${escapeHtml(ev.player)}</strong>`);
    return `<div class="match-event"><span class="minute">${minute}'</span> ${text}</div>`;
  }).join('');
  matchLogContent.innerHTML = header + (eventsHtml || '<div class="match-event">Nema događaja.</div>');
}

/* ---------- Players UI ---------- */
function openDashboard() {
  managerPic.src = currentManager && currentManager.image ? currentManager.image : 'images/default.png';
  welcomeText.textContent = `Dobrodošli, ${currentManager.firstName || ''}!`;
  managerFullname.textContent = `${currentManager.firstName || ''} ${currentManager.lastName || ''}`;
  teamNameEl.innerHTML = currentTeam ? `<img src="${currentTeam.logo || 'images/default.png'}" style="width:26px;height:26px;margin-right:8px;vertical-align:middle">${escapeHtml(currentTeam.name)}` : '';

  if (currentTeam) tacticTabSelect.value = currentTeam.tactics || 'balanced';

  populateLeagueTable();
  populatePlayersGrid(currentTeam ? currentTeam.players : []);
  renderAcademy();
  refreshTransfersUI();
  refreshInboxUI();
  updateInboxBadge();
  showSection(dashboardSection);
}

function populatePlayersGrid(players) {
  playersGrid.innerHTML = '';
  if (!players || players.length === 0) {
    playersGrid.textContent = 'Nema igrača u timu.';
    avgStatsBox.innerHTML = '';
    return;
  }
  players.forEach(p => {
    const card = document.createElement('div');
    card.className = 'player-card';
    card.innerHTML = `
      <img src="${p.image || 'images/default.png'}" alt="${escapeHtml(p.name)}">
      <div style="flex:1; text-align:left;">
        <div style="font-weight:700">${escapeHtml(p.name)}</div>
        <div class="muted small">${escapeHtml(p.position)} • ${p.age}g</div>
      </div>
      <div class="player-details">
        Pozicija: ${escapeHtml(p.position)} <br>
        Godine: ${p.age || '-'} <br>
        Ocena: ⭐ ${p.rating} <br>
        Potencijal: ${p.potential || '-'} <br>
        Golovi: ${p.goals || 0} <br>
        Žuti: ${p.yellows || 0} • Crveni: ${p.reds || 0}
      </div>
    `;
    card.addEventListener('click', () => showPlayerModal(p));
    playersGrid.appendChild(card);
  });
  renderPlayerStats(players);
}
function renderPlayerStats(players) {
  const defenders = players.filter(p => p.position === 'Golman' || p.position === 'Odbrana');
  const mids = players.filter(p => p.position === 'Sredina');
  const forwards = players.filter(p => p.position === 'Napad');

  const avgOf = arr => arr.length ? (arr.reduce((s,p) => s + Number(p.rating), 0) / arr.length).toFixed(1) : '-';
  const best = players.reduce((bestSoFar, p) => (!bestSoFar || Number(p.rating) > Number(bestSoFar.rating)) ? p : bestSoFar, null);
  const countPos = pos => players.filter(p => p.position === pos).length;

  let warningHtml = '';
  const avail = currentTeam ? availableCounts(currentTeam) : null;
  if (currentTeam && !hasMinimumSquadWithSettings(currentTeam)) {
    warningHtml = `<p style="color:#ffb3b3"><strong>Upozorenje:</strong> Tim možda nema dovoljan sastav prema trenutno postavljenim pravilima. (Dostupno: GK ${avail.Golman}, total ${avail.total})</p>`;
  }

  avgStatsBox.innerHTML = `
    ${warningHtml}
    <h4>Statistika tima</h4>
    <p><strong>Prosek odbrane (GK+DF):</strong> ${avgOf(defenders)}</p>
    <p><strong>Prosek sredine (MF):</strong> ${avgOf(mids)}</p>
    <p><strong>Prosek napada (FW):</strong> ${avgOf(forwards)}</p>
    <p><strong>Najbolji igrač:</strong> ${best ? `${escapeHtml(best.name)} (${best.position}) — ${best.rating}` : '-'}</p>
    <p><strong>Igrača po pozicijama:</strong> GK ${countPos('Golman')} | DF ${countPos('Odbrana')} | MF ${countPos('Sredina')} | FW ${countPos('Napad')}</p>
  `;
}

/* Player modal */
function showPlayerModal(player) {
  if (!player) return;
  modalPlayerContent.innerHTML = `
    <h3>${escapeHtml(player.name)}</h3>
    <p>Pozicija: <strong>${escapeHtml(player.position)}</strong></p>
    <p>Godine: <strong>${player.age || '-'}</strong></p>
    <p>Ocena: <strong>${player.rating}</strong> (Potencijal: ${player.potential || '-'})</p>
    <p>Utakmica: <strong>${player.games_played || 0}</strong></p>
    <p>Golovi: <strong>${player.goals || 0}</strong></p>
    <p>Žuti kartoni: <strong>${player.yellows || 0}</strong></p>
    <p>Crveni kartoni: <strong>${player.reds || 0}</strong></p>
    <p>Suspenzija: <strong>${player.suspendedRounds || 0} kola</strong></p>
  `;
  showModal(modalPlayer);
}

/* ---------- Reset / delete ---------- */
function resetLeagueTable() {
  if (!confirm('Da li želite da resetujete tabelu (svi timovi 0 poena, sezona 1, kolo 1)?')) return;
  seasonNumber = 1;
  leagueTable = teamsData.map(t => makeLeagueRow(t.name));
  leagueTable.forEach(r => r.round = 1);
  teamsData.forEach(t => {
    t.players.forEach(p => { p.goals=0; p.yellows=0; p.reds=0; p.suspendedRounds=0; p.games_played=0; });
    t.academy = generateYouthForTeam(t, ACADEMY_DEFAULT_SIZE);
    t.promotionsThisSeason = 0;
    t.offersSentThisSeason = [];
  });
  inbox = [];
  allOffers = [];
  reservedFunds = 0;
  transactionHistory = [];
  saveAllState();
  populateLeagueTable();
  refreshTransfersUI();
  refreshInboxUI();
  renderAcademy();
  alert('Resetovano.');
}

function doDeleteAccount() {
  localStorage.removeItem('fm_manager');
  localStorage.removeItem('fm_teamName');
  localStorage.removeItem('fm_leagueTable');
  localStorage.removeItem('fm_tempManager');
  localStorage.removeItem('fm_inbox');
  localStorage.removeItem('fm_teams');
  localStorage.removeItem('fm_fixtures');
  localStorage.removeItem('fm_reserved');
  localStorage.removeItem('fm_seasonNumber');
  localStorage.removeItem('fm_settings');
  localStorage.removeItem('fm_transactions');
  localStorage.removeItem('fm_liveSession');
  localStorage.removeItem('fm_allOffers');

  currentManager = null; currentTeam = null; leagueTable = null; fixtures = null; teamsData = null; inbox = []; allOffers = []; reservedFunds = 0; seasonNumber = 1; settings = { minGK: DEFAULT_MIN_GK, minTotal: DEFAULT_MIN_TOTAL, need4: DEFAULT_NEED_4 }; transactionHistory = [];

  hideModal(modalDelete);
  dashboardSection.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  alert('Nalog i podaci uklonjeni lokalno i sezona je resetovana na 1.');
}

/* ---------- Retirement ---------- */
function removeRetiredPlayers() {
  teamsData.forEach(team => {
    const toRemove = [];
    team.players.forEach(p => {
      if (!p.is_retiring && p.age >= (p.retirement_age || 38)) p.is_retiring = true;
      if (p.is_retiring) toRemove.push(p.id);
    });
    toRemove.forEach(id => {
      const idx = team.players.findIndex(x => x.id === id);
      if (idx !== -1) {
        const pl = team.players.splice(idx,1)[0];
        if (currentTeam && team.name === currentTeam.name) {
          inbox.unshift({ id: uid(), type: 'retire', team: team.name, playerId: pl.id, playerName: pl.name, text: `${pl.name} (${team.name}) je završio karijeru (starost ${pl.age}).`, timestamp: Date.now(), _isNew:true });
        }
      }
    });
  });
}

/* ---------- Finance UI ---------- */
function renderFinance() {
  financeContent.innerHTML = '';
  transactionsList.innerHTML = '';
  if (!currentManager || !currentTeam) {
    financeContent.innerHTML = '<div class="muted">Nema menadžera ili tima.</div>'; return;
  }
  financeContent.innerHTML = `<div><strong>Tvoj tim - budžet:</strong> ${formatMoney(currentTeam.budget||0)}</div>
  <div class="muted small">Rezervisano za ponude: ${formatMoney(reservedFunds)}</div>`;
  if (transactionHistory.length === 0) transactionsList.innerHTML = '<div class="muted">Nema transakcija.</div>';
  else {
    transactionsList.innerHTML = transactionHistory.map(t => `<div>${new Date(t.timestamp).toLocaleString()} — ${escapeHtml(t.text)} (${t.amount>0?'+':''}${formatMoney(Math.abs(t.amount))})</div>`).join('');
  }
}

/* ---------- Helpers & UI ---------- */
function showSection(sectionEl) {
  [createManagerSection, leagueSelectSection, teamSelectSection, dashboardSection, settingsSection, mainMenu].forEach(s => s.classList.add('hidden'));
  sectionEl.classList.remove('hidden'); sectionEl.classList.add('fade-in');
}
function loadTacticsUI() {
  if (currentTeam) tacticTabSelect.value = currentTeam.tactics || 'balanced';
}

/* ---------- Sync manager budget with selected team ---------- */
function syncManagerWithTeamBudget() {
  if (currentTeam) {
    currentManager = currentManager || { firstName:'', lastName:'', image:'images/default.png', budget:0 };
    currentManager.budget = currentTeam.budget;
    managerBudgetInput.value = currentManager.budget;
    saveAllState();
  }
}

/* ---------- Final save hook ---------- */
window.addEventListener('beforeunload', () => {
  if (liveData && !liveData.applied) {
    const saved = { match: liveData.match, finalHome: liveData.finalHome, finalAway: liveData.finalAway, events: liveData.events, applied: false };
    localStorage.setItem('fm_liveSession', JSON.stringify(saved));
  }
  saveAllState();
});
