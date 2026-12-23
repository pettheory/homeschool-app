/* live-openai.js — a conversation with OpenAI's GPT-Live over WebRTC.
   Same shape as live-gemini.js, so live.js never needs to know who is talking:
     open({ mic, ask, on }) → { greet(page), context(text, speak), close() }
   `on` receives: ready, voice {stream}, heard/said {text}, tool {name, args, reply},
   usage {model, raw}, error {message}, closed {reason}. */

const uid = () => `e_${Math.random().toString(36).slice(2, 12)}`;

function gathered(pc, ms) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    setTimeout(resolve, ms); // the addresses found so far are enough on almost every network
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && resolve());
  });
}

// Turns GPT-Live's events into ours. Separate from the connection so it can be tested.
export function openaiEvents({ model, send, on }) {
  let ended = false;
  const end = (reason) => { if (!ended) { ended = true; on({ type: 'closed', reason }); } };
  return {
    end,
    handle(e) {
      switch (e.type) {
        case 'session.started': return on({ type: 'ready' });
        case 'session.input_transcript.delta': return on({ type: 'heard', text: e.delta });
        case 'session.output_transcript.delta': return on({ type: 'said', text: e.delta });
        case 'session.usage.updated': return on({ type: 'usage', model, raw: e.usage });
        case 'session.closed':
          if (e.usage) on({ type: 'usage', model, raw: e.usage });
          return end(e.reason || 'closed');
        case 'error': return on({ type: 'error', message: e.error?.message || 'OpenAI reported a problem.' });
        case 'response.event': break;
        default: return undefined;
      }
      const inner = e.event; // the text model that runs the tools
      if (inner.type === 'response.completed' || inner.type === 'response.incomplete' || inner.type === 'response.failed') {
        const { id, usage, model: helper, error } = inner.response || {};
        if (usage) on({ type: 'usage', model: helper, raw: { id, usage } });
        if (error) on({ type: 'error', message: error.message || 'The helper model failed.' });
      }
      if (inner.type === 'response.output_item.done' && inner.item?.type === 'function_call') {
        const { call_id, name, arguments: json } = inner.item;
        let args = {};
        try { args = JSON.parse(json || '{}'); } catch { args = {}; }
        on({ type: 'tool', name, args, reply(result) {
          send({ type: 'response.item.create', item: { type: 'function_call_output', call_id, output: JSON.stringify(result) } });
          send({ type: 'response.create' });
        } });
      }
      return undefined;
    },
  };
}

export async function openOpenAI({ mic, ask, on }) {
  const pc = new RTCPeerConnection();
  const audio = new Audio();
  audio.autoplay = true;
  mic.getTracks().forEach((t) => pc.addTrack(t, mic));
  const channel = pc.createDataChannel('oai-events'); // has to exist before the offer
  const waiting = [];
  const send = (m) => { const s = JSON.stringify({ event_id: uid(), ...m }); if (channel.readyState === 'open') channel.send(s); else waiting.push(s); };
  const stop = () => { try { pc.close(); } catch { /* already closed */ } audio.srcObject = null; };
  try {
    pc.ontrack = (e) => { audio.srcObject = e.streams[0]; on({ type: 'voice', stream: e.streams[0] }); };
    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc, 2000);
    const about = await ask({ sdp: pc.localDescription.sdp });
    const events = openaiEvents({ model: about.model, send, on });
    channel.onopen = () => { waiting.splice(0).forEach((s) => channel.send(s)); };
    channel.onmessage = (m) => events.handle(JSON.parse(m.data));
    channel.onclose = () => { events.end('connection closed'); stop(); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { events.end('connection lost'); stop(); } };
    await pc.setRemoteDescription({ type: 'answer', sdp: about.sdp });
    const context = (content, speak) => send({ type: speak ? 'session.commentary.append' : 'session.thinking.append', delegation_id: null, content });
    return {
      // The hello itself is asked for when the server opens the session.
      greet: (page) => context(page, false),
      // "thinking" is taken in silently; "commentary" may be spoken.
      context,
      close() {
        send({ type: 'session.close' });
        // The goodbye carries the final time used, so give it a moment to arrive.
        setTimeout(() => { events.end('stopped'); stop(); }, 1500);
      },
    };
  } catch (e) { stop(); throw e; }
}
