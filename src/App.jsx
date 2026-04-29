import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Plus, Trash2, Sparkles, Minus, RotateCcw } from 'lucide-react';

const DEFAULT_TASKS = [
  { id: 't1', time: '08:00', title: '눈 뜨고 기지개 켜기', emoji: '🌅' },
  { id: 't2', time: '08:05', title: '물 한 잔 마시기', emoji: '💧' },
  { id: 't3', time: '08:15', title: '세수하고 양치하기', emoji: '🪥' },
  { id: 't4', time: '08:30', title: '옷 갈아입기', emoji: '👗' },
  { id: 't5', time: '08:45', title: '아침 식사하기', emoji: '🍳' },
  { id: 't6', time: '09:05', title: '머리 정리하기', emoji: '💁‍♀️' },
  { id: 't7', time: '09:15', title: '화장 / 마무리', emoji: '✨' },
  { id: 't8', time: '09:25', title: '가방·핸드폰 챙기기', emoji: '👜' },
  { id: 't9', time: '09:30', title: '출발하기!', emoji: '🚪' },
];

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const hhmmss = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const minutesOf = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const minutesToTime = (mins) => {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

const koreanTime = (t) => {
  const [h, m] = t.split(':').map(Number);
  return m === 0 ? `${h}시` : `${h}시 ${m}분`;
};

export default function App() {
  const [tasks, setTasks] = useState(() => {
    try {
      const r = localStorage.getItem('fairy_tasks');
      return r ? JSON.parse(r) : DEFAULT_TASKS;
    } catch (e) {
      return DEFAULT_TASKS;
    }
  });
  const [now, setNow] = useState(new Date());
  const [voiceOn, setVoiceOn] = useState(() => {
    try {
      const v = localStorage.getItem('fairy_voice');
      return v ? JSON.parse(v) : true;
    } catch (e) {
      return true;
    }
  });
  const [voiceUnlocked, setVoiceUnlocked] = useState(false);
  const [newTime, setNewTime] = useState('09:00');
  const [newTitle, setNewTitle] = useState('');
  const announcedRef = useRef(new Set());
  const dayRef = useRef(new Date().toDateString());

  useEffect(() => {
    try { localStorage.setItem('fairy_tasks', JSON.stringify(tasks)); } catch (e) {}
  }, [tasks]);

  useEffect(() => {
    try { localStorage.setItem('fairy_voice', JSON.stringify(voiceOn)); } catch (e) {}
  }, [voiceOn]);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow(d);
      const today = d.toDateString();
      if (today !== dayRef.current) {
        announcedRef.current = new Set();
        dayRef.current = today;
      }
      const cur = hhmm(d);
      tasks.forEach((task) => {
        const key = `${today}__${task.id}__${task.time}`;
        if (task.time === cur && !announcedRef.current.has(key)) {
          announcedRef.current.add(key);
          if (voiceOn && voiceUnlocked) {
            speak(`요정님, ${koreanTime(task.time)}이에요. 이제 ${task.title} 시간이에요.`);
          }
        }
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tasks, voiceOn, voiceUnlocked]);

  const speak = (text) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.9;
      u.pitch = 1.15;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  };

  const unlockVoice = () => {
    speak('요정님, 물만두가 곁에 왔어요. 오늘 하루도 함께할게요.');
    setVoiceUnlocked(true);
  };

  const sortedTasks = [...tasks].sort((a, b) => minutesOf(a.time) - minutesOf(b.time));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let currentIdx = -1;
  for (let i = 0; i < sortedTasks.length; i++) {
    if (minutesOf(sortedTasks[i].time) <= nowMin) currentIdx = i; else break;
  }
  const currentTask = currentIdx >= 0 ? sortedTasks[currentIdx] : null;
  const nextTask = sortedTasks[currentIdx + 1] || null;
  const minutesToNext = nextTask ? minutesOf(nextTask.time) - nowMin : null;

  const addTask = () => {
    if (!newTitle.trim()) return;
    setTasks([...tasks, { id: 'u' + Date.now(), time: newTime, title: newTitle.trim(), emoji: '✨' }]);
    setNewTitle('');
  };

  const deleteTask = (id) => setTasks(tasks.filter((t) => t.id !== id));
  const updateTaskTitle = (id, title) => setTasks(tasks.map((t) => (t.id === id ? { ...t, title } : t)));
  const updateTaskTime = (id, time) => setTasks(tasks.map((t) => (t.id === id ? { ...t, time } : t)));

  const shiftTaskMinutes = (id, delta) => {
    setTasks(tasks.map((t) => t.id === id ? { ...t, time: minutesToTime(minutesOf(t.time) + delta) } : t));
  };

  const shiftAll = (delta) => {
    setTasks(tasks.map((t) => ({ ...t, time: minutesToTime(minutesOf(t.time) + delta) })));
  };

  const resetDefaults = () => {
    if (confirm('기본 아침 루틴으로 되돌릴까요?')) setTasks(DEFAULT_TASKS);
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden" style={{
      background: 'linear-gradient(160deg, #FFE5F1 0%, #F3DDF7 35%, #E0D4F7 65%, #FFF4E6 100%)',
      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400;1,9..144,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .display { font-family: 'Fraunces', serif; font-optical-sizing: auto; }
        .italic-display { font-family: 'Fraunces', serif; font-style: italic; }
        @keyframes float { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-10px) rotate(5deg); } }
        @keyframes twinkle { 0%,100% { opacity: 0.3; transform: scale(1); } 50% { opacity: 1; transform: scale(1.2); } }
        @keyframes shimmer { 0%,100% { box-shadow: 0 0 30px rgba(236, 72, 153, 0.3), 0 0 60px rgba(168, 85, 247, 0.2); } 50% { box-shadow: 0 0 50px rgba(236, 72, 153, 0.5), 0 0 100px rgba(168, 85, 247, 0.4); } }
        .float-1 { animation: float 6s ease-in-out infinite; }
        .float-2 { animation: float 8s ease-in-out infinite 1s; }
        .twinkle { animation: twinkle 3s ease-in-out infinite; }
        .twinkle-2 { animation: twinkle 4s ease-in-out infinite 1.5s; }
        .shimmer { animation: shimmer 4s ease-in-out infinite; }
      `}</style>

      <div className="absolute top-10 left-8 text-2xl float-1 pointer-events-none">✦</div>
      <div className="absolute top-32 right-12 text-xl twinkle pointer-events-none text-purple-400">✧</div>
      <div className="absolute top-60 left-16 text-lg twinkle-2 pointer-events-none text-pink-400">✦</div>
      <div className="absolute bottom-40 right-8 text-2xl float-2 pointer-events-none">✧</div>
      <div className="absolute bottom-20 left-10 text-base twinkle pointer-events-none text-amber-400">✦</div>

      <div className="max-w-2xl mx-auto px-5 py-8 sm:py-10 relative">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.3em] text-purple-700/70 mb-2">
            <Sparkles size={12} /> 작은 안내자 <Sparkles size={12} />
          </div>
          <h1 className="display text-3xl sm:text-4xl font-semibold text-stone-900 leading-tight">
            요정을 위한
          </h1>
          <h1 className="italic-display text-4xl sm:text-5xl font-semibold leading-tight" style={{
            background: 'linear-gradient(120deg, #DB2777 0%, #9333EA 50%, #C026D3 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
          }}>
            물만두의 속삭임
          </h1>
          <p className="italic-display text-stone-600 text-sm mt-3">
            "오늘도 살며시, 시간을 쥐여드릴게요"
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-6">
          {!voiceUnlocked ? (
            <button
              onClick={unlockVoice}
              className="px-4 py-2.5 rounded-full bg-white/80 backdrop-blur border border-purple-200 text-sm text-purple-900 font-medium hover:bg-white transition flex items-center gap-2 shadow-sm"
            >
              <Sparkles size={14} /> 속삭임 시작하기
            </button>
          ) : (
            <button
              onClick={() => setVoiceOn(!voiceOn)}
              className="px-4 py-2 rounded-full bg-white/70 backdrop-blur border border-purple-200 text-xs text-stone-700 hover:bg-white transition flex items-center gap-2"
            >
              {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {voiceOn ? '속삭임 켜짐' : '속삭임 꺼짐'}
            </button>
          )}
          <button
            onClick={() => speak('요정님, 잘 들리시나요?')}
            className="px-4 py-2 rounded-full bg-white/70 backdrop-blur border border-purple-200 text-xs text-stone-700 hover:bg-white transition"
          >
            소리 시험
          </button>
        </div>

        <div className="text-center mb-6">
          <div className="display text-6xl sm:text-7xl font-semibold text-stone-900 tabular-nums tracking-tight">
            {hhmmss(now)}
          </div>
          <div className="text-stone-500 text-sm mt-1 italic-display">
            {now.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}
          </div>
        </div>

        {currentTask ? (
          <div className="rounded-3xl p-6 sm:p-8 mb-3 shimmer relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #F472B6 0%, #C084FC 50%, #A78BFA 100%)' }}>
            <div className="absolute top-3 right-4 text-white/40 text-2xl twinkle">✦</div>
            <div className="absolute bottom-4 left-5 text-white/30 text-lg twinkle-2">✧</div>
            <div className="flex items-center gap-2 text-white/90 text-xs uppercase tracking-[0.25em] mb-3">
              <Sparkles size={12} /> 지금 이 순간
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <div className="text-5xl float-1">{currentTask.emoji}</div>
              <div>
                <div className="display text-3xl sm:text-4xl font-semibold text-white leading-tight">
                  {currentTask.title}
                </div>
                <div className="italic-display text-white/85 text-sm mt-2">
                  {currentTask.time}부터 함께해요
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl p-6 mb-3 bg-white/60 backdrop-blur border border-purple-100 text-center">
            <div className="italic-display text-stone-600 text-sm">
              아직 잠들어 있어요. 첫 속삭임은 <span className="font-semibold text-purple-700">{sortedTasks[0]?.time}</span>이에요.
            </div>
          </div>
        )}

        {nextTask && (
          <div className="rounded-2xl px-5 py-3 mb-8 bg-white/70 backdrop-blur border border-pink-100 flex items-center justify-between">
            <div className="text-sm">
              <span className="italic-display text-stone-500">다음에는, </span>
              <span className="font-semibold text-stone-800">{nextTask.time} {nextTask.title}</span>
            </div>
            <div className="text-xs text-pink-700 font-semibold whitespace-nowrap ml-2">
              {minutesToNext}분 뒤
            </div>
          </div>
        )}

        <div className="bg-white/75 backdrop-blur rounded-3xl p-5 sm:p-6 border border-purple-100 mb-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="italic-display text-xl font-semibold text-stone-900">오늘의 속삭임들</h2>
            <button onClick={resetDefaults} className="text-xs text-stone-500 hover:text-stone-800 flex items-center gap-1">
              <RotateCcw size={12} /> 기본값
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 mb-4 pb-4 border-b border-purple-100">
            <span className="text-xs text-stone-500 italic-display">전체 시간을</span>
            <button onClick={() => shiftAll(-5)} className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-xs hover:bg-purple-100 transition">−5분</button>
            <button onClick={() => shiftAll(-1)} className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-xs hover:bg-purple-100 transition">−1분</button>
            <button onClick={() => shiftAll(1)} className="px-2.5 py-1 rounded-full bg-pink-50 text-pink-700 text-xs hover:bg-pink-100 transition">+1분</button>
            <button onClick={() => shiftAll(5)} className="px-2.5 py-1 rounded-full bg-pink-50 text-pink-700 text-xs hover:bg-pink-100 transition">+5분</button>
          </div>

          <div className="space-y-2">
            {sortedTasks.map((task) => {
              const isPast = minutesOf(task.time) < nowMin && task.id !== currentTask?.id;
              const isCurrent = task.id === currentTask?.id;
              return (
                <div key={task.id}
                  className={`group rounded-2xl p-2.5 transition ${
                    isCurrent ? 'bg-gradient-to-r from-pink-100 to-purple-100 ring-2 ring-pink-300/50'
                    : isPast ? 'opacity-45 bg-stone-50/50'
                    : 'bg-white/60 hover:bg-white'
                  }`}>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl w-8 text-center shrink-0">{task.emoji}</div>

                    <div className="flex items-center gap-1 bg-white rounded-xl px-1 py-1 border border-purple-100">
                      <button onClick={() => shiftTaskMinutes(task.id, -5)}
                        className="w-6 h-6 rounded-lg hover:bg-purple-100 text-purple-700 flex items-center justify-center text-sm font-semibold">
                        <Minus size={12} />
                      </button>
                      <input type="time" value={task.time}
                        onChange={(e) => updateTaskTime(task.id, e.target.value)}
                        className="bg-transparent text-sm font-mono text-stone-800 w-[72px] text-center focus:outline-none" />
                      <button onClick={() => shiftTaskMinutes(task.id, 5)}
                        className="w-6 h-6 rounded-lg hover:bg-pink-100 text-pink-700 flex items-center justify-center text-sm font-semibold">
                        <Plus size={12} />
                      </button>
                    </div>

                    <input type="text" value={task.title}
                      onChange={(e) => updateTaskTitle(task.id, e.target.value)}
                      className={`flex-1 min-w-0 bg-transparent rounded-lg px-2 py-1.5 focus:outline-none focus:bg-white ${
                        isCurrent ? 'font-semibold text-stone-900' : 'text-stone-700'
                      }`} />

                    <button onClick={() => deleteTask(task.id)}
                      className="shrink-0 p-1.5 text-stone-300 hover:text-red-500 transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-purple-100 flex items-center gap-2">
            <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)}
              className="bg-purple-50 text-sm font-mono text-stone-700 w-24 px-2 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300" />
            <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              placeholder="새 속삭임 더하기..."
              className="flex-1 min-w-0 bg-purple-50 text-sm text-stone-700 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300 placeholder:italic placeholder:text-purple-400" />
            <button onClick={addTask}
              className="shrink-0 px-3 py-2.5 rounded-xl text-white transition flex items-center gap-1"
              style={{ background: 'linear-gradient(135deg, #EC4899 0%, #A855F7 100%)' }}>
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-stone-400 italic-display mt-6">
          ✦ 브라우저 탭이 켜져 있어야 속삭임이 들려요 ✦
        </div>
      </div>
    </div>
  );
}