import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured or holds placeholder value.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for generating custom financial tips in Bengali
app.post("/api/gemini/tips", async (req, res) => {
  try {
    const { userName, currency, balance, income, expense, categories, goals } = req.body;

    const categoryText = Object.entries(categories || {})
      .map(([cat, val]) => `${cat}: ${val} ${currency}`)
      .join(", ");

    const goalsText = (goals || [])
      .map((g: any) => `- ${g.title}: ${g.current}/${g.target} ${currency}`)
      .join("\n");

    const promptText = `
আপনি একজন দক্ষ ব্যক্তিগত আর্থিক উপদেষ্টা এবং কুশলী ফিন্যান্স কোচ।
নিচে একজন ইউজারের আর্থিক হিসাব দেওয়া হলো। দয়া করে এর ওপর ভিত্তি করে সম্পূর্ণ বাংলা ভাষায় ৩টি অত্যন্ত কার্যকরী, সহানুভূতিশীল এবং সচেতন বাজেট ও খরচ নিয়ন্ত্রণের টিপস (Spending Tips) দিন যাতে উনি সঞ্চয় বাড়াতে পারেন।

সহায়তাকারী তথ্যসমূহ:
- ইউজারের নাম: ${userName || "ব্যবহারকারী"}
- চলতি ব্যালেন্স: ${balance} ${currency}
- মোট আয়: ${income} ${currency}
- মোট ব্যয়: ${expense} ${currency}
- ক্যাটাগরিভিত্তিক খরচের তালিকা: [ ${categoryText || "কোনো খরচ নেই"} ]
- ইউজারের অর্থনৈতিক লক্ষ্যসমূহ (Goals):
${goalsText || "কোনো লক্ষ্য সেট করা নেই"}

পরামর্শ দেওয়ার নির্দেশনা:
১. পরামর্শগুলো পয়েন্ট আকারে লিখবেন এবং ভাষা সহজ, সুন্দর, এবং সরাসরি হবে।
২. ইউজারের খরচের ধরন বা লক্ষ্যের উপর ভিত্তি করে অন্তত ১টি নির্দিষ্ট পরামর্শ দিন (যেমন খাবার, বিনোদন বা শপিং বেশি হলে তা কমানোর পরামর্শ)।
৩. সর্বোচ্চ ১৫০ শব্দের মধ্যে লিখুন। উত্তরটি চমৎকার ফরম্যাটেড মার্কডাউন টেক্সট হিসেবে ফেরৎ দিন।
`;

    try {
      const client = getGeminiClient();
      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
      });

      const text = response.text || "";
      return res.json({ status: "success", tips: text });
    } catch (apiError: any) {
      console.warn("Gemini API direct call failed or unconfigured, utilizing rules engine: ", apiError.message);
      
      // Fallback Engine with context-aware Bengali rules
      const ruleTips: string[] = [];
      const numEx = Number(expense) || 0;
      const numInc = Number(income) || 0;
      const numBal = Number(balance) || 0;

      if (numInc === 0 && numEx === 0) {
        ruleTips.push("স্বাগতম! আপনার দৈনিক আয় ও খরচের হিসাব যুক্ত করা শুরু করুন, আমরা আপনাকে সাহায্য করতে প্রস্তুত।");
        ruleTips.push("আপনার স্বল্পমেয়াদি এবং দীর্ঘমেয়াদি আর্থিক লক্ষ্য ঠিক করুন এবং সেখানে অল্প অল্প করে জমানো শুরু করুন।");
        ruleTips.push("আপনার প্রতিদিনের পরিকল্পনা আমাদের 'দৈনিক নোট' সেকশনে লিখে রাখুন যাতে আর্থিক শৃঙ্খলা বজায় থাকে।");
      } else {
        if (numEx > numInc * 0.8) {
          ruleTips.push("📊 **সতর্কতা:** আপনার ব্যয়ের হার আয়ের ৮০% ছাড়িয়ে গেছে! দ্রুত অ-প্রয়োজনীয় খরচ (যেমন রেস্টুরেন্ট বা শপিং) চিহ্নিত করে নিয়ন্ত্রণ করুন।");
        } else if (numBal > numInc * 0.4) {
          ruleTips.push("🎉 **দুর্দান্ত সঞ্চয়:** আপনি আপনার আয়ের ৪০% এরও বেশি জমিয়ে চলেছেন! এই ধারা অব্যাহত রাখুন এবং সঞ্চিত অর্থ বুদ্ধিদীপ্ত খাতে বিনিয়োগ করার কথা ভাবুন।");
        } else {
          ruleTips.push("💡 **সঞ্চয় বাড়ান:** আয়ের অন্তত ২০% সঞ্চয় অ্যাকাউন্টে সরিয়ে রাখার চেষ্টা করুন। প্রতি মাসে খরচের আগে সঞ্চয়ের পরিমাণ আলাদা করে ফেলুন।");
        }

        // Category-specific rules
        const foodExp = Number(categories?.["খাবার"] || 0);
        const shopExp = Number(categories?.["শপিং"] || 0);
        if (foodExp > numEx * 0.35) {
          ruleTips.push("🍔 **খাবার বাবদ সাশ্রয়:** আপনার খরচের বড় অংশই খাবারে যাচ্ছে। বাইরের খাবারের পরিবর্তে বাড়িতে রান্নার অভ্যাস আপনাকে দীর্ঘমেয়াদে অনেক সাশ্রয় দেবে।");
        }
        if (shopExp > numEx * 0.2) {
          ruleTips.push("🛍️ **শপিং নিয়ে সচেতনতা:** শপিং খাতে খরচের বিষয়ে আরও একটু যাচাই করুন। কোনো কিছু কেনার আগে ২৪ ঘণ্টা অপেক্ষা করার নিয়ম প্র্যাকটিস করুন।");
        }

        // Goal-oriented rule
        if (goals && goals.length > 0) {
          const firstGoal = goals[0];
          ruleTips.push(`🎯 **লক্ষ্য অর্জন:** আপনার '${firstGoal.title}' অর্জনের দিকে মনোযোগ দিন। চলতি ব্যালেন্স থেকে আর কিছু টাকা সেখানে বরাদ্দ করলে তা দ্রুত পূরণ হবে!`);
        } else {
          ruleTips.push("🎯 **অর্থনৈতিক লক্ষ্য:** ভবিষ্যতে কোনো বড় কেনাকাটা বা ইমার্জেন্সি ফান্ডের জন্য একটি নতুন 'আর্থিক লক্ষ্য' সেট করুন।");
        }
      }

      const formattedRuleText = ruleTips.map((tip, idx) => `${idx + 1}. ${tip}`).join("\n\n");
      return res.json({ status: "rule-fallback", tips: formattedRuleText });
    }
  } catch (error: any) {
    console.error("Endpoint error:", error);
    res.status(500).json({ error: "অভ্যন্তরীণ সার্ভার ত্রুটি ঘটেছে।" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
