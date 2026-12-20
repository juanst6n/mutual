// @ts-nocheck
// Generated from the chiptune synthesis of the 14 mood tiles. Do not edit by hand.

function sound_sol(ctx) {
    var now = ctx.currentTime + 0.03
    var master = ctx.createGain(); master.gain.value = 1.15
    var comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.18
    var warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 7800; warm.Q.value = 0.4
    master.connect(warm); warm.connect(comp); comp.connect(ctx.destination)
    var echo = ctx.createDelay(0.5); echo.delayTime.value = 0.15
    var fb = ctx.createGain(); fb.gain.value = 0.34
    var wet = ctx.createGain(); wet.gain.value = 0.3
    var damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 3600
    echo.connect(damp); damp.connect(fb); fb.connect(echo); damp.connect(wet); wet.connect(master)
    var bus = ctx.createGain(); bus.connect(master); bus.connect(echo)
    var pulse25 = ctx.createPeriodicWave(new Float32Array(33), (function () {
      var a = new Float32Array(33), d = 0.25
      for (var n = 1; n < 33; n++) a[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d)
      return a
    })())
    function env(g, t, a, peak, hold, rel) {
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(peak, t + a)
      g.gain.setValueAtTime(peak, t + a + hold)
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel)
    }
    function voice(type, wave, f, t, a, peak, hold, rel, detune, pan) {
      var o = ctx.createOscillator(), g = ctx.createGain()
      if (wave) o.setPeriodicWave(wave); else o.type = type
      o.frequency.setValueAtTime(f, t); o.detune.value = detune || 0
      env(g, t, a, peak, hold, rel)
      var node = g
      if (ctx.createStereoPanner) { var pn = ctx.createStereoPanner(); pn.pan.value = pan || 0; g.connect(pn); node = pn }
      o.connect(g); node.connect(bus)
      o.start(t); o.stop(t + a + hold + rel + 0.05)
      return o
    }
    function bell(f, t, peak, len) {
      var c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain()
      c.frequency.value = f; m.frequency.value = f * 3.5
      mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + len)
      m.connect(mg); mg.connect(c.frequency)
      env(g, t, 0.004, peak, 0.02, len)
      c.connect(g); g.connect(bus)
      c.start(t); m.start(t); c.stop(t + len + 0.1); m.stop(t + len + 0.1)
    }
    var N = [523.25, 659.25, 783.99, 1046.5], step = 0.1
    for (var i = 0; i < 4; i++) {
      var t = now + i * step, last = i === 3
      voice(null, pulse25, N[i], t, 0.004, 0.2, last ? 0.2 : 0.055, last ? 0.5 : 0.06, 0, -0.35 + i * 0.23)
      voice('triangle', null, N[i] / 2, t, 0.004, 0.2, last ? 0.2 : 0.055, last ? 0.5 : 0.06, 5, 0)
      bell(N[i] * 2, t, 0.07, last ? 0.9 : 0.22)
    }
    voice('triangle', null, 130.81, now, 0.004, 0.3, 0.3, 0.15, 0, 0)
    voice('triangle', null, 196, now + 0.3, 0.004, 0.22, 0.2, 0.5, 0, 0)
    var t5 = now + 0.4
    ;[2093, 2637, 3136].forEach(function (f, j) { bell(f, t5 + 0.07 + j * 0.06, 0.04, 0.55) })
  }
function kit(ctx, GAIN) {
  var K = { ctx: ctx }, t0 = ctx.currentTime + 0.03
  K.t0 = t0
  var master = ctx.createGain(); master.gain.value = GAIN
  var comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.18
  var warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 7800; warm.Q.value = 0.4
  master.connect(warm); warm.connect(comp); comp.connect(ctx.destination)
  var echo = ctx.createDelay(1); echo.delayTime.value = 0.15
  var fb = ctx.createGain(); fb.gain.value = 0.34
  var wet = ctx.createGain(); wet.gain.value = 0.3
  var damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 3600
  echo.connect(damp); damp.connect(fb); fb.connect(echo); damp.connect(wet); wet.connect(master)
  var bus = ctx.createGain(); bus.connect(master); bus.connect(echo)
  var dry = ctx.createGain(); dry.connect(master)
  K.echo = function (d, f, w) { echo.delayTime.value = d; fb.gain.value = f; wet.gain.value = w }
  var pws = {}
  K.pw = function (d) {
    if (pws[d]) return pws[d]
    var a = new Float32Array(33)
    for (var n = 1; n < 33; n++) a[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d)
    return (pws[d] = ctx.createPeriodicWave(new Float32Array(33), a))
  }
  K.env = function (g, t, a, pk, hold, rel) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(pk, t + a)
    g.gain.setValueAtTime(pk, t + a + hold)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel)
  }
  K.v = function (o) {
    var osc = ctx.createOscillator(), g = ctx.createGain(), t = o.t
    if (o.duty) osc.setPeriodicWave(K.pw(o.duty)); else osc.type = o.type || 'square'
    osc.frequency.setValueAtTime(o.f, t)
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.gd || (o.a || 0.004) + (o.hold || 0) + (o.rel || 0.1)))
    if (o.f3) osc.frequency.exponentialRampToValueAtTime(o.f3, t + (o.gd2 || 0.2) + (o.gd || 0))
    osc.detune.value = o.det || 0
    var a = o.a === undefined ? 0.004 : o.a, hold = o.hold || 0, rel = o.rel || 0.08
    K.env(g, t, a, o.pk === undefined ? 0.2 : o.pk, hold, rel)
    var out = g
    if (o.vib) {
      var l = ctx.createOscillator(), lg = ctx.createGain()
      l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency)
      l.start(t); l.stop(t + a + hold + rel + 0.05)
    }
    if (o.lp) {
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 1
      f.frequency.setValueAtTime(o.lp[0], t)
      if (o.lp[1]) f.frequency.exponentialRampToValueAtTime(o.lp[1], t + a + hold + rel * 0.6)
      if (o.lp[2]) f.frequency.exponentialRampToValueAtTime(o.lp[2], t + a + hold + rel)
      osc.connect(f); f.connect(g)
    } else osc.connect(g)
    if (ctx.createStereoPanner) { var pn = ctx.createStereoPanner(); pn.pan.value = o.pan || 0; g.connect(pn); out = pn }
    out.connect(o.dry ? dry : bus)
    osc.start(t); osc.stop(t + a + hold + rel + 0.05)
  }
  K.bell = function (f, t, pk, len, ratio) {
    var c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain()
    c.frequency.value = f; m.frequency.value = f * (ratio || 3.5)
    mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + len)
    m.connect(mg); mg.connect(c.frequency)
    K.env(g, t, 0.004, pk, 0.02, len)
    c.connect(g); g.connect(bus)
    c.start(t); m.start(t); c.stop(t + len + 0.1); m.stop(t + len + 0.1)
  }
  var nb = null
  K.noise = function (t, len, pk, hp, lp, rel) {
    if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
    var s = ctx.createBufferSource(); s.buffer = nb; s.loop = true
    var h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp || 200
    var l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp || 8000
    var g = ctx.createGain(); K.env(g, t, 0.002, pk, 0, rel || len)
    s.connect(h); h.connect(l); l.connect(g); g.connect(bus)
    s.start(t); s.stop(t + len + 0.05)
  }
  K.kick = function (t, pk) {
    var o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12)
    K.env(g, t, 0.002, pk || 0.5, 0, 0.16); o.connect(g); g.connect(dry); o.start(t); o.stop(t + 0.25)
  }
  return K
}
function sound_tarta(K) {
  var t = K.t0, n = [392, 523.25, 659.25, 783.99], st = [0, 0.11, 0.22, 0.33]
  for (var i = 0; i < 4; i++) {
    var last = i === 3
    K.v({ t: t + st[i], duty: 0.25, f: n[i], a: 0.004, pk: 0.2, hold: last ? 0.2 : 0.05, rel: last ? 0.1 : 0.05, vib: last ? [7, 5] : null, pan: -0.3 + i * 0.2 })
    K.v({ t: t + st[i], type: 'sawtooth', f: n[i] / 2, a: 0.01, pk: 0.1, hold: last ? 0.2 : 0.05, rel: last ? 0.1 : 0.05, lp: [1400, 3600, 900] })
  }
  K.v({ t: t + 0.6, duty: 0.5, f: 783.99, f2: 466, gd: 0.26, a: 0.01, pk: 0.14, hold: 0.2, rel: 0.1, vib: [9, 8] })
  K.v({ t: t, type: 'triangle', f: 130.81, a: 0.004, pk: 0.3, hold: 0.25, rel: 0.1 })
  K.v({ t: t + 0.33, type: 'triangle', f: 98, a: 0.004, pk: 0.28, hold: 0.3, rel: 0.2 })
  K.noise(t + 0.9, 0.5, 0.09, 5000, 12000, 0.45)
  K.bell(2093, t + 0.9, 0.06, 0.6); K.bell(2637, t + 0.97, 0.05, 0.6)
}
const gain_tarta = 1.356
function sound_corazon(K) {
  var t = K.t0
  K.kick(t + 0.02, 0.9); K.v({ t: t + 0.02, type: 'triangle', f: 110, f2: 70, gd: 0.12, a: 0.003, pk: 0.3, hold: 0, rel: 0.14, dry: true })
  K.kick(t + 0.22, 0.75); K.v({ t: t + 0.22, type: 'triangle', f: 120, f2: 75, gd: 0.12, a: 0.003, pk: 0.26, hold: 0, rel: 0.14, dry: true })
  var n = [1318.5, 1568, 2093, 2637]
  for (var i = 0; i < 4; i++) { K.bell(n[i], t + 0.52 + i * 0.09, 0.08, 0.8); K.v({ t: t + 0.52 + i * 0.09, type: 'sine', f: n[i] / 2, a: 0.004, pk: 0.1, hold: 0.04, rel: 0.4, pan: -0.4 + i * 0.27 }) }
}
const gain_corazon = 0.780
function sound_llama(K) {
  var t = K.t0
  K.noise(t, 0.5, 0.16, 500, 7000, 0.45)
  K.v({ t: t, type: 'sawtooth', f: 180, f2: 1800, gd: 0.38, a: 0.008, pk: 0.14, hold: 0.28, rel: 0.12, lp: [900, 6000, 6000] })
  K.v({ t: t + 0.05, duty: 0.25, f: 360, f2: 2700, gd: 0.34, a: 0.008, pk: 0.12, hold: 0.24, rel: 0.1 })
  K.v({ t: t, type: 'triangle', f: 65, f2: 130, gd: 0.4, a: 0.01, pk: 0.3, hold: 0.3, rel: 0.12 })
  var n = [784, 988, 1175, 1568, 1976]
  for (var i = 0; i < 5; i++) K.v({ t: t + 0.4 + i * 0.055, duty: 0.125, f: n[i], a: 0.003, pk: 0.17, hold: 0.025, rel: 0.05, pan: -0.3 + i * 0.15 })
  K.bell(2637, t + 0.7, 0.07, 0.55); K.bell(3136, t + 0.76, 0.05, 0.5)
}
const gain_llama = 1.361
function sound_nube(K) {
  var t = K.t0
  K.echo(0.2, 0.3, 0.32)
  K.bell(2637, t, 0.05, 0.5)
  K.v({ t: t + 0.04, type: 'sine', f: 1900, f2: 620, gd: 1.0, a: 0.04, pk: 0.22, hold: 0.45, rel: 0.5, vib: [5.5, 14] })
  K.v({ t: t + 0.08, type: 'triangle', f: 950, f2: 310, gd: 1.0, a: 0.05, pk: 0.1, hold: 0.4, rel: 0.5, vib: [5.5, 7], pan: 0.3 })
  K.noise(t + 0.04, 0.9, 0.025, 3500, 9000, 0.8)
  K.bell(1318.5, t + 0.95, 0.04, 0.8)
}
const gain_nube = 1.730
function sound_fantasma(K) {
  var t = K.t0
  K.echo(0.15, 0.25, 0.25)
  K.v({ t: t, duty: 0.5, f: 196, f2: 880, gd: 0.5, a: 0.01, pk: 0.17, hold: 0.45, rel: 0.05, vib: [7, 8] })
  K.v({ t: t + 0.5, duty: 0.5, f: 880, f2: 150, gd: 0.7, a: 0.01, pk: 0.17, hold: 0.62, rel: 0.1, vib: [9, 14] })
  K.v({ t: t, type: 'triangle', f: 98, f2: 440, gd: 0.5, a: 0.01, pk: 0.14, hold: 0.45, rel: 0.05 })
  K.v({ t: t + 0.5, type: 'triangle', f: 440, f2: 75, gd: 0.7, a: 0.01, pk: 0.14, hold: 0.62, rel: 0.1 })
  K.v({ t: t + 1.35, duty: 0.25, f: 330, f2: 990, gd: 0.12, a: 0.004, pk: 0.14, hold: 0.06, rel: 0.12 })
  K.bell(1975, t + 1.42, 0.05, 0.45)
}
const gain_fantasma = 2.204
function sound_taza(K) {
  var t = K.t0
  K.echo(0.12, 0.28, 0.25)
  K.noise(t, 0.5, 0.05, 4000, 11000, 0.45)
  var n = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568]
  var at = [0, 0.13, 0.25, 0.35, 0.44, 0.52, 0.59, 0.65, 0.70]
  for (var i = 0; i < n.length; i++) {
    K.v({ t: t + at[i], duty: 0.25, f: n[i], a: 0.003, pk: 0.16, hold: 0.03, rel: 0.05, pan: (i % 2 ? 0.3 : -0.3) })
    if (i % 2 === 0) K.v({ t: t + at[i], type: 'triangle', f: n[i] / 4, a: 0.003, pk: 0.22, hold: 0.04, rel: 0.05 })
  }
  K.v({ t: t + 0.76, duty: 0.125, f: 2093, a: 0.004, pk: 0.15, hold: 0.3, rel: 0.25, vib: [10, 12] })
  K.bell(4186, t + 0.76, 0.06, 0.5); K.bell(3136, t + 0.82, 0.05, 0.5)
}
const gain_taza = 1.974
function sound_arcoiris(K) {
  var t = K.t0
  K.echo(0.18, 0.3, 0.3)
  var n = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349, 2637]
  for (var i = 0; i < n.length; i++) {
    var tt = t + i * 0.075
    K.bell(n[i], tt, 0.075, 0.55); K.v({ t: tt, type: 'triangle', f: n[i] / 2, a: 0.004, pk: 0.09, hold: 0.03, rel: 0.2, pan: -0.5 + i * 0.14 })
  }
  K.bell(3136, t + 0.62, 0.06, 0.8); K.bell(3951, t + 0.7, 0.04, 0.9)
  K.v({ t: t + 0.6, duty: 0.25, f: 1046.5, a: 0.01, pk: 0.1, hold: 0.25, rel: 0.4 })
}
const gain_arcoiris = 2.688
function sound_trebol(K) {
  var t = K.t0
  K.echo(0.14, 0.28, 0.28)
  var n = [523.25, 659.25, 783.99, 1046.5], at = [0, 0.09, 0.18, 0.32]
  for (var i = 0; i < 4; i++) {
    var last = i === 3
    K.v({ t: t + at[i], duty: 0.25, f: n[i], a: 0.004, pk: 0.19, hold: last ? 0.34 : 0.05, rel: last ? 0.3 : 0.05, vib: last ? [6, 5] : null, pan: -0.3 + i * 0.2 })
    K.v({ t: t + at[i], type: 'sawtooth', f: n[i], a: 0.01, pk: 0.07, hold: last ? 0.34 : 0.05, rel: last ? 0.3 : 0.05, lp: [1600, 4000, 1200] })
    K.v({ t: t + at[i], type: 'triangle', f: n[i] / 2, a: 0.004, pk: 0.16, hold: last ? 0.34 : 0.05, rel: last ? 0.3 : 0.05 })
  }
  K.v({ t: t + 0.32, duty: 0.125, f: 1318.5, a: 0.01, pk: 0.09, hold: 0.34, rel: 0.3 })
  K.v({ t: t + 0.32, duty: 0.125, f: 1568, a: 0.01, pk: 0.08, hold: 0.34, rel: 0.3 })
  K.bell(2093, t + 0.34, 0.06, 0.8); K.bell(3136, t + 0.46, 0.05, 0.7); K.noise(t + 0.32, 0.4, 0.05, 6000, 12000, 0.35)
}
const gain_trebol = 1.796
function sound_gato(K) {
  var t = K.t0
  K.echo(0.12, 0.22, 0.2)
  K.noise(t, 0.08, 0.025, 2500, 9000, 0.08)
  K.v({ t: t + 0.03, duty: 0.25, f: 560, f2: 1010, gd: 0.17, f3: 640, gd2: 0.5, a: 0.02, pk: 0.2, hold: 0.52, rel: 0.12, vib: [7, 14], lp: [900, 2800, 1100], q: 4 })
  K.v({ t: t + 0.03, duty: 0.5, f: 565, f2: 1020, gd: 0.17, f3: 645, gd2: 0.5, a: 0.02, pk: 0.12, hold: 0.52, rel: 0.12, vib: [7, 14], det: 9, lp: [1100, 3400, 1300], q: 3 })
  K.v({ t: t + 0.03, type: 'triangle', f: 280, f2: 505, gd: 0.17, f3: 320, gd2: 0.5, a: 0.02, pk: 0.1, hold: 0.52, rel: 0.12, vib: [7, 7] })
  K.v({ t: t + 0.95, duty: 0.25, f: 880, f2: 1320, gd: 0.07, a: 0.003, pk: 0.1, hold: 0.04, rel: 0.1 })
}
const gain_gato = 2.298
function sound_bizum(K) {
  var t = K.t0
  K.echo(0.13, 0.3, 0.3)
  K.noise(t, 0.05, 0.05, 5000, 12000, 0.05)
  K.v({ t: t, duty: 0.25, f: 783.99, a: 0.003, pk: 0.2, hold: 0.06, rel: 0.04 })
  K.v({ t: t, type: 'triangle', f: 392, a: 0.003, pk: 0.18, hold: 0.06, rel: 0.04 })
  K.bell(1567.98, t, 0.05, 0.2)
  K.v({ t: t + 0.09, duty: 0.25, f: 1174.66, a: 0.003, pk: 0.2, hold: 0.28, rel: 0.4, vib: [6, 3] })
  K.v({ t: t + 0.09, duty: 0.125, f: 2349.3, a: 0.003, pk: 0.07, hold: 0.2, rel: 0.4 })
  K.v({ t: t + 0.09, type: 'triangle', f: 587.33, a: 0.003, pk: 0.18, hold: 0.28, rel: 0.4 })
  K.bell(2349.3, t + 0.09, 0.07, 0.9); K.bell(3520, t + 0.16, 0.04, 0.7)
}
const gain_bizum = 1.972
function sound_osito(K) {
  var t = K.t0
  K.echo(0.18, 0.34, 0.34)
  var n = [783.99, 987.77, 1174.66], at = [0, 0.17, 0.34]
  for (var i = 0; i < 3; i++) {
    var last = i === 2
    K.v({ t: t + at[i], type: 'sine', f: n[i], a: 0.012, pk: 0.22, hold: last ? 0.3 : 0.1, rel: last ? 0.45 : 0.14, pan: -0.25 + i * 0.25 })
    K.v({ t: t + at[i], type: 'triangle', f: n[i] / 2, a: 0.012, pk: 0.13, hold: last ? 0.3 : 0.1, rel: last ? 0.45 : 0.14 })
    K.bell(n[i] * 2, t + at[i], 0.035, last ? 0.9 : 0.35, 2)
    K.v({ t: t + at[i], duty: 0.5, f: n[i], a: 0.02, pk: 0.04, hold: last ? 0.3 : 0.1, rel: 0.2, lp: [1200, 1500, 900] })
  }
}
const gain_osito = 1.504
function sound_fatal(K) {
  var t = K.t0
  K.echo(0.14, 0.26, 0.24)
  var n = [1046.5, 880, 698.46, 587.33], at = [0, 0.13, 0.26, 0.39]
  for (var i = 0; i < 4; i++) {
    K.v({ t: t + at[i], duty: 0.25, f: n[i], a: 0.004, pk: 0.18, hold: 0.07, rel: 0.05 })
    K.v({ t: t + at[i], type: 'triangle', f: n[i] / 2, a: 0.004, pk: 0.14, hold: 0.07, rel: 0.05 })
  }
  K.v({ t: t + 0.54, duty: 0.5, f: 392, f2: 300, gd: 0.5, a: 0.01, pk: 0.17, hold: 0.45, rel: 0.12, vib: [6, 16] })
  K.v({ t: t + 0.54, duty: 0.5, f: 415.3, f2: 316, gd: 0.5, a: 0.01, pk: 0.15, hold: 0.45, rel: 0.12, vib: [5, 16] })
  K.v({ t: t + 0.54, type: 'triangle', f: 130, f2: 98, gd: 0.5, a: 0.01, pk: 0.2, hold: 0.45, rel: 0.12 })
  K.v({ t: t + 1.15, duty: 0.25, f: 220, f2: 110, gd: 0.18, a: 0.004, pk: 0.13, hold: 0.1, rel: 0.1 })
}
const gain_fatal = 1.571
function sound_bola(K) {
  var t = K.t0, st = 0.2143
  K.echo(0.21, 0.2, 0.16)
  var kick = [0, 3, 4, 7], snare = [2, 6], bass = [65.41, 65.41, 0, 98, 65.41, 0, 73.42, 98], mel = [0, 0, 0, 0, 523.25, 659.25, 587.33, 783.99]
  for (var i = 0; i < 8; i++) {
    var tt = t + i * st
    if (kick.indexOf(i) >= 0) K.kick(tt, 0.85)
    if (snare.indexOf(i) >= 0) { K.noise(tt, 0.14, 0.14, 1400, 9000, 0.12); K.v({ t: tt, type: 'triangle', f: 210, f2: 140, gd: 0.08, a: 0.002, pk: 0.14, hold: 0, rel: 0.09, dry: true }) }
    K.noise(tt + (i % 2 ? 0 : 0.0), 0.04, i % 2 ? 0.06 : 0.035, 7000, 12000, 0.04)
    if (bass[i]) K.v({ t: tt, duty: 0.5, f: bass[i] * 2, a: 0.004, pk: 0.2, hold: st * 0.55, rel: 0.05, lp: [900, 500, 500], dry: true })
    if (mel[i]) K.v({ t: tt, duty: 0.125, f: mel[i], a: 0.004, pk: 0.15, hold: st * 0.5, rel: 0.07, pan: 0.2 })
  }
  K.bell(2093, t + 7.5 * st, 0.05, 0.5)
}
const gain_bola = 0.678
function sound_tiritando(K) {
  var t = K.t0
  K.echo(0.12, 0.22, 0.2)
  var bursts = [0, 0.78, 1.62], n = [13, 13, 15]
  for (var b = 0; b < 3; b++) {
    for (var i = 0; i < n[b]; i++) {
      var tt = t + bursts[b] + i * 0.043 + (i % 3 === 1 ? 0.004 : 0), v = 0.7 + 0.3 * ((i * 7) % 5) / 4
      K.noise(tt, 0.03, 0.2 * v, 2200, 10000, 0.024)
      K.v({ t: tt, type: 'square', f: 2300 + (i % 4) * 90, f2: 1300, gd: 0.02, a: 0.001, pk: 0.09 * v, hold: 0, rel: 0.02, pan: (i % 2 ? 0.3 : -0.3) })
      K.v({ t: tt, type: 'triangle', f: 520, f2: 330, gd: 0.03, a: 0.002, pk: 0.1 * v, hold: 0, rel: 0.03, dry: true })
    }
    K.v({ t: t + bursts[b] - 0.02, duty: 0.25, f: 392 - b * 30, a: 0.01, pk: 0.07, hold: n[b] * 0.043, rel: 0.1, vib: [26, 22], lp: [1400, 900, 700] })
  }
  K.v({ t: t + 2.45, duty: 0.5, f: 659.25, f2: 392, gd: 0.4, a: 0.01, pk: 0.12, hold: 0.35, rel: 0.2, vib: [14, 12] })
  K.bell(1567.98, t + 2.5, 0.035, 0.5, 2)
}
const gain_tiritando = 1.909
function sound_tono(K) {
  var t = K.t0
  K.echo(0.2, 0.3, 0.26)
  K.bell(2637, t, 0.06, 0.45, 2.4)
  K.bell(3136, t + 0.03, 0.04, 0.35, 2.4)
  var n = [[523.25, 466.16], [466.16, 415.3], [392, 440], [440, 349.23], [349.23, 392], [392, 293.66]], at = [0.16, 0.5, 0.86, 1.22, 1.58, 1.94]
  for (var i = 0; i < n.length; i++) {
    var last = i === n.length - 1
    K.v({ t: t + at[i], duty: 0.5, f: n[i][0], f2: n[i][1], gd: 0.3, a: 0.01, pk: 0.17, hold: 0.27, rel: last ? 0.3 : 0.08, vib: [5.5, 20], lp: [2200, 1400, 900], pan: (i % 2 ? 0.25 : -0.25) })
    K.v({ t: t + at[i], type: 'triangle', f: n[i][0] / 2 * 1.012, f2: n[i][1] / 2, gd: 0.3, a: 0.01, pk: 0.12, hold: 0.27, rel: last ? 0.3 : 0.08, vib: [4.5, 9] })
  }
  var hics = [0.57, 1.7]
  for (var h = 0; h < 2; h++) {
    var tt = t + hics[h]
    K.v({ t: tt, type: 'square', f: 880, f2: 330, gd: 0.07, a: 0.002, pk: 0.17, hold: 0.02, rel: 0.05, dry: true })
    K.noise(tt, 0.05, 0.1, 900, 4500, 0.05)
    K.v({ t: tt + 0.075, type: 'square', f: 1250, f2: 700, gd: 0.04, a: 0.002, pk: 0.09, hold: 0, rel: 0.04 })
  }
  K.v({ t: t + 2.0, duty: 0.25, f: 196, f2: 130.8, gd: 0.4, a: 0.01, pk: 0.12, hold: 0.22, rel: 0.2, vib: [6, 14] })
}
const gain_tono = 1.578


function sound_zombie(K) {
  var t = K.t0
  K.echo(0.22, 0.3, 0.24)
  var steps = [0.05, 0.55, 1.05, 1.55]
  for (var i = 0; i < steps.length; i++) K.noise(t + steps[i], 0.09, 0.12, 120, 900, 0.08)
  K.v({ t: t + 0.1, type: 'sawtooth', f: 196, f2: 147, gd: 0.9, a: 0.08, pk: 0.13, hold: 0.6, rel: 0.4, vib: [5, 9], lp: [900, 600, 400] })
  K.v({ t: t + 1.15, type: 'sawtooth', f: 174.6, f2: 110, gd: 1.0, a: 0.08, pk: 0.13, hold: 0.7, rel: 0.5, vib: [4, 11], lp: [800, 500, 300] })
  K.v({ t: t + 0.1, type: 'triangle', f: 98, f2: 73.4, gd: 0.9, a: 0.08, pk: 0.1, hold: 0.6, rel: 0.4 })
  K.v({ t: t + 2.35, duty: 0.25, f: 523.25, f2: 392, gd: 0.25, a: 0.01, pk: 0.09, hold: 0.06, rel: 0.25 })
  K.v({ t: t + 2.6, duty: 0.25, f: 659.25, f2: 698.46, gd: 0.2, a: 0.01, pk: 0.09, hold: 0.1, rel: 0.4 })
}
const gain_zombie = 1.4
function sound_remojo(K) {
  var t = K.t0
  K.echo(0.18, 0.36, 0.3)
  var drops = [0, 0.18, 0.31, 0.52, 0.66, 0.9, 1.02, 1.21, 1.4, 1.55]
  for (var i = 0; i < drops.length; i++) { var f = [1568, 1318.5, 1760, 1174.7, 2093][i % 5]; K.v({ t: t + drops[i], type: 'sine', f: f * 1.4, f2: f, gd: 0.05, a: 0.002, pk: 0.12, hold: 0.01, rel: 0.12, pan: (i % 2 ? 0.4 : -0.4) }) }
  K.noise(t + 0.05, 1.7, 0.03, 2500, 9000, 0.4)
  K.noise(t + 1.75, 0.25, 0.14, 300, 3000, 0.3)
  var n = [659.25, 587.33, 523.25, 392], at = [1.95, 2.2, 2.45, 2.7]
  for (var j = 0; j < n.length; j++) K.v({ t: t + at[j], duty: 0.5, f: n[j], gd: 0.2, a: 0.01, pk: 0.12, hold: 0.16, rel: j === 3 ? 0.4 : 0.06, vib: [5, 6], lp: [2400, 1600] })
}
const gain_remojo = 1.45
function sound_tostada(K) {
  var t = K.t0
  K.echo(0.16, 0.28, 0.22)
  K.noise(t, 1.2, 0.05, 2000, 7000, 0.3)
  for (var i = 0; i < 9; i++) K.noise(t + 0.08 + i * 0.12, 0.03, 0.06, 3000, 9000, 0.03)
  K.v({ t: t + 1.25, type: 'square', f: 300, f2: 900, gd: 0.12, a: 0.002, pk: 0.14, hold: 0.02, rel: 0.1 })
  K.bell(1975.5, t + 1.38, 0.18, 1.4, 3.5)
  var n = [523.25, 659.25, 783.99, 1046.5], at = [1.6, 1.76, 1.92, 2.08]
  for (var j = 0; j < n.length; j++) K.v({ t: t + at[j], duty: 0.25, f: n[j], a: 0.005, pk: 0.13, hold: 0.1, rel: j === 3 ? 0.6 : 0.06, pan: (j % 2 ? 0.3 : -0.3) })
  K.v({ t: t + 2.08, type: 'triangle', f: 261.63, a: 0.01, pk: 0.12, hold: 0.3, rel: 0.5 })
}
const gain_tostada = 1.4
function sound_sueno(K) {
  var t = K.t0
  K.echo(0.3, 0.4, 0.32)
  var n = [783.99, 659.25, 587.33, 523.25, 587.33, 392], at = [0.05, 0.45, 0.85, 1.25, 1.65, 2.05]
  for (var i = 0; i < n.length; i++) { K.v({ t: t + at[i], type: 'triangle', f: n[i], a: 0.04, pk: 0.14, hold: 0.25, rel: i === n.length - 1 ? 0.7 : 0.15, vib: [4, 4] }); K.bell(n[i] * 2, t + at[i], 0.04, 0.6, 2) }
  for (var z = 0; z < 3; z++) K.noise(t + 2.5 + z * 0.28, 0.18, 0.04 - z * 0.01, 1500, 5000, 0.2)
}
const gain_sueno = 1.5

function sound_baile(K) {
  var t = K.t0, b = 0.15
  K.echo(0.15, 0.22, 0.18)
  var bass = [110, 220, 110, 220, 146.83, 293.66, 146.83, 293.66, 164.81, 329.63, 164.81, 329.63, 110, 220, 110, 220]
  for (var i = 0; i < 16; i++) {
    var tt = t + i * b
    if (i % 2 === 0) K.kick(tt, 0.45); else K.noise(tt, 0.04, 0.06, 6000, 12000, 0.04)
    K.v({ t: tt, duty: 0.5, f: bass[i], a: 0.003, pk: 0.08, hold: 0.06, rel: 0.05, lp: [1800] })
  }
  var lead = [659.25, 783.99, 880, 783.99, 987.77, 880, 783.99, 1046.5], at = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1]
  for (var j = 0; j < lead.length; j++) K.v({ t: t + at[j], duty: 0.25, f: lead[j], a: 0.004, pk: 0.1, hold: 0.14, rel: j === lead.length - 1 ? 0.6 : 0.06, pan: j % 2 ? 0.3 : -0.3 })
  K.bell(2093, t + 2.4, 0.08, 1.2, 3.5)
  K.v({ t: t + 2.4, type: 'triangle', f: 261.63, a: 0.01, pk: 0.12, hold: 0.25, rel: 0.6 })
}
const gain_baile = 1.4

export const MOOD_SOUND = {
  sol: (ctx) => sound_sol(ctx),
  tarta: (ctx) => sound_tarta(kit(ctx, gain_tarta)),
  corazon: (ctx) => sound_corazon(kit(ctx, gain_corazon)),
  llama: (ctx) => sound_llama(kit(ctx, gain_llama)),
  nube: (ctx) => sound_nube(kit(ctx, gain_nube)),
  fantasma: (ctx) => sound_fantasma(kit(ctx, gain_fantasma)),
  taza: (ctx) => sound_taza(kit(ctx, gain_taza)),
  arcoiris: (ctx) => sound_arcoiris(kit(ctx, gain_arcoiris)),
  trebol: (ctx) => sound_trebol(kit(ctx, gain_trebol)),
  gato: (ctx) => sound_gato(kit(ctx, gain_gato)),
  bizum: (ctx) => sound_bizum(kit(ctx, gain_bizum)),
  osito: (ctx) => sound_osito(kit(ctx, gain_osito)),
  fatal: (ctx) => sound_fatal(kit(ctx, gain_fatal)),
  bola: (ctx) => sound_bola(kit(ctx, gain_bola)),
  tiritando: (ctx) => sound_tiritando(kit(ctx, gain_tiritando)),
  tono: (ctx) => sound_tono(kit(ctx, gain_tono)),
  zombie: (ctx) => sound_zombie(kit(ctx, gain_zombie)),
  remojo: (ctx) => sound_remojo(kit(ctx, gain_remojo)),
  tostada: (ctx) => sound_tostada(kit(ctx, gain_tostada)),
  sueno: (ctx) => sound_sueno(kit(ctx, gain_sueno)),
  baile: (ctx) => sound_baile(kit(ctx, gain_baile)),
}
