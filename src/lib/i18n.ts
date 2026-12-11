export type LanguageCode =
  | 'en'
  | 'ur'
  | 'ar'
  | 'hi'
  | 'bn'
  | 'tr'
  | 'id'
  | 'ms'
  | 'fr'
  | 'es';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe', dir: 'ltr' },
  { code: 'id', label: 'Indonesian', nativeLabel: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'ms', label: 'Malay', nativeLabel: 'Bahasa Melayu', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
];

export interface TranslationBundle {
  // Header & Landing
  navRiskEngine: string;
  navVerification: string;
  navDispatch: string;
  navWebhooks: string;
  signIn: string;
  openDashboard: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  // Dashboard Sidebar & Header
  navOverview: string;
  navOrders: string;
  navBlacklist: string;
  navBilling: string;
  navAudit: string;
  navBranding: string;
  navSettings: string;
  signOut: string;
  downloadCsv: string;
  simulateOrder: string;
  // Overview KPIs
  overviewTitle: string;
  kpiSaved: string;
  kpiReady: string;
  kpiPending: string;
  kpiHeld: string;
  latestOrders: string;
  whatsappOutbox: string;
  // Orders
  ordersTitle: string;
  approve: string;
  markRto: string;
  verifyPortal: string;
  addTag: string;
  // Blacklist
  blacklistTitle: string;
  blockNumber: string;
  addToBlacklist: string;
  // Billing
  billingTitle: string;
  currentPlan: string;
  activePlan: string;
  // Audit
  auditTitle: string;
  // Branding & Profile
  brandingTitle: string;
  // Settings
  settingsTitle: string;
  saveRules: string;
  storeCurrencyLabel: string;
  storeLanguageLabel: string;
  applyRegionalDefaults: string;
  // Customer Verification Portal
  verifyHeading: string;
  verifyCodLabel: string;
  verifyCustomerLabel: string;
  verifyPhoneLabel: string;
  verifyItemsLabel: string;
  verifyAddressLabel: string;
  verifyCityLabel: string;
  verifyOtpLabel: string;
  verifyConfirmBtn: string;
  verifyCancelBtn: string;
  verifyConfirmedTitle: string;
  verifyCancelledTitle: string;
  verifySandboxNote: string;
}

const en: TranslationBundle = {
  navRiskEngine: 'Risk Engine',
  navVerification: 'Buyer Verification',
  navDispatch: 'Dispatch Export',
  navWebhooks: 'Webhooks',
  signIn: 'Sign In',
  openDashboard: 'Open Dashboard',
  heroKicker: 'Built for Cash-on-Delivery E-Commerce Operations',
  heroTitle: 'Stop shipping fake COD orders and burning margins on RTOs',
  heroSubtitle:
    'ShieldCOD scores every Cash-on-Delivery checkout in milliseconds, triggers 1-tap WhatsApp OTP verification for risky buyers, and exports clean courier-ready manifests.',
  heroPrimaryCta: 'Launch Your Store Free',
  heroSecondaryCta: 'See how scoring works',
  navOverview: 'Overview',
  navOrders: 'Orders & Simulator',
  navBlacklist: 'RTO Blacklist',
  navBilling: 'Billing & Usage',
  navAudit: 'Audit Log',
  navBranding: 'Profile & Brand',
  navSettings: 'Store & Rules',
  signOut: 'Sign Out',
  downloadCsv: 'Download Courier CSV',
  simulateOrder: 'Simulate COD Order',
  overviewTitle: 'RTO Protection Overview',
  kpiSaved: 'Est. Shipping Saved',
  kpiReady: 'Ready to Dispatch',
  kpiPending: 'Awaiting Buyer Tap',
  kpiHeld: 'Held / Cancelled',
  latestOrders: 'Latest Scored Orders',
  whatsappOutbox: 'WhatsApp Verification Outbox',
  ordersTitle: 'Orders & Risk Queue',
  approve: 'Approve',
  markRto: 'Mark RTO & Blacklist',
  verifyPortal: 'Verify Portal',
  addTag: 'Add Tag',
  blacklistTitle: 'RTO Phone Blacklist',
  blockNumber: 'Block a Phone Number',
  addToBlacklist: 'Add to Blacklist',
  billingTitle: 'Billing & Monthly Quota',
  currentPlan: 'Current Plan',
  activePlan: 'Active Plan',
  auditTitle: 'Merchant Audit Log',
  brandingTitle: 'Profile & Store Branding',
  settingsTitle: 'Store & Risk Rules',
  saveRules: 'Save Store Rules',
  storeCurrencyLabel: 'Store Currency',
  storeLanguageLabel: 'Default Buyer & Workspace Language',
  applyRegionalDefaults: 'Apply regional high-value & RTO cost defaults',
  verifyHeading: 'Order Verification',
  verifyCodLabel: 'Cash on Delivery',
  verifyCustomerLabel: 'Customer',
  verifyPhoneLabel: 'Phone',
  verifyItemsLabel: 'Items',
  verifyAddressLabel: 'Confirm or Update Delivery Address',
  verifyCityLabel: 'City',
  verifyOtpLabel: '4-Digit Confirmation Code',
  verifyConfirmBtn: 'Confirm COD Order',
  verifyCancelBtn: 'Cancel Order',
  verifyConfirmedTitle: 'Order Verified & Ready to Ship',
  verifyCancelledTitle: 'Order Cancelled',
  verifySandboxNote: 'Sandbox Test OTP',
};

const ur: TranslationBundle = {
  navRiskEngine: 'رسک انجن',
  navVerification: 'خریدار تصدیق',
  navDispatch: 'ڈسپیچ ایکسپورٹ',
  navWebhooks: 'ویب ہکس',
  signIn: 'سائن ان',
  openDashboard: 'ڈیش بورڈ کھولیں',
  heroKicker: 'کیش آن ڈیلیوری ای کامرس برانڈز کے لیے تیار کردہ',
  heroTitle: 'جعلی COD آرڈرز اور RTO نقصانات کو شپمنٹ سے پہلے روکیں',
  heroSubtitle:
    'ShieldCOD ہر کیش آن ڈیلیوری آرڈر کو ملی سیکنڈز میں اسکور کرتا ہے، مشکوک خریداروں کو 1-ٹیپ واٹس ایپ OTP تصدیق بھیجتا ہے اور کوریئر کے لیے تیار CSV برآمد کرتا ہے۔',
  heroPrimaryCta: 'مفت اسٹور شروع کریں',
  heroSecondaryCta: 'اسکورنگ کیسے کام کرتی ہے',
  navOverview: 'جائزہ',
  navOrders: 'آرڈرز اور سمیلیٹر',
  navBlacklist: 'RTO بلیک لسٹ',
  navBilling: 'بلنگ اور کوٹہ',
  navAudit: 'آڈٹ لاگ',
  navBranding: 'پروفائل اور برانڈنگ',
  navSettings: 'اسٹور اور اصول',
  signOut: 'سائن آؤٹ',
  downloadCsv: 'کوریئر CSV ڈاؤن لوڈ',
  simulateOrder: 'COD آرڈر ٹیسٹ کریں',
  overviewTitle: 'RTO تحفظ کا جائزہ',
  kpiSaved: 'بچائی گئی شپنگ لاگت',
  kpiReady: 'ڈسپیچ کے لیے تیار',
  kpiPending: 'خریدار کی تصدیق کے منتظر',
  kpiHeld: 'روکے گئے / منسوخ',
  latestOrders: 'حالیہ اسکور شدہ آرڈرز',
  whatsappOutbox: 'واٹس ایپ تصدیقی پیغامات',
  ordersTitle: 'آرڈرز اور رسک قطار',
  approve: 'منظور کریں',
  markRto: 'RTO اور بلیک لسٹ کریں',
  verifyPortal: 'تصدیقی لنک',
  addTag: 'ٹیگ شامل کریں',
  blacklistTitle: 'RTO فون بلیک لسٹ',
  blockNumber: 'فون نمبر بلاک کریں',
  addToBlacklist: 'بلیک لسٹ میں شامل کریں',
  billingTitle: 'بلنگ اور ماہانہ کوٹہ',
  currentPlan: 'موجودہ پلان',
  activePlan: 'فعال پلان',
  auditTitle: 'مرچنٹ آڈٹ لاگ',
  brandingTitle: 'پروفائل اور اسٹور برانڈنگ',
  settingsTitle: 'اسٹور اور رسک اصول',
  saveRules: 'اسٹور اصول محفوظ کریں',
  storeCurrencyLabel: 'اسٹور کرنسی',
  storeLanguageLabel: 'خریدار اور ورک اسپیس کی زبان',
  applyRegionalDefaults: 'علاقائی ہائی ویلیو اور RTO لاگت لاگو کریں',
  verifyHeading: 'آرڈر کی تصدیق',
  verifyCodLabel: 'کیش آن ڈیلیوری',
  verifyCustomerLabel: 'خریدار',
  verifyPhoneLabel: 'فون',
  verifyItemsLabel: 'اشیاء',
  verifyAddressLabel: 'ڈیلیوری پتہ چیک یا درست کریں',
  verifyCityLabel: 'شہر',
  verifyOtpLabel: '4 ہندسوں کا تصدیقی کوڈ',
  verifyConfirmBtn: 'COD آرڈر کی تصدیق کریں',
  verifyCancelBtn: 'آرڈر منسوخ کریں',
  verifyConfirmedTitle: 'آرڈر تصدیق شدہ اور شپمنٹ کے لیے تیار ہے',
  verifyCancelledTitle: 'آرڈر منسوخ کر دیا گیا',
  verifySandboxNote: 'ٹیسٹ OTP کوڈ',
};

const ar: TranslationBundle = {
  navRiskEngine: 'محرك المخاطر',
  navVerification: 'تحقق المشتري',
  navDispatch: 'تصدير الشحن',
  navWebhooks: 'الويب هوك',
  signIn: 'تسجيل الدخول',
  openDashboard: 'فتح لوحة التحكم',
  heroKicker: 'مصمم لمتاجر الدفع عند الاستلام',
  heroTitle: 'أوقف طلبات الدفع عند الاستلام الوهمية وخسائر المرتجعات قبل الشحن',
  heroSubtitle:
    'يقوم ShieldCOD بتقييم كل طلب دفع عند الاستلام خلال أجزاء من الثانية، ويرسل رابط تحقق عبر واتساب للمشترين ذوي المخاطر، ويصدر قوائم شحن جاهزة.',
  heroPrimaryCta: 'ابدأ متجرك مجاناً',
  heroSecondaryCta: 'شاهد كيف يعمل التقييم',
  navOverview: 'نظرة عامة',
  navOrders: 'الطلبات والمحاكي',
  navBlacklist: 'القائمة السوداء',
  navBilling: 'الفوترة والاستخدام',
  navAudit: 'سجل التدقيق',
  navBranding: 'الملف والهوية',
  navSettings: 'المتجر والقواعد',
  signOut: 'تسجيل الخروج',
  downloadCsv: 'تنزيل ملف الشحن CSV',
  simulateOrder: 'محاكاة طلب COD',
  overviewTitle: 'ملخص الحماية من المرتجعات',
  kpiSaved: 'تكلفة الشحن الموفرة',
  kpiReady: 'جاهز للشحن',
  kpiPending: 'بانتظار تأكيد العميل',
  kpiHeld: 'معلق / ملغى',
  latestOrders: 'أحدث الطلبات المقيمة',
  whatsappOutbox: 'صندوق رسائل تحقق واتساب',
  ordersTitle: 'الطلبات وقائمة المخاطر',
  approve: 'اعتماد',
  markRto: 'تسجيل كمرتجع وحظر',
  verifyPortal: 'رابط التحقق',
  addTag: 'إضافة وسم',
  blacklistTitle: 'القائمة السوداء للأرقام',
  blockNumber: 'حظر رقم هاتف',
  addToBlacklist: 'إضافة إلى القائمة السوداء',
  billingTitle: 'الفوترة والحد الشهري',
  currentPlan: 'الخطة الحالية',
  activePlan: 'الخطة النشطة',
  auditTitle: 'سجل نشاط التاجر',
  brandingTitle: 'الملف الشخصي وهوية المتجر',
  settingsTitle: 'إعدادات المتجر والقواعد',
  saveRules: 'حفظ قواعد المتجر',
  storeCurrencyLabel: 'عملة المتجر',
  storeLanguageLabel: 'لغة المتجر وبوابة التحقق',
  applyRegionalDefaults: 'تطبيق الحدود الافتراضية للمنطقة',
  verifyHeading: 'تأكيد الطلب',
  verifyCodLabel: 'الدفع عند الاستلام',
  verifyCustomerLabel: 'العميل',
  verifyPhoneLabel: 'الهاتف',
  verifyItemsLabel: 'العناصر',
  verifyAddressLabel: 'تأكيد أو تعديل عنوان التوصيل',
  verifyCityLabel: 'المدينة',
  verifyOtpLabel: 'رمز التأكيد المكون من 4 أرقام',
  verifyConfirmBtn: 'تأكيد طلب الدفع عند الاستلام',
  verifyCancelBtn: 'إلغاء الطلب',
  verifyConfirmedTitle: 'تم تأكيد الطلب وهو جاهز للشحن',
  verifyCancelledTitle: 'تم إلغاء الطلب',
  verifySandboxNote: 'رمز الاختبار التجريبي',
};

const hi: TranslationBundle = {
  ...en,
  navRiskEngine: 'रिस्क इंजन',
  navVerification: 'खरीदार सत्यापन',
  navDispatch: 'डिस्पैच एक्सपोर्ट',
  signIn: 'साइन इन',
  openDashboard: 'डैशबोर्ड खोलें',
  heroKicker: 'कैश ऑन डिलीवरी ई-कॉमर्स ब्रांड्स के लिए निर्मित',
  heroTitle: 'फर्जी COD ऑर्डर और RTO नुकसान को शिपिंग से पहले रोकें',
  heroSubtitle:
    'ShieldCOD हर कैश ऑन डिलीवरी ऑर्डर को मिलीसेकंड में स्कोर करता है, संदिग्ध ग्राहकों को 1-टैप व्हाट्सएप OTP सत्यापन भेजता है और कूरियर-रेडी CSV डाउनलोड देता है।',
  heroPrimaryCta: 'मुफ़्त स्टोर शुरू करें',
  navOverview: 'सारांश',
  navOrders: 'ऑर्डर और सिम्युलेटर',
  navBlacklist: 'RTO ब्लैकलिस्ट',
  navBilling: 'बिलिंग और कोटा',
  navAudit: 'ऑडिट लॉग',
  navSettings: 'स्टोर और नियम',
  signOut: 'साइन आउट',
  downloadCsv: 'कूरियर CSV डाउनलोड',
  simulateOrder: 'COD ऑर्डर टेस्ट करें',
  overviewTitle: 'RTO सुरक्षा सारांश',
  kpiSaved: 'अनुमानित शिपिंग बचत',
  kpiReady: 'डिस्पैच के लिए तैयार',
  kpiPending: 'ग्राहक पुष्टि लंबित',
  kpiHeld: 'रोके गए / रद्द',
  ordersTitle: 'ऑर्डर और जोखिम कतार',
  approve: 'स्वीकृत करें',
  markRto: 'RTO और ब्लैकलिस्ट',
  verifyHeading: 'ऑर्डर सत्यापन',
  verifyCodLabel: 'कैश ऑन डिलीवरी',
  verifyCustomerLabel: 'ग्राहक',
  verifyPhoneLabel: 'फ़ोन',
  verifyAddressLabel: 'डिलीवरी पता जांचें या अपडेट करें',
  verifyCityLabel: 'शहर',
  verifyOtpLabel: '4-अंकीय पुष्टि कोड',
  verifyConfirmBtn: 'COD ऑर्डर की पुष्टि करें',
  verifyCancelBtn: 'ऑर्डर रद्द करें',
  verifyConfirmedTitle: 'ऑर्डर सत्यापित और शिपिंग के लिए तैयार',
  verifyCancelledTitle: 'ऑर्डर रद्द किया गया',
};

const bn: TranslationBundle = {
  ...en,
  navRiskEngine: 'রিস্ক ইঞ্জিন',
  navVerification: 'ক্রেতা যাচাই',
  navDispatch: 'ডিসপ্যাচ এক্সপোর্ট',
  signIn: 'সাইন ইন',
  openDashboard: 'ড্যাশবোর্ড খুলুন',
  heroKicker: 'ক্যাশ অন ডেলিভারি ই-কমার্স ব্র্যান্ডের জন্য তৈরি',
  heroTitle: 'ভুয়া COD অর্ডার ও RTO ক্ষতি শিপমেন্টের আগেই বন্ধ করুন',
  heroPrimaryCta: 'বিনামূল্যে শুরু করুন',
  navOverview: 'ওভারভিউ',
  navOrders: 'অর্ডার ও সিমুলেটর',
  navBlacklist: 'RTO ব্ল্যাকলিস্ট',
  navBilling: 'বিলিং ও কোটা',
  navAudit: 'অডিট লগ',
  navSettings: 'স্টোর ও নিয়ম',
  signOut: 'সাইন আউট',
  downloadCsv: 'কুরিয়ার CSV ডাউনলোড',
  simulateOrder: 'COD অর্ডার টেস্ট করুন',
  overviewTitle: 'RTO সুরক্ষা ওভারভিউ',
  kpiSaved: 'আনুমানিক শিপিং সাশ্রয়',
  kpiReady: 'ডিসপ্যাচের জন্য প্রস্তুত',
  kpiPending: 'ক্রেতার নিশ্চিতকরণ বাকি',
  kpiHeld: 'স্থগিত / বাতিল',
  verifyHeading: 'অর্ডার যাচাইকরণ',
  verifyCodLabel: 'ক্যাশ অন ডেলিভারি',
  verifyAddressLabel: 'ডেলিভারি ঠিকানা নিশ্চিত বা আপডেট করুন',
  verifyCityLabel: 'শহর',
  verifyOtpLabel: '৪-সংখ্যার নিশ্চিতকরণ কোড',
  verifyConfirmBtn: 'COD অর্ডার নিশ্চিত করুন',
  verifyCancelBtn: 'অর্ডার বাতিল করুন',
  verifyConfirmedTitle: 'অর্ডার যাচাইকৃত ও শিপমেন্টের জন্য প্রস্তুত',
  verifyCancelledTitle: 'অর্ডার বাতিল হয়েছে',
};

const tr: TranslationBundle = {
  ...en,
  navRiskEngine: 'Risk Motoru',
  navVerification: 'Alıcı Doğrulama',
  navDispatch: 'Kargo Dışa Aktar',
  signIn: 'Giriş Yap',
  openDashboard: 'Paneli Aç',
  heroKicker: 'Kapıda Ödeme E-Ticaret Markaları İçin Tasarlandı',
  heroTitle: 'Sahte kapıda ödeme siparişlerini ve iade zararlarını kargodan önce durdurun',
  heroPrimaryCta: 'Mağazanızı Ücretsiz Başlatın',
  navOverview: 'Genel Bakış',
  navOrders: 'Siparişler & Simülatör',
  navBlacklist: 'İade Kara Listesi',
  navBilling: 'Plan & Kullanım',
  navAudit: 'Denetim Kaydı',
  navSettings: 'Mağaza & Kurallar',
  signOut: 'Çıkış Yap',
  downloadCsv: 'Kargo CSV İndir',
  simulateOrder: 'COD Siparişi Simüle Et',
  overviewTitle: 'İade Koruma Özeti',
  kpiSaved: 'Tahmini Kargo Tasarrufu',
  kpiReady: 'Kargoya Hazır',
  kpiPending: 'Alıcı Onayı Bekliyor',
  kpiHeld: 'Bekletilen / İptal',
  approve: 'Onayla',
  markRto: 'İade & Kara Listeye Al',
  verifyHeading: 'Sipariş Doğrulama',
  verifyCodLabel: 'Kapıda Ödeme',
  verifyAddressLabel: 'Teslimat Adresini Onaylayın veya Güncelleyin',
  verifyCityLabel: 'Şehir',
  verifyOtpLabel: '4 Haneli Onay Kodu',
  verifyConfirmBtn: 'Kapıda Ödeme Siparişini Onayla',
  verifyCancelBtn: 'Siparişi İptal Et',
  verifyConfirmedTitle: 'Sipariş Doğrulandı ve Kargoya Hazır',
  verifyCancelledTitle: 'Sipariş İptal Edildi',
};

const id: TranslationBundle = {
  ...en,
  navRiskEngine: 'Mesin Risiko',
  navVerification: 'Verifikasi Pembeli',
  navDispatch: 'Ekspor Kurir',
  signIn: 'Masuk',
  openDashboard: 'Buka Dasbor',
  heroKicker: 'Dibangun untuk Toko E-Commerce Cash-on-Delivery',
  heroTitle: 'Hentikan pesanan COD palsu dan kerugian retur sebelum dikirim',
  heroPrimaryCta: 'Mulai Gratis Sekarang',
  navOverview: 'Ringkasan',
  navOrders: 'Pesanan & Simulator',
  navBlacklist: 'Daftar Hitam RTO',
  navBilling: 'Tagihan & Kuota',
  navAudit: 'Log Audit',
  navSettings: 'Toko & Aturan',
  signOut: 'Keluar',
  downloadCsv: 'Unduh CSV Kurir',
  simulateOrder: 'Simulasi Pesanan COD',
  overviewTitle: 'Ringkasan Proteksi RTO',
  kpiSaved: 'Estimasi Ongkir Dihemat',
  kpiReady: 'Siap Dikirim',
  kpiPending: 'Menunggu Konfirmasi',
  kpiHeld: 'Ditahan / Dibatalkan',
  approve: 'Setujui',
  markRto: 'Tandai RTO & Blokir',
  verifyHeading: 'Verifikasi Pesanan',
  verifyCodLabel: 'Bayar di Tempat (COD)',
  verifyAddressLabel: 'Konfirmasi atau Perbarui Alamat Pengiriman',
  verifyCityLabel: 'Kota',
  verifyOtpLabel: 'Kode Konfirmasi 4 Digit',
  verifyConfirmBtn: 'Konfirmasi Pesanan COD',
  verifyCancelBtn: 'Batalkan Pesanan',
  verifyConfirmedTitle: 'Pesanan Terverifikasi & Siap Dikirim',
  verifyCancelledTitle: 'Pesanan Dibatalkan',
};

const ms: TranslationBundle = {
  ...en,
  navRiskEngine: 'Enjin Risiko',
  navVerification: 'Pengesahan Pembeli',
  navDispatch: 'Eksport Kurier',
  signIn: 'Log Masuk',
  openDashboard: 'Buka Papan Pemuka',
  heroKicker: 'Dibina untuk Jenama E-Dagang Bayar Masa Terima (COD)',
  heroTitle: 'Hentikan pesanan COD palsu dan kerugian pulangan sebelum penghantaran',
  heroPrimaryCta: 'Lancarkan Kedai Percuma',
  navOverview: 'Ringkasan',
  navOrders: 'Pesanan & Simulator',
  navBlacklist: 'Senarai Hitam RTO',
  navBilling: 'Bil & Kuota',
  navAudit: 'Log Audit',
  navSettings: 'Kedai & Peraturan',
  signOut: 'Log Keluar',
  downloadCsv: 'Muat Turun CSV Kurier',
  simulateOrder: 'Simulasi Pesanan COD',
  overviewTitle: 'Ringkasan Perlindungan RTO',
  kpiSaved: 'Anggaran Penjimatan Pos',
  kpiReady: 'Sedia Dihantar',
  kpiPending: 'Menunggu Pengesahan',
  kpiHeld: 'Ditahan / Dibatalkan',
  verifyHeading: 'Pengesahan Pesanan',
  verifyCodLabel: 'Bayar Masa Terima (COD)',
  verifyAddressLabel: 'Sahkan atau Kemas Kini Alamat Penghantaran',
  verifyCityLabel: 'Bandar',
  verifyOtpLabel: 'Kod Pengesahan 4 Digit',
  verifyConfirmBtn: 'Sahkan Pesanan COD',
  verifyCancelBtn: 'Batalkan Pesanan',
  verifyConfirmedTitle: 'Pesanan Disahkan & Sedia Dihantar',
  verifyCancelledTitle: 'Pesanan Dibatalkan',
};

const fr: TranslationBundle = {
  ...en,
  navRiskEngine: 'Moteur de Risque',
  navVerification: 'Vérification Client',
  navDispatch: 'Export Expédition',
  signIn: 'Connexion',
  openDashboard: 'Ouvrir le Tableau',
  heroKicker: 'Conçu pour le E-Commerce Paiement à la Livraison',
  heroTitle: 'Stoppez les fausses commandes COD et les pertes liées aux retours',
  heroPrimaryCta: 'Lancer Votre Boutique',
  navOverview: 'Aperçu',
  navOrders: 'Commandes & Simulateur',
  navBlacklist: 'Liste Noire RTO',
  navBilling: 'Abonnement & Quota',
  navAudit: 'Journal d’Audit',
  navSettings: 'Boutique & Règles',
  signOut: 'Déconnexion',
  downloadCsv: 'Télécharger CSV Transporteur',
  simulateOrder: 'Simuler Commande COD',
  overviewTitle: 'Protection Anti-Retours COD',
  kpiSaved: 'Frais de Port Économisés',
  kpiReady: 'Prêt à Expédier',
  kpiPending: 'En Attente Client',
  kpiHeld: 'Bloquées / Annulées',
  approve: 'Approuver',
  markRto: 'Marquer RTO & Bloquer',
  verifyHeading: 'Vérification de Commande',
  verifyCodLabel: 'Paiement à la livraison',
  verifyAddressLabel: 'Confirmer ou corriger l’adresse de livraison',
  verifyCityLabel: 'Ville',
  verifyOtpLabel: 'Code de confirmation à 4 chiffres',
  verifyConfirmBtn: 'Confirmer la commande COD',
  verifyCancelBtn: 'Annuler la commande',
  verifyConfirmedTitle: 'Commande Vérifiée et Prête à Expédier',
  verifyCancelledTitle: 'Commande Annulée',
};

const es: TranslationBundle = {
  ...en,
  navRiskEngine: 'Motor de Riesgo',
  navVerification: 'Verificación',
  navDispatch: 'Exportar Envío',
  signIn: 'Iniciar Sesión',
  openDashboard: 'Abrir Panel',
  heroKicker: 'Diseñado para Tiendas de Pago Contra Entrega',
  heroTitle: 'Detén pedidos falsos contra entrega y pérdidas por devoluciones',
  heroPrimaryCta: 'Crear Tienda Gratis',
  navOverview: 'Resumen',
  navOrders: 'Pedidos y Simulador',
  navBlacklist: 'Lista Negra RTO',
  navBilling: 'Plan y Cuota',
  navAudit: 'Registro de Auditoría',
  navSettings: 'Tienda y Reglas',
  signOut: 'Cerrar Sesión',
  downloadCsv: 'Descargar CSV Courier',
  simulateOrder: 'Simular Pedido COD',
  overviewTitle: 'Resumen de Protección RTO',
  kpiSaved: 'Envíos Ahorrados Est.',
  kpiReady: 'Listos para Enviar',
  kpiPending: 'Esperando Confirmación',
  kpiHeld: 'Retenidos / Cancelados',
  approve: 'Aprobar',
  markRto: 'Marcar RTO y Bloquear',
  verifyHeading: 'Verificación de Pedido',
  verifyCodLabel: 'Pago contra entrega',
  verifyAddressLabel: 'Confirmar o actualizar dirección de entrega',
  verifyCityLabel: 'Ciudad',
  verifyOtpLabel: 'Código de confirmación de 4 dígitos',
  verifyConfirmBtn: 'Confirmar Pedido COD',
  verifyCancelBtn: 'Cancelar Pedido',
  verifyConfirmedTitle: 'Pedido Verificado y Listo para Enviar',
  verifyCancelledTitle: 'Pedido Cancelado',
};

const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en,
  ur,
  ar,
  hi,
  bn,
  tr,
  id,
  ms,
  fr,
  es,
};

export function normalizeLanguage(code?: string | null): LanguageCode {
  const lower = (code || 'en').toLowerCase() as LanguageCode;
  return lower in TRANSLATIONS ? lower : 'en';
}

export function getTranslations(code?: string | null): TranslationBundle {
  return TRANSLATIONS[normalizeLanguage(code)];
}

export function getLanguageDir(code?: string | null): 'ltr' | 'rtl' {
  const norm = normalizeLanguage(code);
  return SUPPORTED_LANGUAGES.find((l) => l.code === norm)?.dir ?? 'ltr';
}

export function formatVerificationWhatsAppPrompt(params: {
  language: string;
  customerName: string;
  externalOrderId: string;
  formattedAmount: string;
  storeName: string;
  verifyUrl: string;
  otpCode: string;
}): string {
  const lang = normalizeLanguage(params.language);
  switch (lang) {
    case 'ur':
      return `سلام ${params.customerName}، براہ کرم ${params.storeName} سے اپنا COD آرڈر #${params.externalOrderId} (${params.formattedAmount}) کنفرم کریں: ${params.verifyUrl} (کوڈ: ${params.otpCode})`;
    case 'ar':
      return `مرحباً ${params.customerName}، يرجى تأكيد طلب الدفع عند الاستلام #${params.externalOrderId} (${params.formattedAmount}) من ${params.storeName}: ${params.verifyUrl} (الرمز: ${params.otpCode})`;
    case 'hi':
      return `नमस्ते ${params.customerName}, कृपया ${params.storeName} से अपना COD ऑर्डर #${params.externalOrderId} (${params.formattedAmount}) कन्फ़र्म करें: ${params.verifyUrl} (कोड: ${params.otpCode})`;
    case 'bn':
      return `হ্যালো ${params.customerName}, অনুগ্রহ করে ${params.storeName} থেকে আপনার COD অর্ডার #${params.externalOrderId} (${params.formattedAmount}) নিশ্চিত করুন: ${params.verifyUrl} (কোড: ${params.otpCode})`;
    case 'tr':
      return `Merhaba ${params.customerName}, lütfen ${params.storeName} mağazasındaki #${params.externalOrderId} (${params.formattedAmount}) kapıda ödeme siparişinizi onaylayın: ${params.verifyUrl} (Kod: ${params.otpCode})`;
    case 'id':
      return `Halo ${params.customerName}, mohon konfirmasi pesanan COD #${params.externalOrderId} (${params.formattedAmount}) dari ${params.storeName}: ${params.verifyUrl} (Kode: ${params.otpCode})`;
    case 'ms':
      return `Hai ${params.customerName}, sila sahkan pesanan COD #${params.externalOrderId} (${params.formattedAmount}) daripada ${params.storeName}: ${params.verifyUrl} (Kod: ${params.otpCode})`;
    case 'fr':
      return `Bonjour ${params.customerName}, veuillez confirmer votre commande COD #${params.externalOrderId} (${params.formattedAmount}) chez ${params.storeName} : ${params.verifyUrl} (Code : ${params.otpCode})`;
    case 'es':
      return `Hola ${params.customerName}, confirma tu pedido contra entrega #${params.externalOrderId} (${params.formattedAmount}) de ${params.storeName}: ${params.verifyUrl} (Código: ${params.otpCode})`;
    default:
      return `Hi ${params.customerName}, please confirm your COD order #${params.externalOrderId} (${params.formattedAmount}) from ${params.storeName}. Tap to confirm: ${params.verifyUrl} (Code: ${params.otpCode})`;
  }
}
