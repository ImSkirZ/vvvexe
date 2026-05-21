const state = {
  guilds: [],
  selectedGuildId: null
};

const els = {
  runtimeTitle: document.getElementById('runtime-title'),
  runtimeSubtitle: document.getElementById('runtime-subtitle'),
  guildList: document.getElementById('guild-list'),
  refreshGuilds: document.getElementById('refresh-guilds'),
  refreshRuntime: document.getElementById('refresh-runtime'),
  snapshotGrid: document.getElementById('snapshot-grid'),
  guildJson: document.getElementById('guild-json'),
  setupJson: document.getElementById('setup-json'),
  prefixForm: document.getElementById('prefix-form'),
  prefixInput: document.getElementById('prefix-input'),
  welcomeForm: document.getElementById('welcome-form'),
  welcomeChannel: document.getElementById('welcome-channel'),
  welcomeMessage: document.getElementById('welcome-message'),
  actionStatus: document.getElementById('action-status')
};

async function api(path, options = {}) {
  const apiBaseUrl = String(window.DASHBOARD_CONFIG?.apiBaseUrl || '').trim().replace(/\/+$/, '');
  const targetUrl = `${apiBaseUrl}${path}`;
  const response = await fetch(targetUrl, {
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `http_${response.status}`);
  }
  return payload;
}

function setRuntime(runtime = {}) {
  els.runtimeTitle.textContent = runtime?.bot?.ready
    ? `Bot listo: ${runtime?.bot?.username || 'unknown'}`
    : 'Bot no listo aun';
  els.runtimeSubtitle.textContent = [
    `Guilds: ${runtime?.bot?.guildCount || 0}`,
    `Mongo: ${runtime?.mongo?.readyState || 0}`,
    `Dashboard: ${runtime?.dashboard?.publicUrl || runtime?.dashboard?.host || 'local'}`
  ].join(' | ');
}

function renderGuilds() {
  els.guildList.innerHTML = '';
  if (!state.guilds.length) {
    els.guildList.innerHTML = '<p class="muted">No hay guilds visibles todavia.</p>';
    return;
  }

  for (const guild of state.guilds) {
    const button = document.createElement('button');
    button.className = `guild-item${guild.id === state.selectedGuildId ? ' active' : ''}`;
    button.innerHTML = `
      <strong>${guild.name}</strong>
      <div class="muted">${guild.id}</div>
      <div class="muted">${guild.memberCount || 0} miembros</div>
    `;
    button.addEventListener('click', () => selectGuild(guild.id));
    els.guildList.appendChild(button);
  }
}

function renderSnapshot(snapshot = {}) {
  const cards = [
    ['Autoroles', snapshot?.autoRoles?.joinRoleCount || 0, snapshot?.autoRoles?.enabled ? 'ON' : 'OFF'],
    ['TempVC', snapshot?.tempVoice?.activeRooms || 0, snapshot?.tempVoice?.enabled ? 'ON' : 'OFF'],
    ['Logs', snapshot?.logs?.configuredRoutes || 0, snapshot?.logs?.enabled ? 'ON' : 'OFF'],
    ['Welcome', snapshot?.welcome?.enabled ? 1 : 0, snapshot?.welcome?.dmEnabled ? 'DM ON' : 'DM OFF'],
    ['Verification', snapshot?.verification?.enabled ? 1 : 0, snapshot?.verification?.enabled ? 'ON' : 'OFF'],
    ['Tickets', snapshot?.tickets?.enabled ? 1 : 0, snapshot?.tickets?.enabled ? 'ON' : 'OFF']
  ];

  els.snapshotGrid.innerHTML = cards.map(([label, value, meta]) => `
    <div class="snapshot-card">
      <strong>${value}</strong>
      <div>${label}</div>
      <div class="muted">${meta}</div>
    </div>
  `).join('');
}

async function loadRuntime() {
  const payload = await api('/api/runtime');
  setRuntime(payload.runtime);
}

async function loadGuilds() {
  const payload = await api('/api/guilds');
  state.guilds = payload.guilds || [];
  if (!state.selectedGuildId && state.guilds[0]) {
    state.selectedGuildId = state.guilds[0].id;
  }
  renderGuilds();
  if (state.selectedGuildId) {
    await loadGuildDetail(state.selectedGuildId);
  }
}

async function loadGuildDetail(guildId) {
  const [guildPayload, setupPayload] = await Promise.all([
    api(`/api/guilds/${guildId}`),
    api(`/api/guilds/${guildId}/setup`)
  ]);

  state.selectedGuildId = guildId;
  renderGuilds();
  renderSnapshot(guildPayload.snapshot || {});
  els.guildJson.textContent = JSON.stringify(guildPayload, null, 2);
  els.setupJson.textContent = JSON.stringify(setupPayload, null, 2);

  const prefix = setupPayload?.setup?.guild?.prefix || '!';
  els.prefixInput.value = prefix;
  els.welcomeChannel.value = setupPayload?.setup?.guild?.welcomeChannelId || '';
  els.welcomeMessage.value = setupPayload?.setup?.guild?.welcomeMessage || '';
}

async function selectGuild(guildId) {
  await loadGuildDetail(guildId);
}

async function postAction(action, body = null) {
  if (!state.selectedGuildId) return;
  els.actionStatus.textContent = `Ejecutando ${action}...`;
  try {
    await api(`/api/guilds/${state.selectedGuildId}/actions/${action}`, {
      method: 'POST',
      body: JSON.stringify(body || {})
    });
    els.actionStatus.textContent = `${action} ok`;
    await loadGuildDetail(state.selectedGuildId);
  } catch (error) {
    els.actionStatus.textContent = `${action} fallo: ${error.message}`;
  }
}

els.refreshRuntime.addEventListener('click', () => loadRuntime().catch((error) => {
  els.runtimeSubtitle.textContent = error.message;
}));

els.refreshGuilds.addEventListener('click', () => loadGuilds().catch((error) => {
  els.actionStatus.textContent = error.message;
}));

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => postAction(button.dataset.action));
});

els.prefixForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.selectedGuildId) return;
  try {
    await api(`/api/guilds/${state.selectedGuildId}/setup/prefix`, {
      method: 'POST',
      body: JSON.stringify({ prefix: els.prefixInput.value })
    });
    els.actionStatus.textContent = 'Prefix actualizado';
    await loadGuildDetail(state.selectedGuildId);
  } catch (error) {
    els.actionStatus.textContent = error.message;
  }
});

els.welcomeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.selectedGuildId) return;
  try {
    await api(`/api/guilds/${state.selectedGuildId}/setup/welcome`, {
      method: 'POST',
      body: JSON.stringify({
        channel: els.welcomeChannel.value,
        message: els.welcomeMessage.value
      })
    });
    els.actionStatus.textContent = 'Welcome actualizado';
    await loadGuildDetail(state.selectedGuildId);
  } catch (error) {
    els.actionStatus.textContent = error.message;
  }
});

Promise.all([loadRuntime(), loadGuilds()]).catch((error) => {
  els.runtimeTitle.textContent = 'Dashboard no disponible';
  els.runtimeSubtitle.textContent = error.message;
});
