// The standalone catalog never contacts a companion on another origin.
const byId = id => document.getElementById(id);
const base = '/api/v1';
const names = {guide:'Installation guide', catalog:'Project catalog', api:'OpenAPI definition', release:'Remedy Launcher'};
const pending = ['downloading','verifying','queued','stopping'];
const controls = {
  available:['start'], queued:['pause','cancel'], downloading:['pause','cancel'],
  verifying:['cancel'], paused:['resume','cancel'], failed:['retry'], cancelled:['retry']
};
const labels = {start:'Prepare', pause:'Pause', resume:'Resume', retry:'Retry', cancel:'Cancel', install:'Stage file'};
const bytes = n => n < 1024 ? n+' B' : n < 1048576 ? (n/1024).toFixed(1)+' KB' : (n/1048576).toFixed(2)+' MB';
function element(tag, text, cls) {
  const value = document.createElement(tag);
  if (cls) value.className = cls;
  if (text) value.textContent = text;
  return value;
}

async function call(route, options) {
  const response = await fetch(base + route, {cache:'no-store', mode:'same-origin', ...options});
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Local API unavailable');
  return data;
}

export function connectDownloads() {
  const rows = byId('transfers');
  const feedback = byId('transferFeedback');
  let token, timer, generation = 0, active = null, wasTransferring=false;

  function paint(items) {
    const current = items.find(item => pending.includes(item.status));
    if(current&&!wasTransferring)document.dispatchEvent(new Event('remedy-download-start'));
    wasTransferring=Boolean(current);
    const completed = items.filter(item => item.status === 'ready').length;
    byId('dockCount').textContent = current ? 'Transferring' : completed ? completed + ' ready' : 'No active transfers';
    byId('dockFile').textContent = current?.file || (items.some(i=>i.status==='paused') ? 'Paused' : 'Open download manager');
    byId('dockSize').textContent = current ? bytes(current.received) + ' / ' + bytes(current.size) : 'Local session';
    byId('dockMeter').value = current ? current.size ? current.received/current.size : 0 : 0;
    const notifications=byId('notificationRows');notifications.replaceChildren();
    const visible=items.filter(i=>pending.includes(i.status)||['paused','ready','failed'].includes(i.status));
    if(!visible.length)notifications.textContent='No active or recent transfers.';
    for(const item of visible){
      const row=element('div','','notification-row');const title=element('strong',item.file);
      const meter=element('progress');meter.max=item.size||1;meter.value=item.received;meter.setAttribute('aria-label',item.file);
      row.append(title,element('small',item.status+' · '+bytes(item.received)+' / '+bytes(item.size)),meter);notifications.append(row);
    }
    byId('releaseNote').hidden = items.some(item => item.kind === 'managed');
    for (const item of items) {
      const {id, kind, file, status, size, received} = item;
      let row = byId('transfer-' + id);
      if (!row) {
        row = element('article', '', 'transfer');
        row.id = 'transfer-' + id;
        const info = element('div');
        const title = names[id] + (kind === 'managed' ? ' · ' + item.version + ' · ' + item.channel : '');
        const meter = element('progress');
        meter.setAttribute('aria-label', title);
        const hash = element('details');
        hash.append(element('summary', 'SHA-256'), element('code', item.sha256));
        info.append(element('strong', title), element('small', file), meter, element('span'), hash);
        row.append(info, element('div', '', 'transfer-buttons'));
        rows.append(row);
      }
      const meter = row.querySelector('progress');
      meter.max = size;
      meter.value = received;
      const state = status === 'ready' ? 'Verified' : status[0].toUpperCase() + status.slice(1);
      row.querySelector('span').textContent = item.error || state + ' · ' + bytes(received) + ' / ' + bytes(size);
      const buttons = row.lastElementChild;
      const key = status + (active || '');
      if (buttons.dataset.state === key) continue;
      buttons.dataset.state = key;
      buttons.replaceChildren();
      const actions = [...controls[status] || []];
      if (status === 'ready') {
        const save = element('a', 'Save file', 'small-button');
        save.href = base + '/downloads/' + id + '/file';
        save.download = file;
        buttons.append(save);
        if (kind === 'managed' && active !== [item.channel,item.version,item.platform,item.arch].join('-')) actions.push('install');
      }
      for (const action of actions) {
        const button = element('button', action === 'start' && kind === 'managed' ? 'Download' : labels[action], 'small-button');
        button.type = 'button';
        button.onclick = async () => {
          const headers = {'X-Remedy-Session':token};
          if (action === 'install') {
            if (!window.confirm('Stage ' + file + ' (' + item.version + ', ' + item.channel + ') in your user folder? This changes the active managed version. Nothing will run.')) return;
            headers['X-Remedy-Consent'] = 'install';
          }
          button.disabled = true;
          feedback.textContent = '';
          try {
            await call('/downloads/' + id + '/' + action, {method:'POST', headers});
            if (action === 'install') feedback.textContent = 'Managed file staged successfully.';
          } catch (e) {
            feedback.textContent = e.message;
          } finally {
            button.disabled = false;
            refresh();
          }
        };
        buttons.append(button);
      }
    }
    if (current) timer = setTimeout(refresh, 450);
  }

  async function refresh() {
    const turn = ++generation;
    clearTimeout(timer);
    try {
      if (location.hostname !== '127.0.0.1') throw Error('Standalone preview');
      if (!token) {
        const [health, session] = await Promise.all([call('/health'), call('/session')]);
        if (turn !== generation || health.service !== 'remedy-launcher-api') return;
        token = session.token;
        const {os, arch, format} = health.platform;
        byId('runtime').textContent = os + ' · ' + arch + (format ? ' · package target ' + format : '') + ' · v' + health.version;
      }
      const [{items}, state] = await Promise.all([call('/downloads'), call('/installation')]);
      if (turn !== generation) return;
      active = state.active;
      byId('managedVersion').textContent = active || 'No managed version active';
      const inventory=byId('installedRows');inventory.replaceChildren();
      inventory.append(element('div',active?'Active · '+active:'No managed file staged','notification-row'));
      if(state.previous)inventory.append(element('div','Previous · '+state.previous,'notification-row'));
      paint(items);
    } catch {
      if (turn !== generation) return;
      token = null;
      rows.replaceChildren();
      byId('notificationRows').textContent='Local manager offline.';byId('installedRows').textContent='Managed inventory unavailable. Start the local service.';
      byId('runtime').textContent = 'Run remedy-launcher serve and open its local address to use downloads.';
      byId('managedVersion').textContent = 'Managed state unavailable';
      byId('dockCount').textContent = 'Disconnected';
      byId('dockFile').textContent = 'Local manager offline';
      byId('dockSize').textContent = '';
      byId('dockMeter').value = 0;
    }
  }
  byId('refreshQueue').onclick = () => { token = null; feedback.textContent = ''; refresh(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
  return refresh;
}
