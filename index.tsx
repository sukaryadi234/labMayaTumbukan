import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Settings, 
  HelpCircle, 
  Award, 
  User, 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  ChevronRight, 
  Info, 
  Lightbulb, 
  FileText,
  Download,
  Check,
  ClipboardList
} from 'lucide-react';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState('tujuan');

  // Developer Info
  const developerInfo = {
    nama: "Sukaryadi, S.Pd.",
    sekolah: "SMA Negeri 1 Karanggede",
    materi: "Fisika (Fase F / Kelas XI)",
    topik: "Impuls, Momentum, dan Tumbukan"
  };

  // --- SIMULATOR STATE ---
  const [mass1, setMass1] = useState(2.0); // kg (Red/Orange-ish)
  const [mass2, setMass2] = useState(2.0); // kg (Yellow/Orange-ish)
  const [initV1, setInitV1] = useState(4.0); // m/s
  const [initV2, setInitV2] = useState(-2.0); // m/s
  const [elasticity, setElasticity] = useState(1.0); // e (0 to 1)
  
  // Dynamic Simulation Variables
  const [simRunning, setSimRunning] = useState(false);
  const [pos1, setPos1] = useState(150); // px on canvas
  const [pos2, setPos2] = useState(450); // px on canvas
  const [v1, setV1] = useState(4.0);
  const [v2, setV2] = useState(-2.0);
  const [collisionOccurred, setCollisionOccurred] = useState(false);
  const [simTime, setSimTime] = useState(0);
  const [history, setHistory] = useState([]); // to store graph data [{time, p1, p2, pTotal}]
  
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const prevTimeRef = useRef(null);

  // --- LKPD STATE ---
  const [lkpdData, setLkpdData] = useState([
    { id: 1, jenis: 'Lenting Sempurna (e=1)', m1: 2, m2: 2, v1: 4, v2: -2, v1Prime: '', v2Prime: '', pAwal: '', pAkhir: '', valid: null },
    { id: 2, jenis: 'Lenting Sebagian (e=0.5)', m1: 2, m2: 2, v1: 4, v2: -2, v1Prime: '', v2Prime: '', pAwal: '', pAkhir: '', valid: null },
    { id: 3, jenis: 'Tidak Lenting Sama Sekali (e=0)', m1: 2, m2: 2, v1: 4, v2: -2, v1Prime: '', v2Prime: '', pAwal: '', pAkhir: '', valid: null },
  ]);
  const [kesimpulan, setKesimpulan] = useState('');
  const [showLkpdSuccess, setShowLkpdSuccess] = useState(false);

  // --- EVALUASI (QUIZ) STATE ---
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({}); // stores answers for each quiz index
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState(null); // { correct: boolean, msg: string }
  const [showQuizResult, setShowQuizResult] = useState(false);

  // Drag & Drop State for Q3 Matching
  const [draggedItem, setDraggedItem] = useState(null);
  const [matchingPairs, setMatchingPairs] = useState({
    'Lenting Sempurna': '',
    'Lenting Sebagian': '',
    'Tidak Lenting': ''
  });

  // --- PHYSICS ENGINE LOGIC ---
  const resetSimulation = () => {
    setSimRunning(false);
    setPos1(180);
    setPos2(420);
    setV1(initV1);
    setV2(initV2);
    setCollisionOccurred(false);
    setSimTime(0);
    setHistory([{ time: 0, v1: initV1, v2: initV2, p1: mass1 * initV1, p2: mass2 * initV2, pTotal: (mass1 * initV1) + (mass2 * initV2) }]);
  };

  useEffect(() => {
    resetSimulation();
  }, [mass1, mass2, initV1, initV2, elasticity]);

  // Physics animation frame loop
  const updatePhysics = (timestamp) => {
    if (!prevTimeRef.current) prevTimeRef.current = timestamp;
    const dt = Math.min((timestamp - prevTimeRef.current) / 1000, 0.1) * 1.5; // speed multiplier
    prevTimeRef.current = timestamp;

    if (simRunning) {
      setSimTime(prev => {
        const nextTime = prev + dt;
        
        // Calculate physics update
        let nextPos1 = pos1 + v1 * dt * 50; // scaling velocity to pixels
        let nextPos2 = pos2 + v2 * dt * 50;

        // Radius of circles (visually sized by mass, bounded)
        const r1 = Math.max(20, Math.min(45, 15 + mass1 * 6));
        const r2 = Math.max(20, Math.min(45, 15 + mass2 * 6));

        let currentV1 = v1;
        let currentV2 = v2;
        let collided = collisionOccurred;

        // Collision check (distance between centers <= sum of radii)
        if (!collided && (nextPos2 - nextPos1) <= (r1 + r2)) {
          // Adjust positions to be exactly touching at impact
          const overlap = (r1 + r2) - (nextPos2 - nextPos1);
          nextPos1 -= overlap / 2;
          nextPos2 += overlap / 2;

          // 1D Collision Mathematics
          // m1*v1 + m2*v2 = m1*v1' + m2*v2'
          // e = -(v2' - v1') / (v2 - v1)
          const m1 = mass1;
          const m2 = mass2;
          const u1 = v1;
          const u2 = v2;
          const e = elasticity;

          const v1Prime = ((m1 * u1) + (m2 * u2) - (m2 * e * (u1 - u2))) / (m1 + m2);
          const v2Prime = ((m1 * u1) + (m2 * u2) + (m1 * e * (u1 - u2))) / (m1 + m2);

          currentV1 = v1Prime;
          currentV2 = v2Prime;
          collided = true;
          setCollisionOccurred(true);
        }

        // Boundary collision check (Canvas boundary)
        const canvasWidth = 600;
        if (nextPos1 - r1 < 10) {
          nextPos1 = r1 + 10;
          currentV1 = -currentV1;
        }
        if (nextPos2 + r2 > canvasWidth - 10) {
          nextPos2 = canvasWidth - 10 - r2;
          currentV2 = -currentV2;
        }

        setPos1(nextPos1);
        setPos2(nextPos2);
        setV1(currentV1);
        setV2(currentV2);

        // Record history for graph (every few frames or every update to keep simple)
        setHistory(prevHist => {
          const newHist = [...prevHist];
          if (newHist.length > 150) newHist.shift(); // keep graph clean
          const p1 = mass1 * currentV1;
          const p2 = mass2 * currentV2;
          newHist.push({
            time: parseFloat(nextTime.toFixed(2)),
            v1: parseFloat(currentV1.toFixed(2)),
            v2: parseFloat(currentV2.toFixed(2)),
            p1: parseFloat(p1.toFixed(2)),
            p2: parseFloat(p2.toFixed(2)),
            pTotal: parseFloat((p1 + p2).toFixed(2))
          });
          return newHist;
        });

        return nextTime;
      });
    }

    requestRef.current = requestAnimationFrame(updatePhysics);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(requestRef.current);
  }, [simRunning, pos1, pos2, v1, v2, collisionOccurred]);

  // Handle animation toggle
  const togglePlay = () => {
    prevTimeRef.current = null;
    setSimRunning(!simRunning);
  };

  // Quick Action: Inject simulated data directly into a selected row of LKPD
  const sendDataToLKPD = (rowId) => {
    // Determine the theoretical final velocities for current setup
    const m1 = mass1;
    const m2 = mass2;
    const u1 = initV1;
    const u2 = initV2;
    const e = elasticity;
    
    const v1Prime = ((m1 * u1) + (m2 * u2) - (m2 * e * (u1 - u2))) / (m1 + m2);
    const v2Prime = ((m1 * u1) + (m2 * u2) + (m1 * e * (u1 - u2))) / (m1 + m2);
    
    const pAwal = (m1 * u1) + (m2 * u2);
    const pAkhir = (m1 * v1Prime) + (m2 * v2Prime);

    setLkpdData(prev => prev.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          m1: mass1,
          m2: mass2,
          v1: initV1,
          v2: initV2,
          v1Prime: parseFloat(v1Prime.toFixed(2)),
          v2Prime: parseFloat(v2Prime.toFixed(2)),
          pAwal: parseFloat(pAwal.toFixed(2)),
          pAkhir: parseFloat(pAkhir.toFixed(2)),
          valid: Math.abs(pAwal - pAkhir) < 0.05
        };
      }
      return row;
    }));
  };

  // --- QUIZ DATA & LOGIC ---
  const quizQuestions = [
    {
      id: 1,
      type: 'pilihan-ganda',
      question: "Sebuah bola bermassa 2 kg bergerak dengan kecepatan 6 m/s ke kanan menabrak bola lain bermassa 4 kg yang sedang diam. Jika terjadi tumbukan tidak lenting sama sekali, berapakah kecepatan kedua bola sesudah tumbukan?",
      options: [
        { key: 'A', text: "1.0 m/s ke kanan" },
        { key: 'B', text: "2.0 m/s ke kanan" },
        { key: 'C', text: "3.0 m/s ke kanan" },
        { key: 'D', text: "4.0 m/s ke kanan" },
        { key: 'E', text: "1.5 m/s ke kanan" }
      ],
      correctAnswer: 'B',
      explanation: "Dengan Hukum Kekekalan Momentum: m1.v1 + m2.v2 = (m1 + m2).v'. Maka, (2 kg * 6 m/s) + (4 kg * 0) = (2 kg + 4 kg) * v' -> 12 = 6 * v' -> v' = 2 m/s ke kanan."
    },
    {
      id: 2,
      type: 'pilihan-ganda-kompleks',
      question: "Manakah pernyataan berikut ini yang BENAR mengenai karakteristik peristiwa Tumbukan Lenting Sempurna (e = 1)?",
      options: [
        { key: 'A', text: "Hukum kekekalan momentum berlaku, namun hukum kekekalan energi kinetik tidak berlaku." },
        { key: 'B', text: "Kedua benda menyatu setelah tumbukan dan bergerak bersama dengan kecepatan sama." },
        { key: 'C', text: "Berlaku hukum kekekalan momentum dan hukum kekekalan energi kinetik." },
        { key: 'D', text: "Koefisien restitusi (e) bernilai di antara 0 dan 1." },
        { key: 'E', text: "Sebagian energi mekanik berubah menjadi energi panas dan bunyi saat benturan terjadi." }
      ],
      correctAnswer: 'C',
      explanation: "Pada tumbukan lenting sempurna, tidak ada energi kinetik yang hilang menjadi bentuk lain. Sehingga baik hukum kekekalan momentum maupun hukum kekekalan energi kinetik sama-sama berlaku, dengan nilai e = 1."
    },
    {
      id: 3,
      type: 'menjodohkan',
      question: "Jodohkanlah jenis tumbukan berikut dengan contoh peristiwa fisikanya secara tepat!",
      leftItems: ['Lenting Sempurna', 'Lenting Sebagian', 'Tidak Lenting'],
      rightItems: [
        { id: 'R1', text: "Peluru yang ditembakkan masuk bersarang di dalam balok kayu ayunan." },
        { id: 'R2', text: "Bola bekel yang memantul di lantai dan tingginya terus berkurang." },
        { id: 'R3', text: "Interaksi tumbukan tingkat atomik atau subatomik tanpa kehilangan energi mekanik." }
      ],
      correctMapping: {
        'Lenting Sempurna': 'R3',
        'Lenting Sebagian': 'R2',
        'Tidak Lenting': 'R1'
      },
      explanation: "Tumbukan tingkat atomik dianggap lenting sempurna karena energi kinetik kekal. Pantulan bola bekel di lantai mengalami kehilangan energi (tinggi berkurang) sehingga lenting sebagian. Peluru bersarang di balok kayu adalah peristiwa tidak lenting sama sekali karena kedua objek menyatu setelah tumbukan."
    },
    {
      id: 4,
      type: 'benar-salah',
      question: "Gaya impulsif merupakan gaya kontak dengan intensitas besar yang bekerja dalam rentang waktu yang sangat singkat.",
      options: [
        { key: 'B', text: "BENAR" },
        { key: 'S', text: "SALAH" }
      ],
      correctAnswer: 'B',
      explanation: "Tepat sekali. Gaya impulsif memang didefinisikan sebagai gaya rata-rata besar yang bekerja dalam interval waktu yang sangat sempit, seperti gaya tendangan kaki pada bola atau pemukul pada bola kasti."
    },
    {
      id: 5,
      type: 'isian-singkat',
      question: "Sebuah bola bermassa 0.5 kg dilemparkan tegak lurus menabrak dinding dengan kecepatan 10 m/s dan memantul kembali dengan kecepatan yang sama namun berlawanan arah. Hitunglah besar impuls yang diberikan dinding terhadap bola tersebut (dalam satuan N.s, tulis angka saja)!",
      correctAnswer: "10",
      explanation: "Impuls (I) = Perubahan Momentum (Δp) = m(v_akhir - v_awal). Ambil arah datang positif (+10 m/s) dan pantulan negatif (-10 m/s). Maka Δp = 0.5 kg * (-10 - 10) m/s = 0.5 * (-20) = -10 N.s. Besar impulsnya adalah mutlak dari perubahannya, yaitu 10 N.s."
    }
  ];

  // Drag and drop event handlers
  const handleDragStart = (e, item) => {
    setDraggedItem(item);
  };

  const handleDrop = (e, targetLeftItem) => {
    e.preventDefault();
    if (!draggedItem) return;
    
    setMatchingPairs(prev => ({
      ...prev,
      [targetLeftItem]: draggedItem.id
    }));
    setDraggedItem(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleQuizAnswerSubmit = () => {
    const question = quizQuestions[currentQuizIndex];
    let isCorrect = false;
    let feedbackMsg = "";

    if (question.type === 'pilihan-ganda' || question.type === 'pilihan-ganda-kompleks' || question.type === 'benar-salah') {
      const selected = quizAnswers[currentQuizIndex];
      if (!selected) {
        alert("Pilih salah satu jawaban terlebih dahulu!");
        return;
      }
      isCorrect = (selected === question.correctAnswer);
      feedbackMsg = isCorrect ? "Luar biasa! Jawaban Anda sangat tepat." : `Kurang tepat. Jawaban yang benar adalah ${question.correctAnswer}.`;
    } 
    else if (question.type === 'menjodohkan') {
      // Check if all matched
      const keys = Object.keys(question.correctMapping);
      const allMatched = keys.every(key => matchingPairs[key] === question.correctMapping[key]);
      isCorrect = allMatched;
      feedbackMsg = isCorrect 
        ? "Sempurna! Semua pasangan berhasil dijodohkan dengan tepat." 
        : "Ada pasangan yang masih keliru. Periksa hubungan logis konsepnya.";
    } 
    else if (question.type === 'isian-singkat') {
      const ans = quizAnswers[currentQuizIndex]?.trim() || "";
      if (!ans) {
        alert("Masukkan nilai angka jawaban Anda!");
        return;
      }
      isCorrect = (ans === question.correctAnswer);
      feedbackMsg = isCorrect 
        ? "Hebat! Perhitungan Anda benar." 
        : `Jawaban Anda belum pas. Nilai yang benar adalah ${question.correctAnswer} N.s.`;
    }

    if (isCorrect) {
      setQuizScore(prev => prev + 20); // 5 questions, each 20 points
    }

    setQuizFeedback({
      correct: isCorrect,
      msg: feedbackMsg,
      explanation: question.explanation
    });
    setQuizSubmitted(true);
  };

  const handleNextQuiz = () => {
    setQuizSubmitted(false);
    setQuizFeedback(null);
    if (currentQuizIndex < quizQuestions.length - 1) {
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setShowQuizResult(true);
    }
  };

  const resetQuiz = () => {
    setCurrentQuizIndex(0);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    setQuizFeedback(null);
    setShowQuizResult(false);
    setMatchingPairs({
      'Lenting Sempurna': '',
      'Lenting Sebagian': '',
      'Tidak Lenting': ''
    });
  };

  // Render SVG charts
  const renderVelocityChart = () => {
    if (history.length === 0) return null;
    const width = 280;
    const height = 110;
    const padding = 15;
    
    // Find limits
    const maxVal = 6;
    const minVal = -6;

    const getX = (index) => padding + (index / (history.length - 1)) * (width - 2 * padding);
    const getY = (val) => {
      const normalized = (val - minVal) / (maxVal - minVal);
      return height - padding - normalized * (height - 2 * padding);
    };

    let pathV1 = `M ${getX(0)} ${getY(history[0].v1)}`;
    let pathV2 = `M ${getX(0)} ${getY(history[0].v2)}`;

    for (let i = 1; i < history.length; i++) {
      pathV1 += ` L ${getX(i)} ${getY(history[i].v1)}`;
      pathV2 += ` L ${getX(i)} ${getY(history[i].v2)}`;
    }

    return (
      <svg className="w-full h-28 bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
        {/* Zero line */}
        <line x1={padding} y1={getY(0)} x2={width - padding} y2={getY(0)} stroke="#475569" strokeDasharray="2 2" />
        
        {/* Lines */}
        <path d={pathV1} fill="none" stroke="#ef4444" strokeWidth="2.5" />
        <path d={pathV2} fill="none" stroke="#f59e0b" strokeWidth="2.5" />

        {/* Text indicators */}
        <text x="10" y="20" fill="#ef4444" className="text-[10px] font-bold">v₁ (Merah)</text>
        <text x="75" y="20" fill="#f59e0b" className="text-[10px] font-bold">v₂ (Kuning)</text>
        <text x="140" y="20" fill="#cbd5e1" className="text-[9px]">v₁' = {v1.toFixed(1)} m/s | v₂' = {v2.toFixed(1)} m/s</text>
      </svg>
    );
  };

  const renderMomentumChart = () => {
    if (history.length === 0) return null;
    const width = 280;
    const height = 110;
    const padding = 15;
    
    // Limits
    const maxVal = Math.max(12, (mass1 * Math.abs(initV1)) + (mass2 * Math.abs(initV2)));
    const minVal = -maxVal;

    const getX = (index) => padding + (index / (history.length - 1)) * (width - 2 * padding);
    const getY = (val) => {
      const normalized = (val - minVal) / (maxVal - minVal);
      return height - padding - normalized * (height - 2 * padding);
    };

    let pathP1 = `M ${getX(0)} ${getY(history[0].p1)}`;
    let pathP2 = `M ${getX(0)} ${getY(history[0].p2)}`;
    let pathPTotal = `M ${getX(0)} ${getY(history[0].pTotal)}`;

    for (let i = 1; i < history.length; i++) {
      pathP1 += ` L ${getX(i)} ${getY(history[i].p1)}`;
      pathP2 += ` L ${getX(i)} ${getY(history[i].p2)}`;
      pathPTotal += ` L ${getX(i)} ${getY(history[i].pTotal)}`;
    }

    return (
      <svg className="w-full h-28 bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
        {/* Zero line */}
        <line x1={padding} y1={getY(0)} x2={width - padding} y2={getY(0)} stroke="#475569" strokeDasharray="2 2" />
        
        {/* Lines */}
        <path d={pathP1} fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3 2" />
        <path d={pathP2} fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 2" />
        <path d={pathPTotal} fill="none" stroke="#22d3ee" strokeWidth="2.5" />

        {/* Text indicators */}
        <text x="10" y="20" fill="#22d3ee" className="text-[10px] font-bold">p_total (Cyan)</text>
        <text x="85" y="20" fill="#cbd5e1" className="text-[9px]">P_Awal = P_Akhir ({((mass1 * v1) + (mass2 * v2)).toFixed(1)} kg.m/s)</text>
      </svg>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-white font-sans selection:bg-cyan-500 selection:text-slate-950">
      
      {/* --- HEADER --- */}
      <header className="border-b border-cyan-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50 px-4 py-3 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-cyan-600 to-blue-700 rounded-lg shadow-lg shadow-cyan-900/30">
            <Settings className="w-8 h-8 text-cyan-200 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold tracking-wider bg-gradient-to-r from-cyan-400 via-sky-300 to-white bg-clip-text text-transparent">
              LAB MAYA FISIKA
            </h1>
            <p className="text-xs text-cyan-400 font-medium">Topik: Impuls, Momentum & Tumbukan | Kelas XI - Fase F</p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-slate-950/60 py-1.5 px-3.5 rounded-full border border-cyan-900/40 text-xs text-slate-300">
          <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping" />
          <span>Pengembang: <strong>{developerInfo.nama}</strong></span>
        </div>
      </header>

      {/* --- CORE WRAPPER --- */}
      <div className="flex flex-1 flex-col md:flex-row">
        
        {/* --- LEFT NAVIGATION (SIDEBAR) --- */}
        <nav className="w-full md:w-64 bg-slate-900/40 border-r border-slate-900 p-4 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-x-visible shrink-0 scrollbar-thin">
          {[
            { id: 'tujuan', label: 'Tujuan Belajar', icon: BookOpen },
            { id: 'teori', label: 'Landasan Teori', icon: Info },
            { id: 'prosedur', label: 'Prosedur Eksperimen', icon: ClipboardList },
            { id: 'simulator', label: 'Simulator Tumbukan', icon: Play },
            { id: 'lkpd', label: 'LKPD Siswa', icon: FileText },
            { id: 'evaluasi', label: 'Evaluasi Mandiri', icon: Award },
            { id: 'pengembang', label: 'Info Pengembang', icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  isSelected 
                  ? 'bg-gradient-to-r from-cyan-950 to-blue-950 text-cyan-300 border-l-4 border-cyan-400 shadow-md shadow-cyan-950/40' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* --- MAIN WORKSPACE --- */}
        <main className="flex-1 p-4 md:p-8 bg-gradient-to-b from-slate-950 to-slate-900/40 overflow-y-auto">
          
          {/* TAB 1: TUJUAN */}
          {activeTab === 'tujuan' && (
            <div className="max-w-4xl space-y-6 animate-fade-in">
              <div className="border border-cyan-900/60 bg-gradient-to-r from-cyan-950/20 to-blue-950/25 p-6 rounded-2xl relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10">
                  <BookOpen className="w-64 h-64 text-cyan-400" />
                </div>
                <span className="px-3 py-1 bg-cyan-900/60 text-cyan-400 rounded-full text-xs font-bold uppercase tracking-wider">Capaian Pembelajaran (CP)</span>
                <h2 className="text-2xl font-bold mt-3 mb-4 text-white">Fase F - Fisika SMA</h2>
                <p className="text-slate-300 leading-relaxed text-base">
                  Peserta didik mampu menerapkan konsep dan prinsip gejala fisis yang berkaitan dengan dinamika dan momentum, termasuk di dalamnya konsep impuls, hukum kekekalan momentum, serta aplikasinya untuk menganalisis berbagai fenomena tumbukan dalam kehidupan sehari-hari secara ilmiah.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl">
                  <h3 className="text-lg font-bold text-cyan-400 flex items-center gap-2 mb-4">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" /> Alur Tujuan Pembelajaran (ATP)
                  </h3>
                  <ul className="space-y-3.5 text-sm text-slate-300">
                    <li className="flex gap-3">
                      <span className="font-bold text-cyan-400">1.</span>
                      <span>Mendefinisikan besaran konsep momentum ($p = m \cdot v$) dan impuls ($I = F \cdot \Delta t$) secara teoritis dan matematis.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-bold text-cyan-400">2.</span>
                      <span>Menyelidiki hubungan antara impuls dan perubahan momentum melalui visualisasi grafis dan eksperimen interaktif.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-bold text-cyan-400">3.</span>
                      <span>Menganalisis prinsip Hukum Kekekalan Momentum pada berbagai skenario peristiwa tumbukan benda.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-bold text-cyan-400">4.</span>
                      <span>Mengklasifikasikan jenis-jenis tumbukan (lenting sempurna, lenting sebagian, tidak lenting) berdasarkan nilai koefisien restitusi ($e$).</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-cyan-400 flex items-center gap-2 mb-4">
                      <span className="w-2 h-2 rounded-full bg-cyan-400" /> Prasyarat Belajar
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-4">
                      Sebelum melangkah ke eksperimen virtual tumbukan, pastikan Anda telah memahami konsep dasar <strong className="text-cyan-300">Hukum Newton tentang Gerak</strong> dan <strong className="text-cyan-300">Energi Mekanik</strong>. Pemahaman ini akan membantu Anda mengaitkan bagaimana gaya kontak merubah kecepatan objek saat benturan terjadi.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('teori')} 
                    className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 font-bold rounded-xl transition-all shadow-lg shadow-cyan-950/40 flex items-center justify-center gap-2"
                  >
                    Mulai Belajar Landasan Teori <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LANDASAN TEORI */}
          {activeTab === 'teori' && (
            <div className="max-w-4xl space-y-8 animate-fade-in text-slate-300">
              
              {/* Introduction Box */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <BookOpen className="w-6.5 h-6.5 text-cyan-400" /> 1. Konsep Momentum dan Impuls
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-cyan-300">Momentum ($p$)</h3>
                    <p className="text-sm leading-relaxed">
                      Momentum didefinisikan sebagai ukuran kesukaran untuk menghentikan suatu benda yang sedang bergerak. Setiap benda bermassa $m$ yang bergerak dengan kecepatan $v$ memiliki momentum linear $p$, dirumuskan secara matematis:
                    </p>
                    <div className="p-3 bg-slate-950 rounded-lg text-center border border-cyan-900/30">
                      <code className="text-cyan-400 font-mono text-base font-bold">$p = m \cdot v$</code>
                    </div>
                    <p className="text-xs text-slate-400">
                      *Catatan: Momentum merupakan besaran vektor dengan arah searah vektor kecepatannya (satuan kg.m/s).
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-cyan-300">Impuls ($I$)</h3>
                    <p className="text-sm leading-relaxed">
                      Impuls adalah peristiwa bekerjanya gaya kontak yang sangat besar pada sebuah benda dalam selang waktu yang sangat singkat. Secara matematis, impuls $I$ dirumuskan sebagai perkalian gaya $F$ dengan selang waktu kontak $\Delta t$:
                    </p>
                    <div className="p-3 bg-slate-950 rounded-lg text-center border border-cyan-900/30">
                      <code className="text-cyan-400 font-mono text-base font-bold">$I = F \cdot \Delta t = \Delta p$</code>
                    </div>
                    <p className="text-xs text-slate-400">
                      *Teorema Impuls-Momentum: Impuls yang bekerja pada suatu benda sama dengan perubahan momentum yang dialami benda tersebut.
                    </p>
                  </div>
                </div>
              </div>

              {/* Tumbukan & Hukum Kekekalan */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Settings className="w-6 h-6 text-cyan-400" /> 2. Hukum Kekekalan Momentum
                </h2>
                <p className="text-sm leading-relaxed">
                  Apabila tidak ada gaya luar yang bekerja pada sistem benda yang saling berinteraksi (gaya eksternal neto = 0), maka jumlah total momentum sistem sesaat sebelum tumbukan adalah sama dengan jumlah total momentum sistem sesaat setelah tumbukan:
                </p>
                <div className="p-4 bg-slate-950 rounded-lg text-center border border-cyan-900/40">
                  <code className="text-cyan-300 font-mono text-base font-bold">
                    $m_1 \cdot v_1 + m_2 \cdot v_2 = m_1 \cdot v_1' + m_2 \cdot v_2'$
                  </code>
                </div>

                <h3 className="text-lg font-bold text-cyan-300 mt-6 mb-2">Jenis-Jenis Tumbukan</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-slate-950 border border-red-900/40 rounded-xl space-y-2">
                    <h4 className="font-bold text-sm text-red-400">1. Lenting Sempurna ($e = 1$)</h4>
                    <p className="leading-relaxed">Hukum kekekalan momentum dan energi kinetik berlaku penuh. Tidak ada energi mekanik yang hilang.</p>
                  </div>
                  <div className="p-4 bg-slate-950 border border-orange-900/40 rounded-xl space-y-2">
                    <h4 className="font-bold text-sm text-orange-400">2. Lenting Sebagian ($0 &lt; e &lt; 1$)</h4>
                    <p className="leading-relaxed">Hukum kekekalan momentum berlaku, namun energi kinetik berkurang karena berubah menjadi panas/suara.</p>
                  </div>
                  <div className="p-4 bg-slate-950 border border-yellow-900/40 rounded-xl space-y-2">
                    <h4 className="font-bold text-sm text-yellow-400">3. Tidak Lenting ($e = 0$)</h4>
                    <p className="leading-relaxed">Kedua benda menyatu dan bergerak bersama setelah tumbukan ($v_1' = v_2'$). Energi kinetik yang hilang maksimum.</p>
                  </div>
                </div>
              </div>

              {/* FENOMENA ALAM: TAHUKAH KAMU */}
              <div className="bg-gradient-to-r from-blue-950/60 to-cyan-950/60 border border-cyan-500/30 p-6 rounded-2xl relative overflow-hidden">
                <div className="absolute right-3 top-3">
                  <Lightbulb className="w-12 h-12 text-yellow-400 animate-pulse" />
                </div>
                <h3 className="text-lg font-bold text-cyan-300 flex items-center gap-2 mb-3">
                  Tahukah Kamu? (Fenomena Nyata)
                </h3>
                <div className="space-y-4 text-sm text-slate-300">
                  <p>
                    <strong>1. Fungsi Airbag pada Mobil:</strong> Airbag dipasang bukan untuk mengurangi besarnya gaya benturan secara langsung, melainkan untuk memperlama selang waktu kontak ($\Delta t$) saat kepala atau tubuh pengendara membentur kemudi. Berdasarkan hubungan $F = \Delta p / \Delta t$, memperbesar durasi waktu kontak akan memperkecil gaya impulsif ($F$) yang merusak organ tubuh secara signifikan!
                  </p>
                  <p>
                    <strong>2. Peluncuran Roket:</strong> Roket bergerak naik ke luar angkasa dengan menyemburkan gas buang berkecepatan super tinggi ke arah bawah. Momentum gas yang mengalir ke bawah mengimbangi momentum roket sehingga roket memperoleh dorongan luar biasa ke arah atas, memenuhi asas kekekalan momentum.
                  </p>
                </div>
              </div>

              {/* CTA */}
              <div className="flex justify-end">
                <button 
                  onClick={() => setActiveTab('prosedur')} 
                  className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 font-bold rounded-xl transition-all shadow-md shadow-cyan-950 flex items-center gap-2"
                >
                  Baca Prosedur Eksperimen <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PROSEDUR EKSPERIMEN */}
          {activeTab === 'prosedur' && (
            <div className="max-w-4xl space-y-6 animate-fade-in text-slate-300">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <ClipboardList className="w-6.5 h-6.5 text-cyan-400" /> Petunjuk Eksperimen Virtual
                </h2>
                <p className="text-sm mb-6">
                  Lakukan langkah-langkah berikut secara berurutan untuk mengamati fenomena tumbukan, mengumpulkan data eksperimen, dan menyusun laporan di Lembar Kerja Siswa (LKPD).
                </p>

                <div className="space-y-4">
                  {[
                    { step: "1", title: "Masuk ke Menu Simulator Tumbukan", desc: "Buka menu 'Simulator Tumbukan' di navigasi sebelah kiri. Di sana Anda akan melihat dua buah benda bulat di lintasan licin horizontal." },
                    { step: "2", title: "Atur Massa dan Kecepatan Awal", desc: "Gunakan slider kontrol di panel samping untuk menyesuaikan Massa Benda 1 ($m_1$) dan Benda 2 ($m_2$), serta Kecepatan Awal masing-masing benda ($v_1$ dan $v_2$)." },
                    { step: "3", title: "Tentukan Koefisien Restitusi (Kelentingan)", desc: "Pilihlah tipe kelentingan dengan menggeser slider Koefisien Kelentingan ($e$). Untuk tumbukan lenting sempurna atur $e = 1.0$, lenting sebagian $e = 0.5$, dan tidak lenting $e = 0.0$." },
                    { step: "4", title: "Jalankan Simulasi dan Amati Tabrakan", desc: "Tekan tombol 'Mulai Simulasi' berwarna hijau. Amati gerak kedua benda sesudah tumbukan serta bentuk perubahan garis pada grafik Kecepatan dan Momentum." },
                    { step: "5", title: "Catat Data ke dalam LKPD", desc: "Setelah tumbukan terjadi, amati nilai akhir Kecepatan ($v_1'$ dan $v_2'$) dan Momentum. Klik tombol 'Catat ke LKPD' di bawah simulasi untuk mentransfer data pengamatan ke lembar kerja secara otomatis!" },
                    { step: "6", title: "Tarik Kesimpulan dan Kerjakan Evaluasi", desc: "Lengkapi analisis LKPD Anda dan kirimkan kesimpulan. Setelah itu, uji kepahaman Anda di menu 'Evaluasi Mandiri' untuk menguji pemahaman materi." }
                  ].map((item, index) => (
                    <div key={index} className="flex gap-4 p-4 bg-slate-950/60 border border-slate-800/80 rounded-xl hover:border-cyan-900/50 transition-all">
                      <div className="w-8 h-8 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-700/60 flex items-center justify-center font-bold shrink-0">
                        {item.step}
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-base mb-1">{item.title}</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button 
                  onClick={() => setActiveTab('simulator')} 
                  className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 font-bold rounded-xl transition-all shadow-md shadow-cyan-950 flex items-center gap-2"
                >
                  Buka Simulator Sekarang <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="max-w-6xl space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Visual Canvas Block (7 Cols) */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* The Simulation Track */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs text-cyan-400 uppercase tracking-widest font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" /> Lintasan Licin (1D)
                      </span>
                      <span className="text-xs text-slate-400">Waktu: <strong className="text-white">{simTime.toFixed(2)}s</strong></span>
                    </div>

                    {/* Canvas Area */}
                    <div className="relative w-full h-48 bg-gradient-to-b from-slate-950 to-slate-900 rounded-xl border border-cyan-950/50 overflow-hidden flex flex-col justify-between p-3">
                      
                      {/* Background grid representation */}
                      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />

                      {/* Scales/Indicators */}
                      <div className="w-full flex justify-between text-[10px] text-slate-500 select-none px-4">
                        <span>0m</span><span>1m</span><span>2m</span><span>3m</span><span>4m</span><span>5m</span><span>6m</span>
                      </div>

                      {/* The Physical Objects (Rendered inside DOM relative position) */}
                      <div className="relative w-full h-24 flex items-center">
                        
                        {/* Ball 1 (Red-Orange gradient) */}
                        <div 
                          className="absolute flex flex-col items-center justify-center rounded-full bg-gradient-to-tr from-red-600 to-orange-500 shadow-lg shadow-red-900/30 transition-transform duration-75 text-white font-bold select-none border border-red-300/20"
                          style={{
                            left: `${pos1}px`,
                            width: `${Math.max(40, Math.min(80, 30 + mass1 * 10))}px`,
                            height: `${Math.max(40, Math.min(80, 30 + mass1 * 10))}px`,
                            transform: 'translateX(-50%)',
                          }}
                        >
                          <span className="text-xs">m₁</span>
                          <span className="text-[10px] opacity-90">{mass1.toFixed(1)}kg</span>
                          {/* Speed vector arrow inside/above */}
                          <div className={`absolute -top-6 text-[10px] font-mono px-1 rounded ${v1 >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {v1.toFixed(1)} m/s
                          </div>
                        </div>

                        {/* Ball 2 (Orange-Yellow gradient) */}
                        <div 
                          className="absolute flex flex-col items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 shadow-lg shadow-yellow-800/20 transition-transform duration-75 text-slate-950 font-extrabold select-none border border-yellow-200/30"
                          style={{
                            left: `${pos2}px`,
                            width: `${Math.max(40, Math.min(80, 30 + mass2 * 10))}px`,
                            height: `${Math.max(40, Math.min(80, 30 + mass2 * 10))}px`,
                            transform: 'translateX(-50%)',
                          }}
                        >
                          <span className="text-xs">m₂</span>
                          <span className="text-[10px] opacity-90">{mass2.toFixed(1)}kg</span>
                          {/* Speed vector arrow */}
                          <div className={`absolute -top-6 text-[10px] font-mono px-1 rounded ${v2 >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {v2.toFixed(1)} m/s
                          </div>
                        </div>

                      </div>

                      {/* Ground track */}
                      <div className="w-full h-3 border-t border-cyan-800/40 bg-slate-950/80 rounded-b-lg flex items-center justify-center">
                        <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
                      </div>
                    </div>

                    {/* Simulation Controls */}
                    <div className="flex flex-wrap justify-between items-center mt-4 gap-3">
                      <div className="flex gap-2">
                        <button 
                          onClick={togglePlay}
                          className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all ${
                            simRunning 
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-950/40' 
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40'
                          }`}
                        >
                          {simRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          {simRunning ? 'Jeda' : 'Mulai'}
                        </button>
                        <button 
                          onClick={resetSimulation}
                          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center gap-2 transition-all"
                        >
                          <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                      </div>

                      <div className="text-xs text-slate-400">
                        {collisionOccurred ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4" /> Terjadi Tumbukan!
                          </span>
                        ) : (
                          <span className="text-cyan-400 flex items-center gap-1.5">
                            <Info className="w-4 h-4" /> Menunggu Tumbukan...
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Graphs (Velocity & Momentum) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                      <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Grafik Kecepatan vs Waktu (v - t)
                      </h4>
                      {renderVelocityChart()}
                    </div>
                    
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                      <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Grafik Momentum vs Waktu (p - t)
                      </h4>
                      {renderMomentumChart()}
                    </div>
                  </div>

                  {/* Quick Data Logging to LKPD */}
                  <div className="bg-gradient-to-r from-blue-950/40 to-slate-900 border border-cyan-900/60 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-cyan-400" /> Kirim Data Pengamatan ke LKPD
                      </h4>
                      <p className="text-xs text-slate-400">
                        Ekspor parameter tumbukan aktif Anda langsung ke baris tabel LKPD pilihan Anda di bawah ini.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => sendDataToLKPD(1)}
                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-cyan-950 hover:text-cyan-400 text-slate-300 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
                      >
                        Kirim ke Baris 1 (e=1)
                      </button>
                      <button 
                        onClick={() => sendDataToLKPD(2)}
                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-cyan-950 hover:text-cyan-400 text-slate-300 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
                      >
                        Kirim ke Baris 2 (e=0.5)
                      </button>
                      <button 
                        onClick={() => sendDataToLKPD(3)}
                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-cyan-950 hover:text-cyan-400 text-slate-300 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
                      >
                        Kirim ke Baris 3 (e=0)
                      </button>
                    </div>
                  </div>

                </div>

                {/* Sidebar Controls (4 Cols) */}
                <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-6">
                  <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-cyan-400" /> Variabel Eksperimen
                  </h3>

                  {/* Mass 1 Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-red-600 to-red-400 inline-block" />
                        Massa Benda 1 ($m_1$)
                      </span>
                      <strong className="text-red-400 text-sm font-mono">{mass1.toFixed(1)} kg</strong>
                    </div>
                    <input 
                      type="range" 
                      min="0.5" 
                      max="5.0" 
                      step="0.5"
                      value={mass1} 
                      onChange={(e) => setMass1(parseFloat(e.target.value))}
                      className="w-full accent-red-500 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Mass 2 Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 inline-block" />
                        Massa Benda 2 ($m_2$)
                      </span>
                      <strong className="text-yellow-400 text-sm font-mono">{mass2.toFixed(1)} kg</strong>
                    </div>
                    <input 
                      type="range" 
                      min="0.5" 
                      max="5.0" 
                      step="0.5"
                      value={mass2} 
                      onChange={(e) => setMass2(parseFloat(e.target.value))}
                      className="w-full accent-yellow-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Init Velocity 1 Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300">Kecepatan Benda 1 ($v_1$)</span>
                      <strong className="text-cyan-400 text-sm font-mono">{initV1.toFixed(1)} m/s</strong>
                    </div>
                    <input 
                      type="range" 
                      min="-5.0" 
                      max="5.0" 
                      step="0.5"
                      value={initV1} 
                      onChange={(e) => setInitV1(parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Init Velocity 2 Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-300">Kecepatan Benda 2 ($v_2$)</span>
                      <strong className="text-cyan-400 text-sm font-mono">{initV2.toFixed(1)} m/s</strong>
                    </div>
                    <input 
                      type="range" 
                      min="-5.0" 
                      max="5.0" 
                      step="0.5"
                      value={initV2} 
                      onChange={(e) => setInitV2(parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Elasticity Slider */}
                  <div className="space-y-2 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-cyan-300 block">Koefisien Kelentingan ($e$)</span>
                        <span className="text-[10px] text-slate-400">Kelentingan elastisitas tumbukan</span>
                      </div>
                      <strong className="text-cyan-400 text-base font-mono">{elasticity.toFixed(2)}</strong>
                    </div>
                    <input 
                      type="range" 
                      min="0.0" 
                      max="1.0" 
                      step="0.1"
                      value={elasticity} 
                      onChange={(e) => setElasticity(parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-900 h-2 rounded-lg appearance-none cursor-pointer mt-2"
                    />
                    
                    {/* Fast Presets */}
                    <div className="grid grid-cols-3 gap-1.5 mt-3">
                      <button 
                        onClick={() => setElasticity(1.0)} 
                        className={`text-[9px] py-1 border rounded font-semibold transition-all ${elasticity === 1.0 ? 'bg-cyan-500 border-cyan-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                      >
                        Sempurna (1.0)
                      </button>
                      <button 
                        onClick={() => setElasticity(0.5)} 
                        className={`text-[9px] py-1 border rounded font-semibold transition-all ${elasticity === 0.5 ? 'bg-cyan-500 border-cyan-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                      >
                        Sebagian (0.5)
                      </button>
                      <button 
                        onClick={() => setElasticity(0.0)} 
                        className={`text-[9px] py-1 border rounded font-semibold transition-all ${elasticity === 0.0 ? 'bg-cyan-500 border-cyan-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                      >
                        Tidak Lenting (0.0)
                      </button>
                    </div>
                  </div>

                  {/* Brief Formula Helper */}
                  <div className="p-3.5 bg-cyan-950/20 border border-cyan-900/40 rounded-xl space-y-1.5">
                    <span className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5" /> Rumus Kalkulator Fisika
                    </span>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Momentum Total: <br />
                      <strong>$P_{"{total}"} = m_1 \cdot v_1 + m_2 \cdot v_2 = {((mass1 * initV1) + (mass2 * initV2)).toFixed(1)}$ kg.m/s</strong>
                    </p>
                  </div>

                </div>

              </div>
            </div>
          )}

          {/* TAB 5: LKPD */}
          {activeTab === 'lkpd' && (
            <div className="max-w-6xl space-y-6 animate-fade-in">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                
                {/* Header LKPD */}
                <div className="border-b border-slate-800 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
                      <FileText className="w-6.5 h-6.5 text-cyan-400" /> Lembar Kerja Peserta Didik (LKPD)
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Eksperimen Hubungan Impuls, Momentum & Hukum Kekekalan Momentum</p>
                  </div>
                  
                  {/* Print Button mockup */}
                  <button 
                    onClick={() => {
                      setShowLkpdSuccess(true);
                      setTimeout(() => setShowLkpdSuccess(false), 4000);
                    }}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4 text-cyan-400" /> Unduh Laporan (PDF)
                  </button>
                </div>

                {showLkpdSuccess && (
                  <div className="mb-4 p-3 bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" /> Berhasil mengekspor Laporan Belajar! Data LKPD terkompilasi dalam memori lokal.
                  </div>
                )}

                {/* Student Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">Nama Siswa</label>
                    <input 
                      type="text" 
                      placeholder="Masukkan nama lengkap Anda" 
                      className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">Kelas / No. Absen</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: XI - F1 / 15" 
                      className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Table Data LKPD */}
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800 text-slate-300">
                        <th className="p-3">No</th>
                        <th className="p-3">Jenis Tumbukan</th>
                        <th className="p-3">Massa ($m_1, m_2$)</th>
                        <th className="p-3">Kecepatan Awal ($v_1, v_2$)</th>
                        <th className="p-3">Kecepatan Akhir ($v_1', v_2'$)</th>
                        <th className="p-3">Momentum Awal ($P_A$)</th>
                        <th className="p-3">Momentum Akhir ($P_{"A'"}$)</th>
                        <th className="p-3 text-center">Status Kekal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {lkpdData.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-900/40">
                          <td className="p-3 font-semibold text-slate-400">{row.id}</td>
                          <td className="p-3 font-bold text-cyan-400">{row.jenis}</td>
                          <td className="p-3 font-mono">
                            m₁={row.m1}kg<br />
                            m₂={row.m2}kg
                          </td>
                          <td className="p-3 font-mono">
                            v₁={row.v1}m/s<br />
                            v₂={row.v2}m/s
                          </td>
                          <td className="p-3">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-500">v₁':</span>
                                <input 
                                  type="text" 
                                  value={row.v1Prime} 
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setLkpdData(prev => prev.map(r => r.id === row.id ? { ...r, v1Prime: val } : r));
                                  }}
                                  className="w-14 bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-[10px] font-mono text-cyan-300"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-500">v₂':</span>
                                <input 
                                  type="text" 
                                  value={row.v2Prime} 
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setLkpdData(prev => prev.map(r => r.id === row.id ? { ...r, v2Prime: val } : r));
                                  }}
                                  className="w-14 bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-[10px] font-mono text-cyan-300"
                                />
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <input 
                              type="text" 
                              value={row.pAwal} 
                              placeholder="Ketik P_A"
                              onChange={(e) => {
                                const val = e.target.value;
                                setLkpdData(prev => prev.map(r => r.id === row.id ? { ...r, pAwal: val } : r));
                              }}
                              className="w-16 bg-slate-950 border border-slate-800 px-1.5 py-1 rounded text-[10px] font-mono"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="text" 
                              value={row.pAkhir} 
                              placeholder="Ketik P_A'"
                              onChange={(e) => {
                                const val = e.target.value;
                                setLkpdData(prev => prev.map(r => r.id === row.id ? { ...r, pAkhir: val } : r));
                              }}
                              className="w-16 bg-slate-950 border border-slate-800 px-1.5 py-1 rounded text-[10px] font-mono"
                            />
                          </td>
                          <td className="p-3 text-center">
                            {row.valid === null ? (
                              <span className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-[9px]">Belum Diuji</span>
                            ) : row.valid ? (
                              <span className="px-2 py-0.5 bg-green-950/60 text-green-400 border border-green-800/30 rounded text-[9px] font-bold">Kekal ✔</span>
                            ) : (
                              <span className="px-2 py-0.5 bg-red-950/60 text-red-400 border border-red-800/30 rounded text-[9px] font-bold">Tidak Kekal ✖</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Helper prompt */}
                <div className="mt-3 text-[10px] text-slate-400 italic bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
                  💡 <strong>Tip Pembelajaran:</strong> Anda tidak perlu mengetik manual seluruh data. Tekan tombol <strong className="text-cyan-400">"Kirim ke Baris..."</strong> di halaman <strong>Simulator Tumbukan</strong> setelah tabrakan untuk memasukkan data uji real-time secara instan!
                </div>

                {/* Kesimpulan */}
                <div className="mt-6 space-y-2">
                  <label className="text-sm font-bold text-white block">Tuliskan Kesimpulan Analisis Eksperimen Anda:</label>
                  <textarea 
                    rows="4"
                    value={kesimpulan}
                    onChange={(e) => setKesimpulan(e.target.value)}
                    placeholder="Contoh: Berdasarkan pengamatan, pada semua jenis tumbukan hukum kekekalan momentum selalu berlaku karena jumlah momentum awal konstan..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 p-3.5 rounded-xl text-xs outline-none transition-all leading-relaxed"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button 
                    onClick={() => {
                      // Validate input
                      setLkpdData(prev => prev.map(row => {
                        const pa = parseFloat(row.pAwal);
                        const pak = parseFloat(row.pAkhir);
                        const isMatch = !isNaN(pa) && !isNaN(pak) && Math.abs(pa - pak) < 0.1;
                        return { ...row, valid: isMatch };
                      }));
                      alert("Tabel LKPD berhasil disimpan dan divalidasi oleh sistem!");
                    }}
                    className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-xl text-xs transition-all"
                  >
                    Simpan & Validasi Tabel
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 6: EVALUASI (QUIZ) */}
          {activeTab === 'evaluasi' && (
            <div className="max-w-3xl space-y-6 animate-fade-in">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                
                {/* Header Evaluasi */}
                <div className="border-b border-slate-800 pb-4 mb-6 flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Award className="w-6 h-6 text-cyan-400" /> Evaluasi Mandiri Interaktif
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Uji pamahaman materi Anda melalui kuis variatif</p>
                  </div>
                  <span className="text-xs bg-cyan-950 text-cyan-400 px-3 py-1 rounded-full border border-cyan-800/40 font-mono font-bold">
                    Soal {currentQuizIndex + 1} dari {quizQuestions.length}
                  </span>
                </div>

                {!showQuizResult ? (
                  <div className="space-y-6">
                    
                    {/* Question Box */}
                    <div className="text-slate-200">
                      <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest block mb-2">Pertanyaan</span>
                      <p className="text-sm md:text-base leading-relaxed bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
                        {quizQuestions[currentQuizIndex].question}
                      </p>
                    </div>

                    {/* RENDER QUESTION BY TYPE */}
                    
                    {/* TYPE 1: PILIHAN GANDA & TYPE 4: BENAR-SALAH */}
                    {(quizQuestions[currentQuizIndex].type === 'pilihan-ganda' || 
                      quizQuestions[currentQuizIndex].type === 'pilihan-ganda-kompleks' ||
                      quizQuestions[currentQuizIndex].type === 'benar-salah') && (
                      <div className="space-y-3">
                        {quizQuestions[currentQuizIndex].options.map((opt) => {
                          const isSelected = quizAnswers[currentQuizIndex] === opt.key;
                          return (
                            <button
                              key={opt.key}
                              disabled={quizSubmitted}
                              onClick={() => setQuizAnswers(prev => ({ ...prev, [currentQuizIndex]: opt.key }))}
                              className={`w-full p-4 rounded-xl text-left text-xs transition-all flex items-center gap-3 border ${
                                isSelected 
                                ? 'bg-cyan-950/50 border-cyan-500 text-cyan-200 font-bold' 
                                : 'bg-slate-950/50 border-slate-800 hover:border-slate-700 text-slate-300'
                              } ${quizSubmitted ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                isSelected ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-400'
                              }`}>
                                {opt.key}
                              </div>
                              <span>{opt.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* TYPE 3: DRAG & DROP MATCHING */}
                    {quizQuestions[currentQuizIndex].type === 'menjodohkan' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          
                          {/* Left Slots (Drop Targets) */}
                          <div className="space-y-3">
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Kategori</span>
                            {quizQuestions[currentQuizIndex].leftItems.map((leftItem) => {
                              const matchedRightId = matchingPairs[leftItem];
                              const matchedRightItem = quizQuestions[currentQuizIndex].rightItems.find(r => r.id === matchedRightId);
                              return (
                                <div 
                                  key={leftItem}
                                  onDragOver={handleDragOver}
                                  onDrop={(e) => handleDrop(e, leftItem)}
                                  className="p-4 bg-slate-950/60 border-2 border-dashed border-slate-800 rounded-xl min-h-[80px] flex flex-col justify-center transition-all hover:border-cyan-500/40"
                                >
                                  <span className="text-xs font-bold text-cyan-300 block mb-1">{leftItem}</span>
                                  {matchedRightItem ? (
                                    <div className="p-2 bg-gradient-to-r from-cyan-950 to-blue-950 border border-cyan-700/50 rounded-lg text-slate-200 text-xs flex justify-between items-center">
                                      <span>{matchedRightItem.text}</span>
                                      {!quizSubmitted && (
                                        <button 
                                          onClick={() => setMatchingPairs(prev => ({ ...prev, [leftItem]: '' }))}
                                          className="text-red-400 hover:text-red-300 font-bold ml-1.5 text-[10px]"
                                        >
                                          Reset
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 italic">Seret contoh peristiwa ke sini...</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Right Draggable Pool */}
                          <div className="space-y-3">
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Contoh Peristiwa (Seret)</span>
                            {quizQuestions[currentQuizIndex].rightItems.map((rightItem) => {
                              // If already matched, hide from the pool
                              const isMatched = Object.values(matchingPairs).includes(rightItem.id);
                              if (isMatched) return null;

                              return (
                                <div
                                  key={rightItem.id}
                                  draggable={!quizSubmitted}
                                  onDragStart={(e) => handleDragStart(e, rightItem)}
                                  className={`p-3 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-300 cursor-grab active:cursor-grabbing hover:bg-slate-850 hover:border-cyan-600 transition-all ${
                                    quizSubmitted ? 'opacity-50 cursor-not-allowed' : ''
                                  }`}
                                >
                                  {rightItem.text}
                                </div>
                              );
                            })}
                            {Object.values(matchingPairs).filter(v => v !== '').length === 3 && (
                              <div className="p-3 bg-slate-950 text-center text-[10px] text-slate-500 border border-slate-800 rounded-xl">
                                Semua peristiwa sudah dijodohkan. Tekan Kirim Jawaban.
                              </div>
                            )}
                          </div>

                        </div>
                      </div>
                    )}

                    {/* TYPE 5: ISIAN SINGKAT (NUMERIK) */}
                    {quizQuestions[currentQuizIndex].type === 'isian-singkat' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400">Jawaban Angka:</label>
                        <input 
                          type="text" 
                          disabled={quizSubmitted}
                          placeholder="Ketik angka hasil akhir perhitungan Anda..."
                          value={quizAnswers[currentQuizIndex] || ""}
                          onChange={(e) => setQuizAnswers(prev => ({ ...prev, [currentQuizIndex]: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 p-3.5 rounded-xl text-xs outline-none transition-all font-mono text-cyan-300"
                        />
                      </div>
                    )}

                    {/* Action Panel */}
                    <div className="border-t border-slate-800 pt-4 flex justify-between items-center">
                      {!quizSubmitted ? (
                        <button 
                          onClick={handleQuizAnswerSubmit}
                          className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-cyan-950/20"
                        >
                          Kirim Jawaban
                        </button>
                      ) : (
                        <button 
                          onClick={handleNextQuiz}
                          className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-950/20"
                        >
                          {currentQuizIndex < quizQuestions.length - 1 ? 'Pertanyaan Selanjutnya' : 'Lihat Hasil Kuis'}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Feedback Explanation */}
                    {quizFeedback && (
                      <div className={`p-4 rounded-xl border text-xs space-y-2 ${
                        quizFeedback.correct 
                        ? 'bg-green-950/60 border-green-700/40 text-green-300' 
                        : 'bg-red-950/60 border-red-700/40 text-red-300'
                      }`}>
                        <div className="flex items-center gap-2 font-bold">
                          {quizFeedback.correct ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          <span>{quizFeedback.msg}</span>
                        </div>
                        <p className="leading-relaxed text-slate-300 mt-1 pt-1.5 border-t border-slate-800/40">
                          <strong>Penjelasan Ilmiah:</strong> {quizFeedback.explanation}
                        </p>
                      </div>
                    )}

                  </div>
                ) : (
                  // QUIZ RESULT SCORE SCREEN
                  <div className="text-center py-8 space-y-6 animate-fade-in">
                    <div className="w-24 h-24 bg-gradient-to-tr from-cyan-600 to-blue-700 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-cyan-900/30">
                      <Award className="w-12 h-12 text-cyan-100" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-2xl font-bold text-white">Evaluasi Selesai!</h3>
                      <p className="text-xs text-slate-400">Skor Anda dihitung berdasarkan ketepatan pertama dari 5 tipe soal tumbukan.</p>
                    </div>

                    {/* Score display */}
                    <div className="p-6 bg-slate-950 max-w-sm mx-auto rounded-2xl border border-cyan-900/40">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-1">Skor Akhir Anda</span>
                      <strong className="text-5xl font-black bg-gradient-to-r from-cyan-400 to-white bg-clip-text text-transparent font-mono">{quizScore}</strong>
                      <span className="text-slate-500 font-bold"> / 100</span>
                    </div>

                    {/* Appreciative feedback comment */}
                    <p className="text-sm max-w-md mx-auto text-slate-300 leading-relaxed">
                      {quizScore === 100 && "Fantastis! Anda telah menguasai sepenuhnya hukum kekekalan momentum dan jenis-jenis tumbukan."}
                      {quizScore >= 60 && quizScore < 100 && "Kerja yang bagus! Pemahaman Anda mengenai impuls dan tumbukan sudah sangat baik. Ulangi kembali untuk mendapatkan nilai sempurna."}
                      {quizScore < 60 && "Terus berlatih! Gunakan simulator tumbukan lebih lanjut dan amati grafik momentum untuk memahami perpindahan gaya."}
                    </p>

                    <div className="flex justify-center gap-3 pt-4">
                      <button 
                        onClick={resetQuiz}
                        className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-all"
                      >
                        Ulangi Kuis
                      </button>
                      <button 
                        onClick={() => setActiveTab('simulator')}
                        className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-xl text-xs transition-all"
                      >
                        Kembali ke Simulator
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* TAB 7: PENGEMBANG */}
          {activeTab === 'pengembang' && (
            <div className="max-w-2xl space-y-6 animate-fade-in text-slate-300">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                
                {/* Decorative background circle */}
                <div className="absolute -right-16 -top-16 w-48 h-48 bg-cyan-900/10 rounded-full blur-2xl" />

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {/* Photo Profile Frame / Placeholder */}
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center shadow-lg shadow-cyan-950/50 shrink-0">
                    <User className="w-12 h-12 text-cyan-200" />
                  </div>
                  
                  <div className="space-y-2 text-center sm:text-left">
                    <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-800/40 uppercase tracking-widest">
                      Profil Pengembang
                    </span>
                    <h3 className="text-xl font-bold text-white">{developerInfo.nama}</h3>
                    <p className="text-sm text-slate-400">Guru Fisika & Pengembang Media Pembelajaran Digital</p>
                  </div>
                </div>

                {/* Additional Developer Card Details */}
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block mb-1">ASAL SEKOLAH</span>
                    <strong className="text-white text-sm">{developerInfo.sekolah}</strong>
                  </div>
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block mb-1">MATA PELAJARAN</span>
                    <strong className="text-cyan-400 text-sm">Fisika (Fase F - Kelas XI)</strong>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed text-center mt-6 pt-4 border-t border-slate-800">
                  Media pembelajaran ini dirancang khusus untuk mempermudah siswa memahami interaksi gaya sesaat dan hukum kekekalan mekanik pada sub-topik tumbukan melalui visualisasi intuitif serta LKPD digital terintegrasi.
                </p>

              </div>
            </div>
          )}

        </main>

      </div>

      {/* --- FOOTER --- */}
      <footer className="bg-slate-950 border-t border-slate-900 px-4 py-4 md:px-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-3">
        <span>© 2026 SMAN 1 Karanggede. Hak cipta dilindungi undang-undang.</span>
        <span>Aplikasi dioptimalkan untuk pembelajaran interaktif digital.</span>
      </footer>

    </div>
  );
}