import React, { useState, useEffect, useRef } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  PlusCircle, 
  Trash2, 
  User, 
  Globe, 
  Bell, 
  FileSpreadsheet, 
  RotateCcw, 
  Target, 
  BookOpen, 
  Lightbulb, 
  Calendar, 
  Edit3, 
  Plus, 
  X, 
  CheckCircle,
  Menu,
  ShieldAlert
} from "lucide-react";

// Types
interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  date: string;
  description: string;
}

interface FinancialGoal {
  id: string;
  title: string;
  target: number;
  current: number;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
}

export default function App() {
  // --- Persistent States (with LocalStorage) ---
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem("expense_user_name") || "ইমরান হোসেন";
  });
  
  const [currency, setCurrency] = useState<string>(() => {
    return localStorage.getItem("expense_currency") || "৳";
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem("expense_transactions");
    return saved ? JSON.parse(saved) : [];
  });

  const [goals, setGoals] = useState<FinancialGoal[]>(() => {
    const saved = localStorage.getItem("expense_goals");
    return saved ? JSON.parse(saved) : [
      { id: "1", title: "নতুন আইফোন কেনা", target: 120000, current: 45000 },
      { id: "2", title: "জরুরি তহবিল গঠন", target: 50000, current: 15000 }
    ];
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem("expense_announcements");
    return saved ? JSON.parse(saved) : [
      {
        id: "default-1",
        title: "স্বাগতম! আপনার খরচ ট্র্যাক করার সম্পূর্ণ নতুন প্ল্যাটফর্ম",
        content: "আজ থেকেই বাজেট পরিকল্পনা শুরু করুন। কৃত্রিম বুদ্ধিমত্তা চালিত পরামর্শ এবং বিশ্লেষণের মাধ্যমে আপনার সঞ্চয় বৃদ্ধি করুন।",
        date: "২০২৬-০৫-২৯"
      }
    ];
  });

  const [dailyNotes, setDailyNotes] = useState<string>(() => {
    return localStorage.getItem("expense_daily_notes") || "১. বাজারে বাজেট অনুসরণ করতে হবে।\n২. অপ্রয়োজনীয় শপিং এড়িয়ে চলতে হবে।";
  });

  // --- UI States ---
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [loadingTips, setLoadingTips] = useState(false);
  const [aiTips, setAiTips] = useState<string>("");

  // Input States
  const [txType, setTxType] = useState<"income" | "expense">("expense");
  const [txAmount, setTxAmount] = useState<string>("");
  const [txCategory, setTxCategory] = useState<string>("খাবার");
  const [txDate, setTxDate] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [txDescription, setTxDescription] = useState<string>("");

  // Target Goal States
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");

  // Announcement States
  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnContent, setNewAnnContent] = useState("");

  // Chart Refs
  const pieChartRef = useRef<any>(null);
  const barChartRef = useRef<any>(null);

  // List of globally recognized currencies
  const currencyOptions = [
    { label: "বাংলাদেশী টাকা (৳)", value: "৳" },
    { label: "ইউএস ডলার ($)", value: "$" },
    { label: "ইউরো (€)", value: "€" },
    { label: "ভারতীয় রুপি (₹)", value: "₹" },
    { label: "সৌদি রিয়াল (﷼)", value: "﷼" },
    { label: "ব্রিটিশ পাউন্ড (£)", value: "£" }
  ];

  // List of standard categories in Bengali
  const categoriesList = [
    "খাবার",
    "ঘর ভাড়া",
    "বেতন",
    "যাতায়াত",
    "বিনোদন",
    "চিকিৎসা",
    "শিক্ষা",
    "শপিং",
    "অন্যান্য"
  ];

  // --- Sync storage changes ---
  useEffect(() => {
    localStorage.setItem("expense_user_name", userName);
  }, [userName]);

  useEffect(() => {
    localStorage.setItem("expense_currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("expense_transactions", JSON.stringify(transactions));
    updateCharts();
    requestAiTips();
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem("expense_goals", JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem("expense_announcements", JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem("expense_daily_notes", dailyNotes);
  }, [dailyNotes]);

  // Handle generating charts
  const updateCharts = () => {
    if (typeof window === "undefined" || !(window as any).Chart) return;

    // Destroy existing instances if any
    if (pieChartRef.current) pieChartRef.current.destroy();
    if (barChartRef.current) barChartRef.current.destroy();

    const pieCtx = document.getElementById("pieChart") as HTMLCanvasElement;
    const barCtx = document.getElementById("barChart") as HTMLCanvasElement;

    if (!pieCtx || !barCtx) return;

    // --- Prepare breakdown of expenses by category ---
    const expenseTx = transactions.filter((t) => t.type === "expense");
    const catMap = categoriesList.reduce((acc, cat) => {
      acc[cat] = 0;
      return acc;
    }, {} as Record<string, number>);

    expenseTx.forEach((tx) => {
      if (catMap[tx.category] !== undefined) {
        catMap[tx.category] += tx.amount;
      } else {
        catMap["অন্যান্য"] = (catMap["অন্যান্য"] || 0) + tx.amount;
      }
    });

    const pieLabels = Object.keys(catMap).filter((cat) => catMap[cat] > 0);
    const pieData = pieLabels.map((cat) => catMap[cat]);

    if (pieLabels.length === 0) {
      pieLabels.push("কোনো খরচ নেই");
      pieData.push(1);
    }

    // Pie chart instance
    pieChartRef.current = new (window as any).Chart(pieCtx, {
      type: "doughnut",
      data: {
        labels: pieLabels,
        datasets: [{
          data: pieData,
          backgroundColor: [
            "#f87171", "#fb923c", "#fbbf24", "#34d399", 
            "#60a5fa", "#818cf8", "#a78bfa", "#f472b6", "#a1a1aa"
          ],
          borderColor: "#ffffff",
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              font: {
                family: "'Hind Siliguri', sans-serif",
                size: 13
              },
              color: "#475569"
            }
          }
        },
        cutout: "65%"
      }
    });

    // --- Prepare interactive Bar chart of trends (Income vs Expenses) ---
    // Let's group last 7 entry dates or split income vs expense
    const datesMap: Record<string, { income: number; expense: number }> = {};
    const last7Tx = [...transactions]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-10);

    last7Tx.forEach((tx) => {
      const dateStr = formatDateInBengali(tx.date);
      if (!datesMap[dateStr]) {
        datesMap[dateStr] = { income: 0, expense: 0 };
      }
      if (tx.type === "income") {
        datesMap[dateStr].income += tx.amount;
      } else {
        datesMap[dateStr].expense += tx.amount;
      }
    });

    const barDates = Object.keys(datesMap);
    const barIncomes = barDates.map((d) => datesMap[d].income);
    const barExpenses = barDates.map((d) => datesMap[d].expense);

    if (barDates.length === 0) {
      barDates.push("তথ্য নেই");
      barIncomes.push(0);
      barExpenses.push(0);
    }

    barChartRef.current = new (window as any).Chart(barCtx, {
      type: "bar",
      data: {
        labels: barDates,
        datasets: [
          {
            label: "আয়",
            data: barIncomes,
            backgroundColor: "#10b981",
            borderRadius: 6,
          },
          {
            label: "ব্যয়",
            data: barExpenses,
            backgroundColor: "#ef4444",
            borderRadius: 6,
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: "#64748b",
              font: { family: "'Hind Siliguri', sans-serif" }
            }
          },
          y: {
            grid: { color: "rgba(148, 163, 184, 0.1)" },
            ticks: {
              color: "#64748b",
              font: { family: "'Hind Siliguri', sans-serif" }
            }
          }
        },
        plugins: {
          legend: {
            position: "top",
            labels: {
              font: {
                family: "'Hind Siliguri', sans-serif",
                size: 13
              },
              color: "#475569"
            }
          }
        }
      }
    });
  };

  // Convert English numbers to Bengali numerals
  const toEnNum = (num: any): string => {
    if (num === undefined || num === null) return "০";
    const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return num.toString().replace(/\d/g, (d: string) => bengaliDigits[parseInt(d)]);
  };

  const formatDateInBengali = (dateStr: string) => {
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        return `${toEnNum(parts[2])}/${toEnNum(parts[1])}/${toEnNum(parts[0].substring(2))}`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // Safe arithmetic & display functions
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const currentBalance = totalIncome - totalExpense;

  // Add Transaction
  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("দয়া করে সঠিক অংকের টাকা ইনপুট করুন।");
      return;
    }

    const newTx: Transaction = {
      id: Date.now().toString(),
      type: txType,
      amount,
      category: txCategory,
      date: txDate,
      description: txDescription || "বর্ণনা দেওয়া হয়নি"
    };

    setTransactions([newTx, ...transactions]);
    setTxAmount("");
    setTxDescription("");
  };

  // Trigger manual & dynamic advisory system (Gemini and rules engine)
  const requestAiTips = async () => {
    setLoadingTips(true);
    try {
      const categorySummary: Record<string, number> = {};
      transactions.filter(t => t.type === "expense").forEach(t => {
        categorySummary[t.category] = (categorySummary[t.category] || 0) + t.amount;
      });

      const response = await fetch("/api/gemini/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName,
          currency,
          balance: currentBalance,
          income: totalIncome,
          expense: totalExpense,
          categories: categorySummary,
          goals
        })
      });

      const data = await response.json();
      if (data && data.tips) {
        setAiTips(data.tips);
      } else {
        setAiTips("অ্যাডভাইজরি ইঞ্জিন সচল নেই। ব্যালেন্স সামঞ্জস্য করুন এবং পুনরায় চেষ্টা করুন।");
      }
    } catch (err) {
      console.error(err);
      setAiTips("টিপস রিকোয়েস্ট ব্যর্থ হয়েছে। সিস্টেমেরFallback মডিউলটি ব্যবহূত হতে পারে।");
    } finally {
      setLoadingTips(false);
    }
  };

  // Trigger first load charts render
  useEffect(() => {
    updateCharts();
    requestAiTips();
  }, []);

  // Set Profile Changes
  const handleSaveProfile = (nameInput: string, currencyInput: string) => {
    setUserName(nameInput);
    setCurrency(currencyInput);
    setIsProfileModalOpen(false);
  };

  // Delete transaction
  const handleDeleteTransaction = (id: string) => {
    setTransactions(transactions.filter((t) => t.id !== id));
  };

  // Clear entire DB
  const handleFullReset = () => {
    localStorage.clear();
    setTransactions([]);
    setGoals([]);
    setDailyNotes("");
    setUserName("ইমরান হোসেন");
    setCurrency("৳");
    setAnnouncements([
      {
        id: "default-1",
        title: "স্বাগতম! আপনার খরচ ট্র্যাক করার সম্পূর্ণ নতুন প্ল্যাটফর্ম",
        content: "আজ থেকেই বাজেট পরিকল্পনা শুরু করুন। কৃত্রিম বুদ্ধিমত্তা চালিত পরামর্শ এবং বিশ্লেষণের মাধ্যমে আপনার সঞ্চয় বৃদ্ধি করুন।",
        date: "২০২৬-০৫-২৯"
      }
    ]);
    setIsResetConfirmOpen(false);
    // Hard refresh context cleanly
    setTimeout(() => {
      window.location.reload();
    }, 200);
  };

  // Export current transactions to CSV elegantly
  const handleExportCSV = () => {
    if (transactions.length === 0) {
      alert("ডাউনলোড করার মত কোনো ডেটা নেই!");
      return;
    }

    const headers = "আইডি,প্রকার,টাকা,ক্যাটাগরি,তারিখ,বর্ণনা\n";
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + headers 
      + transactions.map((t) => {
          return `"${t.id}","${t.type === "income" ? "আয়" : "ব্যয়"}",${t.amount},"${t.category}","${t.date}","${t.description.replace(/"/g, '""')}"`;
        }).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ব্যয়_ট্র্যাকার_{${userName}}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Add customized financial goal
  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = parseFloat(goalTarget);
    const currentVal = parseFloat(goalCurrent) || 0;

    if (!goalTitle || isNaN(targetVal) || targetVal <= 0) {
      alert("দয়া করে সঠিক শিরোনাম এবং লক্ষ্যের অংক কারেক্ট করুন।");
      return;
    }

    const newGoal: FinancialGoal = {
      id: Date.now().toString(),
      title: goalTitle,
      target: targetVal,
      current: currentVal
    };

    setGoals([...goals, newGoal]);
    setGoalTitle("");
    setGoalTarget("");
    setGoalCurrent("");
  };

  const handleDeleteGoal = (id: string) => {
    setGoals(goals.filter((g) => g.id !== id));
  };

  // Add customized announcement
  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle || !newAnnContent) {
      alert("দয়া করে ঘোষণার টাইটেল এবং তথ্য প্রদান করুন।");
      return;
    }

    const newAnn: Announcement = {
      id: Date.now().toString(),
      title: newAnnTitle,
      content: newAnnContent,
      date: new Date().toISOString().split("T")[0]
    };

    setAnnouncements([newAnn, ...announcements]);
    setNewAnnTitle("");
    setNewAnnContent("");
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements(announcements.filter((a) => a.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans transition-all">
      
      {/* 1. TOP ANNOUNCEMENT / ADMIN BLOG SECTION (ঘোষণা / অ্যাডমিন ব্লগ) */}
      <div id="announcement-section" className="bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-800 text-white shadow-xl relative overflow-hidden">
        {/* Subtle Decorative Grid lines on Announcement panel */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:14px_14px]"></div>
        
        <div className="max-w-7xl mx-auto px-4 py-4 md:py-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-rose-500 text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full animate-pulse">
                  জরুরি ঘোষণা
                </span>
                <span className="text-blue-200 text-xs font-mono font-medium">
                  {toEnNum("২০২৬-০৫-২৯")}
                </span>
              </div>
              
              {announcements.length > 0 ? (
                <div className="space-y-1">
                  <h3 className="font-bold text-lg md:text-xl tracking-tight text-white drop-shadow-sm flex items-center gap-2">
                    📢 {announcements[0].title}
                  </h3>
                  <p className="text-indigo-100 text-sm max-w-4xl font-normal leading-relaxed">
                    {announcements[0].content}
                  </p>
                </div>
              ) : (
                <p className="text-indigo-100 text-sm font-light">
                  এই মুহূর্তে কোনো জরুরি কিংবা নতুন নোটিশ নেই। প্রয়োজনীয় তথ্য দেখতে এখানে নজর রাখুন।
                </p>
              )}
            </div>

            {/* Quick Action Trigger for Admin Control & Management with CTA link */}
            <div className="flex items-center gap-3 self-start md:self-center flex-wrap">
              <a
                id="cta-announcement-link"
                href="https://omg10.com/4/11028759"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold px-4 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/20 hover:shadow-lg transition-all cursor-pointer animate-pulse"
              >
                📥 বিস্তারিত তথ্য পেতে এখানে ক্লিক করুন
              </a>
              <button
                id="admin-panel-btn"
                onClick={() => setIsAdminPanelOpen(true)}
                className="bg-white/12 hover:bg-white/20 active:scale-95 text-indigo-50 border border-white/25 px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md"
              >
                ⚙️ অ্যাডমিন প্যানেল
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PREMIUM HEADER (টপ বার ও লেআউট) WITH PROFILE & MULTIPLE CURRENCIES */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-md cursor-pointer shadow-indigo-200">
              হ
            </div>
            <div>
              <h1 className="font-bold text-base md:text-lg text-indigo-950 tracking-tight leading-4">
                হিসাব কিতাব
              </h1>
              <span className="text-[10px] text-slate-500 font-medium tracking-wide">
                দৈনিক ডিজিটাল ক্যাশ বুক
              </span>
            </div>
          </div>

          {/* User Profile View & Currency Switcher Actions */}
          <div className="flex items-center gap-2">
            
            {/* Quick Currency selector displayed in top header for convenience access */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-100/90 rounded-lg p-1 border border-slate-200/50">
              <span className="text-[11px] text-slate-500 font-medium px-2">কারেন্সি:</span>
              <select
                id="currency-dropdown"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="bg-white border-0 rounded text-xs py-1 px-2.5 text-slate-700 font-semibold focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                {currencyOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Profile Quick Trigger Menu Card */}
            <div 
              id="profile-trigger-card"
              onClick={() => setIsProfileModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl transition-all cursor-pointer select-none"
            >
              <div className="w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs font-bold ring-2 ring-indigo-50">
                <User size={14} />
              </div>
              <div className="text-left">
                <div className="text-[10px] text-slate-400 font-medium leading-3">স্বাগতম,</div>
                <div className="text-xs font-bold text-slate-700 max-w-[90px] truncate">
                  {userName}
                </div>
              </div>
            </div>

            {/* Mobile-only currency drawer button or menu for easy profile settings */}
            <div className="sm:hidden">
              <button 
                onClick={() => setIsProfileModalOpen(true)}
                className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100/80 rounded-xl border border-slate-200/50 transition-colors"
              >
                <Globe size={18} />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* 3. MAIN CONTAINER & DASHBOARD BODY */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-6 md:py-8 w-full space-y-6">

        {/* Dashboard top grid for quick status overview & financial cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch">
          
          {/* USER WELCOME HERO BAR */}
          <div className="md:col-span-1 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full blur-2xl -z-10"></div>
            <div>
              <span className="text-xs bg-indigo-50 text-indigo-600 font-semibold px-2.5 py-1 rounded-full">
                হ্যালো, {userName}!
              </span>
              <h2 className="text-xl font-bold mt-2.5 text-indigo-950">আপনার আজকের আর্থিক পরিস্থিতি</h2>
              <p className="text-slate-400 text-xs mt-1 font-light leading-relaxed">
                আপনার সমস্ত আয়, ব্যয় এবং মাসিক সঞ্চয়ের বিশদ বিবরণ এখানে আপডেট ও সংরক্ষিত হচ্ছে।
              </p>
            </div>
            <div className="pt-4 flex flex-col gap-2">
              <div className="text-[11px] text-slate-400 font-medium">নিবন্ধিত প্রোফাইল সেটিংস:</div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="flex-1 bg-indigo-50 hover:bg-indigo-100 active:scale-95 text-indigo-700 font-bold text-xs py-2 rounded-xl transition-all border border-indigo-100/50 cursor-pointer"
                >
                  প্রোফাইল পরিবর্তন
                </button>
                
                <button
                  id="reset-db-btn"
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 p-2 rounded-xl transition-all border border-rose-100/50 cursor-pointer"
                  title="ডাটা রিসেট করুন"
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* TOTAL INCOME (মোট আয়) CARD */}
          <div id="income-overview-card" className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-full">
                মোট আয়
              </span>
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <TrendingUp size={16} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xs text-slate-400 font-medium">সর্বমোট জমাকৃত অর্থ</div>
              <div className="text-2xl md:text-3xl font-black text-emerald-600 mt-1 flex items-baseline gap-1 font-mono">
                <span>{currency}</span>
                <span>{toEnNum(totalIncome.toLocaleString())}</span>
              </div>
            </div>
            <div className="mt-3 text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex items-center justify-between">
              <span>লেনদেনের সংখ্যা:</span>
              <span className="font-bold text-slate-600 font-mono">
                {toEnNum(transactions.filter((t) => t.type === "income").length)} টি
              </span>
            </div>
          </div>

          {/* TOTAL EXPENSE (মোট খরচ) CARD */}
          <div id="expense-overview-card" className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm text-rose-600 font-bold bg-rose-50 px-2.5 py-1 rounded-full">
                মোট খরচ
              </span>
              <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                <TrendingDown size={16} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xs text-slate-400 font-medium">সর্বমোট ব্যয়কৃত অর্থ</div>
              <div className="text-2xl md:text-3xl font-black text-rose-600 mt-1 flex items-baseline gap-1 font-mono">
                <span>{currency}</span>
                <span>{toEnNum(totalExpense.toLocaleString())}</span>
              </div>
            </div>
            <div className="mt-3 text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex items-center justify-between">
              <span>লেনদেনের সংখ্যা:</span>
              <span className="font-bold text-slate-600 font-mono">
                {toEnNum(transactions.filter((t) => t.type === "expense").length)} টি
              </span>
            </div>
          </div>

          {/* CURRENT BALANCE (চলতি ব্যালেন্স) CARD */}
          <div id="balance-overview-card" className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm text-indigo-600 font-bold bg-indigo-50 px-2.5 py-1 rounded-full">
                চলতি ব্যালেন্স
              </span>
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Wallet size={16} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xs text-slate-400 font-medium">হাতে থাকা মোট অবশিষ্টাংশ</div>
              <div className={`text-2xl md:text-3xl font-black mt-1 flex items-baseline gap-1 font-mono ${currentBalance >= 0 ? "text-indigo-600" : "text-rose-600"}`}>
                <span>{currency}</span>
                <span>{toEnNum(currentBalance.toLocaleString())}</span>
              </div>
            </div>
            <div className="mt-3 text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex items-center justify-between">
              <span>স্থিতি শতাংশ:</span>
              <span className="font-bold text-slate-600 font-mono">
                {totalIncome > 0 ? toEnNum(Math.round((currentBalance / totalIncome) * 100)) : toEnNum(0)}%
              </span>
            </div>
          </div>

        </div>

        {/* Dynamic & Intelligent System Messages and AI Spend Advisor */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* AI ADVISOR BOX - Auto loading tips or Fallback with rule based engine */}
          <div id="ai-spending-advisory" className="md:col-span-2 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 border border-slate-800 rounded-2xl p-5 text-white shadow-xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl"></div>
            <div>
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <div className="bg-amber-400 p-1 rounded-lg">
                    <Lightbulb size={18} className="text-slate-950" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-amber-300">বুদ্ধিমান খরচের পরামর্শ ও টিপস</h3>
                    <p className="text-[10px] text-indigo-200">বর্তমান আয়ের ধরন ও ব্যয়ের অনুপাতে বিশ্লেষিত টিপস</p>
                  </div>
                </div>
                <button
                  onClick={requestAiTips}
                  disabled={loadingTips}
                  className="text-xs bg-indigo-500 hover:bg-indigo-600 border border-indigo-400/30 px-3 py-1.5 rounded-lg font-bold text-white tracking-wide active:scale-95 transition-all text-nowrap cursor-pointer disabled:opacity-50"
                >
                  {loadingTips ? "বিশ্লেষণ করা হচ্ছে..." : "পুনরায় লোড করুন 🔄"}
                </button>
              </div>

              {/* Tips Container */}
              <div className="text-sm leading-relaxed text-indigo-100 space-y-3 font-normal min-h-[90px] border-t border-slate-800 pt-3">
                {loadingTips ? (
                  <div className="flex flex-col items-center justify-center py-6 gap-2">
                    <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs text-slate-400">ব্যালেন্স ডেটা বিশ্লেষণ করে বাংলা পরামর্শ তৈরি করা হচ্ছে...</span>
                  </div>
                ) : aiTips ? (
                  <div className="prose prose-invert prose-sm text-indigo-100 max-w-none">
                    <p className="whitespace-pre-line text-xs md:text-sm">
                      {aiTips}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-indigo-300 text-center py-6">
                    পরামর্শ তৈরি করতে 'পুনরায় লোড করুন' বাটনে ক্লিক করুন।
                  </p>
                )}
              </div>
            </div>

            <div className="text-[10px] text-indigo-300/80 font-mono mt-4 border-t border-slate-800/80 pt-2 flex items-center justify-between">
              <span>ডিভাইস নিরাপত্তা: লোকাল ডেটাবেস এনক্রিপ্ট নেই</span>
              <span>স্ট্যাটাস: সক্রিয়</span>
            </div>
          </div>

          {/* Quick Daily Planner & To-Do notes section with autosave */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-2.5">
                <BookOpen size={17} className="text-indigo-600" />
                <h3 className="font-bold text-sm text-indigo-950">আজকের জমানো পরিকল্পনা ও নোটস</h3>
              </div>
              <textarea
                value={dailyNotes}
                onChange={(e) => setDailyNotes(e.target.value)}
                placeholder="আপনার প্রতিদিনের বাজেট প্ল্যান, নোটস বা বাজার করার আইটেমগুলো এখানে লিখে রাখুন (অটো সেভ হবে)..."
                className="w-full h-34 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 placeholder-slate-400 transition-all resize-none"
              />
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-green-600">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 block"></span>
                ডকুমেন্ট অটো সেভড
              </span>
              <span className="text-slate-400">{toEnNum(dailyNotes.length)} অক্ষরের নোট</span>
            </div>
          </div>

        </div>

        {/* 4. MAIN LAYOUT AND TRANSITIONS SIDE-BY-SIDE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SUBMISSION SIDEBAR: Add transaction forms & goal setting */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* ADD TRANSACTION FORM */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <PlusCircle size={16} />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">নতুন আয় ও ব্যয়ের তথ্য যুক্ত করুন</h3>
              </div>

              <form onSubmit={handleAddTransaction} className="space-y-4">
                {/* Transaction Type selection tabs with modern styling */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTxType("expense")}
                    className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${txType === "expense" ? "bg-rose-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    💸 ব্যয় (Expense)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType("income")}
                    className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${txType === "income" ? "bg-emerald-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    💰 আয় (Income)
                  </button>
                </div>

                {/* Amount field */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    টাকা অথবা অংকের পরিমাণ ({currency}) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-bold">
                      {currency}
                    </span>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="any"
                      placeholder="যেমন: ৫০০"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-8 pr-3 text-sm font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    />
                  </div>
                </div>

                {/* Input components row inside single view screen */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Category Field block */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      ক্যাটাগরি
                    </label>
                    <select
                      value={txCategory}
                      onChange={(e) => setTxCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {/* Date Field block */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      তারিখ
                    </label>
                    <input
                      type="date"
                      required
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    />
                  </div>
                </div>

                {/* Description Field block */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    লেনদেন বা খরচের বর্ণনা / নোট
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: আজকের দুপুরের খাবার বাবদ"
                    value={txDescription}
                    onChange={(e) => setTxDescription(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>

                {/* Confirm Add button */}
                <button
                  type="submit"
                  className={`w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-md active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${txType === "income" ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200" : "bg-rose-500 hover:bg-rose-600 shadow-rose-200"}`}
                >
                  <Plus size={16} />
                  যুক্ত করুন
                </button>
              </form>
            </div>

            {/* FINANCIAL PLANNING & GOALS (আর্থিক পরিকল্পনা ও লক্ষ্য) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4 justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                    <Target size={16} />
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm">আর্থিক পরিকল্পনা ও সঞ্চয়ের লক্ষ্য</h3>
                </div>
              </div>

              {/* Enter objective form */}
              <form onSubmit={handleAddGoal} className="bg-slate-50/80 hover:bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-3 mb-4">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">নতুন গোল যোগ করুন:</div>
                
                <div>
                  <input
                    type="text"
                    required
                    placeholder="লক্ষ্যের নাম (যেমন: বাড়ি ভাড়া বা নতুন বাইক)"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="number"
                      required
                      placeholder={`টার্গেট (${currency})`}
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      placeholder={`বর্তমান জমা (${currency})`}
                      value={goalCurrent}
                      onChange={(e) => setGoalCurrent(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-2.5 text-xs text-slate-700 font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-1.5 rounded-lg active:scale-95 transition-all text-center cursor-pointer"
                >
                  লক্ষ্য সংরক্ষণ করুন
                </button>
              </form>

              {/* Goal List rendered */}
              <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
                {goals.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-3 italic">
                    কোনো সক্রিয় অর্থনৈতিক লক্ষ্য যুক্ত করা নেই।
                  </p>
                ) : (
                  goals.map((goal) => {
                    const percentage = Math.min(100, Math.round((goal.current / goal.target) * 100)) || 0;
                    return (
                      <div key={goal.id} className="border border-slate-100 rounded-xl p-3.5 hover:border-slate-200 transition-all relative group">
                        
                        {/* Title of goal and amount */}
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <h4 className="font-bold text-xs text-slate-800">{goal.title}</h4>
                            <span className="text-[10px] text-indigo-500 font-semibold font-mono">
                              {currency}{toEnNum(goal.current.toLocaleString())} জমা / {currency}{toEnNum(goal.target.toLocaleString())}
                            </span>
                          </div>
                          
                          {/* Close button representation */}
                          <button
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="text-slate-400 hover:text-rose-500 p-0.5 rounded transition-colors cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <X size={13} />
                          </button>
                        </div>

                        {/* Progress Bar dynamic loader */}
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-1">
                          <div 
                            className="bg-gradient-to-r from-teal-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>

                        <div className="flex justify-between items-center text-[9px] text-slate-400">
                          <span>প্রগতি হার:</span>
                          <span className="font-bold text-slate-600">{toEnNum(percentage)}%</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          {/* RIGHT VIEW: Visualization Charts & Transactions History */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* INTERACTIVE VISUALIZATIONS CHARTS PANEL */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <TrendingUp size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">আউটপুট চার্ট ও ইনটেলিজেন্ট এনালাইসিস</h3>
                    <p className="text-[10px] text-slate-400">ব্যয়ের ক্যাটাগরি ও সাপ্তাহিক/মাসিক আয়ের প্রবণতা</p>
                  </div>
                </div>
                <button
                  onClick={updateCharts}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 py-1 px-2 hover:bg-indigo-50 rounded-lg transition-all"
                >
                  🔄 রিফ্রেস গ্রাফ
                </button>
              </div>

              {/* Chart.js Layout rendering */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                
                {/* Pie Chart Representation */}
                <div className="md:col-span-5 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-4">
                  <span className="text-xs font-bold text-slate-500 mb-2 block">ব্যয়ের ভাগভাগি</span>
                  <div className="w-full max-w-[190px]">
                    <canvas id="pieChart"></canvas>
                  </div>
                </div>

                {/* Bar Chart Representation */}
                <div className="md:col-span-7">
                  <span className="text-xs font-bold text-slate-500 mb-2 block text-center md:text-left">আয় বনাম ব্যয় ট্রেন্ড</span>
                  <div className="w-full h-44">
                    <canvas id="barChart"></canvas>
                  </div>
                </div>

              </div>
            </div>

            {/* TRANSACTION LOGS HISTORY */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              
              {/* Header inside transaction panel */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-800 text-sm">হিসাবের খাতা (লেনদেন বিবরণী)</h3>
                  <span className="text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full font-mono">
                    {toEnNum(transactions.length)}
                  </span>
                </div>

                {/* Excel Export & Action block */}
                <div className="flex gap-2">
                  <button
                    onClick={handleExportCSV}
                    className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs py-1.5 px-3.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet size={14} />
                    এক্সেলে ডাউনলোড করুন (CSV)
                  </button>
                </div>
              </div>

              {/* Transactions logs lists */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-slate-100">
                      <th className="py-2.5 px-3 rounded-l-lg">তারিখ</th>
                      <th className="py-2.5 px-2">ধরণ</th>
                      <th className="py-2.5 px-2">ক্যাটাগরি</th>
                      <th className="py-2.5 px-2">বিবরণ</th>
                      <th className="py-2.5 px-2 text-right">পরিমাণ ({currency})</th>
                      <th className="py-2.5 px-3 rounded-r-lg text-center">মুছুন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                          কোনো লেনদেন পাওয়া যায়নি। প্রথম আয়ের উৎস বা খরচের বিবরণ যুক্ত করুন!
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx) => (
                        <tr 
                          key={tx.id} 
                          className="hover:bg-slate-50/60 transition-colors group animate-fade-up"
                        >
                          {/* Log Date */}
                          <td className="py-2.5 px-3 font-mono font-medium text-slate-500">
                            {formatDateInBengali(tx.date)}
                          </td>
                          
                          {/* Log Type block */}
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${tx.type === "income" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                              {tx.type === "income" ? "আয়" : "ব্যয়"}
                            </span>
                          </td>

                          {/* Log category */}
                          <td className="py-2.5 px-2 font-semibold text-slate-600">
                            {tx.category}
                          </td>

                          {/* Log Description text */}
                          <td className="py-2.5 px-2 text-slate-500 max-w-[120px] truncate" title={tx.description}>
                            {tx.description}
                          </td>

                          {/* Log Target Money Currency block */}
                          <td className={`py-2.5 px-2 text-right font-bold font-mono ${tx.type === "income" ? "text-emerald-600" : "text-rose-600"}`}>
                            {tx.type === "income" ? "+" : "-"}{currency}{toEnNum(tx.amount.toLocaleString())}
                          </td>

                          {/* Action deletion check */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* --- FOOTER IN BENGALI --- */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4 text-center md:text-left">
          <div>
            <p className="font-bold text-slate-600">ব্যক্তিগত তথ্য গোপনীয়তা নীতি</p>
            <p className="font-light mt-0.5">আপনার সমস্ত বুককিপিং ডাটা আপনার নিজের ব্রাউজারে সুরক্ষিত লোকালস্টোরেজ সিস্টেমে জমা থাকে।</p>
          </div>
          <div>
            <p>© {toEnNum("২০২৬")} হিসাব কিতাব অ্যাপ। কোডিং স্টুডিওর অধীনে সর্বস্বত্ব সংরক্ষিত।</p>
          </div>
        </div>
      </footer>

      {/* --- MODAL DIALOGS --- */}

      {/* User Profile edit modal popup */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-slate-200 animate-fade-up">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-800">👤 ইউজার প্রোফাইল এবং সেটিংস পরিবর্তন</h3>
              <button 
                onClick={() => setIsProfileModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const nameInput = (document.getElementById("profile-name-input") as HTMLInputElement).value;
              const currencyInput = (document.getElementById("profile-currency-input") as HTMLSelectElement).value;
              handleSaveProfile(nameInput || userName, currencyInput);
            }} className="space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">আপনার নাম (Your Name) *</label>
                <input
                  id="profile-name-input"
                  type="text"
                  required
                  defaultValue={userName}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">সব দেশের কারেন্সি (Global Currency) *</label>
                <select
                  id="profile-currency-input"
                  defaultValue={currency}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {currencyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs cursor-pointer text-center"
                >
                  বাতিল করুন
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs cursor-pointer text-center"
                >
                  সংরক্ষণ করুন
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Admin declaration control modal popup */}
      {isAdminPanelOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 animate-fade-up">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-indigo-950 flex items-center gap-1.5">
                📣 অ্যাডমিন কন্ট্রোল প্যানেল (ব্যানার ঘোষণা)
              </h3>
              <button 
                onClick={() => setIsAdminPanelOpen(false)} 
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              
              {/* Form to submit customized board notifications */}
              <form onSubmit={handleAddAnnouncement} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="text-xs font-bold text-slate-600">নতুন ব্যানার নোটিশ পাবলিশ করুন:</div>
                
                <div>
                  <input
                    type="text"
                    required
                    placeholder="ঘোষণার আকর্ষণীয় শিরোনাম (যেমন: সিস্টেম আপডেট ২০২৬)"
                    value={newAnnTitle}
                    onChange={(e) => setNewAnnTitle(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <textarea
                    required
                    placeholder="বিজ্ঞপ্তি বা ঘোষণার মূল আকর্ষণীয় বিষয়বস্তু বাংলায় লিখুন..."
                    value={newAnnContent}
                    onChange={(e) => setNewAnnContent(e.target.value)}
                    className="w-full h-20 bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2 rounded-xl transition-all text-center cursor-pointer"
                >
                  নোটিশ বোর্ডে প্রকাশ করুন 🚀
                </button>
              </form>

              {/* Active notifications checklist managed */}
              <div>
                <div className="text-xs font-bold text-slate-500 mb-2">সক্রিয় ঘোষণার লিস্ট:</div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {announcements.length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-center py-2">কোনো ব্যানার নোটিশ সক্রিয় নেই।</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} className="text-xs border border-slate-100 p-2.5 rounded-lg flex items-start justify-between gap-2 bg-slate-50/50 hover:bg-slate-50">
                        <div className="flex-1">
                          <span className="font-bold text-slate-700">{ann.title}</span>
                          <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">{ann.content}</p>
                          <span className="text-[9px] text-slate-400 font-mono mt-1 block">{toEnNum(ann.date)}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="text-rose-500 hover:text-rose-700 font-bold px-1.5"
                          title="মুছুন"
                        >
                          মুছুন
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setIsAdminPanelOpen(false)}
                  className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Data Reset Confirmation dialog alert box */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 animate-fade-up">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto text-xl">
                <ShieldAlert size={24} />
              </div>
              <h3 className="font-bold text-base text-slate-800">আপনি কি নিশ্চিত?</h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                এটি নিশ্চিত করলে আপনার সমস্ত লেনদেনের খতিয়ান, মাসিক সঞ্চয়ের লক্ষ্যের প্রগতি, ব্যানার ঘোষণা এবং দৈনিক খাতার নোট চিরতরে মুছে যাবে।
              </p>
            </div>

            <div className="flex gap-2.5 pt-5">
              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs cursor-pointer text-center"
              >
                বাতিল করুন
              </button>
              <button
                onClick={handleFullReset}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs cursor-pointer text-center"
              >
                হ্যাঁ, ডাটা রিসেট করুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
