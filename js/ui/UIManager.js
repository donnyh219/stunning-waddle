export class UIManager {
  constructor(carDb, modDb, trackDb, onStart) {
    this.carSelect = document.getElementById('select-car');
    this.modSelect = document.getElementById('select-mod');
    this.trackSelect = document.getElementById('select-track');
    this.damageSelect = document.getElementById('select-damage');
    this.launchBtn = document.getElementById('btn-launch');

    this.populate(carDb, modDb, trackDb);
    this.launchBtn.addEventListener('click', () => {
      onStart({
        carId: parseInt(this.carSelect.value),
        modId: parseInt(this.modSelect.value),
        trackId: parseInt(this.trackSelect.value),
        damageMode: this.damageSelect.value
      });
      document.getElementById('menu-overlay').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      document.getElementById('mobile-controls').classList.remove('hidden');
    });
  }

  populate(cars, mods, tracks) {
    cars.forEach(c => this.carSelect.innerHTML += `<option value="${c.id}">${c.name} - Max: ${Math.round(c.topSpeed)} km/h</option>`);
    mods.forEach(m => this.modSelect.innerHTML += `<option value="${m.id}">${m.name}</option>`);
    tracks.forEach(t => this.trackSelect.innerHTML += `<option value="${t.id}">${t.name}</option>`);
  }

  updateHUD(player, rank, total) {
    const kmh = Math.round(Math.abs(player.speed) * 3.6);
    document.getElementById('hud-speed').innerText = kmh;
    document.getElementById('hud-gear').innerText = `GEAR: ${kmh > 0 ? Math.min(6, Math.floor(kmh / 45) + 1) : 'R'}`;
    document.getElementById('hud-damage').style.width = `${player.health}%`;
    document.getElementById('hud-damage').style.background = player.health > 40 ? '#00ff66' : '#ff2a2a';
    document.getElementById('hud-lap').innerText = `${player.currentLap} / 3`;
    document.getElementById('hud-pos').innerText = `${rank} / ${total}`;

    const nitroMeter = document.getElementById('hud-nitro');
    if (nitroMeter) {
      nitroMeter.style.width = `${player.nitro}%`;
      nitroMeter.classList.toggle('active', Boolean(player.nitroActive));
    }
  }
}
