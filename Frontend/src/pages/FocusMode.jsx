import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize2, Minimize2, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const FocusMode = () => {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [customFocusMins, setCustomFocusMins] = useState(25);
  const [customBreakMins, setCustomBreakMins] = useState(5);
  const [timeRemaining, setTimeRemaining] = useState(25 * 60);
  const [totalTime, setTotalTime] = useState(25 * 60);
  const [isBreak, setIsBreak] = useState(false);
  const [selectedSound, setSelectedSound] = useState(null); // 'rain' | 'forest' | 'white_noise'

  const audioCtxRef = useRef(null);
  const audioNodesRef = useRef({});
  const timerRef = useRef(null);

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (timerRef.current) clearInterval(timerRef.current);
      stopSounds();
    };
  }, []);

  // Timer Logic
  useEffect(() => {
    if (isActive && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0) {
      clearInterval(timerRef.current);
      // Play completion chime
      playChime();
      setIsActive(false); // Pause so it doesn't auto-run
      if (!isBreak) {
        // Switch to break
        alert("Focus session completed! Great job. Time for a well-deserved break.");
        setIsBreak(true);
        setTimeRemaining(customBreakMins * 60);
        setTotalTime(customBreakMins * 60);
      } else {
        // Exit / finish focus mode
        setIsBreak(false);
        setTimeRemaining(customFocusMins * 60);
        setTotalTime(customFocusMins * 60);
        alert("Break is over! Ready to start another focus session?");
      }
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, timeRemaining, isBreak, customFocusMins, customBreakMins]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3); // G5
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {
      console.error(e);
    }
  };
  
  const handleAdjustFocus = (amount) => {
    if (isActive) return;
    const nextMins = Math.max(1, customFocusMins + amount);
    setCustomFocusMins(nextMins);
    if (!isBreak) {
      setTimeRemaining(nextMins * 60);
      setTotalTime(nextMins * 60);
    }
  };

  const handleAdjustBreak = (amount) => {
    if (isActive) return;
    const nextMins = Math.max(1, customBreakMins + amount);
    setCustomBreakMins(nextMins);
    if (isBreak) {
      setTimeRemaining(nextMins * 60);
      setTotalTime(nextMins * 60);
    }
  };

  // Sound Synthesizers using Web Audio API
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  const startWhiteNoise = () => {
    initAudio();
    const ctx = audioCtxRef.current;
    
    // Create Buffer
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter to make it gentler (brownish/pinkish noise)
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 800;

    const gain = ctx.createGain();
    gain.gain.value = 0.15;

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    whiteNoise.start();

    audioNodesRef.current.white_noise = { source: whiteNoise, gain, filter };
  };

  const startRainSynth = () => {
    initAudio();
    const ctx = audioCtxRef.current;

    // We can simulate rain using lowpassed noise + highpass modulations for drops
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 400;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 100;

    const gain = ctx.createGain();
    gain.gain.value = 0.25;

    rainSource.connect(lp);
    lp.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);

    rainSource.start();

    // Crackle/pitter-patter effect
    const crackleOsc = ctx.createOscillator();
    const crackleGain = ctx.createGain();
    crackleOsc.type = "sawtooth";
    crackleOsc.frequency.value = 2; // slow frequency drops
    crackleGain.gain.value = 0.05;
    crackleOsc.connect(crackleGain);
    crackleGain.connect(gain.gain); // modulate volume slightly
    crackleOsc.start();

    audioNodesRef.current.rain = { source: rainSource, gain, osc: crackleOsc };
  };

  const startForestSynth = () => {
    initAudio();
    const ctx = audioCtxRef.current;

    // Simulate wind / background hum
    const oscWind = ctx.createOscillator();
    const windGain = ctx.createGain();
    oscWind.type = "sine";
    oscWind.frequency.value = 80;
    windGain.gain.value = 0.05;
    oscWind.connect(windGain);
    windGain.connect(ctx.destination);
    oscWind.start();

    // Simulate bird chirps periodically
    const birdOsc = ctx.createOscillator();
    const birdGain = ctx.createGain();
    birdOsc.type = "sine";
    birdOsc.frequency.value = 1200;
    birdGain.gain.value = 0.0;
    birdOsc.connect(birdGain);
    birdGain.connect(ctx.destination);
    birdOsc.start();

    // Periodically modulate bird sound frequency and volume
    const interval = setInterval(() => {
      if (Math.random() > 0.4) {
        const time = ctx.currentTime;
        birdOsc.frequency.setValueAtTime(1000 + Math.random() * 800, time);
        birdOsc.frequency.exponentialRampToValueAtTime(1800 + Math.random() * 400, time + 0.15);
        birdGain.gain.setValueAtTime(0.01 + Math.random() * 0.03, time);
        birdGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
      }
    }, 1500);

    audioNodesRef.current.forest = { oscWind, birdOsc, birdGain, interval };
  };

  const stopSounds = () => {
    const nodes = audioNodesRef.current;
    if (nodes.white_noise) {
      try { nodes.white_noise.source.stop(); } catch (e) {}
      delete nodes.white_noise;
    }
    if (nodes.rain) {
      try { nodes.rain.source.stop(); } catch (e) {}
      try { nodes.rain.osc.stop(); } catch (e) {}
      delete nodes.rain;
    }
    if (nodes.forest) {
      try { nodes.forest.oscWind.stop(); } catch (e) {}
      try { nodes.forest.birdOsc.stop(); } catch (e) {}
      clearInterval(nodes.forest.interval);
      delete nodes.forest;
    }
    setSelectedSound(null);
  };

  const handleSoundSelect = (sound) => {
    stopSounds();
    if (selectedSound === sound) {
      return;
    }
    setSelectedSound(sound);
    if (sound === "white_noise") startWhiteNoise();
    else if (sound === "rain") startRainSynth();
    else if (sound === "forest") startForestSynth();
  };

  const progress = ((totalTime - timeRemaining) / totalTime) * 100;

  return (
    <div className="min-h-screen bg-[#060a13] text-white flex flex-col justify-between p-6 select-none relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-teal-500/5 blur-[120px] pointer-events-none" />

      {/* Header */}
      <div className="flex justify-between items-center z-10">
        <button
          onClick={() => {
            stopSounds();
            navigate("/dashboard");
          }}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-all bg-navy-800/40 px-4 py-2 rounded-xl border border-navy-700/50"
        >
          <ArrowLeft size={16} />
          <span>Exit Focus</span>
        </button>
        <h2 className="font-display font-bold text-lg text-teal-400">Focus Mode</h2>
        <button
          onClick={toggleFullscreen}
          className="p-2.5 rounded-xl bg-navy-800/40 border border-navy-700/50 hover:bg-navy-700/60 transition-all text-slate-300 hover:text-white"
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>

      {/* Timer Circle */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 py-10">
        <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
          {/* Outer SVG progress circle */}
          <svg className="absolute w-full h-full -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="45%"
              className="stroke-navy-700 fill-none"
              strokeWidth="6"
            />
            <motion.circle
              cx="50%"
              cy="50%"
              r="45%"
              className="stroke-teal-500 fill-none"
              strokeWidth="6"
              strokeDasharray="283"
              strokeDashoffset={283 - (283 * progress) / 100}
              strokeLinecap="round"
              transition={{ ease: "linear" }}
            />
          </svg>

          {/* Time digits */}
          <div className="flex flex-col items-center text-center">
            <span className="text-sm font-display uppercase tracking-widest text-slate-500">
              {isBreak ? "Break Time" : "Focusing"}
            </span>
            <span className="text-5xl md:text-6xl font-display font-extrabold text-white mt-2 select-all">
              {formatTime(timeRemaining)}
            </span>
            <span className="text-[10px] text-slate-400 mt-2 font-mono">
              {isBreak ? `${customBreakMins}m Break` : `${customFocusMins}m Focus`}
            </span>
          </div>
        </div>

        {/* Custom Duration Configurator (Visible when inactive) */}
        {!isActive && (
          <motion.div 
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-3 mt-6 bg-navy-900/60 p-4 rounded-3xl border border-navy-800/80 z-10 w-full max-w-sm mx-auto"
          >
            <div className="flex flex-col items-center w-full gap-2">
              <span className="text-[10px] font-display font-bold uppercase tracking-widest text-slate-500">
                {isBreak ? "Break Duration" : "Focus Duration"}
              </span>
              
              {/* Presets */}
              <div className="flex gap-1.5 bg-navy-950/65 p-1 rounded-2xl border border-navy-800">
                {isBreak ? (
                  [3, 5, 10, 15].map((m) => (
                    <button
                      key={m}
                      onClick={() => handleAdjustBreak(m - customBreakMins)}
                      className={`px-3 py-1 rounded-xl text-[10px] font-display font-black transition-all ${
                        customBreakMins === m ? "bg-teal-500 text-navy-950 shadow-md" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {m}m
                    </button>
                  ))
                ) : (
                  [15, 25, 45, 60, 90].map((m) => (
                    <button
                      key={m}
                      onClick={() => handleAdjustFocus(m - customFocusMins)}
                      className={`px-3 py-1 rounded-xl text-[10px] font-display font-black transition-all ${
                        customFocusMins === m ? "bg-teal-500 text-navy-950 shadow-md" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {m}m
                    </button>
                  ))
                )}
              </div>

              {/* Adjusters */}
              <div className="flex items-center gap-3 mt-1">
                <button
                  onClick={() => isBreak ? handleAdjustBreak(-1) : handleAdjustFocus(-1)}
                  className="w-7 h-7 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 font-extrabold flex items-center justify-center text-xs transition-colors"
                >
                  -1m
                </button>
                <span className="text-xs text-slate-200 font-bold font-mono">
                  {isBreak ? `${customBreakMins} min` : `${customFocusMins} min`}
                </span>
                <button
                  onClick={() => isBreak ? handleAdjustBreak(1) : handleAdjustFocus(1)}
                  className="w-7 h-7 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 font-extrabold flex items-center justify-center text-xs transition-colors"
                >
                  +1m
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Timer Actions */}
        <div className="flex gap-4 mt-8">
          <button
            onClick={() => {
              setIsActive(false);
              setTimeRemaining(isBreak ? customBreakMins * 60 : customFocusMins * 60);
              setTotalTime(isBreak ? customBreakMins * 60 : customFocusMins * 60);
            }}
            className="p-4 rounded-full bg-navy-800/80 border border-navy-700/60 text-slate-400 hover:text-white hover:bg-navy-700 transition-all"
          >
            <RotateCcw size={20} />
          </button>
          <button
            onClick={() => setIsActive(!isActive)}
            className="px-8 py-4 rounded-full bg-teal-500 text-navy-900 font-bold font-display shadow-lg hover:shadow-teal-500/20 hover:scale-105 transition-all flex items-center gap-2"
          >
            {isActive ? <Pause size={18} /> : <Play size={18} />}
            <span>{isActive ? "Pause" : "Start"}</span>
          </button>
        </div>
      </div>

      {/* Ambient Sounds selection */}
      <div className="z-10 bg-navy-900/60 backdrop-blur-md border border-navy-800 rounded-3xl p-5 max-w-lg mx-auto w-full">
        <h4 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 text-center mb-3">
          Ambient Sounds
        </h4>
        <div className="grid grid-cols-3 gap-3">
          {[
            { id: "white_noise", label: "White Noise", emoji: "💨" },
            { id: "rain", label: "Rain Storm", emoji: "🌧️" },
            { id: "forest", label: "Deep Forest", emoji: "🌲" },
          ].map((sound) => (
            <button
              key={sound.id}
              onClick={() => handleSoundSelect(sound.id)}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all
                ${
                  selectedSound === sound.id
                    ? "bg-teal-500/15 border-teal-500 text-teal-300"
                    : "bg-navy-800/40 border-navy-700/50 text-slate-400 hover:text-white hover:bg-navy-700"
                }
              `}
            >
              <span className="text-xl">{sound.emoji}</span>
              <span className="text-[10px] font-body font-semibold">{sound.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FocusMode;
