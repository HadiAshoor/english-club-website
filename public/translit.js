// Writes Arabic names in English letters. Known names use their usual Bahraini/Gulf spelling;
// unknown words get a letter-by-letter guess and are flagged so a teacher can check them.

const NAMES = {
  // given names
  "محمد": "Mohammed", "احمد": "Ahmed", "محمود": "Mahmood", "حامد": "Hamed", "حمد": "Hamad", "حمود": "Hamood", "حمدان": "Hamdan",
  "علي": "Ali", "حسن": "Hasan", "حسين": "Hussain", "عباس": "Abbas", "جعفر": "Jaffar", "مهدي": "Mahdi", "رضا": "Redha", "كاظم": "Kadhem",
  "باقر": "Baqer", "صادق": "Sadiq", "هادي": "Hadi", "موسى": "Mousa", "عيسى": "Isa", "يوسف": "Yousif", "يعقوب": "Yaqoob", "ابراهيم": "Ebrahim",
  "اسماعيل": "Ismaeel", "اسحاق": "Ishaq", "يحيى": "Yahya", "زكريا": "Zakariya", "سليمان": "Sulaiman", "داود": "Dawood", "ادم": "Adam", "نوح": "Noah",
  "عمر": "Omar", "عثمان": "Othman", "ابوبكر": "Abubakr", "خالد": "Khalid", "خليل": "Khalil", "خليفه": "Khalifa", "سلمان": "Salman", "سلمى": "Salma",
  "راشد": "Rashid", "رشيد": "Rasheed", "سعيد": "Saeed", "سعد": "Saad", "سعود": "Saud", "مصطفى": "Mustafa", "مرتضى": "Murtadha", "مجتبى": "Mujtaba",
  "صالح": "Saleh", "ناصر": "Nasser", "نصر": "Nasr", "منصور": "Mansoor", "فيصل": "Faisal", "سلطان": "Sultan", "طلال": "Talal", "بدر": "Bader",
  "جاسم": "Jasim", "قاسم": "Qasim", "هاشم": "Hashim", "هشام": "Hisham", "عادل": "Adel", "عدنان": "Adnan", "عمار": "Ammar", "ياسر": "Yasser",
  "ياسين": "Yaseen", "مازن": "Mazen", "ماجد": "Majed", "مجيد": "Majeed", "وليد": "Waleed", "خالدي": "Khaldi", "نواف": "Nawaf", "فهد": "Fahad",
  "تركي": "Turki", "مشعل": "Mishal", "بندر": "Bandar", "زياد": "Ziyad", "زيد": "Zaid", "زين": "Zain", "طارق": "Tariq", "طه": "Taha",
  "انس": "Anas", "اياد": "Eyad", "ايمن": "Ayman", "امين": "Ameen", "انور": "Anwar", "اسامه": "Osama", "حمزه": "Hamza", "حيدر": "Haider",
  "جواد": "Jawad", "جمال": "Jamal", "جميل": "Jameel", "جلال": "Jalal", "كمال": "Kamal", "كريم": "Kareem", "نبيل": "Nabeel", "نزار": "Nizar",
  "نادر": "Nader", "نايف": "Naif", "ماهر": "Maher", "مهند": "Muhannad", "منير": "Muneer", "مراد": "Murad", "مالك": "Malik", "معاذ": "Muath",
  "مؤمن": "Moamen", "مؤيد": "Moayad", "محسن": "Mohsen", "مختار": "Mukhtar", "مرزوق": "Marzooq", "مبارك": "Mubarak", "مشاري": "Mishari", "منذر": "Munther",
  "هاني": "Hani", "هيثم": "Haitham", "وائل": "Wael", "وسام": "Wesam", "وحيد": "Waheed", "رائد": "Raed", "رامي": "Rami", "ريان": "Rayan",
  "رياض": "Riyadh", "رضوان": "Radhwan", "رسول": "Rasool", "رحمه": "Rahma", "سامي": "Sami", "سامر": "Samer", "سيف": "Saif", "سيد": "Sayed",
  "شريف": "Shareef", "شهاب": "Shehab", "صلاح": "Salah", "صقر": "Saqer", "ضياء": "Dhiya", "عارف": "Aref", "عاطف": "Atef", "عامر": "Amer",
  "عبدالله": "Abdulla", "عبدالرحمن": "Abdulrahman", "عبدالرحيم": "Abdulraheem", "عبدالعزيز": "Abdulaziz", "عبدالكريم": "Abdulkarim",
  "عبدالرزاق": "Abdulrazzaq", "عبدالحسين": "Abdulhussain", "عبدالامير": "Abdulameer", "عبدالنبي": "Abdulnabi", "عبدالجليل": "Abduljaleel",
  "عبدالحميد": "Abdulhameed", "عبدالمجيد": "Abdulmajeed", "عبدالوهاب": "Abdulwahab", "عبداللطيف": "Abdullatif", "عبدالعظيم": "Abdulazeem",
  "عبدالرسول": "Abdulrasool", "عبدالهادي": "Abdulhadi", "عبدالغني": "Abdulghani", "عبدالسلام": "Abdulsalam", "عبدالناصر": "Abdulnasser",
  "عبدالمحسن": "Abdulmohsen", "عبدالعلي": "Abdulali", "عبدالرضا": "Abdulredha", "عبدالحسن": "Abdulhasan", "عبدالجبار": "Abduljabbar",
  "عزيز": "Aziz", "علاء": "Alaa", "عماد": "Emad", "عمران": "Imran", "عون": "Aoun", "عيد": "Eid", "غازي": "Ghazi", "غسان": "Ghassan",
  "فاضل": "Fadhel", "فاروق": "Farooq", "فراس": "Firas", "فؤاد": "Fuad", "فارس": "Fares", "فلاح": "Falah", "قيس": "Qais", "لؤي": "Luay",
  "ليث": "Laith", "محمدعلي": "Mohammedali", "مصعب": "Musab", "منتظر": "Muntadher", "حبيب": "Habeeb", "حافظ": "Hafedh", "حاتم": "Hatem",
  "حسام": "Hussam", "حكيم": "Hakeem", "حماد": "Hammad", "خميس": "Khamis", "ذياب": "Dhiyab", "راضي": "Radhi", "سالم": "Salem", "سلام": "Salam",
  "شاكر": "Shaker", "شبير": "Shubair", "صادقي": "Sadiqi", "طاهر": "Taher", "ظافر": "Dhafer", "عقيل": "Aqeel", "عيسي": "Isa", "مكي": "Makki",
  "نجيب": "Najeeb", "نعمان": "Noman", "هلال": "Hilal", "يونس": "Younis", "يزن": "Yazan", "ايوب": "Ayoob", "الياس": "Elias", "ادريس": "Idrees",
  "تميم": "Tamim", "جابر": "Jaber", "جبر": "Jabr", "حارث": "Harith", "حازم": "Hazem", "رامز": "Ramez", "سهيل": "Suhail", "شادي": "Shadi",
  "عبيد": "Obaid", "عوض": "Awadh", "غانم": "Ghanem", "فايز": "Fayez", "مبروك": "Mabrook", "مطر": "Matar", "مرهون": "Marhoon", "منصوري": "Mansoori",
  "فاطمه": "Fatima", "زينب": "Zainab", "مريم": "Maryam", "نور": "Noor", "سارة": "Sara", "ساره": "Sara", "عائشه": "Aisha", "خديجه": "Khadija",
  // family names (without "Al")
  "خليفي": "Khalifi", "حداد": "Haddad", "مناعي": "Mannai", "سيد": "Sayed", "شيخ": "Shaikh", "عرادي": "Aradi", "دوسري": "Dosari", "كعبي": "Kaabi",
  "قحطاني": "Qahtani", "مري": "Murri", "عصفور": "Asfoor", "بحارنه": "Baharna", "جمري": "Jamri", "ستري": "Sitri", "عالي": "Aali", "بلادي": "Biladi",
  "ماحوزي": "Mahozi", "توبلاني": "Tublani", "سماهيجي": "Samahiji", "دمستاني": "Damistani", "جدحفصي": "Jidhafsi", "محاري": "Mahari", "صايغ": "Sayegh",
  "نجار": "Najjar", "عطار": "Attar", "خياط": "Khayat", "جودر": "Jowder", "مسلم": "Muslim", "رميحي": "Rumaihi", "ذوادي": "Thawadi", "مسلماني": "Muslmani",
  "سليطي": "Sulaiti", "بوعينين": "Buainain", "بنعلي": "Binali", "زياني": "Zayani", "كوهجي": "Kooheji", "عريض": "Arrayed", "فردان": "Fardan",
  "موسوي": "Mousawi", "حسيني": "Husaini", "علوي": "Alawi", "هاشمي": "Hashemi", "شهابي": "Shehabi", "عبدالله": "Abdulla", "انصاري": "Ansari",
  "خزاعي": "Khuzaie", "عمران": "Omran", "سعدي": "Saadi", "قطان": "Qattan", "مطوع": "Mutawa", "بوخماس": "Bukhammas", "بوعلاي": "Buallay",
  "مالكي": "Maliki", "شمري": "Shammari", "عنزي": "Anazi", "عتيبي": "Otaibi", "هاجري": "Hajri", "نعيمي": "Nuaimi", "كواري": "Kuwari",
  "مدني": "Madani", "مهزع": "Mahza", "جلاهمه": "Jalahma", "قاسمي": "Qassimi", "ابراهيمي": "Ebrahimi", "حايكي": "Hayki", "شروقي": "Shurooqi"
};

const LETTERS = { "ا": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "س": "s", "ش": "sh",
  "ص": "s", "ض": "dh", "ط": "t", "ظ": "dh", "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w",
  "ي": "y", "ء": "", "ئ": "e", "ؤ": "o", "ة": "a", "ى": "a", "پ": "p", "چ": "ch", "گ": "g", "ڤ": "v" };

const norm = w => w.replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const isArabic = s => /[\u0600-\u06FF]/.test(s);

// Rough guess for a word not in the list: long vowels become vowels, short vowels are guessed as "a".
function guess(w) {
  const ch = [...w]; let out = "";
  ch.forEach((c, i) => {
    const prev = out.slice(-1), vowelPrev = /[aeiou]/.test(prev);
    if (c === "و") out += i === 0 ? "w" : (vowelPrev ? "w" : "oo");
    else if (c === "ي") out += i === 0 ? "y" : (i === ch.length - 1 ? "i" : vowelPrev ? "y" : "ee");
    else if (c === "ا") out += i === 0 ? "a" : (prev === "a" ? "" : "a");
    else if (c === "ه" && i === ch.length - 1) out += prev === "a" ? "" : "a";
    else {
      const l = LETTERS[c] ?? "";
      if (out && l && !vowelPrev && i > 0 && !/[aeiou]/.test(l)) out += "a";
      out += l;
    }
  });
  return cap(out.replace(/aa+/g, "aa").replace(/^aa/, "a"));
}

function word(w) {
  const n = norm(w);
  if (NAMES[n]) return { t: NAMES[n], sure: true };
  if (n.startsWith("ال") && n.length > 3) { const r = word(n.slice(2)); return { t: "Al " + r.t, sure: r.sure }; }
  if (n.startsWith("عبد") && n.length > 3) { const r = word(n.slice(3).replace(/^ال/, "")); return { t: "Abdul" + r.t.toLowerCase(), sure: r.sure }; }
  if (n.startsWith("بو") && n.length > 3) { const r = word(n.slice(2)); return { t: "Bu" + r.t.toLowerCase(), sure: r.sure }; }
  return { t: guess(n), sure: false };
}

// Returns { en, sure }. sure is false when any part was guessed.
export function toEnglish(name) {
  const src = String(name || "").trim();
  if (!src || !isArabic(src)) return { en: src, sure: true };
  // join "عبد الله" style pairs and "بن"/"ابن"
  const parts = norm(src).replace(/عبد\s+ال/g, "عبدال").replace(/عبد\s+/g, "عبد").replace(/(^|\s)ال\s+/g, "$1ال").split(/\s+/);
  let sure = true; const out = [];
  for (const p of parts) {
    if (p === "بن" || p === "ابن") { out.push("bin"); continue; }
    if (p === "بنت") { out.push("bint"); continue; }
    if (p === "ال" || p === "آل") { out.push("Al"); continue; }
    const r = word(p); if (!r.sure) sure = false; out.push(r.t);
  }
  return { en: out.join(" ").replace(/\bAl (\S)/g, "Al $1"), sure };
}
export { isArabic };
