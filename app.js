document.addEventListener('DOMContentLoaded', () => {
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.nav-dot');
  const counter = document.getElementById('slideCounter');
  const progress = document.getElementById('progressBar');
  let current = 0;
  const total = slides.length;

  function goTo(idx) {
    if (idx < 0 || idx >= total) return;
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = idx;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
    counter.textContent = `${current + 1} / ${total}`;
    progress.style.width = `${((current + 1) / total) * 100}%`;
    animateBars();
    animateCounters();
    // Trigger any simulation init on slide entry
    if (slides[current].dataset.simInit) {
      window[slides[current].dataset.simInit]?.();
    }
  }

  // Fullscreen toggle
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => console.log(err));
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  const btnFs = document.getElementById('btnFullscreen');
  if (btnFs) btnFs.addEventListener('click', toggleFullscreen);

  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); goTo(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); goTo(current - 1); }
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFullscreen(); }
  });
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
  document.getElementById('btnPrev').addEventListener('click', () => goTo(current - 1));
  document.getElementById('btnNext').addEventListener('click', () => goTo(current + 1));

  let ts = 0;
  document.addEventListener('touchstart', e => { ts = e.touches[0].clientX; });
  document.addEventListener('touchend', e => { const d = ts - e.changedTouches[0].clientX; if (Math.abs(d) > 60) d > 0 ? goTo(current+1) : goTo(current-1); });

  function animateBars() {
    slides[current].querySelectorAll('.bar-fill').forEach(b => {
      const w = b.dataset.width;
      if (w) { b.style.width = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => b.style.width = w)); }
    });
  }

  function animateCounters() {
    slides[current].querySelectorAll('.anim-count').forEach(el => {
      const target = parseFloat(el.dataset.target);
      const suffix = el.dataset.suffix || '', prefix = el.dataset.prefix || '';
      const dec = parseInt(el.dataset.decimals || '0');
      const start = performance.now();
      (function tick(now) {
        const p = Math.min((now - start) / 1500, 1);
        el.textContent = prefix + (target * (1 - Math.pow(1 - p, 3))).toFixed(dec) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    });
  }

  goTo(0);

  // ═══════════════════════════════════════════════
  // INTERACTIVE SIMULATION: Line Buffer + Sliding Window
  // ═══════════════════════════════════════════════
  const GRID_ROWS = 8, GRID_COLS = 8;
  let convSimTimer = null, convSimStep = 0, convSimRunning = false;

  window.initConvSim = function() {
    convSimStep = 0;
    convSimRunning = false;
    renderConvSim();
  };

  window.toggleConvSim = function() {
    convSimRunning = !convSimRunning;
    const btn = document.getElementById('convSimBtn');
    if (btn) btn.textContent = convSimRunning ? '⏸ Pause' : '▶ Play';
    if (convSimRunning) runConvSim();
  };

  window.stepConvSim = function() {
    convSimRunning = false;
    const btn = document.getElementById('convSimBtn');
    if (btn) btn.textContent = '▶ Play';
    convSimStep++;
    if (convSimStep > (GRID_ROWS * GRID_COLS) + 20) convSimStep = 0;
    renderConvSim();
  };

  window.resetConvSim = function() {
    convSimRunning = false;
    convSimStep = 0;
    const btn = document.getElementById('convSimBtn');
    if (btn) btn.textContent = '▶ Play';
    renderConvSim();
  };

  function runConvSim() {
    if (!convSimRunning) return;
    convSimStep++;
    if (convSimStep > (GRID_ROWS * GRID_COLS) + 10) { convSimStep = 0; }
    renderConvSim();
    setTimeout(() => runConvSim(), 350);
  }

  function renderConvSim() {
    const grid = document.getElementById('convGrid');
    const lb1 = document.getElementById('lineBuf1');
    const lb2 = document.getElementById('lineBuf2');
    const info = document.getElementById('convInfo');
    const windowVis = document.getElementById('windowVis');
    if (!grid) return;

    // Generate pixel values
    const pixels = [];
    for (let r = 0; r < GRID_ROWS; r++)
      for (let c = 0; c < GRID_COLS; c++)
        pixels.push(((r * GRID_COLS + c) * 29 + 50) % 256);

    const pixelsFed = Math.min(convSimStep, GRID_ROWS * GRID_COLS);
    const currentRow = Math.floor((pixelsFed - 1) / GRID_COLS);
    const currentCol = (pixelsFed - 1) % GRID_COLS;

    // Determine window position
    let winRow = -1, winCol = -1;
    if (currentRow >= 2 && currentCol >= 2) {
      winRow = currentRow - 2;
      winCol = currentCol - 2;
    }

    // Draw input grid
    let gridHtml = '';
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        let cls = 'cell';
        if (idx < pixelsFed) {
          if (r === currentRow && c === currentCol) cls += ' current';
          else if (winRow >= 0 && r >= winRow && r <= winRow + 2 && c >= winCol && c <= winCol + 2) cls += ' window';
          else cls += ' active';
        }
        gridHtml += `<div class="${cls}">${idx < pixelsFed ? pixels[idx] : ''}</div>`;
      }
    }
    grid.innerHTML = gridHtml;
    grid.style.gridTemplateColumns = `repeat(${GRID_COLS}, 28px)`;

    // Line buffer 1 (stores previous row)
    let buf1Html = '';
    const buf1Row = Math.max(0, currentRow - 1);
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = buf1Row * GRID_COLS + c;
      const val = idx < pixelsFed ? pixels[idx] : '';
      buf1Html += `<div class="cell buf1">${val}</div>`;
    }
    if (lb1) { lb1.innerHTML = buf1Html; lb1.style.gridTemplateColumns = `repeat(${GRID_COLS}, 28px)`; }

    // Line buffer 2 (stores row before that)
    let buf2Html = '';
    const buf2Row = Math.max(0, currentRow - 2);
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = buf2Row * GRID_COLS + c;
      const val = (currentRow >= 2 && idx < pixelsFed) ? pixels[idx] : '';
      buf2Html += `<div class="cell buf2">${val}</div>`;
    }
    if (lb2) { lb2.innerHTML = buf2Html; lb2.style.gridTemplateColumns = `repeat(${GRID_COLS}, 28px)`; }

    // 3×3 window visualization
    if (windowVis && winRow >= 0) {
      let wHtml = '';
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const idx = (winRow + dr) * GRID_COLS + (winCol + dc);
          wHtml += `<div class="cell window">${pixels[idx]}</div>`;
        }
      }
      windowVis.innerHTML = wHtml;
      windowVis.style.gridTemplateColumns = 'repeat(3, 28px)';
    } else if (windowVis) {
      windowVis.innerHTML = '<div style="color:var(--txt2);font-size:11px;padding:8px">Waiting for 3 rows...</div>';
    }

    // Info text
    if (info) {
      if (pixelsFed === 0) info.textContent = 'Press Play or Step to stream pixels into the line buffers';
      else if (winRow < 0) info.textContent = `Streaming pixel ${pixelsFed}/${GRID_ROWS*GRID_COLS} — filling line buffers (need 3 rows for first window)`;
      else info.textContent = `Pixel ${pixelsFed}/${GRID_ROWS*GRID_COLS} — Window at [${winRow},${winCol}] — Computing convolution for all output channels`;
    }
  }

  // ═══════════════════════════════════════════════
  // INTERACTIVE SIMULATION: MAC Pipeline
  // ═══════════════════════════════════════════════
  let macStep = 0, macRunning = false;

  window.initMacSim = function() { macStep = 0; macRunning = false; renderMacSim(); };

  window.toggleMacSim = function() {
    macRunning = !macRunning;
    const btn = document.getElementById('macSimBtn');
    if (btn) btn.textContent = macRunning ? '⏸ Pause' : '▶ Play';
    if (macRunning) runMacSim();
  };

  window.stepMacSim = function() {
    macRunning = false;
    const btn = document.getElementById('macSimBtn');
    if (btn) btn.textContent = '▶ Play';
    macStep++;
    if (macStep > 12) macStep = 0;
    renderMacSim();
  };

  function runMacSim() {
    if (!macRunning) return;
    macStep++;
    if (macStep > 12) macStep = 0;
    renderMacSim();
    setTimeout(runMacSim, 600);
  }

  function renderMacSim() {
    const stages = document.querySelectorAll('#macPipeline .pipe-stage');
    if (!stages.length) return;
    const stageData = [
      { label: 'Stage 0', desc: 'Issue ROM Address', vals: ['addr→ROM', 'bias_addr'] },
      { label: 'Stage 1', desc: 'BRAM Read + Multiply', vals: ['9× prod = px × w', 'bias_reg_1'] },
      { label: 'Stage 2', desc: 'Adder Tree Part 1', vals: ['sum_A = Σ(0..3)', 'sum_B = Σ(4..7)', 'sum_C = prod[8]'] },
      { label: 'Stage 3', desc: 'Adder Tree Part 2', vals: ['mac_sum = A+B+C', 'bias_reg_3'] },
      { label: 'Stage 4', desc: 'Accumulate', vals: ['accum += mac_sum', '+ (bias << 8)'] },
    ];

    stages.forEach((stage, i) => {
      const dataInStage = macStep >= i && macStep < i + 8;
      stage.classList.toggle('lit', dataInStage);
      const valDiv = stage.querySelector('.stg-val');
      if (valDiv) {
        if (dataInStage) {
          valDiv.classList.add('has-data');
          const oc = macStep - i;
          valDiv.innerHTML = `OC=${oc}<br>${stageData[i].vals[0]}`;
        } else {
          valDiv.classList.remove('has-data');
          valDiv.innerHTML = '—';
        }
      }
    });

    const macInfo = document.getElementById('macInfo');
    if (macInfo) {
      if (macStep === 0) macInfo.textContent = 'Cycle 0: Issuing ROM address for output channel 0';
      else if (macStep < 5) macInfo.textContent = `Cycle ${macStep}: Pipeline filling — ${macStep + 1} stages active simultaneously`;
      else if (macStep < 8) macInfo.textContent = `Cycle ${macStep}: Full pipeline — all 5 stages processing different output channels in parallel!`;
      else macInfo.textContent = `Cycle ${macStep}: Pipeline draining — final accumulations completing`;
    }
  }

  // ═══════════════════════════════════════════════
  // INTERACTIVE SIMULATION: Pooling
  // ═══════════════════════════════════════════════
  let poolStep = 0;

  window.initPoolSim = function() { poolStep = 0; renderPoolSim(); };
  window.stepPoolSim = function() { poolStep++; if (poolStep > 7) poolStep = 0; renderPoolSim(); };

  function renderPoolSim() {
    const grid = document.getElementById('poolGrid');
    const outGrid = document.getElementById('poolOut');
    const poolInfo = document.getElementById('poolInfo');
    if (!grid) return;

    const vals = [120, 45, 200, 90, 33, 180, 67, 150, 89, 210, 44, 170, 55, 130, 95, 220,
                  75, 190, 60, 140, 110, 25, 88, 165, 99, 50, 175, 80, 145, 70, 200, 105,
                  160, 30, 185, 65, 100, 155, 40, 195, 85, 125, 15, 205, 135, 55, 170, 45,
                  115, 75, 180, 35, 150, 95, 210, 60, 190, 20, 140, 105, 225, 80, 50, 165];
    const SIZE = 8, OUT_SIZE = 4;

    // Which 2x2 block are we highlighting?
    const blockR = Math.floor(poolStep / OUT_SIZE);
    const blockC = poolStep % OUT_SIZE;

    let html = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const inBlock = Math.floor(r/2) === blockR && Math.floor(c/2) === blockC;
        const val = vals[r * SIZE + c];
        // Find max in this block
        const br = blockR * 2, bc = blockC * 2;
        const blockVals = [vals[br*SIZE+bc], vals[br*SIZE+bc+1], vals[(br+1)*SIZE+bc], vals[(br+1)*SIZE+bc+1]];
        const maxVal = Math.max(...blockVals);
        const isMax = inBlock && val === maxVal;
        let cls = 'cell';
        if (inBlock) cls += isMax ? ' current' : ' window';
        html += `<div class="${cls}">${val}</div>`;
      }
    }
    grid.innerHTML = html;
    grid.style.gridTemplateColumns = `repeat(${SIZE}, 28px)`;

    // Output grid
    let outHtml = '';
    for (let r = 0; r < OUT_SIZE; r++) {
      for (let c = 0; c < OUT_SIZE; c++) {
        const done = r * OUT_SIZE + c <= poolStep;
        const br = r * 2, bc = c * 2;
        const maxV = Math.max(vals[br*SIZE+bc], vals[br*SIZE+bc+1], vals[(br+1)*SIZE+bc], vals[(br+1)*SIZE+bc+1]);
        let cls = 'cell';
        if (done) cls += ' pooled';
        outHtml += `<div class="${cls}">${done ? maxV : ''}</div>`;
      }
    }
    if (outGrid) { outGrid.innerHTML = outHtml; outGrid.style.gridTemplateColumns = `repeat(${OUT_SIZE}, 28px)`; }

    if (poolInfo) poolInfo.textContent = `Block [${blockR},${blockC}]: Comparing 4 values, keeping maximum → output at [${blockR},${blockC}]`;
  }

  // ═══════════════════════════════════════════════
  // INTERACTIVE SIMULATION: System FSM
  // ═══════════════════════════════════════════════
  let fsmStep = 0;
  const fsmStates = ['IDLE', 'CAPTURE_AND_INFERENCE', 'PRE_LOAD', 'SEND_RESULTS', 'WAIT_FOR_SAFE_LOAD'];
  const fsmDescs = ['Waiting for CS_N↓', 'RX pixels + CNN compute', 'Load TX FIFO', 'Assert DATA_READY', 'Wait SCLK↓ to reload'];
  const fsmSequence = [0, 1, 1, 1, 2, 3, 4, 3, 4, 3, 0];

  window.initFsmSim = function() { fsmStep = 0; renderFsmSim(); };
  window.stepFsmSim = function() { fsmStep = (fsmStep + 1) % fsmSequence.length; renderFsmSim(); };

  function renderFsmSim() {
    const activeState = fsmSequence[fsmStep];
    document.querySelectorAll('#fsmDiagram .fsm-state').forEach((el, i) => {
      el.classList.toggle('active-state', i === activeState);
    });
    const fsmInfo = document.getElementById('fsmInfo');
    if (fsmInfo) {
      const msgs = [
        'IDLE: Holding CNN in soft reset. Waiting for Pi to assert CS_N low...',
        'CAPTURE: SPI pixels streaming in → RX FIFO → CNN pipeline computing concurrently!',
        'CAPTURE: Pixel count incrementing... CNN stages processing in parallel',
        'CAPTURE: Final logit produced! All 3 output channels computed. → PRE_LOAD',
        'PRE_LOAD: Loading first logit from TX FIFO into SPI transmitter...',
        'SEND_RESULTS: DATA_READY asserted HIGH → Pi sees the interrupt!',
        'WAIT: Pi sent clock burst to read logit. Waiting for SCLK to go low before reloading...',
        'SEND: Pi reads next logit. 2 of 3 sent...',
        'WAIT: Reloading final logit into SPI TX shift register...',
        'SEND: All 3 logits transmitted! Pi raises CS_N...',
        'IDLE: Transaction complete. Ready for next image.'
      ];
      fsmInfo.textContent = msgs[fsmStep];
    }
  }
});
