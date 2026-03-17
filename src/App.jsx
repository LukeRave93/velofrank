import { useState, useEffect, useRef, useCallback } from "react";

const BRAND     = "VeloFrank";
const AGENT_ID  = "agent_9201kkyt2s3mf2mapxx9e1dd9zrv";

const BIKE_TYPES = [
  { id: "errands",  label: "Errands & day-to-day",   agentText: "running errands and day-to-day riding" },
  { id: "fitness",  label: "Fitness & getting active", agentText: "fitness and staying active" },
  { id: "social",   label: "Riding with friends",      agentText: "social rides with friends or a group" },
  { id: "explore",  label: "Exploring & leisure",      agentText: "exploring and leisure riding" },
];

const WHY_LIST = [
  { title: "No showroom pressure",   desc: "A short conversation, not a sales pitch." },
  { title: "Matched to your life",   desc: "Hills, health, storage, budget — all considered." },
  { title: "NZ-specific",            desc: "Bikes available here, dealers you can actually visit." },
  { title: "Sent straight to you",   desc: "Personalised link lands in your inbox." },
];

export default function App() {
  const [step, setStep]       = useState("intro");
  const [selected, setSelected] = useState(null);
  const [callStatus, setCallStatus] = useState("idle");
  const [email, setEmail]     = useState("");
  const [submitted, setSubmitted] = useState(false);
  const convRef               = useRef(null);

  const bikeType = BIKE_TYPES.find(b => b.id === selected);

  const handleCallEnd = useCallback(() => {
    setCallStatus("ended");
    setTimeout(() => setStep("email"), 1800);
  }, []);

  const startConversation = useCallback(async (agentText) => {
    try {
      const { Conversation } = await import("@11labs/client");
      await navigator.mediaDevices.getUserMedia({ audio: true });
      const conv = await Conversation.startSession({
        agentId: AGENT_ID,
        dynamicVariables: { ride_purpose: agentText },
        onConnect:    () => setCallStatus("active"),
        onDisconnect: () => handleCallEnd(),
        onError:      () => handleCallEnd(),
      });
      convRef.current = conv;
    } catch (err) {
      console.error("Failed to start:", err);
      setCallStatus("idle");
    }
  }, [handleCallEnd]);

  const stopConversation = useCallback(async () => {
    if (convRef.current) {
      try { await convRef.current.endSession(); } catch (_) {}
      convRef.current = null;
    }
    handleCallEnd();
  }, [handleCallEnd]);

  useEffect(() => {
    if (step === "voice" && bikeType && callStatus === "connecting")
      startConversation(bikeType.agentText);
  }, [step, bikeType, callStatus, startConversation]);

  useEffect(() => {
    return () => { if (convRef.current) { try { convRef.current.endSession(); } catch (_) {} } };
  }, []);

  return (
    <div style={s.root}>
      <div style={s.card}>
        <div style={s.nav}>
          <span style={s.logo}>
            <span style={s.logoAccent}>V</span>eloFrank
          </span>
          <span style={s.navTag}>Ebike Finder</span>
        </div>

        {step === "intro"  && <IntroStep   onContinue={() => setStep("select")} />}
        {step === "select" && <SelectStep  onSelect={id => { setSelected(id); setStep("voice"); setCallStatus("connecting"); }} />}
        {step === "voice"  && <VoiceStep   callStatus={callStatus} onEndCall={stopConversation} />}
        {step === "email"  && <EmailStep   email={email} setEmail={setEmail} onSubmit={() => { setSubmitted(true); setStep("done"); }} />}
        {step === "done"   && <DoneStep    submitted={submitted} email={email} />}
      </div>
      <p style={s.powered}>Powered by VeloFrank</p>
    </div>
  );
}

// ── 1. INTRO ─────────────────────────────────────────────────────────────────
function IntroStep({ onContinue }) {
  return (
    <div style={s.body}>
      <p style={s.eyebrow}>Free · 3 minutes · No pressure</p>
      <h2 style={s.serifH}>Find the right ebike for your life.</h2>
      <p style={s.sub}>
        Remi will ask you a few simple questions — then send you a personalised list
        of the best options available in New Zealand.
      </p>
      <div style={s.whyList}>
        {WHY_LIST.map(w => (
          <div key={w.title} style={s.whyRow}>
            <div style={s.dot} />
            <div>
              <p style={s.whyTitle}>{w.title}</p>
              <p style={s.whyDesc}>{w.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <button style={s.pillDark} onClick={onContinue}>Let's find your bike</button>
    </div>
  );
}

// ── 2. SELECT ─────────────────────────────────────────────────────────────────
function SelectStep({ onSelect }) {
  const [hov, setHov] = useState(null);
  return (
    <div style={s.body}>
      <h2 style={s.serifHSm}>What's the main thing you'll use it for?</h2>
      <p style={s.sub}>Pick the closest one — Remi will dig into the detail.</p>
      <div style={s.stack}>
        {BIKE_TYPES.map(b => (
          <button
            key={b.id}
            style={{ ...s.reasonBtn, ...(hov === b.id ? s.reasonBtnHov : {}) }}
            onMouseEnter={() => setHov(b.id)}
            onMouseLeave={() => setHov(null)}
            onClick={() => onSelect(b.id)}
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 3. VOICE ──────────────────────────────────────────────────────────────────
function VoiceStep({ callStatus, onEndCall }) {
  const [bars, setBars]   = useState(Array(9).fill(0.3));
  const [fading, setFading] = useState(false);
  const raf = useRef(null);
  const active = callStatus === "active";
  const ended  = callStatus === "ended";

  useEffect(() => {
    if (active) {
      const tick = () => {
        setBars(p => p.map(b => b + (0.15 + Math.random() * 0.7 - b) * 0.3));
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(raf.current);
      setBars(Array(9).fill(0.2));
    }
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  useEffect(() => { if (ended) setFading(true); }, [ended]);

  const handleEnd = () => { setFading(true); setTimeout(() => onEndCall(), 900); };

  return (
    <div style={{
      ...s.voiceBody,
      opacity: fading ? 0 : 1,
      transform: fading ? "scale(0.97)" : "scale(1)",
      transition: fading ? "opacity 0.9s ease, transform 0.9s ease" : "none"
    }}>
      <div style={{
        ...s.orb,
        borderColor: active ? "#7A9E7E" : ended ? "#7A9E7E" : "#E0D8CE",
        boxShadow: active
          ? "0 0 0 10px rgba(122,158,126,0.08), 0 0 36px rgba(122,158,126,0.14)"
          : "none"
      }}>
        <div style={s.waveRow}>
          {bars.map((h, i) => (
            <div key={i} style={{
              ...s.waveBar,
              height: `${Math.max(4, Math.round(h * 28))}px`,
              background: active
                ? `rgba(122,158,126,${0.3 + h * 0.6})`
                : ended
                ? "rgba(122,158,126,0.5)"
                : "rgba(196,168,130,0.25)",
              transition: active ? "height 0.07s ease" : "height 0.5s ease, background 0.5s ease"
            }} />
          ))}
        </div>
      </div>

      <p style={s.agentName}>Remi</p>
      <p style={s.orbLabel}>
        {ended ? "All done" : active ? "Listening" : "Connecting…"}
      </p>

      {ended && <p style={s.endNudge}>Your picks are on the way.</p>}
      {(active || ended) && (
        <button style={s.endCallBtn} onClick={handleEnd}>End call</button>
      )}
    </div>
  );
}

// ── 4. EMAIL ──────────────────────────────────────────────────────────────────
function EmailStep({ email, setEmail, onSubmit }) {
  const valid = email.includes("@") && email.includes(".");
  return (
    <div style={s.body}>
      <h2 style={s.serifHSm}>Where should we send your recommendations?</h2>
      <p style={s.sub}>Just your email. We'll send a personalised shortlist — nothing else.</p>
      <input
        style={s.input}
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={e => setEmail(e.target.value)}
        autoFocus
        onKeyDown={e => e.key === "Enter" && valid && onSubmit()}
      />
      <button
        style={{ ...s.pillDark, opacity: valid ? 1 : 0.4, cursor: valid ? "pointer" : "default" }}
        onClick={() => valid && onSubmit()}
      >
        Send my picks
      </button>
    </div>
  );
}

// ── 5. DONE ───────────────────────────────────────────────────────────────────
function DoneStep({ submitted, email }) {
  return (
    <div style={{ ...s.body, alignItems: "center", textAlign: "center", padding: "52px 24px" }}>
      <div style={s.checkCircle}>✓</div>
      <h2 style={{ ...s.serifH, marginBottom: 10 }}>You're all set.</h2>
      <p style={{ ...s.sub, marginBottom: 0 }}>
        {submitted
          ? <>Your personalised picks are heading to <strong>{email}</strong>.<br />Check your inbox shortly.</>
          : "Thanks for chatting with Remi."}
      </p>
    </div>
  );
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS  = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";

const s = {
  root:    { minHeight: "100vh", background: "#F2EFE9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px 16px", fontFamily: SANS },
  card:    { background: "#FDFAF6", border: "1px solid #E8E0D5", borderRadius: 14, width: "100%", maxWidth: 420, boxShadow: "0 2px 16px rgba(0,0,0,0.07)", overflow: "hidden" },
  nav:     { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 22px", borderBottom: "1px solid #EDE7DE" },
  logo:    { fontSize: 15, fontWeight: 700, color: "#1C1A14", letterSpacing: "-0.02em", fontFamily: SERIF },
  logoAccent: { color: "#4E7A52" },
  navTag:  { fontSize: 11, color: "#a0917e", letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 500 },
  powered: { marginTop: 14, fontSize: 11, color: "#C4B8A8" },

  body:    { padding: "28px 24px 32px", display: "flex", flexDirection: "column" },
  eyebrow: { fontSize: 11, fontWeight: 500, color: "#7A9E7E", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 10 },
  serifH:  { fontFamily: SERIF, fontSize: 26, fontWeight: 700, color: "#1C1A14", lineHeight: 1.25, marginBottom: 12, letterSpacing: "-0.01em" },
  serifHSm:{ fontFamily: SERIF, fontSize: 20, fontWeight: 600, color: "#1C1A14", lineHeight: 1.3,  marginBottom: 12, letterSpacing: "-0.01em" },
  sub:     { fontSize: 14, color: "#7A6E62", lineHeight: 1.65, marginBottom: 24 },

  whyList: { display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 },
  whyRow:  { display: "flex", gap: 14, alignItems: "flex-start" },
  dot:     { width: 6, height: 6, borderRadius: "50%", background: "#7A9E7E", flexShrink: 0, marginTop: 6 },
  whyTitle:{ fontSize: 13, fontWeight: 600, color: "#2C2416", marginBottom: 2 },
  whyDesc: { fontSize: 12, color: "#9A8E82", lineHeight: 1.5, margin: 0 },

  stack:      { display: "flex", flexDirection: "column", gap: 8 },
  reasonBtn:  { background: "#FDFAF6", border: "1px solid #E0D8CE", borderRadius: 8, padding: "13px 16px", fontSize: 14, color: "#3C3429", cursor: "pointer", textAlign: "left", fontFamily: SANS, transition: "border-color 0.15s, background 0.15s" },
  reasonBtnHov:{ borderColor: "#7A9E7E", background: "#F3F8F3" },

  voiceBody: { padding: "40px 24px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" },
  orb:       { width: 120, height: 120, borderRadius: "50%", border: "1.5px solid", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F5F9F5", marginBottom: 16, transition: "box-shadow 0.5s, border-color 0.5s" },
  waveRow:   { display: "flex", alignItems: "flex-end", gap: 3, height: 28 },
  waveBar:   { width: 3, borderRadius: 3, minHeight: 4 },
  miaLabel:  { fontSize: 15, fontWeight: 600, color: "#2C2416", marginBottom: 4, fontFamily: SERIF },
  orbLabel:  { fontSize: 13, color: "#9A8E82", marginBottom: 20 },
  endNudge:  { fontSize: 12, color: "#7A9E7E", fontWeight: 500, marginBottom: 10 },
  endCallBtn:{ background: "#FEF2F2", color: "#B91C1C", border: "1px solid #FECACA", borderRadius: 100, padding: "10px 28px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: SANS, marginBottom: 8, transition: "background 0.1s" },

  pillDark: { background: "#1C1A14", color: "#FAF5EE", border: "none", borderRadius: 100, padding: "14px 0", width: "100%", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: SANS, letterSpacing: "-0.01em", marginBottom: 0, transition: "background 0.15s" },

  input:    { border: "1px solid #E0D8CE", borderRadius: 8, padding: "12px 14px", fontSize: 14, color: "#1C1A14", fontFamily: SANS, background: "#FDFAF6", width: "100%", marginBottom: 12, outline: "none", boxSizing: "border-box" },

  checkCircle: { width: 48, height: 48, borderRadius: "50%", background: "#EDF4EE", border: "1.5px solid #7A9E7E", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#4E7A52", marginBottom: 20 },
};
