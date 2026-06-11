// ============================================================
// translator.js - Mock Translation System
// This provides sample translations for 10 languages.
// In production, you'd replace translatePost() with a real API call:
//   - Google Cloud Translation API
//   - Microsoft Azure Translator
//   - DeepL API
// All of those cost money, so we use mock translations here.
// ============================================================

// Map of language codes to language names
const LANGUAGE_NAMES = {
  en: "English",
  hi: "Hindi",
  es: "Spanish",
  fr: "French",
  de: "German",
  ar: "Arabic",
  zh: "Chinese (Simplified)",
  pt: "Portuguese",
  ja: "Japanese",
  ru: "Russian",
};

// Pre-written translations for a standard test phrase
// This shows HR/interviewers the translation system architecture
const SAMPLE_TRANSLATIONS = {
  en: "Passport renewal is now faster with the new online system. Apply today!",
  hi: "नए ऑनलाइन सिस्टम के साथ पासपोर्ट नवीकरण अब तेज़ है। आज ही आवेदन करें!",
  es: "La renovación del pasaporte es ahora más rápida con el nuevo sistema en línea. ¡Solicítalo hoy!",
  fr: "Le renouvellement du passeport est désormais plus rapide grâce au nouveau système en ligne. Faites votre demande aujourd'hui!",
  de: "Die Passverlängerung ist jetzt mit dem neuen Online-System schneller. Bewerben Sie sich noch heute!",
  ar: "تجديد جواز السفر أصبح الآن أسرع مع النظام الجديد عبر الإنترنت. تقدم اليوم!",
  zh: "随着新在线系统的推出，护照续期现在更快了。今天就申请吧！",
  pt: "A renovação do passaporte é agora mais rápida com o novo sistema online. Candidate-se hoje!",
  ja: "新しいオンラインシステムにより、パスポートの更新が迅速になりました。今日お申し込みください！",
  ru: "Продление паспорта теперь происходит быстрее благодаря новой онлайн-системе. Подайте заявку сегодня!",
};

// Prefix labels that simulate translation (shown in UI)
// Format: "[TR:langCode] translated text"
const TRANSLATION_PREFIXES = {
  hi: "[हिंदी अनुवाद]",
  es: "[Traducción al español]",
  fr: "[Traduction française]",
  de: "[Deutsche Übersetzung]",
  ar: "[الترجمة العربية]",
  zh: "[中文翻译]",
  pt: "[Tradução portuguesa]",
  ja: "[日本語翻訳]",
  ru: "[Русский перевод]",
};

/**
 * translatePost - "translates" a post text to the target language
 * Currently returns a mock translation.
 * To make this real: replace the return value with an API call.
 *
 * @param {string} text - original post text
 * @param {string} targetLang - language code (hi, es, fr, etc.)
 * @returns {object} - { translated, targetLang, langName, isDemo }
 */
function translatePost(text, targetLang) {
  // If target is English (already in English), return as-is
  if (targetLang === "en") {
    return {
      translated: text,
      targetLang: "en",
      langName: "English",
      isDemo: false,
    };
  }

  // Check if we have a known language
  if (!LANGUAGE_NAMES[targetLang]) {
    return {
      error: `Language '${targetLang}' not supported. Supported: ${Object.keys(LANGUAGE_NAMES).join(", ")}`,
    };
  }

  // Mock translation: show prefix + truncated original + sample phrase
  // This is just for demo - replace with real API in production
  const prefix = TRANSLATION_PREFIXES[targetLang] || `[${targetLang.toUpperCase()}]`;
  const truncated = text.length > 80 ? text.substring(0, 80) + "..." : text;

  // Simulated translated output
  const mockTranslated = `${prefix} ${truncated}\n\n📌 ${SAMPLE_TRANSLATIONS[targetLang]}`;

  return {
    translated: mockTranslated,
    targetLang,
    langName: LANGUAGE_NAMES[targetLang],
    isDemo: true, // flag to show this is a demo, not real translation
    note: "This is a demo translation. In production, integrate Google Translate API or DeepL.",
  };
}

/**
 * getSupportedLanguages - returns list of all supported languages
 * @returns {object[]} - [{code, name}, ...]
 */
function getSupportedLanguages() {
  return Object.entries(LANGUAGE_NAMES).map(([code, name]) => ({ code, name }));
}

module.exports = { translatePost, getSupportedLanguages, LANGUAGE_NAMES };
