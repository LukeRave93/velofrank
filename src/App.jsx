import { useState, useEffect, useRef, useCallback } from "react";

const BRAND    = "VeloFrank";
const AGENT_ID = "agent_9201kkyt2s3mf2mapxx9e1dd9zrv";

const BIKE_TYPES = [
  { id: "errands",  label: "Errands & day-to-day",    agentText: "running errands and day-to-day riding" },
  { id: "fitness",  label: "Fitness & getting active", agentText: "fitness and staying active" },
  { id: "social",   label: "Riding with friends",      agentText: "social rides with friends or a group" },
  { id: "explore",  label: "Exploring & leisure",      agentText: "exploring and leisure riding" },
];

const WHY_LIST = [
  { title: "No showroom pressure",  desc: "A short conversation, not a sales pitch." },
  { title: "Matched to your life",  desc: "Hills, health, storage, budget — all considered." },
  { title: "NZ-specific",           desc: "Bikes available here, dealers you can actually visit." },
  { title: "Right in front of you", desc: "See your top three picks the moment you're done." },
];

// ── Recommendations API ───────────────────────────────────────────────────────
async function fetchRecommendations(transcript, ridePurpose) {
  const res = await fetch("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, ridePurpose }),
  });
  const data = await res.json();
  if (!data.picks) throw new Error("No picks returned");
  return data.picks;
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep]             = useState("intro");
  const [selected, setSelected]     = useState(null);
  const [callStatus, setCallStatus] = useState("idle");
  const [email, setEmail]           = useState("");
  const [picks, setPicks]           = useState([]);
  const [loading, setLoading]       = useState(false);
  const [messages, setMessages]     = useState([]);
  const convRef                     = useRef(null);
  const transcriptRef               = useRef("");
  const captionTimerRef             = useRef(null);

  const bikeType = BIKE_TYPES.find(b => b.id === selected);

  const handleCallEnd = useCallback(() => {
    setCallStatus("ended");
    setTimeout(() => setStep("email"), 1800);
  }, []);

  const startConversation = useCallback(async (agentText) => {
    try {
      const { Conversation } = await import("@11labs/client");
      await navigator.mediaDevices.getUserMedia({ audio: true });
      transcriptRef.current = "";
      setMessages([]);
      const conv = await Conversation.startSession({
        agentId: AGENT_ID,
        dynamicVariables: { ride_purpose: agentText },
        onConnect:    () => setCallStatus("active"),
        onDisconnect: () => handleCallEnd(),
        onMessage:    (msg) => {
          if (msg.message) {
            transcriptRef.current += " " + msg.message;
            const isAgent = msg.source === "ai" || msg.role === "agent" || msg.type === "agent_response";
            const isUser  = msg.source === "user" || msg.role === "user" || msg.type === "user_transcript";
            if (isAgent || isUser) {
              setMessages(prev => [...prev, { role: isAgent ? "agent" : "user", text: msg.message, id: Date.now() + Math.random() }]);
            }
          }
        },
        onError: () => handleCallEnd(),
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

  const handleEmailSubmit = useCallback(async () => {
    setLoading(true);
    setStep("results");
    try {
      const recs = await fetchRecommendations(
        transcriptRef.current,
        bikeType?.agentText || "general riding"
      );
      setPicks(recs);
    } catch (err) {
      console.error("Rec error:", err);
      setPicks([]);
    }
    setLoading(false);
  }, [bikeType]);

  useEffect(() => {
    if (step === "voice" && bikeType && callStatus === "connecting")
      startConversation(bikeType.agentText);
  }, [step, bikeType, callStatus, startConversation]);

  useEffect(() => {
    return () => {
      if (convRef.current) { try { convRef.current.endSession(); } catch (_) {} }
    };
  }, []);

  return (
    <div style={s.root}>
      <div style={s.card}>
        <div style={s.nav}>
          <span style={s.logo}><span style={s.logoAccent}>V</span>eloFrank</span>
          <span style={s.navTag}>Ebike Finder</span>
        </div>

        {step === "intro"   && <IntroStep   onContinue={() => setStep("select")} />}
        {step === "select"  && <SelectStep  onSelect={id => { setSelected(id); setStep("voice"); setCallStatus("connecting"); }} />}
        {step === "voice"   && <VoiceStep   callStatus={callStatus} onEndCall={stopConversation} messages={messages} />}
        {step === "email"   && <EmailStep   email={email} setEmail={setEmail} onSubmit={handleEmailSubmit} />}
        {step === "results" && <ResultsStep picks={picks} loading={loading} email={email} />}
      </div>
      <p style={s.powered}>Powered by VeloFrank</p>
    </div>
  );
}

// ── 1. INTRO ──────────────────────────────────────────────────────────────────
function IntroStep({ onContinue }) {
  return (
    <div style={s.body}>
      <p style={s.eyebrow}>Free · 3 minutes · No pressure</p>
      <h2 style={s.serifH}>Find the right ebike for your life.</h2>
      <p style={s.sub}>Remi will ask you a few simple questions — then show you your top three picks instantly.</p>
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
function BikeWheel({ active }) {
  const spokes = 8;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" style={{ display: "block" }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .wheel-group { transform-origin: 36px 36px; animation: spin ${active ? "1.4s" : "6s"} linear infinite; transition: animation-duration 0.6s; }
      `}</style>
      <g className="wheel-group">
        <circle cx="36" cy="36" r="32" fill="none" stroke="#7A9E7E" strokeWidth="3" />
        <circle cx="36" cy="36" r="5"  fill="#7A9E7E" />
        {Array.from({ length: spokes }).map((_, i) => {
          const angle = (i * 360) / spokes;
          const rad   = (angle * Math.PI) / 180;
          return (
            <line key={i}
              x1="36" y1="36"
              x2={36 + 27 * Math.cos(rad)}
              y2={36 + 27 * Math.sin(rad)}
              stroke="#7A9E7E" strokeWidth="1.5" strokeOpacity="0.6"
            />
          );
        })}
        <circle cx="36" cy="4" r="3" fill="#7A9E7E" />
      </g>
    </svg>
  );
}

function CallTimer({ active }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return <span style={{ fontVariantNumeric: "tabular-nums" }}>{m}:{s}</span>;
}

function VoiceStep({ callStatus, onEndCall, messages }) {
  const [fading, setFading] = useState(false);
  const scrollRef           = useRef(null);
  const active = callStatus === "active";
  const ended  = callStatus === "ended";

  // Auto-scroll transcript to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => { if (ended) setFading(true); }, [ended]);
  const handleEnd = () => { setFading(true); setTimeout(() => onEndCall(), 900); };

  return (
    <div style={{ ...s.voiceBody, opacity: fading ? 0 : 1, transform: fading ? "scale(0.97)" : "scale(1)", transition: fading ? "opacity 0.9s ease, transform 0.9s ease" : "none" }}>

      {/* Header row — wheel + status */}
      <div style={s.voiceHeader}>
        <BikeWheel active={active} />
        <div style={s.voiceHeaderText}>
          <p style={s.agentName}>Remi</p>
          <p style={s.voiceStatus}>
            {ended ? "All done — finding your picks" : active ? <>Listening · <CallTimer active={active} /></> : "Connecting…"}
          </p>
        </div>
      </div>

      {/* Scrollable transcript */}
      <div ref={scrollRef} style={s.transcriptScroll}>
        {messages.length === 0 && (
          <p style={s.transcriptEmpty}>
            {active ? "Remi will start talking in just a moment…" : "Connecting…"}
          </p>
        )}
        {messages.map(m => (
          <div key={m.id} style={{ ...s.bubble, ...(m.role === "user" ? s.bubbleUser : s.bubbleAgent) }}>
            {m.role === "agent" && <span style={s.bubbleLabel}>REMI</span>}
            {m.role === "user"  && <span style={{ ...s.bubbleLabel, textAlign: "right" }}>YOU</span>}
            <p style={{ ...s.bubbleText, background: m.role === 'agent' ? '#EDF4EE' : '#F5F0E8' }}>{m.text}</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      {(active || ended) && (
        <button style={s.endCallBtn} onClick={handleEnd}>
          {ended ? "See my picks →" : "End call"}
        </button>
      )}
    </div>
  );
}

// ── 4. EMAIL ──────────────────────────────────────────────────────────────────
function EmailStep({ email, setEmail, onSubmit }) {
  const valid = email.includes("@") && email.includes(".");
  return (
    <div style={s.body}>
      <h2 style={s.serifHSm}>One last thing.</h2>
      <p style={s.sub}>Your picks will appear right away. Drop your email to save them for later.</p>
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
        Show my picks
      </button>
    </div>
  );
}

// ── 5. RESULTS ────────────────────────────────────────────────────────────────
function ResultsStep({ picks, loading, email }) {
  if (loading) {
    return (
      <div style={{ ...s.voiceBody, padding: "52px 24px" }}>
        <div style={s.spinner} />
        <p style={{ ...s.orbLabel, marginTop: 20 }}>Finding your best matches…</p>
      </div>
    );
  }

  if (!picks || picks.length === 0) {
    return (
      <div style={{ ...s.body, alignItems: "center", textAlign: "center", padding: "40px 24px" }}>
        <p style={s.sub}>Something went wrong. Please try again.</p>
      </div>
    );
  }

  return (
    <div style={s.body}>
      <p style={s.eyebrow}>Your top picks</p>
      <h2 style={s.serifHSm}>Here's what Remi recommends.</h2>
      <p style={{ ...s.sub, marginBottom: 20 }}>Based on your conversation. Tap any card to visit the store.</p>
      <div style={s.pickList}>
        {picks.map((pick, i) => (
          <BikeCard key={i} pick={pick} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}

function BikeCard({ pick, rank }) {
  const [hov, setHov] = useState(false);
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <a
      href={pick.storeUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{ ...s.card2, ...(hov ? s.card2Hov : {}) }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      <div style={s.cardImgWrap}>
        <img
          src={pick.imageUrl}
          alt={pick.name}
          style={s.cardImg}
          onError={e => { e.target.style.display = "none"; }}
        />
        <div style={s.rankBadge}>{medals[rank - 1]}</div>
      </div>
      <div style={s.cardBody}>
        <div style={s.cardTop}>
          <p style={s.cardName}>{pick.name}</p>
          <p style={s.cardPrice}>{pick.price}</p>
        </div>
        <p style={s.cardWhy}>{pick.why}</p>
        <div style={s.cardFooter}>
          <span style={s.storeName}>{pick.storeName}</span>
          <span style={s.cardCta}>View →</span>
        </div>
      </div>
    </a>
  );
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS  = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";

const s = {
  root:     { minHeight: "100vh", background: "#F2EFE9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px 16px", fontFamily: SANS },
  card:     { background: "#FDFAF6", border: "1px solid #E8E0D5", borderRadius: 14, width: "100%", maxWidth: 440, boxShadow: "0 2px 16px rgba(0,0,0,0.07)", overflow: "hidden" },
  nav:      { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 22px", borderBottom: "1px solid #EDE7DE" },
  logo:     { fontSize: 15, fontWeight: 700, color: "#1C1A14", letterSpacing: "-0.02em", fontFamily: SERIF },
  logoAccent: { color: "#4E7A52" },
  navTag:   { fontSize: 11, color: "#a0917e", letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 500 },
  powered:  { marginTop: 14, fontSize: 11, color: "#C4B8A8" },

  body:     { padding: "28px 24px 32px", display: "flex", flexDirection: "column" },
  eyebrow:  { fontSize: 11, fontWeight: 500, color: "#7A9E7E", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 10 },
  serifH:   { fontFamily: SERIF, fontSize: 26, fontWeight: 700, color: "#1C1A14", lineHeight: 1.25, marginBottom: 12, letterSpacing: "-0.01em" },
  serifHSm: { fontFamily: SERIF, fontSize: 20, fontWeight: 600, color: "#1C1A14", lineHeight: 1.3,  marginBottom: 10, letterSpacing: "-0.01em" },
  sub:      { fontSize: 14, color: "#7A6E62", lineHeight: 1.65, marginBottom: 24 },

  whyList:  { display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 },
  whyRow:   { display: "flex", gap: 14, alignItems: "flex-start" },
  dot:      { width: 6, height: 6, borderRadius: "50%", background: "#7A9E7E", flexShrink: 0, marginTop: 6 },
  whyTitle: { fontSize: 13, fontWeight: 600, color: "#2C2416", marginBottom: 2 },
  whyDesc:  { fontSize: 12, color: "#9A8E82", lineHeight: 1.5, margin: 0 },

  stack:       { display: "flex", flexDirection: "column", gap: 8 },
  reasonBtn:   { background: "#FDFAF6", border: "1px solid #E0D8CE", borderRadius: 8, padding: "13px 16px", fontSize: 14, color: "#3C3429", cursor: "pointer", textAlign: "left", fontFamily: SANS, transition: "border-color 0.15s, background 0.15s" },
  reasonBtnHov:{ borderColor: "#7A9E7E", background: "#F3F8F3" },

  voiceBody: { padding: "20px 0 0", display: "flex", flexDirection: "column", alignItems: "stretch" },

  voiceHeader:     { display: "flex", alignItems: "center", gap: 16, padding: "0 24px 16px", borderBottom: "1px solid #EDE7DE" },
  voiceHeaderText: { display: "flex", flexDirection: "column" },
  agentName:       { fontFamily: SERIF, fontSize: 16, fontWeight: 600, color: "#1C1A14", margin: 0 },
  voiceStatus:     { fontSize: 12, color: "#9A8E82", margin: 0, marginTop: 3 },

  transcriptScroll: { flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12, minHeight: 220, maxHeight: 280 },
  transcriptEmpty:  { fontSize: 13, color: "#C4B8A8", textAlign: "center", margin: "auto", fontStyle: "italic" },

  bubble:      { display: "flex", flexDirection: "column", maxWidth: "85%" },
  bubbleAgent: { alignSelf: "flex-start", '--bubble-bg': '#F0F5F0' },
  bubbleUser:  { alignSelf: "flex-end", alignItems: "flex-end", '--bubble-bg': '#F5F0E8' },
  bubbleLabel: { fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", color: "#C4B8A8", marginBottom: 3, display: "block" },
  bubbleText:  { fontSize: 13, lineHeight: 1.6, margin: 0, padding: "10px 14px", borderRadius: 12, color: "#2C2416" },

  endCallBtn: { margin: "16px 24px 24px", background: "#1C1A14", color: "#FAF5EE", border: "none", borderRadius: 100, padding: "13px 0", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: SANS, transition: "background 0.15s" },

  pillDark: { background: "#1C1A14", color: "#FAF5EE", border: "none", borderRadius: 100, padding: "14px 0", width: "100%", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: SANS, letterSpacing: "-0.01em", marginBottom: 0, transition: "background 0.15s" },
  input:    { border: "1px solid #E0D8CE", borderRadius: 8, padding: "12px 14px", fontSize: 14, color: "#1C1A14", fontFamily: SANS, background: "#FDFAF6", width: "100%", marginBottom: 12, outline: "none", boxSizing: "border-box" },

  pickList:  { display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 },
  card2:     { display: "block", textDecoration: "none", border: "1px solid #E0D8CE", borderRadius: 10, overflow: "hidden", background: "#FDFAF6", transition: "border-color 0.15s, box-shadow 0.15s", cursor: "pointer" },
  card2Hov:  { borderColor: "#7A9E7E", boxShadow: "0 2px 12px rgba(122,158,126,0.12)" },
  cardImgWrap:{ position: "relative", background: "#EDF4EE", height: 140, overflow: "hidden" },
  cardImg:   { width: "100%", height: "100%", objectFit: "cover" },
  rankBadge: { position: "absolute", top: 10, left: 12, fontSize: 20 },
  cardBody:  { padding: "14px 16px 16px" },
  cardTop:   { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 },
  cardName:  { fontFamily: SERIF, fontSize: 15, fontWeight: 600, color: "#1C1A14", lineHeight: 1.3, margin: 0, flex: 1, paddingRight: 8 },
  cardPrice: { fontSize: 14, fontWeight: 700, color: "#4E7A52", whiteSpace: "nowrap", flexShrink: 0 },
  cardWhy:   { fontSize: 12, color: "#7A6E62", lineHeight: 1.6, marginBottom: 12 },
  cardFooter:{ display: "flex", justifyContent: "space-between", alignItems: "center" },
  storeName: { fontSize: 11, color: "#a0917e", fontWeight: 500 },
  cardCta:   { fontSize: 12, color: "#4E7A52", fontWeight: 600 },

  emailNote: { fontSize: 12, color: "#9A8E82", textAlign: "center", marginTop: 4 },

  spinner:   { width: 36, height: 36, border: "2.5px solid #E0D8CE", borderTopColor: "#7A9E7E", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};

// inject spinner keyframe
const styleEl = document.createElement("style");
styleEl.textContent = "@keyframes spin { to { transform: rotate(360deg); } }";
document.head.appendChild(styleEl);
