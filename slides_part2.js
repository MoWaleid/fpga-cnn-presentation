// Inject slides 11-18 (Dense, Q8.8, SPI, FSM, Verification, SPI Bench, Latency, SPI Utilization) + nav
(function() {
  const container = document.getElementById('slides-part2');
  if (!container) return;

  container.outerHTML = `

<!-- S11: DENSE ENGINE -->
<div class="slide">
<div class="slide-inner">
<div class="slide-label">Deep Dive — Dense Layer</div>
<h2 class="slide-title">8-Way Parallel Dense Engine</h2>
<div class="two-col">
<div class="content-card"><h3>🏗️ Architecture</h3><ul>
<li>Input buffer stored in <strong>BRAM</strong> (ram_style = "block")</li>
<li>Weight ROM serves <strong>8 weights simultaneously</strong> per clock</li>
<li>8 parallel MAC units accumulate in 48-bit precision</li>
<li>Multi-pass strategy: 32 outputs ÷ 8 MACs = <strong>4 passes</strong></li>
<li>Each pass sweeps all 512 inputs → produces 8 outputs</li>
</ul></div>
<div class="content-card"><h3>⚙️ FSM States</h3>
<div class="fsm-diagram" style="flex-direction:column;align-items:stretch">
<div class="fsm-state" style="border-color:rgba(0,229,255,.3)"><div class="name">IDLE → LOAD_BUFFER</div><div class="desc">Accept 512 input values via AXI-Stream into BRAM</div></div>
<div class="fsm-state" style="border-color:rgba(179,136,255,.3)"><div class="name">COMPUTE</div><div class="desc">8 MACs × 512 cycles = one pass. Fetch input[i] × weight[pass][i][mac]</div></div>
<div class="fsm-state" style="border-color:rgba(0,230,118,.3)"><div class="name">FLUSH_MAC → DRAIN_OUT</div><div class="desc">Add bias, >>8, ReLU/saturate, stream 8 results, next pass</div></div>
</div></div>
</div>
<div class="stats-grid" style="margin-top:20px">
<div class="stat-card"><div class="stat-value c">8</div><div class="stat-label">Parallel MACs</div></div>
<div class="stat-card"><div class="stat-value p">4</div><div class="stat-label">Passes for Dense1</div></div>
<div class="stat-card"><div class="stat-value g">48-bit</div><div class="stat-label">Accumulator Width</div></div>
<div class="stat-card"><div class="stat-value o">512</div><div class="stat-label">Input Vector Size</div></div>
</div>
</div></div>

<!-- S12: Q8.8 ARITHMETIC -->
<div class="slide">
<div class="slide-inner">
<div class="slide-label">Arithmetic Design</div>
<h2 class="slide-title">Q8.8 Fixed-Point Arithmetic</h2>
<div class="two-col">
<div class="content-card"><h3>🔢 Why Q8.8?</h3><ul>
<li>16-bit total: 8 integer + 8 fractional bits</li>
<li>Range: -128.0 to +127.996</li>
<li>Resolution: 1/256 ≈ 0.00390625</li>
<li>Maps directly to <strong>DSP48E1</strong> 18×25 multiplier</li>
<li>Accumulates in 48-bit <strong>P register</strong></li>
</ul>
<p style="margin-top:12px;color:var(--cyan)">Multiply → accumulate → shift right 8 → saturate → ReLU</p></div>
<div class="content-card"><h3>📐 The MAC Operation</h3>
<div class="code-block"><span class="cm">-- Hardware MAC (exact VHDL behavior)</span>
accumulator += pixel × weight    <span class="cm">-- 48-bit</span>
accumulator += bias &lt;&lt; 8        <span class="cm">-- align</span>
result = accumulator >> 8        <span class="cm">-- Q8.8→int</span>

<span class="cm">-- Saturation</span>
<span class="kw">if</span> result > 32767  → <span class="num">32767</span>
<span class="kw">if</span> result < -32768 → <span class="num">-32768</span>

<span class="cm">-- ReLU activation</span>
<span class="kw">if</span> result < 0      → <span class="num">0</span></div></div>
</div>
</div></div>

<!-- S13: SPI INTERFACE -->
<div class="slide"><div class="glow-orb float" style="width:400px;height:400px;background:var(--purple);top:-80px;left:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Phase 1 — Communication</div>
<h2 class="slide-title">SPI Bus Protocol</h2>
<div class="two-col">
<div class="content-card"><h3>📡 Physical Layer</h3><ul>
<li><strong>SPI Mode 0</strong> — CPOL=0, CPHA=0</li>
<li>Raspberry Pi 5 is Master, FPGA is Slave</li>
<li>Clock speed: <strong>8 MHz</strong></li>
<li>16-bit word transfers (MSB first)</li>
<li>GPIO: Manual CS_N + DATA_READY interrupt</li>
</ul></div>
<div class="content-card"><h3>🔄 Data Flow</h3><ul>
<li><strong>TX Phase:</strong> 1,156 pixels × 16 bits = 18,496 bits</li>
<li>Transfer time: 18,496 ÷ 8MHz ≈ <strong>2.3 ms</strong></li>
<li>CNN computes <em>concurrently</em> with SPI reception</li>
<li><strong>RX Phase:</strong> 3 logits × 16 bits = 48 bits</li>
<li>Dual sync_fifo buffers decouple clock domains</li>
<li>3-stage metastability synchronizers on SCLK & CS_N</li>
</ul></div>
</div>
</div></div>

<!-- S14: INTERACTIVE FSM -->
<div class="slide" data-sim-init="initFsmSim">
<div class="slide-inner">
<div class="slide-label">Interactive Simulation</div>
<h2 class="slide-title">🎮 System Top FSM</h2>
<p class="subtitle">The master state machine orchestrates the entire SPI ↔ CNN transaction.</p>
<div class="sim-container">
<div class="sim-controls">
<button class="sim-btn" onclick="stepFsmSim()">⏭ Next Transition</button>
<span class="sim-speed" id="fsmInfo">Click to step through the FSM state transitions</span>
</div>
<div class="fsm-diagram" id="fsmDiagram">
<div class="fsm-state active-state"><div class="name">IDLE</div><div class="desc">Wait CS_N↓</div></div>
<div class="fsm-arrow">→</div>
<div class="fsm-state"><div class="name">CAPTURE &<br>INFERENCE</div><div class="desc">SPI RX + CNN</div></div>
<div class="fsm-arrow">→</div>
<div class="fsm-state"><div class="name">PRE_LOAD</div><div class="desc">Load TX FIFO</div></div>
<div class="fsm-arrow">→</div>
<div class="fsm-state"><div class="name">SEND_RESULTS</div><div class="desc">DATA_READY↑</div></div>
<div class="fsm-arrow">⇄</div>
<div class="fsm-state"><div class="name">WAIT_FOR<br>SAFE_LOAD</div><div class="desc">Wait SCLK↓</div></div>
</div></div>
<div class="content-card" style="margin-top:16px"><h3>Key Design Decisions</h3>
<p>• <strong>Soft reset:</strong> CNN datapath held in reset during IDLE — released only when CS_N goes low<br>
• <strong>Concurrent compute:</strong> CNN processes pixels as they arrive via FIFO — no "wait then compute" penalty<br>
• <strong>Safe SPI reload:</strong> TX shift register only loaded when SCLK is low to prevent data corruption<br>
• <strong>Emergency abort:</strong> If host raises CS_N prematurely, FSM returns to IDLE immediately</p></div>
</div></div>

<!-- S15: VERIFICATION -->
<div class="slide"><div class="glow-orb float" style="width:400px;height:400px;background:var(--green);top:-80px;right:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Verification Strategy</div>
<h2 class="slide-title">Proving Correctness</h2>
<div class="three-col">
<div class="content-card" style="text-align:center"><div class="icon-large">🐍</div><h3>Golden Model</h3><p>Bit-exact Python model mirrors every VHDL operation: same Q8.8 multiply, same accumulator width, same saturation logic. <strong>The software IS the hardware spec.</strong></p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">📊</div><h3>100-Image Benchmark</h3><p>Randomized test suite across all 3 classes. FPGA output compared against golden model output. <strong>100/100 exact matches.</strong></p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">⏱️</div><h3>Loopback Calibration</h3><p>GPIO loopback wire measures real-time OS interrupt latency. Subtracts jitter from FPGA timing for <strong>true compute measurement.</strong></p></div>
</div>
<div class="content-card" style="margin-top:16px"><h3>💡 TFLite vs FPGA Disagreements — Expected!</h3>
<p>TFLite uses 32-bit floating-point while the FPGA uses 16-bit fixed-point. Quantization causes slight shifts in borderline logits. The <strong>100% golden model match</strong> proves this is designed quantization behavior, not a hardware fault.</p></div>
</div></div>

<!-- S16: SPI BENCHMARK -->
<div class="slide">
<div class="slide-inner">
<div class="slide-label">Phase 1 — Results</div>
<h2 class="slide-title">SPI Benchmark: FPGA vs Raspberry Pi 5</h2>
<table class="comp-table">
<thead><tr><th>Metric</th><th>Pi 5 CPU (2.4 GHz)</th><th>Artix-7 FPGA (100 MHz)</th></tr></thead>
<tbody>
<tr><td>Clock Frequency</td><td>2.4 GHz</td><td class="w">100 MHz (24× lower)</td></tr>
<tr><td>Cycles / Inference</td><td>528,000</td><td class="w">~35,000 (15× fewer)</td></tr>
<tr><td>Pure Compute Time</td><td>0.220 ms</td><td class="w">~0.002 ms (analytical)</td></tr>
<tr><td>Bit-Exact Parity</td><td>N/A</td><td class="hl">100% (100/100)</td></tr>
<tr><td>Total System Latency</td><td class="hl">0.220 ms</td><td>3.790 ms (I/O bound)</td></tr>
<tr><td>Total Power</td><td>~5 W</td><td class="w">0.255 W (20× less)</td></tr>
</tbody></table>
<div class="stats-grid" style="margin-top:20px">
<div class="stat-card"><div class="stat-value c anim-count" data-target="15" data-suffix="×">0</div><div class="stat-label">Fewer Clock Cycles</div></div>
<div class="stat-card"><div class="stat-value g anim-count" data-target="100" data-suffix="%">0</div><div class="stat-label">Bit-Exact Accuracy</div></div>
<div class="stat-card"><div class="stat-value p anim-count" data-target="0.255" data-suffix="W" data-decimals="3">0</div><div class="stat-label">Total Power Draw</div></div>
<div class="stat-card"><div class="stat-value k anim-count" data-target="20" data-suffix="×">0</div><div class="stat-label">Less Power vs CPU</div></div>
</div>
</div></div>

<!-- S17: SPI LATENCY BREAKDOWN -->
<div class="slide">
<div class="slide-inner">
<div class="slide-label">Phase 1 — Analysis</div>
<h2 class="slide-title">Where Does the Time Go?</h2>
<p class="subtitle">The FPGA is I/O bound, not compute bound. 69% of latency is SPI transfer over jumper wires.</p>
<div class="bar-chart">
<div class="bar-row"><div class="bar-label">SPI Transfer (I/O)</div><div class="bar-track"><div class="bar-fill c" data-width="69%">2.620 ms — 69%</div></div></div>
<div class="bar-row"><div class="bar-label">Linux OS Overhead</div><div class="bar-track"><div class="bar-fill p" data-width="21%">0.800 ms — 21%</div></div></div>
<div class="bar-row"><div class="bar-label">FPGA Compute</div><div class="bar-track"><div class="bar-fill g" data-width="9%">0.350 ms — ~10%</div></div></div>
<div class="bar-row"><div class="bar-label">Analytical Math</div><div class="bar-track"><div class="bar-fill o" data-width="3%">0.002 ms — &lt;1%</div></div></div>
</div>
<div class="content-card" style="margin-top:20px"><h3>💡 The I/O Bottleneck Problem</h3>
<p>The Pi 5 has the image pre-loaded in <strong>L1 cache</strong> — zero transit time. The FPGA must receive every pixel serially across 8 MHz jumper wires. This motivated <strong>Phase 2: upgrading to 100 Mbps Ethernet</strong> to eliminate the I/O bottleneck and enable a fair comparison against a high-performance desktop CPU.</p></div>
</div></div>

<!-- S18: SPI RESOURCE UTILIZATION -->
<div class="slide"><div class="glow-orb float" style="width:400px;height:400px;background:var(--purple);bottom:-80px;left:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Phase 1 — Implementation</div>
<h2 class="slide-title">SPI Build: Resource Utilization</h2>
<div class="bar-chart">
<div class="bar-row"><div class="bar-label">LUTs (3,650 / 63,400)</div><div class="bar-track"><div class="bar-fill c" data-width="5.76%">5.76%</div></div></div>
<div class="bar-row"><div class="bar-label">LUTRAM (1,284 / 19,000)</div><div class="bar-track"><div class="bar-fill p" data-width="6.76%">6.76%</div></div></div>
<div class="bar-row"><div class="bar-label">Flip-Flops (2,972 / 126,800)</div><div class="bar-track"><div class="bar-fill g" data-width="2.34%">2.34%</div></div></div>
<div class="bar-row"><div class="bar-label">BRAM (15.5 / 135)</div><div class="bar-track"><div class="bar-fill o" data-width="11.48%">11.48%</div></div></div>
<div class="bar-row"><div class="bar-label">DSP48E1 (46 / 240)</div><div class="bar-track"><div class="bar-fill k" data-width="19.17%">19.17%</div></div></div>
</div>
<div class="stats-grid" style="margin-top:20px">
<div class="stat-card"><div class="stat-value g">0</div><div class="stat-label">Timing Failures</div></div>
<div class="stat-card"><div class="stat-value c">+0.325 ns</div><div class="stat-label">Setup Slack (WNS)</div></div>
<div class="stat-card"><div class="stat-value p">26.2°C</div><div class="stat-label">Junction Temperature</div></div>
<div class="stat-card"><div class="stat-value o">0.255 W</div><div class="stat-label">On-Chip Power</div></div>
</div>
</div></div>

<!-- Navigation -->
<div class="nav-bar"></div>
<div class="nav-arrows"><button id="btnFullscreen" title="Toggle Fullscreen (F)">⛶</button><button id="btnPrev">←</button><button id="btnNext">→</button></div>
<div class="slide-counter" id="slideCounter">1 / 25</div>
`;

  // Generate nav dots
  const navBar = document.querySelector('.nav-bar');
  if (navBar) {
    navBar.innerHTML = '';
    const titles = ['Title','Team','Why FPGA','What is CNN','Our Model','System','Datapath','Conv Concept','Line Buffers','MAC Pipeline','Pooling','Dense Engine','Q8.8 Math','SPI Bus','System FSM','Verification','SPI Bench','Latency','SPI Utilization','Ethernet','FPGA vs i7','Efficiency','ETH Utilization','Achievements','Conclusion'];
    for (let i = 0; i < 25; i++) {
      const dot = document.createElement('button');
      dot.className = 'nav-dot';
      dot.title = titles[i] || '';
      navBar.appendChild(dot);
    }
  }
})();
