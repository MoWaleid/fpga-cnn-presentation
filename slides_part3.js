// Inject Ethernet Phase slides (S19-S24) before the SPI Benchmark slide
(function() {
  // Find old S16 (SPI Benchmark) and insert Ethernet slides before it
  const allSlides = document.querySelectorAll('.slide');
  // S18 is SPI Utilization (last part2 slide before nav), so Ethernet goes after it
  // We insert before the nav-bar
  const navBar = document.querySelector('.nav-bar');
  if (!navBar) return;

  const newHTML = `
<!-- S19: ETHERNET ARCHITECTURE -->
<div class="slide"><div class="glow-orb float" style="width:400px;height:400px;background:var(--green);top:-80px;right:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Phase 2 — Communication Upgrade</div>
<h2 class="slide-title">Ethernet: Eliminating the I/O Bottleneck</h2>
<div class="two-col">
<div class="content-card"><h3>🚀 Why Upgrade?</h3><ul>
<li>SPI was <strong>69% of total latency</strong> — unfair benchmark</li>
<li>8 MHz serial link can't match a CPU with L1 cache</li>
<li>Need a high-bandwidth path for desktop benchmarking</li>
<li>100 Mbps Ethernet gives <strong>12.5× more bandwidth</strong></li>
<li>Enables direct comparison vs <strong>Intel i7-14700HX</strong></li>
</ul></div>
<div class="content-card" style="border-color:rgba(0,230,118,.2)"><h3>🌐 RMII Ethernet Stack</h3><ul>
<li>Open-source <strong>RMII ↔ AXI-Stream</strong> IP core</li>
<li>Custom bridge controller with RX FIFO buffering</li>
<li>Raw UDP/IPv4 packets carry 1,156-byte image payload</li>
<li>Response: 6 bytes (3 × 16-bit Q8.8 logits)</li>
<li><strong>Auto-flush FSM:</strong> Strips 42-byte OSI headers between inferences to prevent data alignment corruption</li>
</ul></div>
</div>
<div class="pipeline" style="margin-top:24px">
<div class="pipe-block" style="border-color:rgba(0,230,118,.3)"><div class="label">Laptop</div><div class="detail">Python + Scapy</div></div>
<div class="pipe-arrow">→</div>
<div class="pipe-block" style="border-color:rgba(0,229,255,.3)"><div class="label">UDP Packet</div><div class="detail">1,156 B payload</div></div>
<div class="pipe-arrow">→</div>
<div class="pipe-block" style="border-color:rgba(179,136,255,.3)"><div class="label">RMII PHY</div><div class="detail">100 Mbps</div></div>
<div class="pipe-arrow">→</div>
<div class="pipe-block" style="border-color:rgba(255,64,129,.3)"><div class="label">AXI-Stream</div><div class="detail">RX Deframe</div></div>
<div class="pipe-arrow">→</div>
<div class="pipe-block" style="border-color:rgba(255,171,64,.3)"><div class="label">CNN Bridge</div><div class="detail">FIFO → CNN</div></div>
<div class="pipe-arrow">→</div>
<div class="pipe-block" style="border-color:rgba(0,230,118,.3)"><div class="label">Response</div><div class="detail">3 × Q8.8</div></div>
</div>
</div></div>

<!-- S20: FPGA vs i7 BENCHMARK -->
<div class="slide"><div class="glow-orb float" style="width:500px;height:500px;background:var(--cyan);bottom:-100px;right:-150px"></div>
<div class="slide-inner">
<div class="slide-label">Phase 2 — Performance Showdown</div>
<h2 class="slide-title">FPGA vs Intel i7-14700HX</h2>
<table class="comp-table">
<thead><tr><th>Metric</th><th>Intel i7-14700HX (5.2 GHz)</th><th>Artix-7 FPGA (100 MHz)</th></tr></thead>
<tbody>
<tr><td>Functional Output</td><td>—</td><td class="hl">Bit-Exact Match ✓</td></tr>
<tr><td>Clock Frequency</td><td>5,200 MHz</td><td>100 MHz (52× lower)</td></tr>
<tr><td>Inference Latency</td><td class="w">92 µs</td><td>5.3 ms</td></tr>
<tr><td>Clock Cycles Used</td><td>477,880</td><td>530,759</td></tr>
<tr><td>Time-Domain Speedup</td><td class="w">CPU 57× faster</td><td>0.02×</td></tr>
<tr><td>Cycle-Scale Efficiency</td><td>1.0×</td><td class="hl">0.90× (near parity)</td></tr>
</tbody></table>
<div class="stats-grid" style="margin-top:20px">
<div class="stat-card"><div class="stat-value c anim-count" data-target="0.90" data-suffix="×" data-decimals="2">0</div><div class="stat-label">Architectural Efficiency</div></div>
<div class="stat-card"><div class="stat-value g anim-count" data-target="52" data-suffix="×">0</div><div class="stat-label">Clock Frequency Gap</div></div>
<div class="stat-card"><div class="stat-value p anim-count" data-target="11" data-suffix="%">0</div><div class="stat-label">More Cycles Than i7</div></div>
<div class="stat-card"><div class="stat-value o anim-count" data-target="167" data-suffix="×">0</div><div class="stat-label">More Power Efficient</div></div>
</div>
</div></div>

<!-- S21: ARCHITECTURAL EFFICIENCY -->
<div class="slide">
<div class="slide-inner">
<div class="slide-label">Phase 2 — Deep Analysis</div>
<h2 class="slide-title">Why 0.90× Cycle-Parity Matters</h2>
<div class="two-col">
<div class="content-card"><h3>🖥️ Intel i7-14700HX</h3><ul>
<li>Out-of-order superscalar execution</li>
<li>Deep instruction decode + branch prediction</li>
<li>Multi-level cache hierarchy (L1/L2/L3)</li>
<li>AVX/SIMD vectorized TFLite runtime</li>
<li>OS scheduler + context switching overhead</li>
<li>TDP: <strong>~45 W</strong></li>
</ul></div>
<div class="content-card" style="border-color:rgba(0,229,255,.2)"><h3>⚡ Artix-7 FPGA</h3><ul>
<li><strong>Zero</strong> instruction fetch/decode overhead</li>
<li>Spatial datapath — all layers physically mapped</li>
<li>Direct BRAM weight access (no cache)</li>
<li>46 concurrent DSP48E1 MAC operations</li>
<li>Fully deterministic execution</li>
<li>TDP: <strong>0.269 W</strong></li>
</ul></div>
</div>
<div class="content-card" style="margin-top:20px"><h3>💡 The Key Insight</h3>
<p>Despite a <strong>52× lower clock frequency</strong>, the FPGA requires only <strong>11% more clock cycles</strong> than a top-tier x86 processor. The custom spatial architecture achieves <strong>near cycle-parity</strong> with a multi-billion transistor commercial chip — using dedicated DSP operations and strict hardware pipelining, at <strong>167× less power.</strong></p></div>
</div></div>

<!-- S22: ETHERNET RESOURCE UTILIZATION -->
<div class="slide"><div class="glow-orb float" style="width:400px;height:400px;background:var(--cyan);bottom:-80px;left:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Phase 2 — Implementation</div>
<h2 class="slide-title">Ethernet Build: Resource Utilization</h2>
<div class="bar-chart">
<div class="bar-row"><div class="bar-label">LUTs (3,919 / 63,400)</div><div class="bar-track"><div class="bar-fill c" data-width="6.18%">6.18%</div></div></div>
<div class="bar-row"><div class="bar-label">LUTRAM (1,094 / 19,000)</div><div class="bar-track"><div class="bar-fill p" data-width="5.76%">5.76%</div></div></div>
<div class="bar-row"><div class="bar-label">Flip-Flops (3,634 / 126,800)</div><div class="bar-track"><div class="bar-fill g" data-width="2.87%">2.87%</div></div></div>
<div class="bar-row"><div class="bar-label">BRAM (15.5 / 135)</div><div class="bar-track"><div class="bar-fill o" data-width="11.48%">11.48%</div></div></div>
<div class="bar-row"><div class="bar-label">DSP48E1 (46 / 240)</div><div class="bar-track"><div class="bar-fill k" data-width="19.17%">19.17%</div></div></div>
</div>
<div class="stats-grid" style="margin-top:20px">
<div class="stat-card"><div class="stat-value g">0</div><div class="stat-label">Timing Failures</div></div>
<div class="stat-card"><div class="stat-value c">+7.042 ns</div><div class="stat-label">Setup Slack (WNS)</div></div>
<div class="stat-card"><div class="stat-value p">26.2°C</div><div class="stat-label">Junction Temperature</div></div>
<div class="stat-card"><div class="stat-value o">0.269 W</div><div class="stat-label">On-Chip Power</div></div>
</div>
<div class="content-card" style="margin-top:16px"><h3>📊 SPI → Ethernet Delta</h3>
<p>Ethernet replaced <strong>14 IO pins</strong> with the RMII IP, added <strong>+269 LUTs</strong> and <strong>+662 Flip-Flops</strong> for the bridge FSM, while BRAM and DSP stayed <strong>identical</strong> — proving the CNN core is interface-agnostic.</p></div>
</div></div>

<!-- S24: KEY ACHIEVEMENTS -->
<div class="slide"><div class="glow-orb float" style="width:500px;height:500px;background:var(--green);top:-100px;right:-100px"></div>
<div class="slide-inner">
<div class="slide-label">Summary</div>
<h2 class="slide-title">Key Achievements</h2>
<div class="three-col">
<div class="content-card" style="text-align:center"><div class="icon-large">🎯</div><h3>Bit-Exact Parity</h3><p>100/100 images match the golden model. Both <strong>Pi 5</strong> and <strong>i7</strong> produce identical results to FPGA hardware.</p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">⚡</div><h3>15× vs Pi 5 · 0.90× vs i7</h3><p><strong>15× fewer cycles</strong> than ARM CPU (SPI phase). <strong>Near cycle-parity</strong> with x86 at 52× lower clock (Ethernet phase).</p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">🔋</div><h3>Ultra-Low Power</h3><p><strong>0.255W</strong> (SPI) / <strong>0.269W</strong> (Ethernet) — 20× less than Pi 5, <strong>167× less than i7.</strong></p></div>
</div>
<div class="three-col" style="margin-top:16px">
<div class="content-card" style="text-align:center"><div class="icon-large">🌐</div><h3>Dual Communication</h3><p>SPI for embedded deployment, <strong>Ethernet for desktop benchmarking</strong> — same CNN core, interface-agnostic.</p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">🏗️</div><h3>Full Custom RTL</h3><p>13+ hand-written VHDL modules. <strong>No vendor IP, no HLS.</strong></p></div>
<div class="content-card" style="text-align:center"><div class="icon-large">🧪</div><h3>Rigorous Verification</h3><p>Golden model, GPIO loopback calibration, OS jitter compensation, <strong>frequency-locked benchmarks.</strong></p></div>
</div>
</div></div>

<!-- S25: CONCLUSION -->
<div class="slide">
<div class="glow-orb float" style="width:600px;height:600px;background:var(--cyan);top:-150px;right:-200px;animation:pulse 4s ease-in-out infinite"></div>
<div class="glow-orb float" style="width:500px;height:500px;background:var(--purple);bottom:-150px;left:-200px;animation:pulse 4s ease-in-out infinite 2s"></div>
<div class="slide-inner" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center">
<div class="slide-label">Conclusion & Future Work</div>
<h2 class="slide-title">Proven Custom Silicon</h2>
<p class="conclusion-highlight">
<strong>Phase 1:</strong> 15× fewer cycles than ARM at 0.255W<br>
<strong>Phase 2:</strong> 0.90× cycle-parity with i7 at 0.269W<br>
<strong>Both:</strong> 100% bit-exact, zero timing failures
</p>
<p class="conclusion-highlight" style="margin-top:24px;font-size:clamp(16px,2vw,22px)">
The CNN core is <strong>interface-agnostic</strong> — identical DSP/BRAM usage across SPI and Ethernet.<br>
Deploy on <strong>Zynq SoC</strong> with shared AXI memory → eliminate all I/O overhead<br>→ FPGA <strong>eclipses both CPUs</strong> in absolute time.
</p>
<div class="hero-chips" style="justify-content:center;margin-top:32px">
<span class="chip c">VHDL</span><span class="chip p">Artix-7</span><span class="chip k">Q8.8</span><span class="chip g">DSP48E1</span><span class="chip o">SPI + Ethernet</span><span class="chip" style="border-color:rgba(0,230,118,.3);color:var(--green)">Zynq SoC Next</span><span class="chip" style="border-color:rgba(255,255,255,.2);color:#fff">Bit-Exact</span>
</div>
<p style="margin-top:44px;color:var(--txt2);font-size:18px;font-weight:300">Thank You — Questions?</p>
</div></div>
`;

  navBar.insertAdjacentHTML('beforebegin', newHTML);
})();
