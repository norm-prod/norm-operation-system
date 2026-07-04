import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  LayoutDashboard, Users, Briefcase, UserCog, Crown, FolderKanban, ClipboardList,
  Settings2, Plus, X, ChevronLeft, ChevronDown, Search, TrendingUp, TrendingDown,
  Minus, AlertTriangle, CheckCircle2, Circle, Clock, Building2, Wallet, Target,
  Gauge, Layers, Filter, Copy, Trash2, Power, Pencil, ArrowUpRight, ArrowDownRight,
  Info, Star, Flag, Activity, Percent, Hash, Calendar, Menu, Sparkles, Eye, Check,
  RotateCcw, Zap, ShieldAlert, BookOpen, ArrowLeft, CircleDot, PanelRight, DollarSign,
  ListChecks, Rows3, LayoutGrid, ChevronRight, Timer, Coins, Waypoints
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, AreaChart, Area, Cell, RadialBarChart, RadialBar
} from "recharts";

/* ============================================================================
   NORM · نظام الأداء والتشغيل — Internal KPI Operating System
   Arabic-first · RTL · Notion-grade. All KPI logic derived from NORM_OPS v1.0.
   ========================================================================== */

const RED = "#D72120";           // NORM brand accent
const INK = "#191817";
const SUB = "#6B6764";
const LINE = "#EAE8E4";
const PAPER = "#FFFFFF";
const CANVAS = "#FBFAF9";

/* --- Terminology map: preserve document language per term --------------- */
const TERM = {
  kpi:"KPI", sla:"SLA", pipeline:"Pipeline", premium:"Premium", basic:"Basic",
  rubric:"Rubric", redFlags:"Red Flags", dashboard:"Dashboard", milestones:"Milestones",
  onboarding:"Onboarding", brief:"Brief", artDirection:"Art Direction", masterFiles:"Master Files",
  checkin:"Check-in", timelog:"TimeLog", dso:"DSO", raci:"RACI", handover:"Handover",
  runway:"Runway", scope:"Scope Change", ceo:"CEO", cd:"CD", hr:"HR", pm:"PM", am:"AM",
  outreach:"Outreach", qualified:"Qualified Leads", conversion:"Conversion Rate",
};
const TERM_DICT = [
  { key:"KPI", note:"مؤشر أداء — يُستخدم بالإنجليزية في الوثيقة", ctx:"عام", src:"EN" },
  { key:"SLA", note:"مهلة الرد المتفق عليها", ctx:"التوفر والردود", src:"EN" },
  { key:"Pipeline", note:"مسار المبيعات من اللمسة حتى التحصيل", ctx:"المبيعات", src:"EN" },
  { key:"Premium / Basic", note:"مساري تشغيل المشاريع", ctx:"المشاريع", src:"EN" },
  { key:"Rubric", note:"معيار جودة التسليم — 6 محاور من 5", ctx:"الفريق الفني", src:"EN" },
  { key:"Red Flags", note:"علامات الخطر التشغيلية", ctx:"عام", src:"EN" },
  { key:"Runway", note:"صحة السيولة = الرصيد ÷ متوسط المصروف", ctx:"المالية", src:"EN" },
  { key:"DSO", note:"متوسط أيام التحصيل", ctx:"المالية", src:"EN" },
  { key:"Master Files", note:"ملفات المصدر الإلزامية مع كل تسليم", ctx:"الفريق الفني", src:"EN" },
  { key:"Art Direction", note:"وثيقة الاتجاه الفني قبل الإنتاج", ctx:"Premium", src:"EN" },
  { key:"Milestones", note:"سلّم النمو المهني", ctx:"النمو", src:"EN" },
  { key:"Onboarding", note:"تأهيل الموظف الجديد", ctx:"HR", src:"EN" },
  { key:"Check-in", note:"رسالة بداية اليوم", ctx:"التوفر", src:"EN" },
  { key:"Handover", note:"تسليم المهمة بين المناطق الزمنية", ctx:"الفريق الفني", src:"EN" },
];

/* --- Score bands (from doc: 90+ / 75–89 / 60–74 / <60) ------------------ */
function band(s){
  if(s==null) return {key:"none", label:"—", color:SUB, bg:"#F2F1EF", ring:LINE};
  if(s>=90) return {key:"excellent", label:"ممتاز", color:"#137150", bg:"#E8F4EE", ring:"#B9E2CC"};
  if(s>=75) return {key:"good", label:"جيد", color:"#1E5DA8", bg:"#EAF1FA", ring:"#C4D9F1"};
  if(s>=60) return {key:"watch", label:"يحتاج تحسين", color:"#A96700", bg:"#FBF1DF", ring:"#EBD3A3"};
  return {key:"risk", label:"مسار تصحيحي", color:"#B21F1B", bg:"#FBEAE9", ring:"#EEC3C0"};
}

/* --- KPI ENGINE --------------------------------------------------------- */
// direction: "up" (higher better) | "down" (lower better / reverse)
// min = minimum threshold (=> 60% of weight), excellent (=> 100% of weight), linear between.
function kpiFraction(k, actual){
  if(actual==null || isNaN(actual)) return null;
  const {min, excellent, direction} = k;
  if(excellent===min){
    if(direction==="up") return actual>=min?1:Math.max(0,0.6*(actual/(min||1)));
    return actual<=min?1:Math.max(0,0.6*(min/Math.max(actual,1e-6)));
  }
  let f;
  if(direction==="up") f = 0.6 + 0.4*(actual-min)/(excellent-min);
  else                 f = 0.6 + 0.4*(min-actual)/(min-excellent);
  return Math.max(0, Math.min(1, f));
}
function computeScore(kpis, values){
  const active = kpis.filter(k=>k.enabled!==false);
  const withData = active.filter(k=>values[k.id]!=null && !isNaN(values[k.id]));
  const totalW = withData.reduce((s,k)=>s+k.weight,0) || 1;
  let score=0;
  const rows = active.map(k=>{
    const has = values[k.id]!=null && !isNaN(values[k.id]);
    const f = has? kpiFraction(k, values[k.id]) : null;
    const effW = has? k.weight/totalW : 0;
    const contribution = has? f*effW*100 : 0;
    if(has) score+=contribution;
    return { kpi:k, actual: has?values[k.id]:null, fraction:f, effWeight:effW, weight:k.weight, contribution, has };
  });
  return { score: has0(withData)?null:Math.round(score*10)/10, rows, missing: active.length-withData.length };
}
function has0(a){ return a.length===0; }

/* --- format helpers ----------------------------------------------------- */
const usd = n => "$"+Math.round(n).toLocaleString("en-US");
const pct = n => (Math.round(n*10)/10)+"%";
const num = n => (Math.round(n*100)/100).toLocaleString("en-US");
function unitFmt(k, v){
  if(v==null) return "—";
  if(k.unit==="%") return v+"%";
  if(k.unit==="usd") return usd(v);
  if(k.unit==="/5") return num(v)+" / 5";
  if(k.unit==="days") return num(v)+" يوم";
  if(k.unit==="months") return num(v)+" شهر";
  if(k.unit==="day") return "يوم "+v;
  if(k.unit==="count") return num(v);
  return num(v);
}
function thr(k){
  const a = unitFmt(k, k.min), b = unitFmt(k, k.excellent);
  return k.direction==="down" ? `≤ ${b} ممتاز · ${a} حد أدنى` : `${a} حد أدنى · ${b} ممتاز`;
}

/* --- KPI PRESETS (derived from NORM_OPS patterns) ----------------------- */
const CATS = {
  revenue:{label:"الإيراد", color:"#1E5DA8"}, growth:{label:"النمو", color:"#137150"},
  quality:{label:"الجودة", color:"#7A3FB0"}, speed:{label:"السرعة", color:"#B26A00"},
  delivery:{label:"التسليم", color:"#0E7C86"}, ops:{label:"العمليات", color:"#5A6270"},
  people:{label:"الفريق", color:"#B83280"}, finance:{label:"المالية", color:"#2C6E49"},
  sla:{label:"SLA", color:"#C2410C"}, risk:{label:"المخاطر", color:"#B21F1B"},
  pipeline:{label:"Pipeline", color:"#1D4ED8"}, efficiency:{label:"الكفاءة", color:"#9A6700"},
  strategy:{label:"الاستراتيجية", color:"#4338CA"}, compliance:{label:"الالتزام", color:"#475569"},
  recruitment:{label:"التوظيف", color:"#0F766E"},
};
const P = (o)=>({ enabled:true, fromDoc:true, ...o });
const PRESETS = [
  P({id:"p_rev_target", name:"Revenue vs Target", cat:"revenue", desc:"الإيراد المحصَّل فعليًا ÷ هدف الشهر.", formula:"(المحصَّل ÷ الهدف) × 100", unit:"%", min:80, excellent:110, direction:"up", freq:"monthly", source:"06_Payments", evaluator:"CEO", input:"auto", viz:"gauge", redFlag:"أقل من 70% من الهدف شهرين متتاليين", roles:["ceo","sales"]}),
  P({id:"p_cash", name:"Collected Revenue", cat:"revenue", desc:"المبالغ الداخلة فعليًا للحساب من الصفقات.", formula:"(المحصَّل ÷ هدف التحصيل) × 100", unit:"%", min:70, excellent:120, direction:"up", freq:"monthly", source:"06_Payments", evaluator:"Accountant", input:"auto", viz:"bar", redFlag:"تحصيل صفري في فترة نشطة", roles:["sales","ceo"]}),
  P({id:"p_runway", name:"Cash Runway", cat:"revenue", desc:"الرصيد النقدي ÷ متوسط المصروف الشهري.", formula:"الرصيد ÷ متوسط المصروف", unit:"months", min:2, excellent:4, direction:"up", freq:"monthly", source:"تقرير المحاسب", evaluator:"CEO", input:"auto", viz:"gauge", redFlag:"Runway أقل من شهرين", roles:["ceo"]}),
  P({id:"p_client_sla", name:"Client Response SLA", cat:"sla", desc:"نسبة الردود على العميل خلال ≤ ساعتي عمل داخل النافذة.", formula:"(ردود ضمن المهلة ÷ الإجمالي) × 100", unit:"%", min:90, excellent:98, direction:"up", freq:"weekly", source:"قنوات العميل", evaluator:"HR", input:"auto", viz:"bar", redFlag:"تأخر رد عميل خارج SLA دون إشعار", roles:["am"]}),
  P({id:"p_internal_sla", name:"Internal Response SLA", cat:"sla", desc:"نسبة الردود الداخلية ضمن المهلة المحددة.", formula:"(ردود ضمن SLA ÷ الإجمالي) × 100", unit:"%", min:90, excellent:98, direction:"up", freq:"weekly", source:"تدقيق HR", evaluator:"HR", input:"auto", viz:"bar", redFlag:"صمت أثناء Task Active", roles:["pm","creative","cd"]}),
  P({id:"p_delivery", name:"Project Delivery", cat:"delivery", desc:"نسبة التسليمات في موعدها (أو المُعلَن تأخرها مبكرًا).", formula:"(تسليمات في الموعد ÷ الإجمالي) × 100", unit:"%", min:85, excellent:95, direction:"up", freq:"weekly", source:"03_Projects", evaluator:"PM", input:"auto", viz:"line", redFlag:"تأخير يُكتشف يوم التسليم", roles:["pm","creative"]}),
  P({id:"p_brief", name:"Brief Quality", cat:"quality", desc:"نسبة المهام التي بدأت دون طلب توضيح جوهري.", formula:"(مهام بلا استيضاح ÷ الإجمالي) × 100", unit:"%", min:80, excellent:95, direction:"up", freq:"monthly", source:"ملاحظات الفنيين", evaluator:"PM", input:"manual", viz:"bar", redFlag:"فنيون يبدؤون بلا Brief مكتوب", roles:["pm"]}),
  P({id:"p_rubric", name:"Creative Rubric", cat:"quality", desc:"متوسط تقييم الـ Rubric (6 محاور من 5) لكل تسليم.", formula:"مجموع (درجة محور × وزنه) ÷ 100", unit:"/5", min:3.5, excellent:4.5, direction:"up", freq:"per delivery", source:"تقييم PM/CD", evaluator:"CD", input:"manual", viz:"radial", redFlag:"جولات مراجعة متكررة على نفس الملاحظات", roles:["creative"]}),
  P({id:"p_review", name:"Review Control", cat:"quality", desc:"متوسط جولات المراجعة الداخلية لكل تسليم (عكسي).", formula:"متوسط الجولات الداخلية", unit:"count", min:2, excellent:1.5, direction:"down", freq:"monthly", source:"03_Projects", evaluator:"PM", input:"auto", viz:"bar", redFlag:"متوسط جولات أعلى من 2", roles:["pm","creative"]}),
  P({id:"p_files", name:"File Cleanliness", cat:"quality", desc:"تدقيق عشوائي شهري للتسمية/البنية/Master Files من 5.", formula:"درجة تدقيق Drive من 5", unit:"/5", min:4, excellent:5, direction:"up", freq:"monthly", source:"تدقيق Drive", evaluator:"CD", input:"manual", viz:"radial", redFlag:"Master Files مفقودة عند التسليم", roles:["creative"]}),
  P({id:"p_time", name:"Time Discipline", cat:"ops", desc:"نسبة أيام العمل المسجلة كاملة في 02_TimeLog.", formula:"(أيام مسجلة ÷ أيام العمل) × 100", unit:"%", min:95, excellent:100, direction:"up", freq:"weekly", source:"02_TimeLog", evaluator:"HR", input:"auto", viz:"bar", redFlag:"سجل ساعات متقطع", roles:["creative","pm","am"]}),
  P({id:"p_invoice", name:"Invoice Accuracy", cat:"finance", desc:"أخطاء صرف أو احتساب مكتشفة (عكسي).", formula:"عدد الأخطاء المكتشفة", unit:"count", min:1, excellent:0, direction:"down", freq:"monthly", source:"كشوف الرواتب", evaluator:"HR", input:"manual", viz:"bar", redFlag:"راتب/عمولة تحتاج تصحيحًا بعد الصرف", roles:["acc","hr"]}),
  P({id:"p_dso", name:"Collection Speed (DSO)", cat:"finance", desc:"متوسط الأيام بين إصدار الفاتورة والتحصيل (عكسي).", formula:"متوسط أيام التحصيل", unit:"days", min:30, excellent:14, direction:"down", freq:"monthly", source:"06_Payments", evaluator:"Accountant", input:"auto", viz:"line", redFlag:"DSO أعلى من 30 يومًا", roles:["acc"]}),
  P({id:"p_pipe", name:"Pipeline Activity", cat:"pipeline", desc:"لمسات + اجتماعات + عروض مقابل الأهداف الأسبوعية.", formula:"(النشاط الفعلي ÷ الهدف) × 100", unit:"%", min:80, excellent:110, direction:"up", freq:"weekly", source:"05_Pipeline", evaluator:"CEO", input:"auto", viz:"line", redFlag:"نشاط أقل من 50% من الهدف أسبوعين", roles:["sales"]}),
  P({id:"p_retention", name:"Client Retention", cat:"growth", desc:"نسبة العملاء العائدين بمشروع جديد خلال 6 أشهر.", formula:"(عملاء عائدون ÷ الإجمالي) × 100", unit:"%", min:60, excellent:80, direction:"up", freq:"quarterly", source:"05_Pipeline", evaluator:"CEO", input:"auto", viz:"bar", redFlag:"احتفاظ أقل من 60%", roles:["ceo","am"]}),
  P({id:"p_team", name:"Team Health", cat:"people", desc:"استبيان فصلي للفريق من 5.", formula:"متوسط الاستبيان من 5", unit:"/5", min:3.5, excellent:4.3, direction:"up", freq:"quarterly", source:"استبيان HR", evaluator:"HR", input:"manual", viz:"radial", redFlag:"مغادرة طوعية تتجاوز 15% سنويًا", roles:["ceo","cd"]}),
  P({id:"p_redflag", name:"Red Flags", cat:"risk", desc:"مشاكل انفجرت دون Red Flag مسبق (عكسي).", formula:"عدد الحالات دون إنذار مسبق", unit:"count", min:1, excellent:0, direction:"down", freq:"monthly", source:"07_RedFlags", evaluator:"HR", input:"manual", viz:"bar", redFlag:"عميل يفاجئ الإدارة بانزعاج قديم", roles:["am","cd"]}),
  P({id:"p_mgr_rating", name:"Manager Rating", cat:"people", desc:"تقييم المدير المباشر لأداء الدور من 100.", formula:"تقييم يدوي من 100", unit:"count", min:70, excellent:95, direction:"up", freq:"monthly", source:"تقييم المدير", evaluator:"Manager", input:"manual", viz:"gauge", redFlag:"—", roles:["creative","pm","am","acc"]}),
  P({id:"p_manual", name:"Manual Rating", cat:"quality", desc:"تقييم يدوي عام من 5 لمحور نوعي.", formula:"تقييم يدوي من 5", unit:"/5", min:3.5, excellent:4.5, direction:"up", freq:"monthly", source:"تقييم", evaluator:"Manager", input:"manual", viz:"radial", redFlag:"—", roles:[]}),
  P({id:"p_reverse", name:"Reverse KPI", cat:"risk", desc:"مؤشر عكسي عام: كلما قلّ الرقم كان أفضل.", formula:"القيمة الخام (الأقل أفضل)", unit:"count", min:3, excellent:1, direction:"down", freq:"monthly", source:"—", evaluator:"Manager", input:"manual", viz:"bar", redFlag:"—", roles:[]}),
  P({id:"p_completion", name:"Completion Rate", cat:"delivery", desc:"المنجز ÷ المخطط له في الفترة.", formula:"(المنجز ÷ المخطط) × 100", unit:"%", min:60, excellent:90, direction:"up", freq:"monthly", source:"03_Projects", evaluator:"Manager", input:"auto", viz:"bar", redFlag:"—", roles:["cd"]}),
  P({id:"p_quarter", name:"Quarter Progress", cat:"strategy", desc:"المبادرات المغلقة ÷ المخطط لها في الربع.", formula:"(مبادرات مغلقة ÷ المخطط) × 100", unit:"%", min:60, excellent:90, direction:"up", freq:"quarterly", source:"خطة الربع", evaluator:"CEO", input:"manual", viz:"bar", redFlag:"مبادرات معلّقة أكثر من ربع", roles:["ceo"]}),
  P({id:"p_onboard", name:"Onboarding", cat:"people", desc:"نسبة الجدد المكملين قائمة الأسبوع الأول كاملة.", formula:"(مكملون ÷ الجدد) × 100", unit:"%", min:90, excellent:100, direction:"up", freq:"per hire", source:"قائمة Onboarding", evaluator:"HR", input:"manual", viz:"bar", redFlag:"جديد لا ينتج في أسبوعه الأول", roles:["hr"]}),
  P({id:"p_recruit", name:"Recruitment Time", cat:"recruitment", desc:"الأيام من فتح الطلب حتى قبول العرض (عكسي).", formula:"أيام (فتح الطلب ← قبول العرض)", unit:"days", min:30, excellent:18, direction:"down", freq:"per hire", source:"سجل التوظيف", evaluator:"HR", input:"auto", viz:"line", redFlag:"توظيف يتجاوز 30 يومًا", roles:["hr"]}),
  P({id:"p_profit", name:"Project Profit", cat:"finance", desc:"نسبة المشاريع المغلقة المحسوبة هوامشها خلال أسبوع.", formula:"(مشاريع محسوبة ÷ المغلقة) × 100", unit:"%", min:90, excellent:100, direction:"up", freq:"monthly", source:"03 + 06", evaluator:"Accountant", input:"auto", viz:"bar", redFlag:"هامش مشروع غير محسوب بعد الإغلاق", roles:["acc"]}),
  P({id:"p_hours", name:"Hours Control", cat:"efficiency", desc:"الساعات الفعلية ÷ المقدَّرة للمشروع (عكسي).", formula:"(الفعلية ÷ المقدَّرة) × 100", unit:"%", min:115, excellent:100, direction:"down", freq:"per project", source:"02_TimeLog", evaluator:"PM", input:"auto", viz:"bar", redFlag:"ساعات تتجاوز 115% بصمت", roles:["pm"]}),
];
const presetById = id => PRESETS.find(p=>p.id===id);

/* --- helper to build a role KPI from doc values ------------------------- */
let _k=0;
const K = (roleId, presetId, o)=>{
  const p = presetById(presetId) || {};
  return { id:`${roleId}_${(++_k)}`, roleId, presetId, enabled:true,
    name:o.name, cat:o.cat||p.cat, unit:o.unit||p.unit, weight:o.weight,
    min:o.min, excellent:o.excellent, direction:o.direction||p.direction,
    freq:o.freq||p.freq, source:o.source||p.source, evaluator:o.evaluator||p.evaluator,
    input:o.input||p.input, viz:o.viz||p.viz, desc:o.desc||"", redFlag:o.redFlag||p.redFlag,
    method:o.method||"" };
};

/* --- ROLES with their KPI tables (exact weights/thresholds from doc) ---- */
const ROLES = [
  { id:"ceo", name:"CEO & Co-Founder", dept:"leadership", term:"CEO",
    purpose:"نمو الإيراد والنقد، وسلامة القرارات الكبرى، وبقاء الشركة جهة يُرغَب العمل معها.",
    resp:["الاستراتيجية والتوسع والعلاقات مع العملاء الكبار","القرار النهائي في التسعير والعروض والتعيين","حسم التصعيدات وملكية خطة الربع","الإشراف على المبيعات والمالية"],
    kpis:[
      K("ceo","p_rev_target",{name:"نمو الإيراد المحصَّل مقابل الهدف", method:"الإيراد المحصَّل ÷ هدف الشهر", weight:25, min:80, excellent:110, source:"تقرير المحاسب", evaluator:"CEO"}),
      K("ceo","p_runway",{name:"صحة السيولة (Runway)", method:"الرصيد النقدي ÷ متوسط المصروف الشهري", weight:20, min:2, excellent:4}),
      K("ceo","p_retention",{name:"الاحتفاظ بالعملاء", method:"% العملاء العائدين بمشروع جديد خلال 6 أشهر", weight:15, min:60, excellent:80, source:"05_Pipeline"}),
      K("ceo","p_quarter",{name:"إنجاز مبادرات الخطة", method:"المبادرات المغلقة ÷ المخطط لها في الربع", weight:15, min:60, excellent:90}),
      K("ceo","p_manual",{name:"حسم التصعيدات", method:"% القرارات المصعَّدة المحسومة خلال 48 ساعة", weight:15, min:80, excellent:95, unit:"%", direction:"up", freq:"weekly", source:"Slack + سجل القرارات", evaluator:"CEO", cat:"ops"}),
      K("ceo","p_team",{name:"صحة الفريق", method:"استبيان فصلي من 5 + معدل مغادرة طوعية", weight:10, min:3.5, excellent:4.3}),
    ]},
  { id:"cd", name:"Creative Director & Co-Founder", dept:"creative", term:"CD",
    purpose:"أن يخرج كل عمل يحمل اسم NORM بمستوى يُبنى عليه سعر أعلى وسمعة أقوى — دون أن يتحول الـ CD إلى عنق زجاجة.",
    resp:["الاتجاه الفني والجودة النهائية لمشاريع Premium","مراجعات فنية سريعة وتوثيق Art Direction","تطوير الفريق الفني عبر Milestones","التدخل الاستثنائي في Basic عند خطر جودة"],
    kpis:[
      K("cd","p_completion",{name:"جودة مشاريع Premium", method:"% المشاريع المعتمدة من العميل ضمن الجولات", weight:25, min:75, excellent:90, unit:"%", freq:"per project", source:"03_Projects", evaluator:"CD", cat:"quality"}),
      K("cd","p_internal_sla",{name:"سرعة المراجعة الفنية", method:"% طلبات المراجعة المغلقة خلال ≤24 ساعة", weight:20, min:80, excellent:95, source:"Slack + 02_TimeLog", cat:"speed"}),
      K("cd","p_brief",{name:"وضوح التوجيه الفني", method:"وثيقة Art Direction معتمدة قبل بدء أي Premium", weight:15, min:90, excellent:100, source:"Drive: 01_Brief", evaluator:"CD"}),
      K("cd","p_delivery",{name:"التزام مواعيد Premium", method:"% التسليمات النهائية في موعدها", weight:15, min:85, excellent:95, freq:"monthly", evaluator:"CD"}),
      K("cd","p_manual",{name:"تطوير الفريق الفني", method:"Creatives ينتقلون مستوى/مهارة موثقة في الربع", weight:15, min:1, excellent:3, unit:"count", direction:"up", freq:"quarterly", source:"سجل Milestones", evaluator:"CD", cat:"people"}),
      K("cd","p_reverse",{name:"صحة نظام Basic (عكسي)", method:"عدد تدخلات الإنقاذ في مشاريع Basic شهريًا", weight:10, min:3, excellent:1, unit:"count", direction:"down", freq:"monthly", source:"03_Projects", evaluator:"CD", cat:"quality"}),
    ]},
  { id:"hr", name:"HR", dept:"ops", term:"HR",
    purpose:"أن يعمل نظام الأداء نفسه في مواعيده دون تدخل الإدارة — فـ HR مالك النظام ومشغّله.",
    resp:["نشر تقرير الانضباط الأسبوعي وتغذية الـ Dashboard","التوظيف والـ Onboarding والعقود ومدخلات الرواتب","فتح ومتابعة إجراءات الأداء (تنبيهات، PIP)","متابعة رضا الفريق ومقابلات الخروج"],
    kpis:[
      K("hr","p_internal_sla",{name:"تقرير الانضباط الأسبوعي", method:"نشر التقرير صباح أول يوم عمل من كل أسبوع", weight:20, min:90, excellent:100, source:"02_TimeLog + Slack", evaluator:"CEO", cat:"ops"}),
      K("hr","p_recruit",{name:"زمن التوظيف", method:"الأيام من فتح الطلب حتى قبول العرض", weight:15, min:30, excellent:18}),
      K("hr","p_onboard",{name:"اكتمال Onboarding", method:"% الجدد المكملين قائمة الأسبوع الأول كاملة", weight:15, min:90, excellent:100}),
      K("hr","p_completion",{name:"إجراءات الأداء في وقتها", method:"فتح الإجراء خلال ≤3 أيام عمل من رصد المخالفة", weight:20, min:85, excellent:100, unit:"%", source:"07_RedFlags", evaluator:"CEO", cat:"ops"}),
      K("hr","p_invoice",{name:"دقة الرواتب والعقود", method:"أخطاء مكتشفة في المدخلات", weight:15, min:1, excellent:0, source:"مطابقة المحاسب", evaluator:"CEO"}),
      K("hr","p_manual",{name:"الاحتفاظ بالمميزين", method:"% بقاء أصحاب درجة ≥85 خلال 12 شهرًا", weight:15, min:80, excellent:95, unit:"%", direction:"up", freq:"yearly", source:"سجل KPI السنوي", evaluator:"CEO", cat:"people"}),
    ]},
  { id:"pm", name:"Project Manager", dept:"ops", term:"PM",
    purpose:"أن يخرج كل مشروع Basic في موعده وبميزانية ساعاته وبجولتي مراجعة كحد أقصى — وأن تكون حالته مقروءة دون سؤال.",
    resp:["استلام المشروع وكتابة الـ Brief وتوزيع المهام خلال 24 ساعة","متابعة التنفيذ وإدارة المراجعات الداخلية","تحديثات الحالة وقيادة تقييم ما بعد المشروع","مراقبة ساعات المشروع والتصعيد المبكر"],
    kpis:[
      K("pm","p_delivery",{name:"التسليم في الموعد", method:"التسليمات (الداخلية والنهائية) في موعدها ÷ الإجمالي", weight:25, min:85, excellent:95, evaluator:"CD"}),
      K("pm","p_brief",{name:"جودة الـ Brief", method:"% المهام التي بدأت دون طلب توضيح جوهري", weight:15, min:80, excellent:95, source:"ملاحظات الفنيين + 03", evaluator:"CD"}),
      K("pm","p_completion",{name:"سرعة إطلاق المشروع", method:"من تأكيد الدفعة حتى توزيع المهام ≤ 24 ساعة عمل", weight:10, min:90, excellent:100, unit:"%", freq:"per project", source:"03_Projects", evaluator:"CD", cat:"speed"}),
      K("pm","p_review",{name:"ضبط المراجعات الداخلية", method:"متوسط الجولات الداخلية لكل تسليم Basic", weight:15, min:2, excellent:1.5, evaluator:"CD"}),
      K("pm","p_hours",{name:"الالتزام بميزانية الساعات", method:"الساعات الفعلية ÷ المقدَّرة للمشروع", weight:15, min:115, excellent:100, evaluator:"CD"}),
      K("pm","p_internal_sla",{name:"انضباط التحديثات", method:"تحديث داخلي يومي مصغّر + أسبوعي موسّع", weight:10, min:90, excellent:100, freq:"weekly", source:"Slack", evaluator:"CD", cat:"ops"}),
      K("pm","p_internal_sla",{name:"سرعة الرد (SLA)", method:"% الردود ضمن المهلة المحددة", weight:10, min:90, excellent:98, source:"تدقيق HR", evaluator:"HR", cat:"sla"}),
    ]},
  { id:"am", name:"Account Manager", dept:"accounts", term:"AM",
    purpose:"عميل يشعر أنه محاط ومسموع، وملاحظاته تصل الفريق مكتوبة، وفواتيره تُحصَّل في وقتها.",
    resp:["قناة التواصل الوحيدة مع العميل","تفريغ ملاحظات العميل بقالب Feedback خلال 24 ساعة","متابعة التحصيل مع المحاسب","تنمية الحسابات ورفع الإنذار المبكر"],
    kpis:[
      K("am","p_client_sla",{name:"سرعة الرد على العميل", method:"% الردود خلال ≤ ساعتي عمل ضمن النافذة", weight:20, min:90, excellent:98, evaluator:"HR"}),
      K("am","p_internal_sla",{name:"توثيق ملاحظات العميل", method:"تفريغ كل تفاعل بقالب Feedback خلال ≤24 ساعة", weight:20, min:90, excellent:100, freq:"per interaction", source:"قنوات DM", evaluator:"PM", cat:"ops"}),
      K("am","p_manual",{name:"رضا وعودة العملاء", method:"تقييم بعد المشروع + % العائدين بمشروع ثانٍ", weight:20, min:4, excellent:4.6, unit:"/5", direction:"up", freq:"quarterly", source:"استبيان + 05_Pipeline", evaluator:"CEO", cat:"growth"}),
      K("am","p_client_sla",{name:"متابعة التحصيل", method:"تنفيذ جدول التذكير (الاستحقاق /+3/+7 أيام)", weight:15, min:90, excellent:100, source:"06_Payments", evaluator:"Accountant", cat:"finance"}),
      K("am","p_retention",{name:"نمو الحسابات", method:"قيمة الأعمال الإضافية من عملاء قائمين مقابل هدف الربع", weight:15, min:80, excellent:120, evaluator:"CEO"}),
      K("am","p_redflag",{name:"الإنذار المبكر (عكسي)", method:"مشاكل عميل انفجرت دون Red Flag مسبق", weight:10, min:1, excellent:0, evaluator:"PM"}),
    ]},
  { id:"acc", name:"Accountant", dept:"finance", term:"Accountant",
    purpose:"نقد يُرى بوضوح: فواتير فور استحقاقها، وتحصيل سريع، وتقرير شهري تُبنى عليه قرارات — بلا مفاجآت.",
    resp:["إصدار الفواتير ومتابعة التحصيل","الرواتب والعمولات في مواعيدها بدقة","الإقفال الشهري وتقرير الربحية","الالتزامات النظامية والضريبية (UK)"],
    kpis:[
      K("acc","p_client_sla",{name:"إصدار الفواتير", method:"خلال ≤48 ساعة من نقطة الاستحقاق", weight:20, min:90, excellent:100, source:"06_Payments", evaluator:"CEO", cat:"finance"}),
      K("acc","p_dso",{name:"سرعة التحصيل (DSO)", method:"متوسط الأيام بين إصدار الفاتورة والتحصيل", weight:20, min:30, excellent:14, evaluator:"CEO"}),
      K("acc","p_reverse",{name:"الإقفال الشهري", method:"تقرير شهري كامل يُسلَّم للإدارة (يوم الشهر)", weight:20, min:7, excellent:5, unit:"day", direction:"down", freq:"monthly", source:"التقرير المالي", evaluator:"CEO", cat:"finance"}),
      K("acc","p_invoice",{name:"دقة الرواتب والعمولات", method:"أخطاء صرف أو احتساب", weight:20, min:1, excellent:0, source:"كشوف الرواتب", evaluator:"CEO"}),
      K("acc","p_profit",{name:"ربحية المشاريع", method:"% المشاريع المغلقة المحسوبة هوامشها خلال أسبوع", weight:10, min:90, excellent:100, evaluator:"CEO"}),
      K("acc","p_manual",{name:"الالتزام النظامي (UK)", method:"التقديمات والضرائب في مواعيدها", weight:10, min:100, excellent:100, unit:"%", direction:"up", freq:"quarterly", source:"تقويم الالتزامات", evaluator:"CEO", cat:"compliance"}),
    ]},
  { id:"sales", name:"Sales", dept:"sales", term:"Sales",
    purpose:"نقد محصَّل من عملاء مناسبين: صفقات ≥ 1500$ للمشروع، بدفعة أولى محصلة، ومن عملاء يمكن أن يعودوا.",
    resp:["بناء قاعدة العملاء والتنقيب الذاتي","إدارة الـ Pipeline حتى تحصيل الدفعة الأولى","تحديث سجل المبيعات وتقرير أسبوعي منضبط","تسليم العميل الجديد للـ AM/PM موثقًا"],
    kpis:[
      K("sales","p_pipe",{name:"Lead Generation", method:"جهات جديدة مطابقة للعميل المثالي تُضاف للسجل", weight:5, min:40, excellent:80, unit:"count", freq:"weekly", source:"05_Pipeline", evaluator:"CEO", cat:"pipeline"}),
      K("sales","p_pipe",{name:"Outreach Volume", method:"لمسات تواصل موثقة (جديدة + متابعات)", weight:7, min:80, excellent:110, unit:"count", source:"05_Pipeline", evaluator:"CEO"}),
      K("sales","p_pipe",{name:"Qualified Leads", method:"ردود مهتمة تجاوزت فلتر الميزانية والاحتياج", weight:8, min:6, excellent:10, unit:"count", freq:"monthly", source:"05_Pipeline", evaluator:"CEO"}),
      K("sales","p_pipe",{name:"Meetings Booked", method:"اجتماعات تعريف/احتياج انعقدت فعلًا", weight:8, min:4, excellent:7, unit:"count", freq:"monthly", source:"05_Pipeline", evaluator:"CEO"}),
      K("sales","p_pipe",{name:"Proposals Sent", method:"عروض مسعَّرة أُرسلت باعتماد الإدارة", weight:5, min:3, excellent:5, unit:"count", freq:"monthly", source:"05_Pipeline", evaluator:"CEO"}),
      K("sales","p_cash",{name:"Closed Deals", method:"عقود موقعة بدفعة أولى محصَّلة", weight:15, min:2, excellent:4, unit:"count", freq:"monthly", source:"05 + 06", evaluator:"CEO", cat:"revenue"}),
      K("sales","p_cash",{name:"Cash Collected", method:"المبالغ الداخلة فعليًا إلى الحساب من صفقاته", weight:20, min:70, excellent:120, source:"06_Payments", evaluator:"CEO"}),
      K("sales","p_manual",{name:"Client Quality", method:"التزام بحد الـ 1500$ وعميل قابل للتحصيل ومناسب", weight:8, min:90, excellent:100, unit:"%", direction:"up", freq:"monthly", source:"تقييم الإدارة", evaluator:"CEO", cat:"quality"}),
      K("sales","p_pipe",{name:"Conversion Rate", method:"صفقات مغلقة ÷ عروض مرسلة", weight:7, min:20, excellent:35, unit:"%", freq:"monthly", source:"05_Pipeline", evaluator:"CEO", cat:"pipeline"}),
      K("sales","p_retention",{name:"Retention Potential", method:"% عملائه العائدين أو الممدِّدين خلال 6 أشهر", weight:5, min:30, excellent:50, source:"05_Pipeline"}),
      K("sales","p_internal_sla",{name:"Reporting Discipline", method:"التقرير الأسبوعي بالقالب وفي موعده", weight:5, min:90, excellent:100, source:"تقارير الأسبوع", evaluator:"CEO", cat:"ops"}),
      K("sales","p_internal_sla",{name:"CRM / Sheet Discipline", method:"كل جهة محدثة الحالة وتاريخ آخر تواصل والخطوة القادمة", weight:4, min:90, excellent:100, source:"05_Pipeline", evaluator:"CEO", cat:"ops"}),
      K("sales","p_internal_sla",{name:"Follow-up", method:"متابعة كل عرض خلال ≤72 ساعة", weight:3, min:85, excellent:100, source:"05_Pipeline", evaluator:"CEO", cat:"ops"}),
    ]},
  { id:"creative", name:"Creative — Designer / Animator / Editor / Writer", dept:"creative", term:"Creative",
    purpose:"تسليم أول قريب من النهائي: عمل ملتزم بالـ Brief، في موعده، بملفات نظيفة تُفتح بعد سنة فتُفهم في دقيقة.",
    resp:["تنفيذ المهام وفق الـ Brief والاتجاه الفني","الالتزام بالمواعيد والإعلان المبكر عن أي انزلاق","تنظيم الملفات وتسليم Master Files","Check-in يومي وردود ضمن SLA وتسجيل ساعات"],
    kpis:[
      K("creative","p_delivery",{name:"التسليم في الموعد", method:"% المهام المسلَّمة في موعدها (أو المُعلَن تأخرها مبكرًا)", weight:20, min:85, excellent:95, evaluator:"PM"}),
      K("creative","p_rubric",{name:"جودة أول تسليم", method:"متوسط تقييم الـ Rubric (القسم الخامس) من 5", weight:20, min:3.5, excellent:4.5, evaluator:"CD"}),
      K("creative","p_manual",{name:"الالتزام بالـ Brief", method:"% التسليمات دون انحراف جوهري عن الـ Brief المعتمد", weight:15, min:90, excellent:100, unit:"%", direction:"up", freq:"per delivery", source:"تقييم PM/CD", evaluator:"CD", cat:"quality"}),
      K("creative","p_completion",{name:"دقة تنفيذ الملاحظات", method:"% الجولات التي أُغلقت ملاحظاتها كاملة من أول إعادة", weight:10, min:80, excellent:95, unit:"%", source:"03_Projects", evaluator:"PM", cat:"quality"}),
      K("creative","p_files",{name:"نظافة الملفات والتسليم", method:"تدقيق عشوائي شهري (تسمية/بنية/Master) من 5", weight:10, min:4, excellent:5, evaluator:"CD"}),
      K("creative","p_internal_sla",{name:"انضباط التوفر والرد", method:"Check-in يومي + ردود ضمن SLA", weight:15, min:90, excellent:98, source:"تدقيق HR", evaluator:"HR", cat:"sla"}),
      K("creative","p_time",{name:"انضباط تسجيل الساعات", method:"% أيام العمل المسجلة كاملة في موعدها", weight:10, min:95, excellent:100, evaluator:"HR"}),
    ]},
];
const DEPTS = {
  leadership:{label:"القيادة"}, creative:{label:"الإبداع"}, ops:{label:"العمليات"},
  accounts:{label:"الحسابات"}, finance:{label:"المالية"}, sales:{label:"المبيعات"},
};
const roleById = id => ROLES.find(r=>r.id===id);

/* --- EMPLOYEES (sample seed — values feed the live engine) -------------- */
// v[] aligns to role.kpis order; pv[] = previous period; null = no data this period.
const EMPLOYEES = [
  { id:"e1", name:"ليث الحسن", roleId:"ceo", mgr:null, join:"2023-01-10", milestone:"Leader",
    v:[104,3.6,74,82,92,4.2], pv:[98,3.2,70,75,88,4.1], hist:[87,89,88,90] },
  { id:"e2", name:"نور عبدالله", roleId:"cd", mgr:"e1", join:"2023-02-01", milestone:"Leader",
    v:[88,93,100,92,2,1], pv:[84,90,100,88,1,2], hist:[88,90,91,90] },
  { id:"e3", name:"هبة كمال", roleId:"hr", mgr:"e1", join:"2023-06-15", milestone:"Senior",
    v:[100,22,100,95,0,90], pv:[100,26,95,90,1,88], hist:[89,90,92,91] },
  { id:"e4", name:"عمر فؤاد", roleId:"pm", mgr:"e1", join:"2023-09-01", milestone:"Reliable",
    v:[90,88,96,1.8,108,94,95], pv:[86,84,92,2.0,112,90,92], hist:[76,78,77,79] },
  { id:"e5", name:"دانة سالم", roleId:"am", mgr:"e1", join:"2024-01-20", milestone:"Reliable",
    v:[96,98,4.5,97,105,0], pv:[92,96,4.4,94,98,1], hist:[88,89,90,90] },
  { id:"e6", name:"رامي نجار", roleId:"acc", mgr:"e1", join:"2023-04-05", milestone:"Senior",
    v:[98,19,6,0,96,100], pv:[96,22,7,1,92,100], hist:[89,90,89,91] },
  { id:"e7", name:"يوسف حداد", roleId:"sales", mgr:"e1", join:"2024-05-01", milestone:"Reliable",
    v:[58,95,7,5,4,1,76,95,24,34,96,92,90], pv:[52,88,6,4,3,1,70,92,21,30,92,90,88], hist:[74,73,76,77] },
  { id:"e8", name:"لمى خوري", roleId:"creative", mgr:"e2", join:"2023-03-12", milestone:"Senior/Owner",
    v:[92,4.4,100,94,5,97,100], pv:[90,4.3,98,92,5,95,98], hist:[93,94,95,96] },
  { id:"e9", name:"كريم عادل", roleId:"creative", mgr:"e2", join:"2024-02-18", milestone:"Reliable",
    v:[88,4.0,96,86,4,94,98], pv:[86,3.9,94,84,4,92,96], hist:[75,76,77,77] },
  { id:"e10", name:"سارة وليد", roleId:"creative", mgr:"e2", join:"2024-11-01", milestone:"Junior",
    v:[78,3.2,84,72,4,88,null], pv:[82,3.4,88,76,4,90,96], hist:[61,55,50,47] },
];

/* --- PROJECTS ----------------------------------------------------------- */
const PROJECTS = [
  { id:"pr1", name:"FSM_Campaign", client:"FSM · فارس الطبية", type:"Premium", ownerId:"e2", pmId:"e4", amId:"e5", cdId:"e2", team:["e8","e9"], start:"2026-05-10", due:"2026-07-20", expected:12000, collected:9000, cost:2500, status:"نشط", tone:"green", rounds:2, hEst:180, hAct:172, sat:4.6, notes:"حملة Premium — اجتازت البوابة 3، بانتظار التسليم النهائي." },
  { id:"pr2", name:"FSM_Brand_Refresh", client:"FSM · فارس الطبية", type:"Basic", ownerId:"e4", pmId:"e4", amId:"e5", cdId:null, team:["e9"], start:"2026-04-02", due:"2026-05-01", expected:4500, collected:4500, cost:600, status:"مكتمل", tone:"neutral", rounds:2, hEst:60, hAct:66, sat:4.4, notes:"مُسلَّم ومؤرشف بالكامل مع Master Files." },
  { id:"pr3", name:"Aurora_Launch", client:"Aurora Retail", type:"Premium", ownerId:"e2", pmId:"e4", amId:"e5", cdId:"e2", team:["e8","e10"], start:"2026-06-01", due:"2026-08-15", expected:18000, collected:6000, cost:3200, status:"نشط", tone:"amber", rounds:1, hEst:240, hAct:210, sat:null, notes:"الدفعة الثانية متأخرة — رُفع تنبيه من الـ AM." },
  { id:"pr4", name:"Nimbus_Social", client:"Nimbus", type:"Basic", ownerId:"e4", pmId:"e4", amId:"e5", cdId:null, team:["e10"], start:"2026-06-10", due:"2026-06-28", expected:3000, collected:3000, cost:400, status:"متأخر", tone:"red", rounds:3, hEst:40, hAct:52, sat:3.8, notes:"3 جولات داخلية — تدخّل إنقاذ من الـ CD، ساعات تجاوزت التقدير." },
  { id:"pr5", name:"Zayn_Identity", client:"Zayn Studio", type:"Premium", ownerId:"e2", pmId:"e4", amId:"e5", cdId:"e2", team:["e8","e9"], start:"2026-03-15", due:"2026-05-20", expected:9500, collected:9500, cost:1800, status:"مكتمل", tone:"neutral", rounds:2, hEst:120, hAct:118, sat:4.8, notes:"هوية Premium — تقييم عميل 4.8/5." },
  { id:"pr6", name:"Metrik_Explainer", client:"Metrik", type:"Basic", ownerId:"e4", pmId:"e4", amId:"e5", cdId:null, team:["e9"], start:"2026-06-20", due:"2026-07-15", expected:2200, collected:1100, cost:300, status:"نشط", tone:"green", rounds:1, hEst:35, hAct:33, sat:null, notes:"قيد الإنتاج — الدفعة الأولى محصَّلة." },
];

/* --- RED FLAGS (07_RedFlags) -------------------------------------------- */
const REDFLAGS = [
  { id:"rf1", date:"2026-06-27", empId:"e10", type:"تأخير", desc:"تأخير صامت في Nimbus_Social اكتُشف يوم التسليم.", stage:"تنبيه", status:"مفتوح" },
  { id:"rf2", date:"2026-06-22", empId:"e7", type:"سجل", desc:"سجل Pipeline غير محدَّث ليومين متتاليين.", stage:"ملاحظة", status:"مفتوح" },
  { id:"rf3", date:"2026-06-15", empId:"e10", type:"جودة", desc:"تكرار الملاحظات نفسها بين جولتي مراجعة.", stage:"ملاحظة", status:"مفتوح" },
  { id:"rf4", date:"2026-06-05", empId:"e5", type:"سجل", desc:"الدفعة الثانية لـ Aurora بلا سلسلة تذكير موثقة.", stage:"ملاحظة", status:"مغلق" },
  { id:"rf5", date:"2026-05-28", empId:"e9", type:"جودة", desc:"Master Files مفقودة عند تسليم أولي.", stage:"ملاحظة", status:"مغلق" },
];

/* --- runtime helpers: build value map + enrich employee ---------------- */
function valMap(role, arr){ const m={}; role.kpis.forEach((k,i)=>{ m[k.id]= arr? arr[i] : undefined; }); return m; }
function enrich(emp){
  const role = roleById(emp.roleId);
  const cur = computeScore(role.kpis, valMap(role, emp.v));
  const prev = computeScore(role.kpis, valMap(role, emp.pv));
  const delta = (cur.score!=null && prev.score!=null) ? Math.round((cur.score-prev.score)*10)/10 : null;
  const trend = [...(emp.hist||[]), cur.score].filter(x=>x!=null).map((y,i)=>({ x:i, y }));
  return { ...emp, role, cur, prev, delta, score:cur.score, trend };
}
const MONTHS = ["فبراير","مارس","أبريل","مايو","يونيو","يوليو"];

/* ======================= UI PRIMITIVES ================================== */
function GlobalStyle(){
  return <style>{`
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap');
    *{ box-sizing:border-box; }
    .norm-root{ font-family:'IBM Plex Sans Arabic', ui-sans-serif, system-ui, 'Segoe UI', Tahoma, sans-serif;
      color:${INK}; background:${CANVAS}; -webkit-font-smoothing:antialiased; letter-spacing:0; }
    .norm-root ::selection{ background:${RED}22; }
    .nm-scroll::-webkit-scrollbar{ width:9px; height:9px; }
    .nm-scroll::-webkit-scrollbar-thumb{ background:#DEDBD6; border-radius:8px; border:2px solid ${CANVAS}; }
    .nm-scroll::-webkit-scrollbar-track{ background:transparent; }
    .nm-card{ background:${PAPER}; border:1px solid ${LINE}; border-radius:14px; }
    .nm-btn{ transition:all .15s ease; cursor:pointer; border:1px solid transparent; }
    .nm-btn:active{ transform:translateY(.5px); }
    .nm-row{ transition:background .12s ease; }
    .nm-row:hover{ background:#FAF9F7; }
    .nm-nav{ transition:all .14s ease; }
    .nm-focus:focus-visible{ outline:2px solid ${RED}; outline-offset:2px; }
    .nm-in{ transition:border-color .15s, box-shadow .15s; }
    .nm-in:focus{ border-color:${RED}!important; box-shadow:0 0 0 3px ${RED}1A; outline:none; }
    @keyframes nmFade{ from{opacity:0} to{opacity:1} }
    @keyframes nmUp{ from{opacity:0; transform:translateY(6px)} to{opacity:1; transform:translateY(0)} }
    @keyframes nmDrawer{ from{transform:translateX(-24px); opacity:.4} to{transform:translateX(0); opacity:1} }
    @keyframes nmGrow{ from{transform:scaleY(0)} to{transform:scaleY(1)} }
    .nm-fade{ animation:nmFade .2s ease both; }
    .nm-up{ animation:nmUp .22s cubic-bezier(.2,.7,.3,1) both; }
    .nm-drawer{ animation:nmDrawer .24s cubic-bezier(.2,.7,.3,1) both; }
    @media (prefers-reduced-motion:reduce){ *{ animation:none!important; transition:none!important; } }
  `}</style>;
}

function Btn({children, onClick, variant="ghost", size="md", icon:Icon, disabled, style}){
  const pad = size==="sm" ? "6px 10px" : size==="lg" ? "11px 18px" : "8px 14px";
  const fs = size==="sm" ? 12.5 : 13.5;
  const base = { display:"inline-flex", alignItems:"center", gap:7, padding:pad, borderRadius:10,
    fontSize:fs, fontWeight:600, whiteSpace:"nowrap", lineHeight:1 };
  const styles = {
    primary:{ background:RED, color:"#fff", boxShadow:"0 1px 2px rgba(215,33,32,.25)" },
    solid:{ background:INK, color:"#fff" },
    ghost:{ background:PAPER, color:INK, border:`1px solid ${LINE}` },
    subtle:{ background:"#F4F2EF", color:INK },
    danger:{ background:"#FBEAE9", color:"#B21F1B", border:"1px solid #EEC3C0" },
  };
  return <button className="nm-btn nm-focus" onClick={onClick} disabled={disabled}
    style={{...base, ...styles[variant], opacity:disabled?.5:1, cursor:disabled?"not-allowed":"pointer", ...style}}>
    {Icon && <Icon size={size==="sm"?14:15} strokeWidth={2.1}/>}{children}
  </button>;
}
function IconBtn({icon:Icon, onClick, title, active, tone}){
  return <button className="nm-btn nm-focus" title={title} onClick={onClick}
    style={{ display:"grid", placeItems:"center", width:32, height:32, borderRadius:9,
      background:active?"#F4F2EF":"transparent", color:tone||(active?INK:SUB), border:`1px solid ${active?LINE:"transparent"}` }}>
    <Icon size={16} strokeWidth={2}/>
  </button>;
}
function Card({children, style, pad=true, className=""}){
  return <div className={"nm-card "+className} style={{ padding:pad?18:0, ...style }}>{children}</div>;
}
function Label({children, style}){
  return <div style={{ fontSize:11, fontWeight:600, color:SUB, letterSpacing:".02em", ...style }}>{children}</div>;
}
function Pill({children, color=SUB, bg="#F2F1EF", ring, dot, style}){
  return <span style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"3px 9px",
    borderRadius:999, fontSize:12, fontWeight:600, color, background:bg,
    border:`1px solid ${ring||"transparent"}`, ...style }}>
    {dot && <span style={{ width:6, height:6, borderRadius:999, background:color }}/>}{children}
  </span>;
}
function ScorePill({score, size="md"}){
  const b = band(score);
  const big = size==="lg";
  return <span style={{ display:"inline-flex", alignItems:"center", gap:7, padding:big?"6px 12px":"3px 10px",
    borderRadius:999, fontWeight:700, fontSize:big?15:12.5, color:b.color, background:b.bg, border:`1px solid ${b.ring}` }}>
    <span style={{ fontVariantNumeric:"tabular-nums" }}>{score==null?"—":score}</span>
    <span style={{ fontSize:big?11.5:10.5, fontWeight:600, opacity:.85 }}>{b.label}</span>
  </span>;
}
function Delta({v}){
  if(v==null) return <span style={{ color:SUB, fontSize:12 }}>—</span>;
  const up=v>0, flat=v===0;
  const c = flat?SUB:up?"#137150":"#B21F1B";
  const I = flat?Minus:up?ArrowUpRight:ArrowDownRight;
  return <span style={{ display:"inline-flex", alignItems:"center", gap:2, color:c, fontSize:12, fontWeight:700, fontVariantNumeric:"tabular-nums" }}>
    <I size={13} strokeWidth={2.4}/>{up?"+":""}{v}</span>;
}
function Segmented({options, value, onChange, size="md"}){
  return <div style={{ display:"inline-flex", background:"#F1EFEC", borderRadius:10, padding:3, gap:2 }}>
    {options.map(o=>{
      const on = value===o.value;
      return <button key={o.value} onClick={()=>onChange(o.value)} className="nm-btn"
        style={{ padding:size==="sm"?"5px 10px":"6px 13px", borderRadius:8, fontSize:12.5, fontWeight:600,
          display:"inline-flex", alignItems:"center", gap:6,
          background:on?PAPER:"transparent", color:on?INK:SUB, boxShadow:on?"0 1px 2px rgba(0,0,0,.06)":"none" }}>
        {o.icon && <o.icon size={14} strokeWidth={2}/>}{o.label}</button>;
    })}
  </div>;
}
function Bars({value, min, excellent, direction}){ // linear progress toward excellent
  const b = band(scoreFromKpiPreview(value,min,excellent,direction));
  let f;
  if(direction==="down") f = (min-value)/((min-excellent)||1);
  else f = (value-min)/((excellent-min)||1);
  f = Math.max(0,Math.min(1, 0.15 + f*0.85));
  return <div style={{ height:6, background:"#F0EEEB", borderRadius:99, overflow:"hidden" }}>
    <div style={{ width:(f*100)+"%", height:"100%", background:b.color, borderRadius:99, transition:"width .5s ease" }}/>
  </div>;
}
function scoreFromKpiPreview(v,min,excellent,direction){
  const f = kpiFraction({min,excellent,direction}, v); return f==null?null:Math.round(f*100);
}
function Spark({data, color=RED}){
  return <ResponsiveContainer width="100%" height={38}>
    <LineChart data={data} margin={{top:4,bottom:4,left:2,right:2}}>
      <Line type="monotone" dataKey="y" stroke={color} strokeWidth={2} dot={false} isAnimationActive={true}/>
    </LineChart>
  </ResponsiveContainer>;
}
function Ring({score, size=112}){
  const b = band(score);
  const data=[{v:score==null?0:score}];
  return <div style={{ position:"relative", width:size, height:size }}>
    <ResponsiveContainer width="100%" height="100%">
      <RadialBarChart innerRadius="74%" outerRadius="100%" data={data} startAngle={90} endAngle={-270}>
        <RadialBar background={{fill:"#F0EEEB"}} dataKey="v" cornerRadius={20} fill={b.color} isAnimationActive/>
        <YAxis type="number" domain={[0,100]} tick={false} axisLine={false}/>
      </RadialBarChart>
    </ResponsiveContainer>
    <div style={{ position:"absolute", inset:0, display:"grid", placeItems:"center", textAlign:"center" }}>
      <div>
        <div style={{ fontSize:size*0.26, fontWeight:700, color:INK, lineHeight:1, fontVariantNumeric:"tabular-nums" }}>{score==null?"—":score}</div>
        <div style={{ fontSize:10.5, fontWeight:600, color:b.color, marginTop:3 }}>{b.label}</div>
      </div>
    </div>
  </div>;
}
function Drawer({open, onClose, children, width=560, title, sub}){
  if(!open) return null;
  return <div style={{ position:"fixed", inset:0, zIndex:60 }}>
    <div onClick={onClose} className="nm-fade" style={{ position:"absolute", inset:0, background:"rgba(25,24,23,.32)", backdropFilter:"blur(1px)" }}/>
    <div className="nm-drawer nm-scroll" style={{ position:"absolute", top:0, bottom:0, left:0, width:"min("+width+"px, 94vw)",
      background:PAPER, borderLeft:`1px solid ${LINE}`, boxShadow:"8px 0 40px rgba(0,0,0,.12)", overflowY:"auto" }}>
      <div style={{ position:"sticky", top:0, background:PAPER, borderBottom:`1px solid ${LINE}`, padding:"16px 20px", zIndex:2,
        display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
        <div style={{ minWidth:0 }}>
          {sub && <div style={{ fontSize:11.5, color:SUB, fontWeight:600, marginBottom:2 }}>{sub}</div>}
          <div style={{ fontSize:16, fontWeight:700, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{title}</div>
        </div>
        <IconBtn icon={X} onClick={onClose} title="إغلاق"/>
      </div>
      <div style={{ padding:20 }}>{children}</div>
    </div>
  </div>;
}
function Modal({open, onClose, children, width=520, title, sub}){
  if(!open) return null;
  return <div style={{ position:"fixed", inset:0, zIndex:70, display:"grid", placeItems:"center", padding:20 }}>
    <div onClick={onClose} className="nm-fade" style={{ position:"absolute", inset:0, background:"rgba(25,24,23,.34)", backdropFilter:"blur(1px)" }}/>
    <div className="nm-up nm-scroll" style={{ position:"relative", width:"min("+width+"px, 96vw)", maxHeight:"88vh", overflowY:"auto",
      background:PAPER, border:`1px solid ${LINE}`, borderRadius:16, boxShadow:"0 24px 70px rgba(0,0,0,.22)" }}>
      <div style={{ position:"sticky", top:0, background:PAPER, borderBottom:`1px solid ${LINE}`, padding:"16px 20px",
        display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, zIndex:2 }}>
        <div>{sub && <div style={{ fontSize:11.5, color:SUB, fontWeight:600, marginBottom:2 }}>{sub}</div>}
          <div style={{ fontSize:16, fontWeight:700 }}>{title}</div></div>
        <IconBtn icon={X} onClick={onClose} title="إغلاق"/>
      </div>
      <div style={{ padding:20 }}>{children}</div>
    </div>
  </div>;
}
function Field({label, children, hint}){
  return <label style={{ display:"block" }}>
    <div style={{ fontSize:12, fontWeight:600, color:INK, marginBottom:6 }}>{label}</div>
    {children}
    {hint && <div style={{ fontSize:11, color:SUB, marginTop:5 }}>{hint}</div>}
  </label>;
}
const inStyle = { width:"100%", padding:"9px 11px", borderRadius:10, border:`1px solid ${LINE}`,
  background:PAPER, fontSize:13.5, color:INK, fontFamily:"inherit" };
function TextInput(props){ return <input {...props} className="nm-in" style={{...inStyle, ...(props.style||{})}}/>; }
function NumInput(props){ return <input type="number" {...props} className="nm-in" style={{...inStyle, fontVariantNumeric:"tabular-nums", ...(props.style||{})}}/>; }
function Select({value, onChange, options, style}){
  return <div style={{ position:"relative" }}>
    <select value={value} onChange={e=>onChange(e.target.value)} className="nm-in"
      style={{...inStyle, appearance:"none", paddingLeft:34, cursor:"pointer", ...style}}>
      {options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <ChevronDown size={15} style={{ position:"absolute", left:11, top:11, color:SUB, pointerEvents:"none" }}/>
  </div>;
}
function Empty({icon:Icon=Sparkles, title, sub, action}){
  return <div style={{ textAlign:"center", padding:"46px 20px" }}>
    <div style={{ width:46, height:46, borderRadius:12, background:"#F4F2EF", display:"grid", placeItems:"center", margin:"0 auto 14px" }}>
      <Icon size={20} color={SUB} strokeWidth={1.8}/>
    </div>
    <div style={{ fontWeight:700, fontSize:14.5 }}>{title}</div>
    {sub && <div style={{ color:SUB, fontSize:13, marginTop:5, maxWidth:340, marginInline:"auto" }}>{sub}</div>}
    {action && <div style={{ marginTop:16 }}>{action}</div>}
  </div>;
}
function Th({children, style}){ return <th style={{ textAlign:"right", fontSize:11.5, fontWeight:600, color:SUB, padding:"10px 12px", whiteSpace:"nowrap", ...style }}>{children}</th>; }
function Td({children, style}){ return <td style={{ padding:"11px 12px", fontSize:13, ...style }}>{children}</td>; }

/* ===================== FEATURE COMPONENTS =============================== */
function CatTag({cat}){
  const c = CATS[cat] || {label:cat, color:SUB};
  return <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:11, fontWeight:600, color:c.color }}>
    <span style={{ width:6, height:6, borderRadius:2, background:c.color }}/>{c.label}</span>;
}

/* Transparent score breakdown — every score is explainable */
function ScoreBreakdown({open, onClose, emp}){
  if(!emp) return null;
  const { cur, prev, role } = emp;
  return <Drawer open={open} onClose={onClose} width={620}
    title={emp.name} sub={`تفصيل النتيجة · ${role.name}`}>
    <div style={{ display:"flex", gap:16, alignItems:"center", marginBottom:20 }}>
      <Ring score={cur.score} size={104}/>
      <div style={{ flex:1 }}>
        <div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>
          <div><Label>الشهري</Label><div style={{ fontWeight:700, fontSize:18, fontVariantNumeric:"tabular-nums" }}>{cur.score??"—"}</div></div>
          <div><Label>مقابل السابق</Label><div style={{ marginTop:3 }}><Delta v={emp.delta}/></div></div>
          <div><Label>مؤشرات بلا بيانات</Label><div style={{ fontWeight:700, fontSize:18 }}>{cur.missing}</div></div>
        </div>
        {cur.missing>0 && <div style={{ marginTop:10, fontSize:12, color:SUB, background:"#FBF6EC", border:"1px solid #EBD3A3", borderRadius:9, padding:"7px 10px" }}>
          <Info size={13} style={{ verticalAlign:"-2px", marginLeft:5 }}/>
          أُعيد توزيع أوزان المؤشرات غير المتوفرة على بقية المؤشرات تلقائيًا.</div>}
      </div>
    </div>
    <Label style={{ marginBottom:8 }}>مساهمة كل KPI في الدرجة</Label>
    <div style={{ display:"grid", gap:8 }}>
      {cur.rows.map((r,i)=>{
        const k=r.kpi; const b= r.has? band(Math.round(r.fraction*100)) : band(null);
        const prevActual = prev.rows[i]?.actual;
        return <div key={k.id} className="nm-card" style={{ padding:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"flex-start" }}>
            <div style={{ minWidth:0 }}>
              <div style={{ fontWeight:600, fontSize:13.5 }}>{k.name}</div>
              <div style={{ fontSize:11.5, color:SUB, marginTop:2 }}>{k.method || k.desc}</div>
            </div>
            <div style={{ textAlign:"left", whiteSpace:"nowrap" }}>
              {r.has ? <>
                <div style={{ fontWeight:700, fontSize:15, color:b.color, fontVariantNumeric:"tabular-nums" }}>+{num(r.contribution)}</div>
                <div style={{ fontSize:10.5, color:SUB }}>من {k.weight}٪ وزن</div>
              </> : <Pill color="#A96700" bg="#FBF1DF" ring="#EBD3A3">بلا بيانات</Pill>}
            </div>
          </div>
          {r.has && <div style={{ marginTop:9, display:"grid", gridTemplateColumns:"1fr auto", gap:12, alignItems:"center" }}>
            <Bars value={r.actual} min={k.min} excellent={k.excellent} direction={k.direction}/>
            <div style={{ fontSize:11.5, color:SUB, whiteSpace:"nowrap" }}>
              الفعلي <b style={{ color:INK }}>{unitFmt(k, r.actual)}</b>
              {prevActual!=null && <span style={{ color:"#BBB6B0" }}> · سابقًا {unitFmt(k, prevActual)}</span>}
            </div>
          </div>}
          <div style={{ marginTop:9, display:"flex", gap:14, flexWrap:"wrap", fontSize:11, color:SUB }}>
            <span>الحد: <b style={{color:INK}}>{thr(k)}</b></span>
            <span>المُقيِّم: <b style={{color:INK}}>{k.evaluator}</b></span>
            <span>المصدر: <b style={{color:INK}}>{k.source}</b></span>
            <span>{k.direction==="down"?"الأقل أفضل":"الأعلى أفضل"}</span>
          </div>
        </div>;
      })}
    </div>
    <div style={{ marginTop:14, fontSize:11.5, color:SUB, textAlign:"center" }}>
      طريقة الحساب: الأداء عند الحد الأدنى = 60٪ من الوزن، وعند «ممتاز» = 100٪، وما بينهما خطّي.
    </div>
  </Drawer>;
}

/* KPI editor — auto-filled from preset, editable, with live calculation preview */
function KpiEditor({open, onClose, draft, setDraft, onSave, roleName, mode}){
  const [test, setTest] = useState("");
  useEffect(()=>{ if(draft) setTest(draft.excellent??""); }, [draft?.id, open]);
  if(!draft) return null;
  const d=draft; const set=(k,v)=>setDraft({...d,[k]:v});
  const tv = test===""?null:parseFloat(test);
  const previewScore = tv==null?null:scoreFromKpiPreview(tv, +d.min, +d.excellent, d.direction);
  const pb = band(previewScore);
  return <Drawer open={open} onClose={onClose} width={600}
    sub={roleName ? `${mode==="edit"?"تعديل KPI":"إضافة KPI"} · ${roleName}` : "KPI"} title={d.name||"KPI جديد"}>
    <div style={{ display:"grid", gap:14 }}>
      <Field label="اسم المؤشر"><TextInput value={d.name} onChange={e=>set("name",e.target.value)} placeholder="مثال: التسليم في الموعد"/></Field>
      <Field label="طريقة القياس"><TextInput value={d.method} onChange={e=>set("method",e.target.value)} placeholder="كيف يُقاس هذا المؤشر"/></Field>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="التصنيف"><Select value={d.cat} onChange={v=>set("cat",v)} options={Object.keys(CATS).map(k=>({value:k,label:CATS[k].label}))}/></Field>
        <Field label="الوحدة"><Select value={d.unit} onChange={v=>set("unit",v)} options={[
          {value:"%",label:"نسبة ٪"},{value:"usd",label:"عملة $"},{value:"/5",label:"تقييم / 5"},
          {value:"days",label:"أيام"},{value:"months",label:"أشهر"},{value:"day",label:"يوم الشهر"},{value:"count",label:"عدد"}]}/></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
        <Field label="الوزن ٪"><NumInput value={d.weight} onChange={e=>set("weight",+e.target.value)}/></Field>
        <Field label="الحد الأدنى"><NumInput value={d.min} onChange={e=>set("min",+e.target.value)}/></Field>
        <Field label="ممتاز"><NumInput value={d.excellent} onChange={e=>set("excellent",+e.target.value)}/></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="الاتجاه"><Select value={d.direction} onChange={v=>set("direction",v)} options={[
          {value:"up",label:"الأعلى أفضل"},{value:"down",label:"الأقل أفضل (عكسي)"}]}/></Field>
        <Field label="الإدخال"><Select value={d.input} onChange={v=>set("input",v)} options={[
          {value:"auto",label:"تلقائي"},{value:"manual",label:"يدوي"}]}/></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="التكرار"><Select value={d.freq} onChange={v=>set("freq",v)} options={[
          {value:"weekly",label:"أسبوعي"},{value:"monthly",label:"شهري"},{value:"quarterly",label:"ربع سنوي"},
          {value:"yearly",label:"سنوي"},{value:"per project",label:"لكل مشروع"},{value:"per delivery",label:"لكل تسليم"},
          {value:"per interaction",label:"لكل تفاعل"},{value:"per hire",label:"لكل توظيف"}]}/></Field>
        <Field label="المُقيِّم"><TextInput value={d.evaluator} onChange={e=>set("evaluator",e.target.value)}/></Field>
      </div>
      <Field label="مصدر البيانات"><TextInput value={d.source} onChange={e=>set("source",e.target.value)} placeholder="مثال: 03_Projects"/></Field>
      <Field label="قاعدة Red Flag"><TextInput value={d.redFlag} onChange={e=>set("redFlag",e.target.value)}/></Field>

      {/* live preview */}
      <div style={{ background:"#FAF9F7", border:`1px solid ${LINE}`, borderRadius:12, padding:14 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
          <Gauge size={15} color={RED}/><div style={{ fontWeight:700, fontSize:13 }}>معاينة الحساب</div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr auto", gap:12, alignItems:"end" }}>
          <Field label="أدخل قيمة فعلية للتجربة"><NumInput value={test} onChange={e=>setTest(e.target.value)} placeholder="قيمة"/></Field>
          <div style={{ textAlign:"center", paddingBottom:2 }}>
            <div style={{ fontSize:11, color:SUB, marginBottom:4 }}>درجة المؤشر</div>
            <div style={{ fontSize:24, fontWeight:800, color:pb.color, fontVariantNumeric:"tabular-nums" }}>{previewScore==null?"—":previewScore}</div>
          </div>
        </div>
        {tv!=null && <div style={{ marginTop:10 }}>
          <Bars value={tv} min={+d.min} excellent={+d.excellent} direction={d.direction}/>
          <div style={{ fontSize:11.5, color:SUB, marginTop:8 }}>
            مساهمتها في الدرجة الكلية ≈ <b style={{color:INK}}>{previewScore==null?"—":num(previewScore/100*d.weight)}</b> من {d.weight} نقطة وزن.
          </div>
        </div>}
      </div>
      <div style={{ display:"flex", gap:8, justifyContent:"flex-start", paddingTop:2 }}>
        <Btn variant="primary" icon={Check} onClick={onSave}>حفظ إلى الدور</Btn>
        <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
      </div>
    </div>
  </Drawer>;
}

/* Preset picker — the primary way to add a KPI (no formula writing) */
function PresetPicker({open, onClose, onPick, roleId}){
  const [q,setQ]=useState(""); const [cat,setCat]=useState("all"); const [suggest,setSuggest]=useState(null);
  const cats = ["all",...Array.from(new Set(PRESETS.map(p=>p.cat)))];
  const list = PRESETS.filter(p=>{
    const okC = cat==="all" || p.cat===cat;
    const okQ = !q || (p.name+p.desc).toLowerCase().includes(q.toLowerCase());
    return okC && okQ;
  });
  // "custom KPI" fuzzy suggestion
  const recommend = (text)=>{
    const t=text.toLowerCase();
    let best=null, score=-1;
    PRESETS.forEach(p=>{
      const hay=(p.name+" "+p.desc).toLowerCase();
      let s=0; t.split(/\s+/).forEach(w=>{ if(w.length>1 && hay.includes(w)) s++; });
      // light keyword map
      const map={ "رد":"sla","عميل":"client","سرعة":"speed","تحصيل":"dso","ساعات":"hours","جودة":"rubric","ملف":"files","brief":"brief","توظيف":"recruit","ربح":"profit","مبيعات":"pipe","إيراد":"rev","نقد":"cash","احتفاظ":"retention" };
      Object.keys(map).forEach(kw=>{ if(t.includes(kw) && p.id.includes(map[kw])) s+=2; });
      if(s>score){ score=s; best=p; }
    });
    return best;
  };
  return <Drawer open={open} onClose={onClose} width={640} sub="اختر من الـ Presets الجاهزة" title="إضافة KPI">
    <div style={{ display:"flex", gap:8, marginBottom:14, alignItems:"center" }}>
      <div style={{ position:"relative", flex:1 }}>
        <Search size={15} style={{ position:"absolute", right:11, top:11, color:SUB }}/>
        <TextInput value={q} onChange={e=>setQ(e.target.value)} placeholder="ابحث في الـ Presets…" style={{ paddingRight:34 }}/>
      </div>
    </div>
    <div className="nm-scroll" style={{ display:"flex", gap:6, overflowX:"auto", paddingBottom:10, marginBottom:6 }}>
      {cats.map(c=><button key={c} onClick={()=>setCat(c)} className="nm-btn" style={{
        padding:"5px 11px", borderRadius:99, fontSize:12, fontWeight:600, whiteSpace:"nowrap",
        background: cat===c?INK:"#F4F2EF", color: cat===c?"#fff":SUB }}>
        {c==="all"?"الكل":(CATS[c]?.label||c)}</button>)}
    </div>

    {/* Custom KPI */}
    <div className="nm-card" style={{ padding:12, marginBottom:14, background:"#FAF9F7" }}>
      <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:8 }}>
        <Sparkles size={14} color={RED}/><div style={{ fontWeight:700, fontSize:12.5 }}>KPI مخصّص</div>
        <span style={{ fontSize:11, color:SUB }}>اكتب فكرة — نقترح أقرب Preset</span>
      </div>
      <div style={{ display:"flex", gap:8 }}>
        <TextInput placeholder="مثال: سرعة رد العميل" onChange={e=>setSuggest(e.target.value? recommend(e.target.value):null)}/>
      </div>
      {suggest && <div style={{ marginTop:10, display:"flex", alignItems:"center", justifyContent:"space-between", gap:10,
        padding:"9px 11px", background:PAPER, border:`1px solid ${LINE}`, borderRadius:10 }}>
        <div style={{ fontSize:12.5 }}>الاقتراح: <b>{suggest.name}</b> <CatTag cat={suggest.cat}/></div>
        <Btn size="sm" variant="primary" icon={ArrowLeft} onClick={()=>onPick(suggest)}>توليد</Btn>
      </div>}
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
      {list.map(p=>(
        <button key={p.id} onClick={()=>onPick(p)} className="nm-btn nm-card" style={{ padding:13, textAlign:"right", display:"block" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, marginBottom:6 }}>
            <div style={{ fontWeight:700, fontSize:13 }}>{p.name}</div>
            {p.fromDoc && <Pill color="#137150" bg="#E8F4EE" ring="#B9E2CC" style={{ fontSize:10 }}>من الوثيقة</Pill>}
          </div>
          <div style={{ fontSize:11.5, color:SUB, lineHeight:1.5, minHeight:32 }}>{p.desc}</div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:9 }}>
            <CatTag cat={p.cat}/>
            <span style={{ fontSize:10.5, color:SUB }}>{p.direction==="down"?"عكسي":"طردي"} · {p.input==="auto"?"تلقائي":"يدوي"}</span>
          </div>
        </button>
      ))}
    </div>
  </Drawer>;
}

/* ===================== BRAND + PAGE PRIMITIVES ========================= */
function NormMark({size=22, light=false}){
  const c = light ? "#F4F2EF" : INK;
  return <svg width={size*1.02} height={size*0.62} viewBox="0 0 100 60" style={{display:"block"}} aria-label="NORM">
    <circle cx="82" cy="12" r="9" fill={RED}/>
    <path d="M62 22 L98 40 L62 58 Z" fill={c}/>
    <text x="0" y="46" fontFamily="'IBM Plex Sans Arabic',system-ui,sans-serif" fontWeight="800" fontSize="46" letterSpacing="-3" fill={c}>NORM</text>
  </svg>;
}
const DEPT_TAG = {
  leadership:{bg:"#F1EAF8", c:"#6D28D9"}, creative:{bg:"#F5E7EF", c:"#A21C74"},
  ops:{bg:"#EAF1FA", c:"#1E5DA8"}, accounts:{bg:"#E4F2F0", c:"#0E7C86"},
  finance:{bg:"#E8F4EE", c:"#137150"}, sales:{bg:"#FBF1DF", c:"#9A6700"},
};
function DeptTag({dept}){
  const t = DEPT_TAG[dept] || {bg:"#F2F1EF", c:SUB};
  return <span style={{ padding:"2px 9px", borderRadius:6, fontSize:11.5, fontWeight:600, background:t.bg, color:t.c }}>{DEPTS[dept]?.label||dept}</span>;
}
function TypeTag({type}){
  const prem = type==="Premium";
  return <span style={{ padding:"2px 9px", borderRadius:6, fontSize:11.5, fontWeight:600,
    background: prem?"#F3EEF9":"#EFF1F3", color: prem?"#6D28D9":"#4B5563" }}>{type}</span>;
}
function Avatar({name, size=26}){
  const initials = name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("");
  const palette=["#B21F1B","#1E5DA8","#137150","#9A6700","#6D28D9","#0E7C86","#A21C74"];
  let h=0; for(const ch of name) h=(h*31+ch.charCodeAt(0))>>>0;
  const c=palette[h%palette.length];
  return <div title={name} style={{ width:size, height:size, borderRadius:99, background:c+"1A", color:c,
    display:"grid", placeItems:"center", fontSize:size*0.4, fontWeight:700, flexShrink:0, border:`1px solid ${c}2A` }}>{initials}</div>;
}
function StatCard({label, value, sub, icon:Icon, foot, accent}){
  return <div className="nm-card nm-up" style={{ padding:16, display:"flex", flexDirection:"column", gap:6, minHeight:96 }}>
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
      <Label>{label}</Label>
      {Icon && <div style={{ width:28, height:28, borderRadius:8, background: accent?accent+"14":"#F4F2EF", display:"grid", placeItems:"center" }}>
        <Icon size={15} color={accent||SUB} strokeWidth={2}/></div>}
    </div>
    <div style={{ fontSize:26, fontWeight:750, letterSpacing:"-0.02em", fontVariantNumeric:"tabular-nums", color:INK }}>{value}</div>
    {sub && <div style={{ fontSize:12, color:SUB }}>{sub}</div>}
    {foot}
  </div>;
}
function Toolbar({title, icon:Icon, count, right}){
  return <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, padding:"2px 2px 12px" }}>
    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
      {Icon && <Icon size={15} color={SUB}/>}
      <span style={{ fontWeight:700, fontSize:13.5 }}>{title}</span>
      {count!=null && <span style={{ fontSize:12, color:SUB, background:"#F2F1EF", padding:"1px 8px", borderRadius:99, fontWeight:600 }}>{count}</span>}
    </div>
    <div style={{ display:"flex", alignItems:"center", gap:6 }}>{right}</div>
  </div>;
}
function GroupHead({label, count, open, onToggle, tone}){
  return <button onClick={onToggle} className="nm-btn" style={{ display:"flex", alignItems:"center", gap:8, width:"100%",
    padding:"8px 10px", background:"transparent", borderRadius:8, textAlign:"right" }}>
    <ChevronDown size={14} color={SUB} style={{ transform: open?"none":"rotate(-90deg)", transition:"transform .15s" }}/>
    <span style={{ display:"inline-flex", alignItems:"center", gap:7, fontWeight:700, fontSize:12.5 }}>
      {tone && <span style={{ width:8, height:8, borderRadius:3, background:tone }}/>}{label}</span>
    <span style={{ fontSize:11.5, color:SUB, background:"#F2F1EF", padding:"0 7px", borderRadius:99, fontWeight:600 }}>{count}</span>
  </button>;
}
function StatusDot({tone}){
  const map={green:"#137150", amber:"#A96700", red:"#B21F1B", neutral:"#9AA0A6"};
  return <span style={{ width:8, height:8, borderRadius:99, background:map[tone]||map.neutral, display:"inline-block" }}/>;
}
function SectionTitle({children, sub}){
  return <div style={{ marginBottom:14 }}>
    <div style={{ fontSize:17, fontWeight:750, letterSpacing:"-0.01em" }}>{children}</div>
    {sub && <div style={{ fontSize:13, color:SUB, marginTop:3 }}>{sub}</div>}
  </div>;
}

/* status vocabulary for KPI input */
const INPUT_STATUS = {
  pending:{label:"معلّق", c:"#9A6700", bg:"#FBF1DF"}, submitted:{label:"مُرسَل", c:"#1E5DA8", bg:"#EAF1FA"},
  review:{label:"مُراجَع", c:"#6D28D9", bg:"#F1EAF8"}, approved:{label:"معتمد", c:"#137150", bg:"#E8F4EE"},
  rejected:{label:"مرفوض", c:"#B21F1B", bg:"#FBEAE9"},
};
function buildInputs(enriched){
  const rows=[];
  enriched.forEach(e=> e.role.kpis.forEach((k,i)=>{ if(k.input==="manual") rows.push({ key:`${e.id}:${k.id}`, emp:e, kpi:k, idx:i, actual:e.v[i] }); }));
  return rows;
}

/* ===================== PAGE · الرئيسية (Company) ======================= */
function PageHome({ctx}){
  const { enriched, projects, redFlags, go, openScore } = ctx;
  const m = useMemo(()=>{
    const scored = enriched.filter(e=>e.score!=null);
    const companyScore = Math.round(scored.reduce((s,e)=>s+e.score,0)/scored.length);
    const expected = projects.reduce((s,p)=>s+p.expected,0);
    const collected = projects.reduce((s,p)=>s+p.collected,0);
    const active = projects.filter(p=>p.status==="نشط"||p.status==="متأخر").length;
    const completed = projects.filter(p=>p.status==="مكتمل").length;
    const premium = projects.filter(p=>p.type==="Premium").length;
    const basic = projects.filter(p=>p.type==="Basic").length;
    const depts = {};
    enriched.forEach(e=>{ if(e.score!=null){ (depts[e.role.dept]??=[]).push(e.score); } });
    const deptRows = Object.keys(depts).map(d=>({ dept:d, label:DEPTS[d]?.label||d, v:Math.round(depts[d].reduce((a,b)=>a+b,0)/depts[d].length) })).sort((a,b)=>b.v-a.v);
    const trend = MONTHS.slice(1).map((mo,i)=>{
      const vals = enriched.map(e=> i<4 ? e.hist?.[i] : e.score).filter(x=>x!=null);
      return { m:mo, v: Math.round(vals.reduce((a,b)=>a+b,0)/vals.length) };
    });
    const pending = buildInputs(enriched).filter(r=>{
      const st = ctx.inputStatus[r.key]||"approved"; return st!=="approved";
    }).length;
    return { companyScore, expected, collected, gap:expected-collected, active, completed, premium, basic, deptRows, trend, pending };
  }, [enriched, projects, ctx.inputStatus]);

  const top = [...enriched].filter(e=>e.score!=null).sort((a,b)=>b.score-a.score).slice(0,3);
  const attention = [...enriched].filter(e=>e.score!=null && e.score<75).sort((a,b)=>a.score-b.score);
  const openFlags = redFlags.filter(f=>f.status==="مفتوح");

  return <div className="nm-fade" style={{ display:"grid", gap:16 }}>
    {/* hero row: company score + revenue */}
    <div style={{ display:"grid", gridTemplateColumns:"minmax(260px,1.1fr) 1fr 1fr 1fr", gap:12 }}>
      <div className="nm-card nm-up" style={{ padding:18, display:"flex", gap:16, alignItems:"center",
        background:"linear-gradient(180deg,#FFFFFF, #FCFBFA)" }}>
        <Ring score={m.companyScore} size={104}/>
        <div>
          <Label>درجة الشركة · هذا الشهر</Label>
          <div style={{ fontSize:13, color:SUB, marginTop:6, lineHeight:1.6 }}>
            متوسط أداء {enriched.length} موظفًا عبر {m.deptRows.length} أقسام.
          </div>
          <div style={{ marginTop:10 }}><Pill color={band(m.companyScore).color} bg={band(m.companyScore).bg} ring={band(m.companyScore).ring} dot>{band(m.companyScore).label}</Pill></div>
        </div>
      </div>
      <StatCard label="الإيراد المتوقع" value={usd(m.expected)} sub="إجمالي قيمة المشاريع" icon={Target} accent="#1E5DA8"/>
      <StatCard label="المحصَّل" value={usd(m.collected)} sub={pct(m.collected/m.expected*100)+" من المتوقع"} icon={Wallet} accent="#137150"/>
      <StatCard label="الفجوة" value={usd(m.gap)} sub="بانتظار التحصيل" icon={Coins} accent={RED}/>
    </div>

    {/* counts strip */}
    <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:12 }}>
      {[["مشاريع نشطة", m.active, FolderKanban],["مكتملة", m.completed, CheckCircle2],["Premium", m.premium, Sparkles],
        ["Basic", m.basic, Layers],["تقييمات معلّقة", m.pending, ClipboardList],["Red Flags", openFlags.length, Flag]].map(([l,v,I])=>(
        <div key={l} className="nm-card" style={{ padding:"13px 14px", display:"flex", alignItems:"center", gap:11 }}>
          <div style={{ width:30, height:30, borderRadius:8, background:"#F4F2EF", display:"grid", placeItems:"center" }}><I size={15} color={SUB}/></div>
          <div><div style={{ fontSize:20, fontWeight:750, lineHeight:1, fontVariantNumeric:"tabular-nums" }}>{v}</div>
          <div style={{ fontSize:11, color:SUB, marginTop:3 }}>{l}</div></div>
        </div>
      ))}
    </div>

    {/* trend + departments */}
    <div style={{ display:"grid", gridTemplateColumns:"1.5fr 1fr", gap:16 }}>
      <Card style={{ padding:18 }}>
        <Toolbar title="أداء الشركة" icon={Activity} right={<span style={{fontSize:11.5,color:SUB}}>آخر 5 أشهر</span>}/>
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={m.trend} margin={{top:6,right:8,left:-18,bottom:0}}>
            <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={RED} stopOpacity={0.16}/><stop offset="100%" stopColor={RED} stopOpacity={0}/>
            </linearGradient></defs>
            <CartesianGrid stroke={LINE} vertical={false}/>
            <XAxis dataKey="m" reversed tick={{fontSize:11, fill:SUB}} axisLine={false} tickLine={false}/>
            <YAxis domain={[40,100]} tick={{fontSize:11, fill:SUB}} axisLine={false} tickLine={false}/>
            <Tooltip contentStyle={{ borderRadius:10, border:`1px solid ${LINE}`, fontSize:12, fontFamily:"inherit" }} labelStyle={{fontWeight:700}}/>
            <Area type="monotone" dataKey="v" name="الدرجة" stroke={RED} strokeWidth={2.4} fill="url(#g1)"/>
          </AreaChart>
        </ResponsiveContainer>
      </Card>
      <Card style={{ padding:18 }}>
        <Toolbar title="أداء الأقسام" icon={Building2}/>
        <div style={{ display:"grid", gap:11, marginTop:2 }}>
          {m.deptRows.map(d=>{ const b=band(d.v); return <div key={d.dept}>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:12.5, marginBottom:5 }}>
              <span style={{ fontWeight:600 }}>{d.label}</span>
              <span style={{ fontWeight:700, color:b.color, fontVariantNumeric:"tabular-nums" }}>{d.v}</span></div>
            <div style={{ height:7, background:"#F0EEEB", borderRadius:99, overflow:"hidden" }}>
              <div style={{ width:d.v+"%", height:"100%", background:b.color, borderRadius:99 }}/></div>
          </div>; })}
        </div>
      </Card>
    </div>

    {/* people + flags */}
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16 }}>
      <Card style={{ padding:16 }}>
        <Toolbar title="أفضل أداء" icon={Star}/>
        <div style={{ display:"grid", gap:4 }}>
          {top.map(e=><button key={e.id} onClick={()=>openScore(e)} className="nm-btn nm-row" style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 8px", borderRadius:9, textAlign:"right" }}>
            <Avatar name={e.name} size={30}/>
            <div style={{ flex:1, minWidth:0 }}><div style={{ fontWeight:600, fontSize:13 }}>{e.name}</div>
              <div style={{ fontSize:11, color:SUB }}>{e.role.term}</div></div>
            <ScorePill score={e.score}/>
          </button>)}
        </div>
      </Card>
      <Card style={{ padding:16 }}>
        <Toolbar title="يحتاجون انتباه" icon={AlertTriangle} count={attention.length}/>
        {attention.length? <div style={{ display:"grid", gap:4 }}>
          {attention.map(e=><button key={e.id} onClick={()=>openScore(e)} className="nm-btn nm-row" style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 8px", borderRadius:9, textAlign:"right" }}>
            <Avatar name={e.name} size={30}/>
            <div style={{ flex:1, minWidth:0 }}><div style={{ fontWeight:600, fontSize:13 }}>{e.name}</div>
              <div style={{ fontSize:11, color:SUB }}>{e.role.term} · <Delta v={e.delta}/></div></div>
            <ScorePill score={e.score}/>
          </button>)}
        </div> : <Empty icon={CheckCircle2} title="لا أحد تحت المتابعة" sub="كل الدرجات ضمن النطاق الصحي."/>}
      </Card>
      <Card style={{ padding:16 }}>
        <Toolbar title="Red Flags" icon={Flag} count={openFlags.length} right={<Btn size="sm" variant="subtle" onClick={()=>go("input")}>الكل</Btn>}/>
        <div style={{ display:"grid", gap:8 }}>
          {openFlags.slice(0,4).map(f=>{ const e=enriched.find(x=>x.id===f.empId); return <div key={f.id} style={{ display:"flex", gap:10, padding:"8px 2px" }}>
            <div style={{ width:7, height:7, borderRadius:99, background: f.stage==="تنبيه"?"#B21F1B":"#A96700", marginTop:5, flexShrink:0 }}/>
            <div style={{ minWidth:0 }}><div style={{ fontSize:12.5, lineHeight:1.5 }}>{f.desc}</div>
              <div style={{ fontSize:11, color:SUB, marginTop:2 }}>{e?.name} · {f.type} · {f.stage}</div></div>
          </div>; })}
        </div>
      </Card>
    </div>
  </div>;
}

/* ===================== PAGE · الأدوار (Roles DB) ====================== */
function roleStats(role, enriched){
  const people = enriched.filter(e=>e.roleId===role.id);
  const scored = people.filter(p=>p.score!=null);
  const avg = scored.length? Math.round(scored.reduce((s,p)=>s+p.score,0)/scored.length) : null;
  const active = role.kpis.filter(k=>k.enabled!==false);
  const wsum = active.reduce((s,k)=>s+(+k.weight||0),0);
  const top = [...active].sort((a,b)=>b.weight-a.weight)[0];
  const freqs = active.map(k=>k.freq);
  const freq = freqs.includes("weekly")?"أسبوعي":freqs.includes("monthly")?"شهري":"ربع سنوي";
  return { people, avg, active, wsum, top, freq };
}
function PageRoles({ctx}){
  const { roles, enriched, openRole, openAddRole } = ctx;
  const [view,setView]=useState("table");
  return <div className="nm-fade">
    <Toolbar title="الأدوار" icon={UserCog} count={roles.length} right={<>
      <Segmented size="sm" value={view} onChange={setView} options={[{value:"table",label:"جدول",icon:Rows3},{value:"cards",label:"بطاقات",icon:LayoutGrid}]}/>
      <Btn size="sm" variant="primary" icon={Plus} onClick={openAddRole}>إضافة دور</Btn>
    </>}/>
    {view==="table" ? (
      <Card pad={false} style={{ overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }} className="nm-scroll">
        <table style={{ width:"100%", borderCollapse:"collapse", minWidth:820 }}>
          <thead><tr style={{ borderBottom:`1px solid ${LINE}`, background:"#FCFBFA" }}>
            <Th>الدور</Th><Th>القسم</Th><Th>الموظفون</Th><Th>متوسط الأداء</Th><Th>KPIs</Th><Th>أعلى وزن</Th><Th>التكرار</Th><Th>الحالة</Th>
          </tr></thead>
          <tbody>
            {roles.map(r=>{ const s=roleStats(r,enriched); const wOk=s.wsum===100;
              return <tr key={r.id} className="nm-row" style={{ borderBottom:`1px solid ${LINE}`, cursor:"pointer" }} onClick={()=>openRole(r.id)}>
                <Td><div style={{ fontWeight:650 }}>{r.term}</div><div style={{ fontSize:11, color:SUB, maxWidth:230, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.name}</div></Td>
                <Td><DeptTag dept={r.dept}/></Td>
                <Td>{s.people.length? <div style={{ display:"flex", alignItems:"center" }}>
                  <div style={{ display:"flex", flexDirection:"row-reverse" }}>{s.people.slice(0,3).map((p,i)=><div key={p.id} style={{ marginRight:i?-8:0 }}><Avatar name={p.name} size={24}/></div>)}</div>
                  {s.people.length>3 && <span style={{ fontSize:11, color:SUB, marginRight:6 }}>+{s.people.length-3}</span>}
                </div> : <span style={{ color:SUB, fontSize:12 }}>—</span>}</Td>
                <Td>{s.avg!=null? <ScorePill score={s.avg}/> : <span style={{ color:SUB }}>—</span>}</Td>
                <Td><span style={{ fontVariantNumeric:"tabular-nums" }}>{s.active.length}</span></Td>
                <Td><div style={{ fontSize:12, maxWidth:150, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.top?.name}</div><div style={{ fontSize:11, color:SUB }}>{s.top?.weight}٪</div></Td>
                <Td><span style={{ fontSize:12, color:SUB }}>{s.freq}</span></Td>
                <Td>{wOk? <Pill color="#137150" bg="#E8F4EE" ring="#B9E2CC" dot>مكتمل</Pill> : <Pill color="#A96700" bg="#FBF1DF" ring="#EBD3A3" dot>{s.wsum}٪ أوزان</Pill>}</Td>
              </tr>; })}
          </tbody>
        </table>
        </div>
      </Card>
    ) : (
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:14 }}>
        {roles.map(r=>{ const s=roleStats(r,enriched); return <button key={r.id} onClick={()=>openRole(r.id)} className="nm-btn nm-card" style={{ padding:16, textAlign:"right", display:"block" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
            <div><div style={{ fontWeight:700, fontSize:15 }}>{r.term}</div><div style={{ fontSize:11.5, color:SUB, marginTop:2 }}>{r.name}</div></div>
            {s.avg!=null && <ScorePill score={s.avg}/>}
          </div>
          <div style={{ fontSize:12, color:SUB, marginTop:10, lineHeight:1.6, minHeight:38 }}>{r.purpose}</div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:12, paddingTop:12, borderTop:`1px solid ${LINE}` }}>
            <DeptTag dept={r.dept}/>
            <span style={{ fontSize:11.5, color:SUB }}>{s.active.length} KPIs · {s.people.length} موظف</span>
          </div>
        </button>; })}
      </div>
    )}
  </div>;
}

/* Role detail (drawer) with weight validation + add KPI */
function RoleDetail({ctx}){
  const { roles, enriched, ui, setUi } = ctx;
  const role = roles.find(r=>r.id===ui.roleSel);
  if(!role) return null;
  const s = roleStats(role, enriched);
  const wOk = s.wsum===100;
  const close = ()=>setUi(u=>({...u, roleSel:null}));
  return <Drawer open={true} onClose={close} width={640} sub={`${DEPTS[role.dept]?.label} · دور`} title={role.name}>
    <div style={{ fontSize:13, color:SUB, lineHeight:1.7, marginBottom:14 }}>{role.purpose}</div>
    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
      <div className="nm-card" style={{ padding:12 }}><Label>متوسط الأداء</Label><div style={{ marginTop:6 }}>{s.avg!=null?<ScorePill score={s.avg} size="lg"/>:"—"}</div></div>
      <div className="nm-card" style={{ padding:12 }}><Label>الموظفون</Label><div style={{ fontSize:22, fontWeight:750, marginTop:4 }}>{s.people.length}</div></div>
      <div className="nm-card" style={{ padding:12 }}><Label>مجموع الأوزان</Label><div style={{ fontSize:22, fontWeight:750, marginTop:4, color: wOk?"#137150":"#A96700" }}>{s.wsum}٪</div></div>
    </div>

    {!wOk && <div style={{ display:"flex", gap:9, alignItems:"center", padding:"10px 12px", background:"#FBF1DF", border:"1px solid #EBD3A3", borderRadius:10, marginBottom:14 }}>
      <AlertTriangle size={15} color="#A96700"/><div style={{ fontSize:12.5, color:"#7A4B00" }}>مجموع أوزان المؤشرات {s.wsum}٪ — يجب أن يساوي 100٪ ليكون التقييم دقيقًا.</div>
    </div>}

    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:6 }}>
        <Users size={14} color={SUB}/><Label>المسؤوليات</Label></div>
      <div style={{ display:"grid", gap:5 }}>{role.resp?.map((r,i)=><div key={i} style={{ display:"flex", gap:8, fontSize:12.5, color:INK }}>
        <span style={{ color:RED, marginTop:1 }}>—</span>{r}</div>)}</div>
    </div>

    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:18, marginBottom:8 }}>
      <div style={{ display:"flex", alignItems:"center", gap:7 }}><Gauge size={15} color={SUB}/><span style={{ fontWeight:700, fontSize:13.5 }}>مؤشرات الأداء</span>
        <span style={{ fontSize:11.5, color:SUB, background:"#F2F1EF", padding:"1px 8px", borderRadius:99 }}>{s.active.length}</span></div>
      <Btn size="sm" variant="primary" icon={Plus} onClick={()=>setUi(u=>({...u, presetPickFor:role.id}))}>إضافة KPI</Btn>
    </div>
    <div style={{ display:"grid", gap:8 }}>
      {role.kpis.map(k=>{ const off=k.enabled===false; return <div key={k.id} className="nm-card" style={{ padding:12, opacity:off?.55:1 }}>
        <div style={{ display:"flex", justifyContent:"space-between", gap:10, alignItems:"flex-start" }}>
          <div style={{ minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}><span style={{ fontWeight:650, fontSize:13.5 }}>{k.name}</span><CatTag cat={k.cat}/></div>
            <div style={{ fontSize:11.5, color:SUB, marginTop:3 }}>{k.method}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:2 }}>
            <div style={{ textAlign:"center", padding:"0 8px" }}><div style={{ fontSize:16, fontWeight:750, color:INK, fontVariantNumeric:"tabular-nums" }}>{k.weight}</div><div style={{ fontSize:9.5, color:SUB }}>وزن ٪</div></div>
            <IconBtn icon={Pencil} title="تعديل" onClick={()=>setUi(u=>({...u, kpiDraft:{...k}, kpiMode:"edit", kpiRole:role.id}))}/>
            <IconBtn icon={Power} title={off?"تفعيل":"تعطيل"} tone={off?SUB:"#137150"} onClick={()=>ctx.toggleKpi(role.id,k.id)}/>
          </div>
        </div>
        <div style={{ marginTop:9, display:"flex", gap:14, flexWrap:"wrap", fontSize:11, color:SUB }}>
          <span>{thr(k)}</span><span>·</span><span>{k.evaluator}</span><span>·</span><span>{k.source}</span>
          <span>·</span><span>{k.input==="auto"?"تلقائي":"يدوي"}</span>{k.direction==="down"&&<><span>·</span><span style={{color:"#A96700"}}>عكسي</span></>}
        </div>
      </div>; })}
    </div>
  </Drawer>;
}

/* Add role modal — from scratch OR from NORM pattern */
function AddRoleModal({ctx}){
  const { ui, setUi, roles, createRole } = ctx;
  const [tab,setTab]=useState("scratch");
  const [name,setName]=useState(""); const [term,setTerm]=useState(""); const [dept,setDept]=useState("ops"); const [purpose,setPurpose]=useState("");
  const [src,setSrc]=useState(roles[0]?.id);
  if(!ui.addRole) return null;
  const close=()=>setUi(u=>({...u, addRole:false}));
  const create=()=>{
    if(tab==="scratch"){ createRole({ name:name||"دور جديد", term:term||name||"دور", dept, purpose, kpis:[] }); }
    else { const base=roles.find(r=>r.id===src); createRole({ name:name||("نسخة من "+base.name), term:term||base.term, dept:base.dept, purpose:purpose||base.purpose, kpis: base.kpis.map(k=>({...k, id:k.id+"_c"+Math.random().toString(36).slice(2,6)})) }); }
    close();
  };
  return <Modal open={true} onClose={close} width={560} sub="دور جديد" title="إضافة دور">
    <Segmented value={tab} onChange={setTab} options={[{value:"scratch",label:"من الصفر",icon:Plus},{value:"pattern",label:"من نمط NORM",icon:Copy}]}/>
    <div style={{ display:"grid", gap:14, marginTop:16 }}>
      {tab==="pattern" && <Field label="انسخ من دور قائم" hint="سيُنسخ توصيف الدور ومؤشراته كنقطة بداية.">
        <Select value={src} onChange={setSrc} options={roles.map(r=>({value:r.id,label:`${r.name} — ${r.kpis.length} KPIs`}))}/>
      </Field>}
      <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
        <Field label="اسم الدور"><TextInput value={name} onChange={e=>setName(e.target.value)} placeholder="مثال: Motion Lead"/></Field>
        <Field label="الاختصار"><TextInput value={term} onChange={e=>setTerm(e.target.value)} placeholder="ML"/></Field>
      </div>
      <Field label="القسم"><Select value={dept} onChange={setDept} options={Object.keys(DEPTS).map(d=>({value:d,label:DEPTS[d].label}))}/></Field>
      <Field label="الهدف من الدور"><TextInput value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="جملة تصف مخرج هذا الدور"/></Field>
      {tab==="pattern" && <div style={{ fontSize:12, color:SUB, background:"#FAF9F7", border:`1px solid ${LINE}`, borderRadius:10, padding:"10px 12px" }}>
        <Sparkles size={13} color={RED} style={{ verticalAlign:"-2px", marginLeft:6 }}/>
        سيقترح النظام هيكل مؤشرات مبنيًا على نمط الدور المختار — يمكنك تعديله بعد الإنشاء.</div>}
    </div>
    <div style={{ display:"flex", gap:8, marginTop:18 }}>
      <Btn variant="primary" icon={Check} onClick={create}>إنشاء الدور</Btn>
      <Btn variant="ghost" onClick={close}>إلغاء</Btn>
    </div>
  </Modal>;
}

/* ===================== PAGE · الفريق (Team) =========================== */
function empProjects(emp, projects){
  return projects.filter(p=>[p.ownerId,p.pmId,p.amId,p.cdId].includes(emp.id) || (p.team||[]).includes(emp.id));
}
function PageTeam({ctx}){
  const { enriched, roles, openProfile } = ctx;
  const [dept,setDept]=useState("all");
  const list = enriched.filter(e=>dept==="all"||e.role.dept===dept);
  const deptOpts=[{value:"all",label:"كل الأقسام"},...Object.keys(DEPTS).map(d=>({value:d,label:DEPTS[d].label}))];
  return <div className="nm-fade">
    <Toolbar title="الفريق" icon={Users} count={enriched.length} right={
      <div style={{ width:180 }}><Select value={dept} onChange={setDept} options={deptOpts}/></div>}/>
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(268px,1fr))", gap:14 }}>
      {list.map(e=>{ const b=band(e.score); return <button key={e.id} onClick={()=>openProfile(e)} className="nm-btn nm-card" style={{ padding:16, textAlign:"right", display:"block" }}>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          <Avatar name={e.name} size={44}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:14.5 }}>{e.name}</div>
            <div style={{ fontSize:11.5, color:SUB, marginTop:1 }}>{e.role.term} · {e.milestone}</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:14 }}>
          <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
            <span style={{ fontSize:26, fontWeight:750, color:b.color, fontVariantNumeric:"tabular-nums" }}>{e.score??"—"}</span>
            <Delta v={e.delta}/>
          </div>
          <div style={{ width:96, height:34 }}><Spark data={e.trend} color={b.color}/></div>
        </div>
        <div style={{ marginTop:12, paddingTop:12, borderTop:`1px solid ${LINE}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <DeptTag dept={e.role.dept}/><Pill color={b.color} bg={b.bg} ring={b.ring} dot>{b.label}</Pill>
        </div>
      </button>; })}
    </div>
  </div>;
}

/* Full employee profile drawer */
function EmployeeProfile({ctx}){
  const { enriched, projects, redFlags, roles, ui, setUi } = ctx;
  const emp = enriched.find(e=>e.id===ui.profileSel);
  if(!emp) return null;
  const close=()=>setUi(u=>({...u, profileSel:null}));
  const t = emp.trend.map(p=>p.y);
  const quarterly = Math.round(t.slice(-3).reduce((a,b)=>a+b,0)/Math.min(3,t.length));
  const yearly = Math.round(t.reduce((a,b)=>a+b,0)/t.length);
  const withData = emp.cur.rows.filter(r=>r.has);
  const strengths = [...withData].sort((a,b)=>b.fraction-a.fraction).slice(0,2);
  const weak = [...withData].sort((a,b)=>a.fraction-b.fraction).slice(0,2);
  const projs = empProjects(emp, projects);
  const flags = redFlags.filter(f=>f.empId===emp.id);
  const mgr = enriched.find(x=>x.id===emp.mgr);
  const risk = emp.score!=null && emp.score<60;
  return <Drawer open={true} onClose={close} width={660} sub={`${emp.role.name}`} title={emp.name}>
    <div style={{ display:"flex", gap:16, alignItems:"center", marginBottom:16 }}>
      <Avatar name={emp.name} size={54}/>
      <div style={{ flex:1 }}>
        <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
          <DeptTag dept={emp.role.dept}/><Pill dot color={INK} bg="#F2F1EF">{emp.milestone}</Pill>
          {mgr && <span style={{ fontSize:11.5, color:SUB }}>يُقيّمه {mgr.name}</span>}
        </div>
      </div>
      <Btn size="sm" variant="ghost" icon={Eye} onClick={()=>{ close(); setTimeout(()=>ctx.openScore(emp),10); }}>تفصيل الدرجة</Btn>
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
      {[["الشهري",emp.score],["الربعي",quarterly],["السنوي",yearly]].map(([l,v])=>{ const b=band(v); return <div key={l} className="nm-card" style={{ padding:13 }}>
        <Label>{l}</Label><div style={{ fontSize:24, fontWeight:750, color:b.color, marginTop:3, fontVariantNumeric:"tabular-nums" }}>{v??"—"}</div>
        <div style={{ fontSize:10.5, color:b.color, fontWeight:600 }}>{b.label}</div></div>; })}
    </div>

    <Card style={{ padding:14, marginBottom:16 }}>
      <Label style={{ marginBottom:6 }}>اتجاه الأداء</Label>
      <ResponsiveContainer width="100%" height={130}>
        <LineChart data={emp.trend} margin={{top:6,right:6,left:-24,bottom:0}}>
          <CartesianGrid stroke={LINE} vertical={false}/>
          <XAxis dataKey="x" hide/><YAxis domain={[Math.min(40,...t)-5,100]} tick={{fontSize:10,fill:SUB}} axisLine={false} tickLine={false}/>
          <Tooltip contentStyle={{ borderRadius:10, border:`1px solid ${LINE}`, fontSize:12 }}/>
          <Line type="monotone" dataKey="y" name="الدرجة" stroke={band(emp.score).color} strokeWidth={2.4} dot={{r:3}}/>
        </LineChart>
      </ResponsiveContainer>
    </Card>

    {risk && <div style={{ background:"#FBEAE9", border:"1px solid #EEC3C0", borderRadius:12, padding:14, marginBottom:16 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}><ShieldAlert size={16} color="#B21F1B"/><b style={{ fontSize:13.5, color:"#8F1A17" }}>مسار تصحيحي (القسم العاشر)</b></div>
      <div style={{ fontSize:12.5, color:"#7A1714", lineHeight:1.6, marginBottom:8 }}>الدرجة أقل من 60 — تُفتح خطة دعم موثقة بمراجعة أسبوعية 20 دقيقة. أضعف المؤشرات:</div>
      <div style={{ display:"grid", gap:6 }}>{weak.map(r=><div key={r.kpi.id} style={{ display:"flex", justifyContent:"space-between", fontSize:12, background:"#fff", borderRadius:8, padding:"7px 10px" }}>
        <span style={{ fontWeight:600 }}>{r.kpi.name}</span><span style={{ color:"#B21F1B" }}>{unitFmt(r.kpi,r.actual)} · هدف {unitFmt(r.kpi,r.kpi.excellent)}</span></div>)}</div>
    </div>}

    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
      <Card style={{ padding:14 }}><div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:9 }}><TrendingUp size={14} color="#137150"/><Label>نقاط القوة</Label></div>
        <div style={{ display:"grid", gap:7 }}>{strengths.map(r=><div key={r.kpi.id}><div style={{ fontSize:12.5, fontWeight:600 }}>{r.kpi.name}</div><div style={{ fontSize:11, color:SUB }}>{unitFmt(r.kpi,r.actual)} — {Math.round(r.fraction*100)}٪</div></div>)}</div>
      </Card>
      <Card style={{ padding:14 }}><div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:9 }}><TrendingDown size={14} color="#A96700"/><Label>فرص التحسّن</Label></div>
        <div style={{ display:"grid", gap:7 }}>{weak.map(r=><div key={r.kpi.id}><div style={{ fontSize:12.5, fontWeight:600 }}>{r.kpi.name}</div><div style={{ fontSize:11, color:SUB }}>{unitFmt(r.kpi,r.actual)} — {Math.round(r.fraction*100)}٪</div></div>)}</div>
      </Card>
    </div>

    <div style={{ marginBottom:16 }}>
      <Label style={{ marginBottom:8 }}>المشاريع ({projs.length})</Label>
      {projs.length? <div style={{ display:"grid", gap:6 }}>{projs.map(p=><div key={p.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"9px 12px", border:`1px solid ${LINE}`, borderRadius:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:9 }}><StatusDot tone={p.tone}/><span style={{ fontWeight:600, fontSize:12.5 }}>{p.name}</span><TypeTag type={p.type}/></div>
        <span style={{ fontSize:11.5, color:SUB }}>{p.client}</span></div>)}</div> : <Empty icon={FolderKanban} title="لا مشاريع مسندة"/>}
    </div>

    {flags.length>0 && <div>
      <Label style={{ marginBottom:8 }}>Red Flags</Label>
      <div style={{ display:"grid", gap:6 }}>{flags.map(f=><div key={f.id} style={{ display:"flex", gap:10, padding:"8px 2px" }}>
        <span style={{ width:7, height:7, borderRadius:99, background: f.status==="مفتوح"?(f.stage==="تنبيه"?"#B21F1B":"#A96700"):"#9AA0A6", marginTop:5 }}/>
        <div><div style={{ fontSize:12.5 }}>{f.desc}</div><div style={{ fontSize:11, color:SUB, marginTop:1 }}>{f.date} · {f.stage} · {f.status}</div></div></div>)}</div>
    </div>}
  </Drawer>;
}

/* ===================== PAGE · الإدارة (Manager) ======================= */
function PageManagement({ctx}){
  const { enriched, projects, redFlags, openProfile } = ctx;
  const managers = enriched.filter(e=> enriched.some(x=>x.mgr===e.id));
  const [mid,setMid]=useState(managers.find(m=>m.roleId==="cd")?.id || managers[0]?.id);
  const mgr = enriched.find(e=>e.id===mid);
  const team = enriched.filter(e=>e.mgr===mid);
  const scored = team.filter(t=>t.score!=null);
  const teamAvg = scored.length? Math.round(scored.reduce((s,t)=>s+t.score,0)/scored.length):null;
  const supervised = projects.filter(p=>[p.ownerId,p.cdId,p.pmId].includes(mid) || team.some(t=>[p.ownerId,p.pmId,p.cdId].includes(t.id)||(p.team||[]).includes(t.id)));
  const teamFlags = redFlags.filter(f=> team.some(t=>t.id===f.empId) && f.status==="مفتوح");
  const pending = buildInputs(team).filter(r=>(ctx.inputStatus[r.key]||"approved")!=="approved").length;

  return <div className="nm-fade" style={{ display:"grid", gap:16 }}>
    <Toolbar title="الإدارة" icon={UserCog} right={<div style={{ width:220 }}>
      <Select value={mid} onChange={setMid} options={managers.map(m=>({value:m.id,label:`${m.name} — ${m.role.term}`}))}/></div>}/>

    <div style={{ display:"grid", gridTemplateColumns:"minmax(240px,1fr) 1fr 1fr 1fr", gap:12 }}>
      <div className="nm-card" style={{ padding:16, display:"flex", gap:14, alignItems:"center" }}>
        <Ring score={mgr.score} size={92}/>
        <div><Label>درجة المدير</Label><div style={{ fontSize:13, fontWeight:650, marginTop:5 }}>{mgr.name}</div>
          <div style={{ fontSize:11.5, color:SUB }}>{mgr.role.name}</div><div style={{ marginTop:6 }}><Delta v={mgr.delta}/></div></div>
      </div>
      <StatCard label="متوسط الفريق" value={teamAvg??"—"} sub={`${team.length} أعضاء`} icon={Users} accent="#1E5DA8" foot={teamAvg!=null&&<div style={{marginTop:8}}><Pill dot color={band(teamAvg).color} bg={band(teamAvg).bg} ring={band(teamAvg).ring}>{band(teamAvg).label}</Pill></div>}/>
      <StatCard label="تقييمات معلّقة" value={pending} sub="بانتظار الاعتماد" icon={ClipboardList} accent="#9A6700"/>
      <StatCard label="مشاريع تحت الإشراف" value={supervised.length} sub={`${teamFlags.length} Red Flags`} icon={FolderKanban} accent={RED}/>
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"1.4fr 1fr", gap:16 }}>
      <Card pad={false}>
        <div style={{ padding:"14px 16px 4px" }}><Toolbar title="أعضاء الفريق" icon={Users} count={team.length}/></div>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead><tr style={{ borderBottom:`1px solid ${LINE}`, background:"#FCFBFA" }}><Th>العضو</Th><Th>الدور</Th><Th>الدرجة</Th><Th>التغيّر</Th><Th>المستوى</Th></tr></thead>
          <tbody>{team.map(t=><tr key={t.id} className="nm-row" style={{ borderBottom:`1px solid ${LINE}`, cursor:"pointer" }} onClick={()=>openProfile(t)}>
            <Td><div style={{ display:"flex", alignItems:"center", gap:9 }}><Avatar name={t.name} size={28}/><span style={{ fontWeight:600 }}>{t.name}</span></div></Td>
            <Td><span style={{ fontSize:12, color:SUB }}>{t.role.term}</span></Td>
            <Td><ScorePill score={t.score}/></Td><Td><Delta v={t.delta}/></Td>
            <Td><Pill color={INK} bg="#F2F1EF">{t.milestone}</Pill></Td>
          </tr>)}</tbody>
        </table>
      </Card>
      <Card style={{ padding:16 }}>
        <Toolbar title="مشاريع الفريق" icon={FolderKanban} count={supervised.length}/>
        <div style={{ display:"grid", gap:7 }}>{supervised.map(p=><div key={p.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 11px", border:`1px solid ${LINE}`, borderRadius:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:9, minWidth:0 }}><StatusDot tone={p.tone}/><span style={{ fontWeight:600, fontSize:12.5, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</span></div>
          <TypeTag type={p.type}/></div>)}</div>
        {teamFlags.length>0 && <><div style={{ height:1, background:LINE, margin:"14px 0" }}/>
          <Label style={{ marginBottom:8 }}>Red Flags الفريق</Label>
          <div style={{ display:"grid", gap:6 }}>{teamFlags.map(f=><div key={f.id} style={{ fontSize:12, color:INK, display:"flex", gap:8 }}>
            <span style={{ width:6, height:6, borderRadius:99, background:"#B21F1B", marginTop:5 }}/>{f.desc}</div>)}</div></>}
      </Card>
    </div>
  </div>;
}

/* ===================== PAGE · القيادة (Leadership) ==================== */
function PageLeadership({ctx}){
  const { enriched, projects, roles, openProfile } = ctx;
  const scored = enriched.filter(e=>e.score!=null);
  const company = Math.round(scored.reduce((s,e)=>s+e.score,0)/scored.length);
  const depts={}; enriched.forEach(e=>{ if(e.score!=null)(depts[e.role.dept]??=[]).push(e.score); });
  const deptRows=Object.keys(depts).map(d=>({label:DEPTS[d].label,dept:d,v:Math.round(depts[d].reduce((a,b)=>a+b,0)/depts[d].length)})).sort((a,b)=>b.v-a.v);
  const managers=enriched.filter(e=>enriched.some(x=>x.mgr===e.id)).map(m=>{ const team=enriched.filter(t=>t.mgr===m.id&&t.score!=null); return {m, avg: team.length?Math.round(team.reduce((s,t)=>s+t.score,0)/team.length):null, n:team.length}; });
  const expected=projects.reduce((s,p)=>s+p.expected,0), collected=projects.reduce((s,p)=>s+p.collected,0);
  const health={green:projects.filter(p=>p.tone==="green").length, amber:projects.filter(p=>p.tone==="amber").length, red:projects.filter(p=>p.tone==="red"||p.tone==="neutral").length};
  const sales=enriched.find(e=>e.roleId==="sales");
  const funnel = sales? [["Leads",sales.v[0]],["Qualified",sales.v[2]],["Meetings",sales.v[3]],["Proposals",sales.v[4]],["Closed",sales.v[5]]]:[];
  const fmax=Math.max(...funnel.map(f=>f[1]),1);
  const creatives=enriched.filter(e=>e.roleId==="creative");
  const rubricAvg=(creatives.reduce((s,e)=>s+e.v[1],0)/creatives.length).toFixed(1);
  const ceo=enriched.find(e=>e.roleId==="ceo");
  const warnings=[];
  deptRows.filter(d=>d.v<75).forEach(d=>warnings.push(`قسم ${d.label} عند ${d.v} — دون المستوى الجيد.`));
  if(collected/expected<0.75) warnings.push(`فجوة تحصيل ${usd(expected-collected)} — ${Math.round(collected/expected*100)}٪ فقط محصَّل.`);
  enriched.filter(e=>e.score!=null&&e.score<60).forEach(e=>warnings.push(`${e.name} في مسار تصحيحي (${e.score}).`));
  projects.filter(p=>p.tone==="red").forEach(p=>warnings.push(`مشروع ${p.name} متأخر — تجاوز ساعات وجولات مراجعة.`));

  return <div className="nm-fade" style={{ display:"grid", gap:16 }}>
    <Toolbar title="القيادة" icon={Crown} right={<span style={{ fontSize:11.5, color:SUB }}>رؤية الشركة الكاملة</span>}/>

    <div style={{ display:"grid", gridTemplateColumns:"minmax(240px,1fr) 1fr 1fr 1fr", gap:12 }}>
      <div className="nm-card" style={{ padding:16, display:"flex", gap:14, alignItems:"center" }}>
        <Ring score={company} size={92}/><div><Label>أداء الشركة</Label><div style={{ marginTop:6 }}><Pill dot color={band(company).color} bg={band(company).bg} ring={band(company).ring}>{band(company).label}</Pill></div></div>
      </div>
      <StatCard label="صحة النقد" value={pct(collected/expected*100)} sub={`${usd(collected)} من ${usd(expected)}`} icon={Wallet} accent="#137150"/>
      <StatCard label="جودة الفريق الفني" value={rubricAvg+" / 5"} sub="متوسط Rubric" icon={Sparkles} accent="#6D28D9"/>
      <StatCard label="صحة المشاريع" value={`${health.green}·${health.amber}·${health.red}`} sub="أخضر · أصفر · متعثر" icon={Activity} accent={RED}/>
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
      <Card style={{ padding:16 }}>
        <Toolbar title="أداء المدراء" icon={UserCog}/>
        <div style={{ display:"grid", gap:6 }}>{managers.map(({m,avg,n})=><button key={m.id} onClick={()=>openProfile(m)} className="nm-btn nm-row" style={{ display:"flex", alignItems:"center", gap:11, padding:"9px 8px", borderRadius:9, textAlign:"right" }}>
          <Avatar name={m.name} size={30}/><div style={{ flex:1, minWidth:0 }}><div style={{ fontWeight:600, fontSize:13 }}>{m.name}</div><div style={{ fontSize:11, color:SUB }}>{m.role.term} · فريق {n}</div></div>
          <div style={{ textAlign:"left" }}><div style={{ fontSize:10, color:SUB }}>الفريق</div><ScorePill score={avg}/></div></button>)}</div>
      </Card>
      <Card style={{ padding:16 }}>
        <Toolbar title="Sales Pipeline" icon={Waypoints}/>
        <div style={{ display:"grid", gap:9, marginTop:2 }}>{funnel.map(([l,v],i)=>{ const w=Math.round(v/fmax*100); const col=["#1D4ED8","#1E5DA8","#0E7C86","#9A6700","#137150"][i];
          return <div key={l}><div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:4 }}><span style={{ fontWeight:600 }}>{l}</span><span style={{ fontWeight:700, fontVariantNumeric:"tabular-nums" }}>{v}</span></div>
          <div style={{ height:10, background:"#F0EEEB", borderRadius:6, overflow:"hidden" }}><div style={{ width:Math.max(w,6)+"%", height:"100%", background:col, borderRadius:6 }}/></div></div>; })}</div>
      </Card>
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"1fr 1.3fr", gap:16 }}>
      <Card style={{ padding:16 }}>
        <Toolbar title="أداء الأقسام" icon={Building2}/>
        <div style={{ display:"grid", gap:10 }}>{deptRows.map(d=>{ const b=band(d.v); return <div key={d.dept}><div style={{ display:"flex", justifyContent:"space-between", fontSize:12.5, marginBottom:5 }}><span style={{ fontWeight:600 }}>{d.label}</span><span style={{ fontWeight:700, color:b.color }}>{d.v}</span></div>
          <div style={{ height:7, background:"#F0EEEB", borderRadius:99, overflow:"hidden" }}><div style={{ width:d.v+"%", height:"100%", background:b.color }}/></div></div>; })}</div>
      </Card>
      <Card style={{ padding:16 }}>
        <Toolbar title="تحذيرات استراتيجية" icon={ShieldAlert} count={warnings.length}/>
        <div style={{ display:"grid", gap:8 }}>{warnings.map((w,i)=><div key={i} style={{ display:"flex", gap:10, padding:"9px 11px", background:"#FCFBFA", border:`1px solid ${LINE}`, borderRadius:10 }}>
          <AlertTriangle size={14} color="#A96700" style={{ flexShrink:0, marginTop:1 }}/><span style={{ fontSize:12.5, lineHeight:1.5 }}>{w}</span></div>)}</div>
      </Card>
    </div>
  </div>;
}

/* ===================== PAGE · المشاريع (Projects DB) ================== */
const PROJ_GROUPS=[{k:"نشط",tone:"green"},{k:"متأخر",tone:"red"},{k:"مكتمل",tone:"neutral"}];
function PageProjects({ctx}){
  const { projects, enriched, openProject, openAddProject } = ctx;
  const [open,setOpen]=useState({نشط:true,متأخر:true,مكتمل:true});
  const nm = id => enriched.find(e=>e.id===id)?.name || "—";
  const expected=projects.reduce((s,p)=>s+p.expected,0), collected=projects.reduce((s,p)=>s+p.collected,0);
  return <div className="nm-fade">
    <Toolbar title="المشاريع" icon={FolderKanban} count={projects.length} right={<>
      <IconBtn icon={Filter} title="تصفية"/><IconBtn icon={Search} title="بحث"/>
      <Btn size="sm" variant="primary" icon={Plus} onClick={openAddProject}>إضافة مشروع</Btn>
    </>}/>
    <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:14 }}>
      <StatCard label="الإيراد المتوقع" value={usd(expected)} icon={Target} accent="#1E5DA8"/>
      <StatCard label="المحصَّل" value={usd(collected)} icon={Wallet} accent="#137150"/>
      <StatCard label="الفجوة" value={usd(expected-collected)} icon={Coins} accent={RED}/>
      <StatCard label="الربح التقديري" value={usd(collected-projects.reduce((s,p)=>s+p.cost,0))} icon={TrendingUp} accent="#137150"/>
    </div>
    <Card pad={false} style={{ overflow:"hidden" }}>
      <div style={{ overflowX:"auto" }} className="nm-scroll">
      <table style={{ width:"100%", borderCollapse:"collapse", minWidth:1000 }}>
        <thead><tr style={{ borderBottom:`1px solid ${LINE}`, background:"#FCFBFA" }}>
          <Th>المشروع</Th><Th>العميل</Th><Th>النوع</Th><Th>الفريق</Th><Th>المتوقع</Th><Th>المحصَّل</Th><Th>الربح</Th><Th>الساعات</Th><Th>الرضا</Th>
        </tr></thead>
        <tbody>
          {PROJ_GROUPS.map(g=>{ const rows=projects.filter(p=>p.status===g.k); if(!rows.length) return null;
            return <React.Fragment key={g.k}>
              <tr><td colSpan={9} style={{ padding:0, background:"#FCFBFA", borderBottom:`1px solid ${LINE}` }}>
                <GroupHead label={g.k} count={rows.length} tone={{green:"#137150",red:"#B21F1B",neutral:"#9AA0A6"}[g.tone]} open={open[g.k]} onToggle={()=>setOpen(o=>({...o,[g.k]:!o[g.k]}))}/>
              </td></tr>
              {open[g.k] && rows.map(p=>{ const profit=p.collected-p.cost; const hoursOver=p.hAct>p.hEst;
                return <tr key={p.id} className="nm-row" style={{ borderBottom:`1px solid ${LINE}`, cursor:"pointer" }} onClick={()=>openProject(p.id)}>
                  <Td><div style={{ display:"flex", alignItems:"center", gap:9 }}><StatusDot tone={p.tone}/><span style={{ fontWeight:650, fontFamily:"ui-monospace,monospace", fontSize:12.5 }}>{p.name}</span></div></Td>
                  <Td><span style={{ fontSize:12.5 }}>{p.client}</span></Td>
                  <Td><TypeTag type={p.type}/></Td>
                  <Td><div style={{ display:"flex", flexDirection:"row-reverse", alignItems:"center" }}>{[p.ownerId,p.pmId,...(p.team||[])].filter((v,i,a)=>v&&a.indexOf(v)===i).slice(0,3).map((id,i)=><div key={id} style={{ marginRight:i?-8:0 }}><Avatar name={nm(id)} size={24}/></div>)}</div></Td>
                  <Td><span style={{ fontVariantNumeric:"tabular-nums", fontSize:12.5 }}>{usd(p.expected)}</span></Td>
                  <Td><span style={{ fontVariantNumeric:"tabular-nums", fontSize:12.5, color: p.collected>=p.expected?"#137150":INK }}>{usd(p.collected)}</span></Td>
                  <Td><span style={{ fontVariantNumeric:"tabular-nums", fontSize:12.5, color:"#137150" }}>{usd(profit)}</span></Td>
                  <Td><span style={{ fontSize:12, color:hoursOver?"#A96700":SUB, fontVariantNumeric:"tabular-nums" }}>{p.hAct}/{p.hEst}</span></Td>
                  <Td>{p.sat!=null? <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:12.5 }}><Star size={12} color="#A96700" fill="#A96700"/>{p.sat}</span> : <span style={{ color:SUB }}>—</span>}</Td>
                </tr>; })}
            </React.Fragment>; })}
        </tbody>
      </table>
      </div>
    </Card>
  </div>;
}
function ProjectDetail({ctx}){
  const { projects, enriched, ui, setUi } = ctx;
  const p = projects.find(x=>x.id===ui.projSel); if(!p) return null;
  const nm=id=>enriched.find(e=>e.id===id)?.name||"—";
  const close=()=>setUi(u=>({...u,projSel:null}));
  const profit=p.collected-p.cost; const margin=Math.round(profit/p.collected*100);
  const roles=[["المالك",p.ownerId],["PM",p.pmId],["AM",p.amId],["CD",p.cdId]].filter(r=>r[1]);
  return <Drawer open={true} onClose={close} width={600} sub={`${p.client} · ${p.type}`} title={p.name}>
    <div style={{ display:"flex", gap:8, marginBottom:16, alignItems:"center" }}><StatusDot tone={p.tone}/><Pill dot color={{green:"#137150",red:"#B21F1B",amber:"#A96700",neutral:"#5A6270"}[p.tone]} bg="#F2F1EF">{p.status}</Pill><TypeTag type={p.type}/></div>
    <div style={{ fontSize:13, color:SUB, lineHeight:1.7, marginBottom:16 }}>{p.notes}</div>
    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
      {[["المتوقع",usd(p.expected),"#1E5DA8"],["المحصَّل",usd(p.collected),"#137150"],["المتبقي",usd(p.expected-p.collected),RED],
        ["التكلفة",usd(p.cost),SUB],["الربح",usd(profit),"#137150"],["الهامش",margin+"٪","#137150"]].map(([l,v,c])=>(
        <div key={l} className="nm-card" style={{ padding:12 }}><Label>{l}</Label><div style={{ fontSize:17, fontWeight:750, color:c, marginTop:3, fontVariantNumeric:"tabular-nums" }}>{v}</div></div>))}
    </div>
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
      <div className="nm-card" style={{ padding:12 }}><Label>الساعات</Label><div style={{ fontSize:16, fontWeight:700, marginTop:3 }}>{p.hAct} <span style={{ fontSize:12, color:SUB, fontWeight:500 }}>/ {p.hEst} مقدَّرة</span></div>
        <div style={{ marginTop:8 }}><Bars value={Math.round(p.hAct/p.hEst*100)} min={115} excellent={100} direction="down"/></div></div>
      <div className="nm-card" style={{ padding:12 }}><Label>جولات المراجعة</Label><div style={{ fontSize:16, fontWeight:700, marginTop:3 }}>{p.rounds} <span style={{ fontSize:12, color:SUB, fontWeight:500 }}>جولة</span></div>
        {p.sat!=null&&<div style={{ marginTop:9, fontSize:12.5 }}>رضا العميل <b>{p.sat}/5</b></div>}</div>
    </div>
    <Label style={{ marginBottom:8 }}>الفريق</Label>
    <div style={{ display:"grid", gap:6, marginBottom:16 }}>{roles.map(([lbl,id])=><div key={lbl} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 11px", border:`1px solid ${LINE}`, borderRadius:10 }}>
      <div style={{ display:"flex", alignItems:"center", gap:9 }}><Avatar name={nm(id)} size={26}/><span style={{ fontSize:12.5, fontWeight:600 }}>{nm(id)}</span></div><Pill color={SUB} bg="#F2F1EF">{lbl}</Pill></div>)}
      {(p.team||[]).length>0 && <div style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 11px", border:`1px dashed ${LINE}`, borderRadius:10 }}>
        <span style={{ fontSize:11.5, color:SUB }}>الفريق الفني:</span>{p.team.map(id=><Avatar key={id} name={nm(id)} size={24}/>)}</div>}
    </div>
    <div style={{ display:"flex", gap:16, fontSize:12, color:SUB }}><span>البدء: <b style={{color:INK}}>{p.start}</b></span><span>التسليم: <b style={{color:INK}}>{p.due}</b></span></div>
  </Drawer>;
}
function AddProjectModal({ctx}){
  const { ui, setUi, createProject } = ctx;
  const [f,setF]=useState({name:"",client:"",type:"Basic",expected:"",cost:""});
  if(!ui.addProject) return null;
  const close=()=>{ setUi(u=>({...u,addProject:false})); setF({name:"",client:"",type:"Basic",expected:"",cost:""}); };
  const set=(k,v)=>setF({...f,[k]:v});
  return <Modal open={true} onClose={close} width={520} sub="مشروع جديد" title="إضافة مشروع">
    <div style={{ display:"grid", gap:14 }}>
      <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
        <Field label="اسم المشروع"><TextInput value={f.name} onChange={e=>set("name",e.target.value)} placeholder="Client_ProjectName"/></Field>
        <Field label="النوع"><Select value={f.type} onChange={v=>set("type",v)} options={[{value:"Basic",label:"Basic"},{value:"Premium",label:"Premium"}]}/></Field>
      </div>
      <Field label="العميل"><TextInput value={f.client} onChange={e=>set("client",e.target.value)}/></Field>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="الإيراد المتوقع $"><NumInput value={f.expected} onChange={e=>set("expected",e.target.value)}/></Field>
        <Field label="التكلفة المباشرة $"><NumInput value={f.cost} onChange={e=>set("cost",e.target.value)}/></Field>
      </div>
    </div>
    <div style={{ display:"flex", gap:8, marginTop:18 }}>
      <Btn variant="primary" icon={Check} onClick={()=>{ createProject({ name:f.name||"مشروع جديد", client:f.client||"عميل", type:f.type, expected:+f.expected||0, collected:0, cost:+f.cost||0, status:"نشط", tone:"green", rounds:0, hEst:0, hAct:0, sat:null, ownerId:"e4", pmId:"e4", amId:"e5", cdId:f.type==="Premium"?"e2":null, team:[], start:"2026-07-01", due:"2026-08-01", notes:"مشروع جديد — قيد الإعداد." }); close(); }}>إنشاء</Btn>
      <Btn variant="ghost" onClick={close}>إلغاء</Btn>
    </div>
  </Modal>;
}

/* ===================== PAGE · الإدخال (KPI Input) ===================== */
const IN_GROUPS=["pending","submitted","review","approved","rejected"];
function PageInput({ctx}){
  const { enriched, inputStatus, setStatus } = ctx;
  const rows = useMemo(()=>buildInputs(enriched),[enriched]);
  const [open,setOpen]=useState({pending:true,submitted:true,review:true,approved:false,rejected:true});
  const grouped={}; IN_GROUPS.forEach(g=>grouped[g]=[]);
  rows.forEach(r=>{ const st=inputStatus[r.key]||"approved"; grouped[st].push(r); });
  const cycle=st=>{ const order=["pending","submitted","review","approved"]; const i=order.indexOf(st); return order[(i+1)%order.length]; };
  return <div className="nm-fade">
    <Toolbar title="الإدخال" icon={ClipboardList} count={rows.length} right={<span style={{ fontSize:11.5, color:SUB }}>مؤشرات يدوية · يوليو 2026</span>}/>
    <div style={{ display:"grid", gap:12 }}>
      {IN_GROUPS.map(g=>{ const items=grouped[g]; if(!items.length) return null; const st=INPUT_STATUS[g];
        return <Card key={g} pad={false} style={{ overflow:"hidden" }}>
          <div style={{ background:"#FCFBFA", borderBottom: open[g]?`1px solid ${LINE}`:"none" }}>
            <GroupHead label={st.label} count={items.length} tone={st.c} open={open[g]} onToggle={()=>setOpen(o=>({...o,[g]:!o[g]}))}/>
          </div>
          {open[g] && <div style={{ overflowX:"auto" }} className="nm-scroll"><table style={{ width:"100%", borderCollapse:"collapse", minWidth:840 }}>
            <thead><tr style={{ borderBottom:`1px solid ${LINE}` }}><Th>الشخص</Th><Th>المؤشر</Th><Th>البيانات المطلوبة</Th><Th>الحدود</Th><Th>القيمة</Th><Th>المُقيِّم</Th><Th>الحالة</Th></tr></thead>
            <tbody>{items.map(r=><tr key={r.key} style={{ borderBottom:`1px solid ${LINE}` }} className="nm-row">
              <Td><div style={{ display:"flex", alignItems:"center", gap:8 }}><Avatar name={r.emp.name} size={26}/><div><div style={{ fontWeight:600, fontSize:12.5 }}>{r.emp.name}</div><div style={{ fontSize:10.5, color:SUB }}>{r.emp.role.term}</div></div></div></Td>
              <Td><div style={{ fontSize:12.5, fontWeight:600 }}>{r.kpi.name}</div><CatTag cat={r.kpi.cat}/></Td>
              <Td><span style={{ fontSize:11.5, color:SUB }}>{r.kpi.method}</span></Td>
              <Td><span style={{ fontSize:11.5, color:SUB, whiteSpace:"nowrap" }}>{thr(r.kpi)}</span></Td>
              <Td><span style={{ fontWeight:700, fontVariantNumeric:"tabular-nums", fontSize:12.5 }}>{unitFmt(r.kpi,r.actual)}</span></Td>
              <Td><Pill color={SUB} bg="#F2F1EF">{r.kpi.evaluator}</Pill></Td>
              <Td><button onClick={()=>setStatus(r.key, cycle(g))} className="nm-btn" style={{ padding:0, background:"transparent" }} title="تغيير الحالة">
                <Pill dot color={st.c} bg={st.bg}>{st.label}</Pill></button></Td>
            </tr>)}</tbody>
          </table></div>}
        </Card>; })}
    </div>
  </div>;
}

/* ===================== PAGE · الإعدادات (Settings) ==================== */
function roleIssues(role){
  const active = role.kpis.filter(k=>k.enabled!==false);
  const wsum = active.reduce((s,k)=>s+(+k.weight||0),0);
  const issues=[];
  if(wsum!==100) issues.push({sev:"warn", t:`مجموع الأوزان ${wsum}٪ ≠ 100٪`});
  active.forEach(k=>{
    if(!k.evaluator) issues.push({sev:"warn", t:`«${k.name}» بلا مُقيِّم`});
    if(!k.source) issues.push({sev:"warn", t:`«${k.name}» بلا مصدر بيانات`});
    if(k.direction==="down" && +k.min<=+k.excellent) issues.push({sev:"warn", t:`«${k.name}» عكسي لكن الحد الأدنى ≤ الممتاز`});
    if(k.direction==="up" && +k.min>+k.excellent) issues.push({sev:"warn", t:`«${k.name}» طردي لكن الحد الأدنى > الممتاز`});
  });
  return { wsum, issues };
}
function PageSettings({ctx}){
  const { roles, setUi, openRole } = ctx;
  const [tab,setTab]=useState("presets");
  const [preview,setPreview]=useState(null);
  const totalIssues = roles.reduce((s,r)=>s+roleIssues(r).issues.length,0);
  return <div className="nm-fade">
    <Toolbar title="الإعدادات" icon={Settings2} right={
      <Segmented size="sm" value={tab} onChange={setTab} options={[
        {value:"presets",label:"Presets",icon:Layers},{value:"control",label:"مركز KPIs",icon:Gauge},{value:"terms",label:"القاموس",icon:BookOpen}]}/>}/>

    {tab==="presets" && <>
      <div style={{ fontSize:12.5, color:SUB, marginBottom:14, display:"flex", alignItems:"center", gap:8 }}>
        <Sparkles size={14} color={RED}/> مكتبة نماذج حساب جاهزة مستخرجة من وثيقة NORM — تُستخدم عند إضافة أي KPI لأي دور دون كتابة معادلات.
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:12 }}>
        {PRESETS.map(p=><button key={p.id} onClick={()=>setPreview(p)} className="nm-btn nm-card" style={{ padding:14, textAlign:"right", display:"block" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, marginBottom:6 }}>
            <span style={{ fontWeight:700, fontSize:13.5 }}>{p.name}</span>{p.fromDoc&&<Pill color="#137150" bg="#E8F4EE" ring="#B9E2CC" style={{fontSize:10}}>من الوثيقة</Pill>}</div>
          <div style={{ fontSize:11.5, color:SUB, lineHeight:1.5, minHeight:34 }}>{p.desc}</div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:10, paddingTop:10, borderTop:`1px solid ${LINE}` }}>
            <CatTag cat={p.cat}/><span style={{ fontSize:10.5, color:SUB }}>{thr(p)}</span></div>
        </button>)}
      </div>
    </>}

    {tab==="control" && <>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14, padding:"10px 14px", borderRadius:10,
        background: totalIssues?"#FBF1DF":"#E8F4EE", border:`1px solid ${totalIssues?"#EBD3A3":"#B9E2CC"}` }}>
        {totalIssues? <AlertTriangle size={15} color="#A96700"/> : <CheckCircle2 size={15} color="#137150"/>}
        <span style={{ fontSize:12.5, fontWeight:600, color: totalIssues?"#7A4B00":"#0F5C3C" }}>
          {totalIssues? `${totalIssues} تنبيه إعداد عبر ${roles.length} أدوار` : "كل الأدوار مضبوطة — الأوزان والمصادر مكتملة."}</span>
      </div>
      <div style={{ display:"grid", gap:10 }}>
        {roles.map(r=>{ const {wsum,issues}=roleIssues(r); const ok=issues.length===0;
          return <Card key={r.id} style={{ padding:14 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <DeptTag dept={r.dept}/><div><div style={{ fontWeight:650, fontSize:13.5 }}>{r.name}</div>
                <div style={{ fontSize:11, color:SUB }}>{r.kpis.filter(k=>k.enabled!==false).length} KPIs نشطة · أوزان {wsum}٪</div></div>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                {ok? <Pill color="#137150" bg="#E8F4EE" ring="#B9E2CC" dot>مضبوط</Pill> : <Pill color="#A96700" bg="#FBF1DF" ring="#EBD3A3" dot>{issues.length} تنبيه</Pill>}
                <Btn size="sm" variant="ghost" icon={ChevronLeft} onClick={()=>openRole(r.id)}>فتح</Btn>
              </div>
            </div>
            {!ok && <div style={{ marginTop:11, display:"grid", gap:5 }}>{issues.map((is,i)=><div key={i} style={{ display:"flex", gap:8, fontSize:12, color:"#7A4B00", background:"#FDF8EE", borderRadius:8, padding:"6px 10px" }}>
              <AlertTriangle size={13} color="#A96700" style={{ flexShrink:0, marginTop:1 }}/>{is.t}</div>)}</div>}
          </Card>; })}
      </div>
    </>}

    {tab==="terms" && <>
      <div style={{ fontSize:12.5, color:SUB, marginBottom:14 }}>القاموس يحفظ لغة كل مصطلح كما وردت في الوثيقة — بعض المصطلحات تبقى بالإنجليزية عمدًا.</div>
      <Card pad={false} style={{ overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead><tr style={{ borderBottom:`1px solid ${LINE}`, background:"#FCFBFA" }}><Th>المصطلح</Th><Th>المعنى</Th><Th>السياق</Th><Th>اللغة</Th></tr></thead>
          <tbody>{TERM_DICT.map((t,i)=><tr key={i} style={{ borderBottom:`1px solid ${LINE}` }} className="nm-row">
            <Td><span style={{ fontWeight:700, fontFamily:"ui-monospace,monospace", fontSize:12.5 }}>{t.key}</span></Td>
            <Td><span style={{ fontSize:12.5 }}>{t.note}</span></Td>
            <Td><Pill color={SUB} bg="#F2F1EF">{t.ctx}</Pill></Td>
            <Td><Pill color={t.src==="EN"?"#1E5DA8":"#137150"} bg={t.src==="EN"?"#EAF1FA":"#E8F4EE"}>{t.src==="EN"?"إنجليزي":"عربي"}</Pill></Td>
          </tr>)}</tbody>
        </table>
      </Card>
    </>}

    {/* preset preview with live calculator */}
    <Drawer open={!!preview} onClose={()=>setPreview(null)} width={540} sub="معاينة Preset" title={preview?.name||""}>
      {preview && <PresetPreview p={preview}/>}
    </Drawer>
  </div>;
}
function PresetPreview({p}){
  const [test,setTest]=useState(p.excellent);
  const sc=scoreFromKpiPreview(+test,+p.min,+p.excellent,p.direction); const b=band(sc);
  return <div>
    <div style={{ fontSize:13, color:SUB, lineHeight:1.7, marginBottom:14 }}>{p.desc}</div>
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
      {[["الصيغة",p.formula],["التصنيف",CATS[p.cat]?.label],["الاتجاه",p.direction==="down"?"الأقل أفضل":"الأعلى أفضل"],
        ["الإدخال",p.input==="auto"?"تلقائي":"يدوي"],["التكرار",p.freq],["المصدر",p.source]].map(([l,v])=>(
        <div key={l} className="nm-card" style={{ padding:11 }}><Label>{l}</Label><div style={{ fontSize:12.5, fontWeight:600, marginTop:3 }}>{v}</div></div>))}
    </div>
    <div style={{ background:"#FAF9F7", border:`1px solid ${LINE}`, borderRadius:12, padding:14 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}><Gauge size={15} color={RED}/><b style={{ fontSize:13 }}>جرّب الحساب</b></div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr auto", gap:12, alignItems:"end" }}>
        <Field label={`الحد ${thr(p)}`}><NumInput value={test} onChange={e=>setTest(e.target.value)}/></Field>
        <div style={{ textAlign:"center", paddingBottom:2 }}><div style={{ fontSize:11, color:SUB }}>الدرجة</div><div style={{ fontSize:26, fontWeight:800, color:b.color, fontVariantNumeric:"tabular-nums" }}>{sc==null?"—":sc}</div></div>
      </div>
      <div style={{ marginTop:10 }}><Bars value={+test} min={+p.min} excellent={+p.excellent} direction={p.direction}/></div>
    </div>
    <div style={{ marginTop:14, fontSize:12, color:SUB, background:"#EAF1FA", border:"1px solid #C4D9F1", borderRadius:10, padding:"10px 12px" }}>
      <Info size={13} color="#1E5DA8" style={{ verticalAlign:"-2px", marginLeft:6 }}/>
      لإضافة هذا المؤشر لدور: افتح «الأدوار» ← اختر الدور ← «إضافة KPI» ← اختر هذا الـ Preset.
    </div>
  </div>;
}

/* ========================= APP SHELL =================================== */
const NAV = [
  { group:null, items:[
    {id:"home", label:"الرئيسية", icon:LayoutDashboard},
    {id:"roles", label:"الأدوار", icon:UserCog},
    {id:"team", label:"الفريق", icon:Users},
    {id:"projects", label:"المشاريع", icon:FolderKanban},
  ]},
  { group:"الإدارة", items:[
    {id:"management", label:"الإدارة", icon:Briefcase},
    {id:"leadership", label:"القيادة", icon:Crown},
  ]},
  { group:"النظام", items:[
    {id:"input", label:"الإدخال", icon:ClipboardList},
    {id:"settings", label:"الإعدادات", icon:Settings2},
  ]},
];
const LABELS = Object.fromEntries(NAV.flatMap(g=>g.items).map(i=>[i.id,i.label]));

export default function App(){
  const [roles,setRoles]=useState(ROLES);
  const [employees]=useState(EMPLOYEES);
  const [projects,setProjects]=useState(PROJECTS);
  const [redFlags]=useState(REDFLAGS);
  const [period,setPeriod]=useState("month");
  const [q,setQ]=useState("");
  const [sideOpen,setSideOpen]=useState(false);
  const [inputStatus,setInputStatus]=useState(()=>{
    const rows=buildInputs(EMPLOYEES.map(e=>enrich(e))); const m={};
    rows.forEach((r,i)=>{ m[r.key]= i%5===0?"pending": i%5===1?"submitted": i%5===2?"review": "approved"; }); return m;
  });
  const [ui,setUi]=useState({ view:"home", roleSel:null, profileSel:null, scoreEmp:null, projSel:null,
    presetPickFor:null, kpiDraft:null, kpiMode:"add", kpiRole:null, addRole:false, addProject:false });

  const roleOf = id => roles.find(r=>r.id===id);
  const enriched = useMemo(()=> employees.map(e=>{
    const role=roleOf(e.roleId);
    const cur=computeScore(role.kpis, valMap(role,e.v));
    const prev=computeScore(role.kpis, valMap(role,e.pv));
    const delta=(cur.score!=null&&prev.score!=null)?Math.round((cur.score-prev.score)*10)/10:null;
    const trend=[...(e.hist||[]),cur.score].filter(x=>x!=null).map((y,i)=>({x:i,y}));
    return {...e, role, cur, prev, delta, score:cur.score, trend};
  }), [employees, roles]);

  const go = v => setUi(u=>({...u, view:v, roleSel:null, profileSel:null, scoreEmp:null, projSel:null }));
  const ctx = {
    roles, enriched, projects, redFlags, inputStatus, ui, setUi, period,
    go,
    openRole:id=>setUi(u=>({...u,roleSel:id})),
    openProfile:e=>setUi(u=>({...u,profileSel:e.id})),
    openScore:e=>setUi(u=>({...u,scoreEmp:e.id})),
    openProject:id=>setUi(u=>({...u,projSel:id})),
    openAddRole:()=>setUi(u=>({...u,addRole:true})),
    openAddProject:()=>setUi(u=>({...u,addProject:true})),
    setStatus:(k,st)=>setInputStatus(m=>({...m,[k]:st})),
    toggleKpi:(rid,kid)=>setRoles(rs=>rs.map(r=>r.id===rid?{...r,kpis:r.kpis.map(k=>k.id===kid?{...k,enabled:k.enabled===false}:k)}:r)),
    createRole:obj=>{ const id="role_"+Math.random().toString(36).slice(2,7); setRoles(rs=>[...rs,{id,term:obj.term,...obj}]); setUi(u=>({...u,view:"roles",roleSel:id})); },
    createProject:obj=>{ const id="pr_"+Math.random().toString(36).slice(2,7); setProjects(ps=>[...ps,{id,...obj}]); },
  };

  // preset picked → build editable draft
  const onPickPreset = p => {
    const rid = ui.presetPickFor;
    const draft = { id:"k_"+Math.random().toString(36).slice(2,7), roleId:rid, presetId:p.id, enabled:true,
      name:p.name, method:p.desc, cat:p.cat, unit:p.unit, weight:10, min:p.min, excellent:p.excellent,
      direction:p.direction, freq:p.freq, source:p.source, evaluator:p.evaluator, input:p.input, viz:p.viz, redFlag:p.redFlag, desc:p.desc };
    setUi(u=>({...u, presetPickFor:null, kpiDraft:draft, kpiMode:"add", kpiRole:rid }));
  };
  const saveKpi = () => {
    const d=ui.kpiDraft, rid=ui.kpiRole;
    setRoles(rs=>rs.map(r=>{ if(r.id!==rid) return r;
      const exists=r.kpis.some(k=>k.id===d.id);
      return {...r, kpis: exists? r.kpis.map(k=>k.id===d.id?d:k) : [...r.kpis, d]};
    }));
    setUi(u=>({...u, kpiDraft:null }));
  };

  const pages={ home:PageHome, roles:PageRoles, team:PageTeam, management:PageManagement,
    leadership:PageLeadership, projects:PageProjects, input:PageInput, settings:PageSettings };
  const Page = pages[ui.view] || PageHome;

  const navFiltered = NAV.map(g=>({...g, items:g.items.filter(i=>!q||i.label.includes(q))})).filter(g=>g.items.length);
  const openFlags = redFlags.filter(f=>f.status==="مفتوح").length;

  return <div className="norm-root" dir="rtl" style={{ minHeight:"100vh", display:"flex" }}>
    <GlobalStyle/>
    <style>{`
      .nm-side{ width:250px; flex-shrink:0; background:#F6F4F1; border-left:1px solid ${LINE}; height:100vh; position:sticky; top:0; display:flex; flex-direction:column; }
      .nm-main{ flex:1; min-width:0; height:100vh; overflow-y:auto; }
      .nm-backdrop{ display:none; }
      @media (max-width:860px){
        .nm-side{ position:fixed; top:0; right:0; bottom:0; z-index:55; transform:translateX(100%); transition:transform .22s ease; box-shadow:-8px 0 40px rgba(0,0,0,.14); }
        .nm-side.open{ transform:translateX(0); }
        .nm-backdrop.open{ display:block; position:fixed; inset:0; z-index:54; background:rgba(25,24,23,.32); }
        .nm-menu-btn{ display:grid!important; }
      }
    `}</style>

    <div className={"nm-backdrop"+(sideOpen?" open":"")} onClick={()=>setSideOpen(false)}/>

    {/* SIDEBAR (right in RTL) */}
    <aside className={"nm-side"+(sideOpen?" open":"")}>
      <div style={{ padding:"18px 18px 12px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <NormMark size={30}/>
          <IconBtn icon={X} title="إغلاق" onClick={()=>setSideOpen(false)}/>
        </div>
        <div style={{ fontSize:11.5, color:SUB, marginTop:10, fontWeight:600 }}>نظام الأداء والتشغيل</div>
      </div>
      <div style={{ padding:"0 12px 10px" }}>
        <div style={{ position:"relative" }}>
          <Search size={14} style={{ position:"absolute", right:10, top:9, color:SUB }}/>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="بحث سريع"
            style={{ width:"100%", padding:"7px 32px 7px 10px", borderRadius:9, border:`1px solid ${LINE}`, background:PAPER, fontSize:12.5, fontFamily:"inherit" }} className="nm-in"/>
        </div>
      </div>
      <nav className="nm-scroll" style={{ flex:1, overflowY:"auto", padding:"4px 12px 12px" }}>
        {navFiltered.map((g,gi)=><div key={gi} style={{ marginBottom:14 }}>
          {g.group && <div style={{ fontSize:10.5, fontWeight:700, color:"#A19C96", letterSpacing:".06em", padding:"0 10px 6px" }}>{g.group}</div>}
          <div style={{ display:"grid", gap:2 }}>
            {g.items.map(it=>{ const on=ui.view===it.id;
              return <button key={it.id} className="nm-nav nm-btn" onClick={()=>{ go(it.id); setSideOpen(false); }}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", borderRadius:9, position:"relative",
                  background:on?"#EAE7E2":"transparent", color:on?INK:"#57534E", fontWeight:on?650:500, fontSize:13.5, textAlign:"right" }}>
                {on && <span style={{ position:"absolute", right:0, top:8, bottom:8, width:3, borderRadius:99, background:RED }}/>}
                <it.icon size={16} strokeWidth={on?2.2:1.9} color={on?INK:"#78716C"}/>{it.label}
                {it.id==="input" && openFlags>0 && <span style={{ marginRight:"auto", fontSize:10.5, fontWeight:700, color:"#B21F1B", background:"#FBEAE9", borderRadius:99, padding:"0 6px" }}>{openFlags}</span>}
              </button>; })}
          </div>
        </div>)}
      </nav>
      <div style={{ padding:12, borderTop:`1px solid ${LINE}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 10px", borderRadius:10, background:PAPER, border:`1px solid ${LINE}` }}>
          <div style={{ width:28, height:28, borderRadius:8, background:INK, display:"grid", placeItems:"center" }}><NormMark size={15} light/></div>
          <div style={{ minWidth:0 }}><div style={{ fontSize:12, fontWeight:700 }}>NORM Production</div><div style={{ fontSize:10.5, color:SUB }}>NORM_OPS · v1.0</div></div>
        </div>
      </div>
    </aside>

    {/* MAIN */}
    <div className="nm-main nm-scroll">
      <header style={{ position:"sticky", top:0, zIndex:20, background:"rgba(251,250,249,.85)", backdropFilter:"blur(8px)",
        borderBottom:`1px solid ${LINE}`, padding:"11px 22px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
          <button className="nm-btn nm-menu-btn" onClick={()=>setSideOpen(true)} style={{ display:"none", placeItems:"center", width:34, height:34, borderRadius:9, background:PAPER, border:`1px solid ${LINE}` }}><Menu size={17}/></button>
          <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:13, color:SUB, minWidth:0 }}>
            <span style={{ fontWeight:600 }}>نظام الأداء</span><ChevronLeft size={14}/>
            <span style={{ fontWeight:700, color:INK, whiteSpace:"nowrap" }}>{LABELS[ui.view]}</span>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <Segmented size="sm" value={period} onChange={setPeriod} options={[{value:"month",label:"شهري"},{value:"quarter",label:"ربعي"},{value:"year",label:"سنوي"}]}/>
          <div style={{ display:"flex", flexDirection:"row-reverse", alignItems:"center" }}>
            {enriched.slice(0,4).map((e,i)=><div key={e.id} style={{ marginRight:i?-8:0 }}><Avatar name={e.name} size={28}/></div>)}
            <span style={{ fontSize:11.5, color:SUB, marginRight:8 }}>+{Math.max(0,enriched.length-4)}</span>
          </div>
        </div>
      </header>
      <main style={{ padding:"22px", maxWidth:1240, margin:"0 auto" }}>
        <Page ctx={ctx}/>
      </main>
    </div>

    {/* OVERLAYS */}
    {ui.roleSel && <RoleDetail ctx={ctx}/>}
    {ui.profileSel && <EmployeeProfile ctx={ctx}/>}
    {ui.scoreEmp && <ScoreBreakdown open={true} onClose={()=>setUi(u=>({...u,scoreEmp:null}))} emp={enriched.find(e=>e.id===ui.scoreEmp)}/>}
    {ui.projSel && <ProjectDetail ctx={ctx}/>}
    <PresetPicker open={!!ui.presetPickFor} onClose={()=>setUi(u=>({...u,presetPickFor:null}))} onPick={onPickPreset} roleId={ui.presetPickFor}/>
    <KpiEditor open={!!ui.kpiDraft} onClose={()=>setUi(u=>({...u,kpiDraft:null}))} draft={ui.kpiDraft}
      setDraft={d=>setUi(u=>({...u,kpiDraft:d}))} onSave={saveKpi} mode={ui.kpiMode}
      roleName={roles.find(r=>r.id===ui.kpiRole)?.name}/>
    <AddRoleModal ctx={ctx}/>
    <AddProjectModal ctx={ctx}/>
  </div>;
}
