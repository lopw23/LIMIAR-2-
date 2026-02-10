(function () {
  "use strict";

  var app            = document.getElementById("app");
  var input          = document.getElementById("input");
  var texto          = document.getElementById("texto");
  var opcoes         = document.getElementById("opcoes");
  var sangueOverlay  = document.getElementById("sangue-overlay");
  var pactoResposta  = document.getElementById("pacto-resposta");
  var pactoInput     = document.getElementById("pacto-input");
  var morteOverlay   = document.getElementById("morte-overlay");
  var morteTexto     = document.getElementById("morte-texto");
  var espiralResp    = document.getElementById("espiral-resposta");
  var espiralInput   = document.getElementById("espiral-input");
  var vorticeCanvas  = document.getElementById("vortice-canvas");
  var proximoEnigma  = document.getElementById("proximo-enigma");
  var enigmaTexto    = document.getElementById("enigma-texto");
  var enigmaInput    = document.getElementById("enigma-input");
  var finalDiv       = document.getElementById("final");

  var etapa = 1;
  var batimentoInterval = null;
  var audioCtx = null;
  var morteAudioCtx = null;

  console.log("%cLIMIAR", "font-size:20px;font-weight:bold;color:#ff0000");
  console.log("Nem todos atravessam.");

  input.focus();

  /* ==============================
     ETAPA 1 — DIGITAR LIMIAR
     ============================== */
  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var v = input.value.toLowerCase().trim();

    if (etapa === 1 && v === "limiar") {
      etapa = 2;
      texto.innerText = "Apenas um respondeu primeiro.";
      input.classList.add("hidden");
      opcoes.classList.remove("hidden");
    }

    if (etapa === 3 && v === "0") {
      revelar();
    }
  });

  /* ==============================
     ETAPA 2 — BOTÕES
     ============================== */
  var botoes = document.querySelectorAll("#opcoes button");
  for (var i = 0; i < botoes.length; i++) {
    botoes[i].addEventListener("click", function () {
      var tipo = this.getAttribute("data-tipo");

      if (tipo === "sangue")       return ativarSangue();
      if (tipo === "morte")        return ativarMorte();
      if (tipo === "conhecimento") {
        etapa = 3;
        texto.innerText = "Quatro passaram.\nQuantos ficaram para trás?";
        opcoes.classList.add("hidden");
        input.classList.remove("hidden");
        input.type = "number";
        input.value = "";
        input.focus();
      }
      if (tipo === "energia") {
        texto.innerText = "A energia se dissipa. Tente novamente.";
      }
    });
  }

  /* ==============================
     SANGUE
     ============================== */
  function ativarSangue() {
    app.classList.add("hidden");
    sangueOverlay.classList.remove("hidden");
    setTimeout(function () { sangueOverlay.classList.add("ativo"); }, 100);
    iniciarBatimento();
    setTimeout(mostrarPactoInput, 17500);
  }

  function mostrarPactoInput() {
    pactoResposta.classList.remove("hidden");
    pactoResposta.classList.add("visivel");
    setTimeout(function () { pactoInput.focus(); }, 2000);

    pactoInput.addEventListener("keydown", function h(e) {
      if (e.key !== "Enter") return;
      if (pactoInput.value.toLowerCase().trim() === "sim") {
        pactoInput.removeEventListener("keydown", h);
        aceitarPacto();
      } else {
        sacudir(pactoInput);
      }
    });
  }

  function aceitarPacto() {
    if (batimentoInterval) { clearInterval(batimentoInterval); batimentoInterval = null; }
    if (audioCtx) batidaForte();
    sangueOverlay.classList.remove("ativo");
    sangueOverlay.classList.add("pacto-aceito");

    setTimeout(function () {
      sangueOverlay.classList.add("hidden");
      sangueOverlay.classList.remove("pacto-aceito");
      if (audioCtx) { audioCtx.close(); audioCtx = null; }
      document.body.style.background = "#000";
      iniciarProximoEnigma();
    }, 3500);
  }

  function iniciarBatimento() {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      function batida() {
        if (!audioCtx || audioCtx.state === "closed") return;
        var t = audioCtx.currentTime;
        var o1 = audioCtx.createOscillator(), g1 = audioCtx.createGain();
        o1.type = "sine"; o1.frequency.value = 60;
        g1.gain.setValueAtTime(0.4, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o1.connect(g1); g1.connect(audioCtx.destination);
        o1.start(t); o1.stop(t + 0.15);

        var o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
        o2.type = "sine"; o2.frequency.value = 50;
        g2.gain.setValueAtTime(0.3, t + 0.2); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o2.connect(g2); g2.connect(audioCtx.destination);
        o2.start(t + 0.2); o2.stop(t + 0.35);
      }
      batida();
      batimentoInterval = setInterval(batida, 1200);
    } catch (err) {}
  }

  function batidaForte() {
    if (!audioCtx || audioCtx.state === "closed") return;
    var t = audioCtx.currentTime;
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = 40;
    g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.6);
  }

  /* ==============================
     MORTE — LODO DESCENDO
     ============================== */
  function ativarMorte() {
    app.classList.add("hidden");
    morteOverlay.classList.remove("hidden");

    var canvas = document.getElementById("lodo-canvas");
    var ctx = canvas.getContext("2d");
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    var W = canvas.width, H = canvas.height;

    var lodoY = 0;
    var vel   = H / 250;
    var frame = 0;

    var numP = 20, ondas = [];
    for (var i = 0; i <= numP; i++) {
      ondas.push({
        x: (W / numP) * i,
        amp: Math.random() * 40 + 20,
        spd: Math.random() * 0.03 + 0.01,
        off: Math.random() * Math.PI * 2
      });
    }

    var gotas = [];
    for (var g = 0; g < 15; g++) {
      gotas.push({
        x: Math.random() * W,
        y: -Math.random() * 100,
        v: Math.random() * 3 + 2,
        s: Math.random() * 4 + 2,
        d: Math.random() * 40
      });
    }

    iniciarSomMorte();

    function loop() {
      ctx.clearRect(0, 0, W, H);
      frame++;

      ctx.fillStyle = "#000";
      for (var g = 0; g < gotas.length; g++) {
        var gt = gotas[g];
        if (frame < gt.d) continue;
        gt.y += gt.v;
        ctx.beginPath();
        ctx.ellipse(gt.x, gt.y, gt.s, gt.s * 2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (gt.y > H + 20) { gt.y = -20; gt.x = Math.random() * W; }
      }

      lodoY += vel;
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, lodoY);
      for (var i = numP; i >= 0; i--) {
        var p = ondas[i];
        var py = lodoY + Math.sin(frame * p.spd + p.off) * p.amp + Math.sin(frame * 0.05 + i) * 10;
        ctx.lineTo(p.x, py);
      }
      ctx.lineTo(0, lodoY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      for (var t = 0; t < 8; t++) {
        var bx = W * (t + 1) / 9;
        var dr = Math.sin(frame * 0.02 + t * 2) * 15;
        var dl = Math.max(0, Math.min(40, lodoY * 0.15));
        ctx.beginPath();
        ctx.moveTo(bx, lodoY + dr);
        ctx.quadraticCurveTo(bx + Math.sin(frame * 0.03 + t) * 8, lodoY + dr + dl / 2, bx + Math.sin(frame * 0.04 + t) * 5, lodoY + dr + dl);
        ctx.stroke();
      }

      if (lodoY >= H + 60) {
        ctx.fillRect(0, 0, W, H);
        morteOverlay.style.background = "#000";
        setTimeout(function () {
          morteTexto.classList.remove("hidden");
          morteTexto.classList.add("ativo");
          setTimeout(mostrarEspiralInput, 19000);
        }, 800);
        return;
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  function mostrarEspiralInput() {
    espiralResp.classList.remove("hidden");
    espiralResp.classList.add("visivel");
    setTimeout(function () { espiralInput.focus(); }, 2000);

    espiralInput.addEventListener("keydown", function h(e) {
      if (e.key !== "Enter") return;
      if (espiralInput.value.toLowerCase().trim() === "sim") {
        espiralInput.removeEventListener("keydown", h);
        aceitarEspiral();
      } else {
        sacudir(espiralInput);
      }
    });
  }

  /* ==============================
     ACEITAR ESPIRAL → ABSORÇÃO
     ============================== */
  function aceitarEspiral() {
    morteTexto.style.transition = "opacity 1.5s ease";
    morteTexto.style.opacity = "0";

    setTimeout(function () {
      morteTexto.classList.add("hidden");
      document.getElementById("lodo-canvas").classList.add("hidden");
      iniciarAbsorcao();
    }, 1600);
  }

  /* ==============================
     ESPIRAL GIRANDO + LODO VAI PRA DENTRO
     ============================== */
  function iniciarAbsorcao() {
    vorticeCanvas.classList.remove("hidden");
    var canvas = vorticeCanvas;
    var ctx = canvas.getContext("2d");
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    var W = canvas.width;
    var H = canvas.height;
    var cx = W / 2;
    var cy = H / 2;

    morteOverlay.style.background = "#fff";

    /* Espiral config */
    var espiralVoltas = 5;
    var espiralPontos = 400;
    var espiralRaio = Math.min(W, H) * 0.15;
    var espiralRotacao = 0;

    /* Pedaços de lodo */
    var pedacos = [];
    var total = 300;

    for (var i = 0; i < total; i++) {
      var px, py, dist;
      do {
        px = Math.random() * W;
        py = Math.random() * H;
        dist = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
      } while (dist < espiralRaio + 30);

      pedacos.push({
        x: px,
        y: py,
        tam: Math.random() * 12 + 5,
        op: 0.6 + Math.random() * 0.4,
        vivo: true,
        angulo: Math.atan2(py - cy, px - cx),
        distancia: dist,
        velAng: 0,
        velDist: 0
      });
    }

    var frame = 0;
    var fase = 0;
    var espiralCrescimento = 0;
    var absorvidos = 0;

    function desenharEspiral(raio, opacidade, rotacao) {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255,255,255," + opacidade + ")";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(255,255,255," + (opacidade * 0.4) + ")";
      ctx.shadowBlur = 10;

      for (var j = 0; j < espiralPontos; j++) {
        var t = j / espiralPontos;
        var a = t * espiralVoltas * Math.PI * 2 + rotacao;
        var r = t * raio;
        var sx = cx + Math.cos(a) * r;
        var sy = cy + Math.sin(a) * r;
        if (j === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* Ponto central */
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255," + opacidade + ")";
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    function loop() {
      frame++;
      ctx.clearRect(0, 0, W, H);

      /* Espiral gira sempre */
      espiralRotacao += 0.02;

      /* FASE 0: espiral cresce */
      if (fase === 0) {
        espiralCrescimento += 1 / 90;
        if (espiralCrescimento >= 1) {
          espiralCrescimento = 1;
          fase = 1;
        }

        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, W, H);

        desenharEspiral(
          espiralRaio * espiralCrescimento,
          espiralCrescimento * 0.8,
          espiralRotacao
        );

        requestAnimationFrame(loop);
        return;
      }

      /* FASE 1: lodo vai pra dentro */
      var vivos = 0;
      var progresso = absorvidos / total;

      /* Fundo escurece proporcionalmente ao que resta */
      var bgAlpha = 1 - progresso;
      ctx.fillStyle = "rgba(0,0,0," + bgAlpha + ")";
      ctx.fillRect(0, 0, W, H);

      /* Espiral girando */
      desenharEspiral(espiralRaio, 0.8, espiralRotacao);

      for (var i = 0; i < pedacos.length; i++) {
        var p = pedacos[i];
        if (!p.vivo) continue;

        /* Velocidade angular: cresce devagar */
        p.velAng += 0.0003;
        if (p.velAng > 0.025) p.velAng = 0.025;

        /* Velocidade radial: puxa devagar */
        p.velDist += 0.015;

        if (p.distancia < 100) p.velDist += 0.02;
        if (p.distancia < 40)  p.velDist += 0.04;

        if (p.velDist > 1.8) p.velDist = 1.8;

        /* Orbitar */
        p.angulo += p.velAng;

        /* Aproximar do centro */
        p.distancia -= p.velDist;

        /* Posição */
        p.x = cx + Math.cos(p.angulo) * p.distancia;
        p.y = cy + Math.sin(p.angulo) * p.distancia;

        /* Chegou? */
        if (p.distancia <= 10) {
          p.vivo = false;
          absorvidos++;
          continue;
        }

        vivos++;

        /* Tamanho diminui perto */
        var esc = Math.min(1, p.distancia / 200);
        var tam = p.tam * Math.max(0.1, esc);

        ctx.fillStyle = "rgba(0,0,0," + (p.op * Math.max(0.2, esc)) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, tam, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Acabou? */
      if (vivos <= 0) {
        ctx.clearRect(0, 0, W, H);

        /* Espiral continua girando enquanto faz fade out */
        var fadeFrame = 0;
        function fade() {
          fadeFrame++;
          espiralRotacao += 0.02;
          ctx.clearRect(0, 0, W, H);
          var op = Math.max(0, 1 - fadeFrame / 50);
          desenharEspiral(espiralRaio, op * 0.8, espiralRotacao);
          if (fadeFrame < 50) {
            requestAnimationFrame(fade);
          } else {
            ctx.clearRect(0, 0, W, H);
            setTimeout(function () {
              if (morteAudioCtx) { morteAudioCtx.close(); morteAudioCtx = null; }
              morteOverlay.classList.add("hidden");
              vorticeCanvas.classList.add("hidden");
              document.body.style.background = "#000";
              iniciarProximoEnigma();
            }, 800);
          }
        }
        fade();
        return;
      }

      requestAnimationFrame(loop);
    }

    loop();
  }

  /* Som morte */
  function iniciarSomMorte() {
    try {
      morteAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var sr = morteAudioCtx.sampleRate;
      var buf = morteAudioCtx.createBuffer(1, 2 * sr, sr);
      var data = buf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      var src = morteAudioCtx.createBufferSource();
      src.buffer = buf; src.loop = true;
      var filt = morteAudioCtx.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.value = 300;
      var gain = morteAudioCtx.createGain();
      gain.gain.setValueAtTime(0, morteAudioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, morteAudioCtx.currentTime + 3);
      src.connect(filt); filt.connect(gain); gain.connect(morteAudioCtx.destination);
      src.start();

      var drone = morteAudioCtx.createOscillator();
      var dg = morteAudioCtx.createGain();
      drone.type = "sine"; drone.frequency.value = 35;
      dg.gain.setValueAtTime(0, morteAudioCtx.currentTime);
      dg.gain.linearRampToValueAtTime(0.15, morteAudioCtx.currentTime + 4);
      drone.connect(dg); dg.connect(morteAudioCtx.destination);
      drone.start();
    } catch (e) {}
  }

  /* ==============================
     PRÓXIMO ENIGMA
     ============================== */
  function iniciarProximoEnigma() {
    etapa = 4;
    proximoEnigma.classList.remove("hidden");
    proximoEnigma.classList.add("visivel");
    enigmaTexto.innerText = "Quatro passaram.\nQuantos ficaram para trás?";
    enigmaInput.type = "number";
    enigmaInput.value = "";
    setTimeout(function () { enigmaInput.focus(); }, 500);

    enigmaInput.addEventListener("keydown", function h(e) {
      if (e.key !== "Enter") return;
      if (etapa === 4 && enigmaInput.value.trim() === "0") {
        enigmaInput.removeEventListener("keydown", h);
        revelar();
      }
    });
  }

  /* ==============================
     REVELAR FINAL
     ============================== */
  function revelar() {
    app.classList.add("hidden");
    sangueOverlay.classList.add("hidden");
    morteOverlay.classList.add("hidden");
    proximoEnigma.classList.add("hidden");
    finalDiv.classList.remove("hidden");
    console.log("Registro concluído.");
  }

  function sacudir(el) {
    el.style.animation = "none";
    void el.offsetHeight;
    el.style.animation = "shake 0.5s ease";
    el.value = "";
    el.placeholder = "...";
  }

})();