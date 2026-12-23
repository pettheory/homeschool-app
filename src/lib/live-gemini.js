/* live-gemini.js — a conversation with Gemini Live over a WebSocket.
   Same shape as live-openai.js. Google sends and receives raw audio, so this file also
   turns the microphone into 16 kHz samples and plays 24 kHz samples back without gaps. */

const toBase64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const fromBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export function toPcm16(samples) {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) { const v = Math.max(-1, Math.min(1, samples[i])); out[i] = v < 0 ? v * 32768 : v * 32767; }
  return new Uint8Array(out.buffer);
}

// Google's close reasons, in words that say what to do.
export function closeReason(code, reason) {
  if (/billing|free tier/i.test(reason)) return 'Google needs billing set up on the project this Gemini key belongs to.';
  if (/credits|quota|RESOURCE_EXHAUSTED/i.test(reason)) return `Google says the account is out of credit or quota: ${reason}`;
  return reason || `Google closed the connection (code ${code}).`;
}

// Turns Gemini's messages into ours. Separate from the connection so it can be tested.
export function geminiEvents({ model, send, on, play, flush }) {
  const cancelled = new Set();
  return function handle(m) {
    if (m.setupComplete) on({ type: 'ready' });
    if (m.usageMetadata) on({ type: 'usage', model, raw: m.usageMetadata });
    const c = m.serverContent;
    if (c) {
      for (const p of c.modelTurn?.parts || []) if (p.inlineData) play(fromBase64(p.inlineData.data));
      if (c.inputTranscription?.text) on({ type: 'heard', text: c.inputTranscription.text });
      if (c.outputTranscription?.text) on({ type: 'said', text: c.outputTranscription.text });
      if (c.interrupted) { flush(); on({ type: 'interrupted' }); }
    }
    for (const id of m.toolCallCancellation?.ids || []) cancelled.add(id);
    for (const f of m.toolCall?.functionCalls || []) {
      on({ type: 'tool', name: f.name, args: f.args || {}, reply(result) {
        if (!cancelled.has(f.id)) send({ toolResponse: { functionResponses: [{ id: f.id, name: f.name, response: result }] } });
      } });
    }
  };
}

const WORKLET = `registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1600); this.n = 0; }
  process([input]) {
    const ch = input[0];
    if (ch) for (const v of ch) { this.buf[this.n++] = v; if (this.n === 1600) { this.port.postMessage(this.buf.slice()); this.n = 0; } }
    return true;
  }
});`;

export async function openGemini({ mic, ask, on }) {
  const about = await ask({});
  const input = new AudioContext({ sampleRate: 16000 }), output = new AudioContext({ sampleRate: 24000 });
  const speaker = output.createGain();
  speaker.connect(output.destination);
  let ws = null, playing = new Set(), playAt = 0, done = false;

  const stop = (reason) => {
    if (done) return;
    done = true;
    try { ws.close(1000); } catch { /* never opened */ }
    input.close(); output.close();
    on({ type: 'closed', reason });
  };
  const send = (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  const flush = () => { playing.forEach((s) => { try { s.stop(); } catch { /* ended */ } }); playing = new Set(); playAt = 0; };
  const play = (bytes) => {
    const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
    if (!pcm.length) return;
    const buffer = output.createBuffer(1, pcm.length, 24000), data = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) data[i] = pcm[i] / 32768;
    const src = output.createBufferSource();
    src.buffer = buffer; src.connect(speaker);
    playAt = Math.max(playAt, output.currentTime + 0.04);
    src.start(playAt);
    playAt += buffer.duration;
    playing.add(src);
    src.onended = () => playing.delete(src);
  };

  await input.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
  await output.resume();
  let listening = false;
  const node = new AudioWorkletNode(input, 'mic');
  node.port.onmessage = (e) => { if (listening) send({ realtimeInput: { audio: { data: toBase64(toPcm16(e.data)), mimeType: 'audio/pcm;rate=16000' } } }); };
  input.createMediaStreamSource(mic).connect(node);

  ws = new WebSocket(about.url);
  ws.binaryType = 'arraybuffer';
  const handle = geminiEvents({ model: about.model, send, play, flush, on: (e) => { if (e.type === 'ready') listening = true; on(e); } });
  ws.onopen = () => send({ setup: about.setup });
  ws.onmessage = (m) => handle(JSON.parse(typeof m.data === 'string' ? m.data : new TextDecoder().decode(m.data)));
  ws.onclose = (e) => {
    if (done) return;
    if (e.code !== 1000) on({ type: 'error', message: closeReason(e.code, e.reason) });
    stop(e.code === 1000 ? 'closed' : 'refused');
  };
  on({ type: 'voice', node: speaker });
  const context = (text, speak) => send({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: !!speak } });
  return {
    greet: (page) => context(`${page} The player has just joined. Say hello in one short sentence and offer to help.`, true),
    context,
    close: () => stop('stopped'),
  };
}
