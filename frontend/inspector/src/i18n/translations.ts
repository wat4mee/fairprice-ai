import { newAlphabetDictionary, type BaseLang, type UiLang } from '../../../shared/uzbek';
import { SELLER_TRANSLATIONS, type SellerCopy } from "./seller";

export type Lang = UiLang;

export type NavTab = "overview" | "cases" | "messages" | "commissions" | "stores" | "ai_quality";

export interface TranslationDict {
  seller: SellerCopy;
  appTitle: string;
  skipToContent: string;
  kicker: string;
  demoBadge: string;
  toStorefront: string;
  langGroupLabel: string;
  navLabel: string;
  tabs: Record<NavTab, string>;
  statuses: {
    FACT: string;
    SIGNAL: string;
    INSUFFICIENT_DATA: string;
    NORMAL: string;
  };
  statusLabels: {
    boxTitle: string;
    factDetail: string;
    signalDetail: string;
    insufficientDetail: string;
    normalDetail: string;
  };
  caseKinds: Record<
    string,
    {
      eyebrow: string;
      title: string;
    }
  >;
  sections: {
    chartTag: string;
    chartMetaPrefix: string;
    chartPaymentTerm: string;
    evidenceTag: string;
    evidenceHeading: string;
    decisionTag: string;
  };
  chart: {
    beforePromo: string;
    claimedOld: string;
    historyMin: string;
    promoStarted: string;
    promoStartedDate: string;
    insufficientTitle: string;
    insufficientBody: string;
    emptyBody: string;
    hoverPrompt: string;
    selectedPoint: string;
  };
  evidenceLabels: {
    promoPrice: string;
    promoStartDate: string;
    claimedOldPrice: string;
    min30Days: string;
    oldPrice: string;
    newPrice: string;
    increasePct: string;
    observedAt: string;
    leadHours: string;
    medianPrice: string;
    deviationPct: string;
    stores: string;
    coverageDays: string;
    reasonCode: string;
    stockLeft: string;
    inCarts: string;
    observationHours: string;
    snapshotsCount: string;
    cartsFrozen: string;
    baseCashPrice: string;
    monthlyInstallment: string;
    installmentMonths: string;
    installmentTotal: string;
    installmentOverpay: string;
    installmentMarkupPct: string;
  };
  actions: {
    confirm: string;
    reject: string;
    submitting: string;
    pdfLink: string;
    pdfUnavailable: string;
    confirmedNotice: string;
    rejectedNotice: string;
    confirmedLocal: string;
    rejectedLocal: string;
    actionError: string;
  };
  footer: {
    sourceLabel: string;
    demoNote: string;
  };
  queue: {
    title: string;
    all: string;
    fact: string;
    signal: string;
    insufficient: string;
    emptyFiltered: string;
    countLabel: string;
  };
  states: {
    loadingEyebrow: string;
    loadingTitle: string;
    loadingBody: string;
    emptyEyebrow: string;
    emptyTitle: string;
    emptyBody: string;
    errorEyebrow: string;
    errorTitle: string;
    errorBody: string;
    retry: string;
  };
  overview: {
    eyebrow: string;
    title: string;
    subtitle: string;
    kpiIndex: string;
    kpiClean: string;
    kpiViolations: string;
    kpiNotices: string;
    formulaNote: string;
  };
  commissions: {
    eyebrow: string;
    title: string;
    subtitle: string;
    historyHeading: string;
    noticesHeading: string;
    marketplaceCol: string;
    dateCol: string;
    rateCol: string;
    statusCol: string;
    actionCol: string;
    noData: string;
  };
  stores: {
    eyebrow: string;
    title: string;
    subtitle: string;
    storeCol: string;
    offersCol: string;
    violationsCol: string;
    factorCol: string;
  };
  aiQuality: {
    eyebrow: string;
    title: string;
    subtitle: string;
    unavailableTitle: string;
    unavailableBody: string;
    labeledLabel: string;
    precisionLabel: string;
    recallLabel: string;
    f1Label: string;
    f15Label: string;
    syntheticNote: string;
    byKindTitle: string;
    kindCol: string;
    expectedCol: string;
    foundCol: string;
    matchingTitle: string;
    methodCol: string;
    coverageCol: string;
    robustTitle: string;
    robustNote: string;
    sensTitle: string;
    thresholdCol: string;
    valueCol: string;
    currentLabel: string;
    groundingNote: string;
  };
  messages: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ruleDisclaimer: string;
    oneWayNotice: string;
    refreshBtn: string;
    refreshing: string;
    sendersHeading: string;
    unreadLabel: string;
    markRead: string;
    senderMarketplace: string;
    senderSeller: string;
    syntheticBrandBadge: string;
    noticeKindCommission: string;
    noticeKindPrice: string;
    categoryLabel: string;
    changeLabel: string;
    submittedAtLabel: string;
    effectiveAtLabel: string;
    reasonLabel: string;
    deadlineTitle: string;
    deadlineRuleHint: string;
    deadlineOnTime: string;
    deadlineLate: string;
    deadlineUnknownStatus: string;
    deadlineMissing: string;
    deadlineUnknownHint: string;
    deadlineCountdownLabel: string;
    deadlineExpiredLabel: string;
    deadlineDayShort: string;
    openCase: string;
    openCommissions: string;
    openStores: string;
    emptyThread: string;
  };
  search: {
    placeholder: string;
    ariaLabel: string;
    clearLabel: string;
    noResults: string;
    typeCase: string;
    typeProduct: string;
    typeNotice: string;
    typeStore: string;
    typeMarketplace: string;
    noCasesMeta: string;
  };
  catalog: {
    eyebrow: string;
    noCasesBadge: string;
    noCasesDetail: string;
    offersHeading: string;
    relatedCasesHeading: string;
    offersCountLabel: string;
    fromPrice: string;
    openInConsumer: string;
    backToCases: string;
    storeCol: string;
    priceCol: string;
    unitPriceCol: string;
    statusCol: string;
    loadingDetail: string;
  };
  otherStores: {
    sectionTag: string;
    heading: string;
    storeCol: string;
    priceCol: string;
    diffCol: string;
    promoCol: string;
    ratingCol: string;
    lowestBadge: string;
    currentStoreBadge: string;
    promoReal: string;
    promoSuspicious: string;
    promoFake: string;
    loading: string;
    empty: string;
    noProduct: string;
    error: string;
    retry: string;
  };
  notifications: {
    bellLabel: string;
    bellUnreadLabel: string;
    prefix: string;
    violationPrefix: string;
    commissionWord: string;
    priceWord: string;
    dismissLabel: string;
  };
  noticeStatuses: Record<string, string>;
  currencyUnit: string;
}

const BASE_TRANSLATIONS: Record<BaseLang, TranslationDict> = {
  uz: {
    seller: SELLER_TRANSLATIONS.uz,
    appTitle: "Fair Price — Raqobat / Inspektor",
    skipToContent: "Asosiy tarkibga o‘tish",
    kicker: "RAQOBAT  /  INSPEKTOR",
    demoBadge: "Sintetik ma’lumotlar",
    toStorefront: "Vitrinaga",
    langGroupLabel: "Tilni tanlash",
    navLabel: "Inspektor bo‘limlari",
    tabs: {
      overview: "Umumiy ko‘rinish",
      cases: "Holatlar",
      messages: "Xabarlar",
      commissions: "Komissiyalar",
      stores: "Do‘konlar",
      ai_quality: "AI sifati",
    },
    statuses: {
      FACT: "FACT",
      SIGNAL: "SIGNAL",
      INSUFFICIENT_DATA: "INSUFFICIENT_DATA",
      NORMAL: "NORMAL",
    },
    statusLabels: {
      boxTitle: "HOLAT",
      factDetail: "FACT · narx farqi",
      signalDetail: "SIGNAL · qo‘shimcha tekshiruv",
      insufficientDetail: "MA’LUMOT YETARLI EMAS",
      normalDetail: "NORMAL · me’yorida",
    },
    caseKinds: {
      FAKE_DISCOUNT: {
        eyebrow: "TEKSHIRUV / SOXTA AKSIYA",
        title: "Oshirilgan narxdan chegirma",
      },
      NO_NOTICE_INCREASE: {
        eyebrow: "TEKSHIRUV / NARX OSHISHI",
        title: "Xabarnomasiz narx oshirish",
      },
      NOTICE_TOO_LATE: {
        eyebrow: "TEKSHIRUV / XABAR MUDDATI",
        title: "Kechiktirilgan narx xabarnomasi",
      },
      NO_NOTICE_COMMISSION: {
        eyebrow: "TEKSHIRUV / KOMISSIYA",
        title: "Xabarnomasiz komissiya oshishi",
      },
      SYNC_INCREASE: {
        eyebrow: "SIGNAL / SINXRON OSHISH",
        title: "Bir vaqtdagi narx ko‘tarilishi",
      },
      PRICE_ANOMALY: {
        eyebrow: "SIGNAL / ANOMALIYA",
        title: "Narx noodatiy oshgan · tekshirish kerak",
      },
      PRICE_GOUGING: {
        eyebrow: "SIGNAL / NARX FARQI",
        title: "Narx noodatiy oshgan · tekshirish kerak",
      },
      FAKE_SCARCITY: {
        eyebrow: "SIGNAL / QOLDIQ KUZATUVI",
        title: "Kam qoldiq belgisi · tekshirish kerak",
      },
      INSTALLMENT_MARKUP: {
        eyebrow: "SIGNAL / MUDDATLI TO‘LOV",
        title: "Muddatli to‘lov ustamasi · tekshirish kerak",
      },
      INSUFFICIENT_DATA: {
        eyebrow: "TEKSHIRUV / MA’LUMOT YETISHMAYDI",
        title: "Kuzatuv tarixi to‘liq emas",
      },
    },
    sections: {
      chartTag: "01 / NARX TARIXI",
      chartMetaPrefix: "KUN",
      chartPaymentTerm: "NAQD TO‘LOV",
      evidenceTag: "02 / DALILLAR",
      evidenceHeading: "Qaror uchun asos",
      decisionTag: "03 / INSPEKTOR QARORI",
    },
    chart: {
      beforePromo: "AKSIYADAN OLDIN",
      claimedOld: "Do‘kon ko‘rsatgan eski narx",
      historyMin: "Tarixdagi eng past narx",
      promoStarted: "Aksiya boshlandi",
      promoStartedDate: "Qayd etilgan sana",
      insufficientTitle: "Tasdiqlangan narx tarixi yetarli emas",
      insufficientBody:
        "Ushbu holat bo‘yicha 30 kunlik uzluksiz narx qatori mavjud emas. Tizim yetishmayotgan narxlarni o‘ylab topmaydi va avtomatik ayblov qo‘ymaydi.",
      emptyBody: "Ushbu holat uchun kunlik narx dinamikasi API tomonidan taqdim etilmagan.",
      hoverPrompt: "Nuqtaga kursor olib boring yoki o‘q tugmalari bilan tanlang",
      selectedPoint: "Tanlangan nuqta",
    },
    evidenceLabels: {
      promoPrice: "Aksiyadagi narx",
      promoStartDate: "Aksiya boshlangan sana",
      claimedOldPrice: "Ko‘rsatilgan eski narx",
      min30Days: "30 kunlik minimum",
      oldPrice: "Oldingi narx",
      newPrice: "Yangi narx",
      increasePct: "Oshish foizi",
      observedAt: "Qayd etilgan vaqt",
      leadHours: "Xabar berish muddati",
      medianPrice: "Bozor medianasi",
      deviationPct: "Medianadan chetlanish",
      stores: "Qamrab olingan do‘konlar",
      coverageDays: "Kuzatuv davri",
      reasonCode: "Cheklov sababi",
      stockLeft: "Qoldiq soni",
      inCarts: "Savatlardagi soni",
      observationHours: "Kuzatuv davomiyligi",
      snapshotsCount: "Kuzatuv nuqtalari",
      cartsFrozen: "Savat ko‘rsatkichi o‘zgarmagan",
      baseCashPrice: "Oddiy narx",
      monthlyInstallment: "Oylik to‘lov",
      installmentMonths: "Muddat (oy)",
      installmentTotal: "Jami to‘lov",
      installmentOverpay: "Ortiqcha to‘lov",
      installmentMarkupPct: "Ustama foizi",
    },
    actions: {
      confirm: "Tasdiqlash",
      reject: "Rad etish",
      submitting: "Saqlanmoqda…",
      pdfLink: "PDF protokolini yuklash ↗",
      pdfUnavailable: "PDF protokoli ushbu holat uchun mavjud emas",
      confirmedNotice: "Qaror serverga saqlandi: tasdiqlandi (POST /demo/notices/{id}/review).",
      rejectedNotice: "Qaror serverga saqlandi: rad etildi (POST /demo/notices/{id}/review).",
      confirmedLocal:
        "Ushbu holat uchun serverda saqlash yo‘lagi mavjud emas; tasdiq faqat joriy sessiyada belgilandi.",
      rejectedLocal:
        "Ushbu holat uchun serverda saqlash yo‘lagi mavjud emas; rad etish faqat joriy sessiyada belgilandi.",
      actionError: "Qarorni yuborib bo‘lmadi",
    },
    footer: {
      sourceLabel: "MANBA / FAIR PRICE SINTETIK MA’LUMOTLARI",
      demoNote: "Sintetik ma’lumotlar · Fair Price API",
    },
    queue: {
      title: "Holatlar navbati",
      all: "Barchasi",
      fact: "FACT",
      signal: "SIGNAL",
      insufficient: "Ma’lumot yetarli emas",
      emptyFiltered: "Tanlangan filtr bo‘yicha holat topilmadi.",
      countLabel: "ta holat",
    },
    states: {
      loadingEyebrow: "HOLATLAR YUKLANMOQDA",
      loadingTitle: "Ma’lumotlar olinmoqda…",
      loadingBody: "Fair Price serveridan narx tarixi va dalillar yuklanmoqda.",
      emptyEyebrow: "NAVBAT BO‘SH",
      emptyTitle: "Tekshiruv uchun holat topilmadi",
      emptyBody: "Hozircha tasdiqlash yoki ko‘rib chiqish uchun ochiq yozuvlar yo‘q.",
      errorEyebrow: "ALOQA XATOSI",
      errorTitle: "Server ma’lumotini yuklab bo‘lmadi",
      errorBody: "API javob bermadi. Lokal server ishlayotganini tekshiring va qayta urinib ko‘ring.",
      retry: "Qayta urinish",
    },
    overview: {
      eyebrow: "UMUMIY KO‘RINISH / MONITORING",
      title: "Narx intizomi holati",
      subtitle: "Sintetik do‘konlar tarmog‘i bo‘yicha kunlik kuzatuv ko‘rsatkichlari.",
      kpiIndex: "Halol takliflar indeksi",
      kpiClean: "Me’yordagi takliflar",
      kpiViolations: "Aniqlangan holatlar",
      kpiNotices: "Narx xabarnomalari",
      formulaNote: "Formula",
    },
    commissions: {
      eyebrow: "MARKETPLACE KOMISSIYALARI",
      title: "Komissiya stavkalari va xabarnomalar",
      subtitle: "Savdo maydonchalarining komissiya o‘zgarishlari tarixi.",
      historyHeading: "Stavkalar tarixi",
      noticesHeading: "Komissiya xabarnomalari",
      marketplaceCol: "Maydoncha",
      dateCol: "Sana",
      rateCol: "Stavka",
      statusCol: "Holat",
      actionCol: "Qaror",
      noData: "Komissiya yozuvlari topilmadi.",
    },
    stores: {
      eyebrow: "DO‘KONLAR REESTRI",
      title: "Kuzatuvdagi savdo tarmoqlari",
      subtitle: "Har bir do‘kon bo‘yicha faol takliflar va aniqlangan holatlar soni.",
      storeCol: "Do‘kon",
      offersCol: "Takliflar",
      violationsCol: "Holatlar",
      factorCol: "Narx darajasi",
    },
    aiQuality: {
      eyebrow: "MODEL SIFATI / METRIKALAR",
      title: "Inspektor belgilashi asosidagi aniqlik",
      subtitle: "Tizim ko‘rsatkichlari sintetik bazadagi atayin joylangan buzilishlar (javoblar varag‘i) bo‘yicha hisoblanadi.",
      unavailableTitle: "Jonli metrika ulanmagan",
      unavailableBody:
        "Sintetik ma’lumotlar muhitida model sifat ko‘rsatkichlari to‘qib chiqarilmaydi. Asosiy /demo/metrics yo‘lagi mavjud bo‘lganda haqiqiy raqamlar ko‘rsatiladi.",
      labeledLabel: "Belgilangan holatlar",
      precisionLabel: "Precision",
      recallLabel: "Recall",
      f1Label: "F1",
      f15Label: "F1.5",
      syntheticNote: "Sintetik namoyish ma’lumoti: buzilishlar generator tomonidan atayin joylangan, shuning uchun 100% — qoidalar to‘g‘ri ishlashining tekshiruvi, haqiqiy bozordagi aniqlik emas.",
      byKindTitle: "Buzilish turi",
      kindCol: "Buzilish turi",
      expectedCol: "Kutilgan",
      foundCol: "Topilgan",
      matchingTitle: "Tovarlarni moslashtirish (bir xil tovar turli do‘konlarda)",
      methodCol: "Usul",
      coverageCol: "Qamrov",
      robustTitle: "Boshqa 10 ta tasodifiy bazada tekshiruv",
      robustNote: "Qoidalar generatorning 10 ta boshqa tasodifiy bazasida (boshqa narx, do‘kon va buzilish joylari) qayta sinaldi: {tp} ta topildi, {fp} ta xato signal, {fn} ta o‘tkazib yuborildi.",
      sensTitle: "Chegara sezgirligi",
      thresholdCol: "Chegara",
      valueCol: "Qiymat",
      currentLabel: "Hozirgi",
      groundingNote: "Gemini matnlari tekshiruvdan o‘tdi: {g} / {t} (qolgani shablon).",
    },
    messages: {
      eyebrow: "KIRUVCHI XABARNOMALAR / 48 SOAT TAKLIFI",
      title: "Sotuvchi va marketplace xabarnomalari",
      subtitle: "Kelajakdagi komissiya va narx o‘zgarishlari haqida kiruvchi xabarnomalar oqimi.",
      ruleDisclaimer:
        "Loyiha taklifi: kamida 48 soat oldin xabar berish (amaldagi qonuniy me’yor emas).",
      oneWayNotice: "Faqat kiruvchi rasmiy bildirishnomalar · javob yozish oynasi yo‘q",
      refreshBtn: "Yangilash",
      refreshing: "Yangilanmoqda…",
      sendersHeading: "Yuboruvchilar",
      unreadLabel: "Yangi",
      markRead: "O‘qilgan deb belgilash",
      senderMarketplace: "Marketplace",
      senderSeller: "Sotuvchi",
      syntheticBrandBadge: "Shartli ssenariy, real ma’lumot emas",
      noticeKindCommission: "Komissiya o‘zgarishi",
      noticeKindPrice: "Narx o‘zgarishi",
      categoryLabel: "Toifa",
      changeLabel: "O‘zgarish",
      submittedAtLabel: "Yuborilgan",
      effectiveAtLabel: "Kuchga kirishi",
      reasonLabel: "Sabab",
      deadlineTitle: "DEDLAYN",
      deadlineRuleHint: "kuchga kirish − 48 soat",
      deadlineOnTime: "O‘z vaqtida",
      deadlineLate: "Kechikish bilan",
      deadlineUnknownStatus: "Holat noma’lum",
      deadlineMissing: "Dedlayn ko‘rsatilmagan",
      deadlineUnknownHint:
        "Yuborilgan sana ko‘rsatilmagani uchun muddatga rioya qilinishi aniqlanmadi.",
      deadlineCountdownLabel: "Dedlayngacha",
      deadlineExpiredLabel: "Muddat tugagan",
      deadlineDayShort: "k",
      openCase: "Ish kartasiga →",
      openCommissions: "Komissiyalarga →",
      openStores: "Do‘konlar ro‘yxatiga →",
      emptyThread: "Ushbu yuboruvchi uchun xabarnomalar topilmadi.",
    },
    search: {
      placeholder: "Qidirish: do‘kon, tovar, №…",
      ariaLabel: "Kabinet bo‘yicha qidiruv",
      clearLabel: "Tozalash",
      noResults: "Hech narsa topilmadi",
      typeCase: "Holat",
      typeProduct: "Tovar",
      typeNotice: "Xabarnoma",
      typeStore: "Do‘kon",
      typeMarketplace: "Marketplace",
      noCasesMeta: "Qoidabuzarliksiz",
    },
    catalog: {
      eyebrow: "KATALOG / TOVAR KARTASI",
      noCasesBadge: "NORMAL · holat yo‘q",
      noCasesDetail:
        "Ushbu tovar bo‘yicha qayd etilgan holatlar va ogohlantirishlar yo‘q. Quyida do‘konlar takliflari va narx dinamikasi ko‘rsatilgan.",
      offersHeading: "Do‘konlar takliflari",
      relatedCasesHeading: "Bog‘langan holatlar",
      offersCountLabel: "taklif",
      fromPrice: "dan",
      openInConsumer: "Xaridor vitrinasida ochish ↗",
      backToCases: "← Holatlar navbatiga qaytish",
      storeCol: "Do‘kon",
      priceCol: "Narx",
      unitPriceCol: "Birlik narxi",
      statusCol: "Holat",
      loadingDetail: "Narx tarixi yuklanmoqda…",
    },
    otherStores: {
      sectionTag: "BOZOR TAQQOSLASH",
      heading: "Boshqa do‘konlardagi narxlar",
      storeCol: "Do‘kon",
      priceCol: "Narx",
      diffCol: "Farq",
      promoCol: "Aksiya",
      ratingCol: "Reyting",
      lowestBadge: "Eng arzon",
      currentStoreBadge: "Ushbu holat",
      promoReal: "Haqiqiy",
      promoSuspicious: "Shubhali",
      promoFake: "Soxta",
      loading: "Boshqa do‘konlar takliflari yuklanmoqda…",
      empty: "Ushbu tovar bo‘yicha boshqa do‘kon takliflari topilmadi.",
      noProduct: "Bu holat aniq tovarga bog‘lanmagan.",
      error: "Boshqa do‘konlar takliflarini yuklab bo‘lmadi.",
      retry: "Qayta urinish",
    },
    notifications: {
      bellLabel: "Xabarlar",
      bellUnreadLabel: "Xabarlar, o‘qilmagan: {count}",
      prefix: "Yangi xabarnoma",
      violationPrefix: "Yangi tekshiruv signali",
      commissionWord: "komissiya",
      priceWord: "narx",
      dismissLabel: "Yopish",
    },
    noticeStatuses: {
      PENDING: "Tekshiruvda",
      APPROVED: "Tasdiqlangan",
      REJECTED: "Rad etilgan",
      SUSPICIOUS: "Shubhali",
    },
    currencyUnit: "so‘m",
  },
  ru: {
    seller: SELLER_TRANSLATIONS.ru,
    appTitle: "Fair Price — Конкуренция / Инспектор",
    skipToContent: "Перейти к основному содержанию",
    kicker: "КОНКУРЕНЦИЯ  /  ИНСПЕКТОР",
    demoBadge: "Синтетические данные",
    toStorefront: "К витрине",
    langGroupLabel: "Выбор языка",
    navLabel: "Разделы инспектора",
    tabs: {
      overview: "Обзор",
      cases: "Кейсы",
      messages: "Чат",
      commissions: "Комиссии",
      stores: "Магазины",
      ai_quality: "Качество AI",
    },
    statuses: {
      FACT: "FACT",
      SIGNAL: "SIGNAL",
      INSUFFICIENT_DATA: "INSUFFICIENT_DATA",
      NORMAL: "NORMAL",
    },
    statusLabels: {
      boxTitle: "СТАТУС",
      factDetail: "FACT · разница цен",
      signalDetail: "SIGNAL · нужна проверка",
      insufficientDetail: "НЕДОСТАТОЧНО ДАННЫХ",
      normalDetail: "NORMAL · без нарушений",
    },
    caseKinds: {
      FAKE_DISCOUNT: {
        eyebrow: "ПРОВЕРКА / ФЕЙКОВАЯ СКИДКА",
        title: "Скидка от завышенной цены",
      },
      NO_NOTICE_INCREASE: {
        eyebrow: "ПРОВЕРКА / РОСТ ЦЕНЫ",
        title: "Повышение цены без уведомления",
      },
      NOTICE_TOO_LATE: {
        eyebrow: "ПРОВЕРКА / СРОК УВЕДОМЛЕНИЯ",
        title: "Позднее уведомление о цене",
      },
      NO_NOTICE_COMMISSION: {
        eyebrow: "ПРОВЕРКА / КОМИССИЯ",
        title: "Повышение комиссии без уведомления",
      },
      SYNC_INCREASE: {
        eyebrow: "SIGNAL / СИНХРОННЫЙ РОСТ",
        title: "Одновременное повышение цен",
      },
      PRICE_ANOMALY: {
        eyebrow: "SIGNAL / АНОМАЛИЯ",
        title: "Необычный рост · стоит проверить",
      },
      PRICE_GOUGING: {
        eyebrow: "SIGNAL / ОТКЛОНЕНИЕ ЦЕНЫ",
        title: "Необычный рост · стоит проверить",
      },
      FAKE_SCARCITY: {
        eyebrow: "SIGNAL / ОСТАТОК",
        title: "Неизменный низкий остаток · стоит проверить",
      },
      INSTALLMENT_MARKUP: {
        eyebrow: "SIGNAL / РАССРОЧКА",
        title: "Наценка при рассрочке · стоит проверить",
      },
      INSUFFICIENT_DATA: {
        eyebrow: "ПРОВЕРКА / НЕХВАТКА ДАННЫХ",
        title: "Неполная история наблюдений",
      },
    },
    sections: {
      chartTag: "01 / ИСТОРИЯ ЦЕНЫ",
      chartMetaPrefix: "ДНЕЙ",
      chartPaymentTerm: "НАЛИЧНАЯ ОПЛАТА",
      evidenceTag: "02 / ДОКАЗАТЕЛЬСТВА",
      evidenceHeading: "Основание для решения",
      decisionTag: "03 / РЕШЕНИЕ ИНСПЕКТОРА",
    },
    chart: {
      beforePromo: "ДО АКЦИИ",
      claimedOld: "Заявленная магазином старая цена",
      historyMin: "Минимальная цена в истории",
      promoStarted: "Начало акции",
      promoStartedDate: "Дата наблюдения",
      insufficientTitle: "Подтверждённой истории цен недостаточно",
      insufficientBody:
        "Для этого случая отсутствует непрерывный 30-дневный ряд цен. Система не дорисовывает пропуски и не выносит обвинение без подтверждённых снимков.",
      emptyBody: "Почасовая или дневная динамика для этого кейса не передана API.",
      hoverPrompt: "Наведите курсор на точку или используйте клавиши стрелок",
      selectedPoint: "Выбранная точка",
    },
    evidenceLabels: {
      promoPrice: "Цена по акции",
      promoStartDate: "Дата начала акции",
      claimedOldPrice: "Указанная старая цена",
      min30Days: "Минимум за 30 дней",
      oldPrice: "Прежняя цена",
      newPrice: "Новая цена",
      increasePct: "Прирост цены",
      observedAt: "Время фиксации",
      leadHours: "Срок уведомления",
      medianPrice: "Медиана рынка",
      deviationPct: "Отклонение от медианы",
      stores: "Затронутые магазины",
      coverageDays: "Окно наблюдений",
      reasonCode: "Причина ограничения",
      stockLeft: "Заявленный остаток",
      inCarts: "В корзинах",
      observationHours: "Длительность наблюдения",
      snapshotsCount: "Точек наблюдения",
      cartsFrozen: "Счётчик корзин без изменений",
      baseCashPrice: "Базовая цена",
      monthlyInstallment: "Ежемесячный платёж",
      installmentMonths: "Срок (мес.)",
      installmentTotal: "Итого в рассрочку",
      installmentOverpay: "Переплата",
      installmentMarkupPct: "Наценка",
    },
    actions: {
      confirm: "Подтвердить",
      reject: "Отклонить",
      submitting: "Сохранение…",
      pdfLink: "Скачать PDF-протокол ↗",
      pdfUnavailable: "PDF-протокол недоступен для этого кейса",
      confirmedNotice: "Решение сохранено на сервере: подтверждено (POST /demo/notices/{id}/review).",
      rejectedNotice: "Решение сохранено на сервере: отклонено (POST /demo/notices/{id}/review).",
      confirmedLocal:
        "Для этого случая нет серверной ручки review; подтверждение отмечено только в текущей сессии браузера.",
      rejectedLocal:
        "Для этого случая нет серверной ручки review; отклонение отмечено только в текущей сессии браузера.",
      actionError: "Не удалось отправить решение",
    },
    footer: {
      sourceLabel: "ИСТОЧНИК / СИНТЕТИЧЕСКИЕ ДАННЫЕ FAIR PRICE",
      demoNote: "Синтетические данные · Fair Price API",
    },
    queue: {
      title: "Очередь кейсов",
      all: "Все",
      fact: "FACT",
      signal: "SIGNAL",
      insufficient: "Недостаточно данных",
      emptyFiltered: "По выбранному фильтру кейсы не найдены.",
      countLabel: "кейсов",
    },
    states: {
      loadingEyebrow: "ЗАГРУЗКА КЕЙСОВ",
      loadingTitle: "Получение данных…",
      loadingBody: "Загружаем историю цен и доказательства с сервера Fair Price.",
      emptyEyebrow: "ОЧЕРЕДЬ ПУСТА",
      emptyTitle: "Нет кейсов для проверки",
      emptyBody: "Сейчас в списке отсутствуют открытые записи для рассмотрения.",
      errorEyebrow: "ОШИБКА СОЕДИНЕНИЯ",
      errorTitle: "Не удалось загрузить данные сервера",
      errorBody: "API не отвечает. Проверьте, запущен ли локальный сервер, и повторите попытку.",
      retry: "Повторить",
    },
    overview: {
      eyebrow: "ОБЗОР / МОНИТОРИНГ",
      title: "Сводка ценовой дисциплины",
      subtitle: "Показатели ежедневного мониторинга по синтетической выборке магазинов.",
      kpiIndex: "Индекс честных предложений",
      kpiClean: "Чистых предложений",
      kpiViolations: "Зафиксировано случаев",
      kpiNotices: "Уведомления о ценах",
      formulaNote: "Формула",
    },
    commissions: {
      eyebrow: "КОМИССИИ МАРКЕТПЛЕЙСОВ",
      title: "История ставок и уведомлений",
      subtitle: "Динамика изменений комиссий торговых площадок.",
      historyHeading: "История ставок",
      noticesHeading: "Уведомления о комиссиях",
      marketplaceCol: "Площадка",
      dateCol: "Дата",
      rateCol: "Ставка",
      statusCol: "Статус",
      actionCol: "Решение",
      noData: "Записи о комиссиях отсутствуют.",
    },
    stores: {
      eyebrow: "РЕЕСТР МАГАЗИНОВ",
      title: "Наблюдаемые торговые сети",
      subtitle: "Количество активных предложений и инцидентов по каждому магазину.",
      storeCol: "Магазин",
      offersCol: "Предложения",
      violationsCol: "Случаи",
      factorCol: "Ценовой индекс",
    },
    aiQuality: {
      eyebrow: "КАЧЕСТВО МОДЕЛИ / МЕТРИКИ",
      title: "Точность по разметке инспекторов",
      subtitle: "Показатели считаются по намеренно заложенным нарушениям синтетической базы (лист ответов).",
      unavailableTitle: "Живые метрики не подключены",
      unavailableBody:
        "Для синтетических данных показатели качества модели не выдумываются. При подключении основного маршрута /demo/metrics отображаются фактические значения.",
      labeledLabel: "Размечено кейсов",
      precisionLabel: "Precision",
      recallLabel: "Recall",
      f1Label: "F1",
      f15Label: "F1.5",
      syntheticNote: "Синтетические демо-данные: нарушения заложены генератором, поэтому 100% — проверка корректности правил, а не точность на реальном рынке.",
      byKindTitle: "Тип нарушения",
      kindCol: "Тип нарушения",
      expectedCol: "Ожидалось",
      foundCol: "Найдено",
      matchingTitle: "Сопоставление товаров (один товар в разных магазинах)",
      methodCol: "Метод",
      coverageCol: "Покрытие",
      robustTitle: "Проверка на 10 других случайных базах",
      robustNote: "Правила повторно проверены на 10 других случайных базах генератора (другие цены, магазины и места нарушений): найдено {tp}, ложных сигналов {fp}, пропущено {fn}.",
      sensTitle: "Чувствительность порогов",
      thresholdCol: "Порог",
      valueCol: "Значение",
      currentLabel: "Текущее",
      groundingNote: "Тексты Gemini прошли проверку чисел: {g} из {t} (остальные заменены шаблоном).",
    },
    messages: {
      eyebrow: "ВХОДЯЩИЕ УВЕДОМЛЕНИЯ / ПРАВИЛО 48 ЧАСОВ",
      title: "Уведомления продавцов и маркетплейсов",
      subtitle: "Поток входящих служебных уведомлений о будущих изменениях.",
      ruleDisclaimer:
        "Предлагаемое правило проекта: уведомление минимум за 48 часов (не действующее требование).",
      oneWayNotice: "Только входящие служебные уведомления · без двустороннего чата",
      refreshBtn: "Обновить",
      refreshing: "Обновление…",
      sendersHeading: "Отправители",
      unreadLabel: "Новое",
      markRead: "Отметить прочитанным",
      senderMarketplace: "Маркетплейс",
      senderSeller: "Продавец",
      syntheticBrandBadge: "Условный сценарий, не реальные данные",
      noticeKindCommission: "Изменение комиссии",
      noticeKindPrice: "Изменение цены",
      categoryLabel: "Категория",
      changeLabel: "Ставка / цена",
      submittedAtLabel: "Отправлено",
      effectiveAtLabel: "Вступает в силу",
      reasonLabel: "Основание",
      deadlineTitle: "ДЕДЛАЙН",
      deadlineRuleHint: "вступление в силу − 48 ч",
      deadlineOnTime: "В срок",
      deadlineLate: "С опозданием",
      deadlineUnknownStatus: "Статус неизвестен",
      deadlineMissing: "Дедлайн не указан",
      deadlineUnknownHint:
        "Время отправки не подтверждено, поэтому соблюдение срока не определяется.",
      deadlineCountdownLabel: "До дедлайна",
      deadlineExpiredLabel: "Срок истёк",
      deadlineDayShort: "д",
      openCase: "К карточке дела →",
      openCommissions: "К комиссиям →",
      openStores: "К магазинам →",
      emptyThread: "Для этого отправителя уведомлений нет.",
    },
    search: {
      placeholder: "Поиск: магазин, товар, №…",
      ariaLabel: "Глобальный поиск по кабинету",
      clearLabel: "Очистить",
      noResults: "Ничего не найдено",
      typeCase: "Дело",
      typeProduct: "Товар",
      typeNotice: "Уведомление",
      typeStore: "Магазин",
      typeMarketplace: "Маркетплейс",
      noCasesMeta: "Без нарушений",
    },
    catalog: {
      eyebrow: "КАТАЛОГ / КАРТОЧКА ТОВАРА",
      noCasesBadge: "NORMAL · кейсов нет",
      noCasesDetail:
        "По этому товару не зафиксировано нарушений или сигналов. Ниже приведены актуальные предложения магазинов и история цен.",
      offersHeading: "Предложения магазинов",
      relatedCasesHeading: "Связанные кейсы",
      offersCountLabel: "предложений",
      fromPrice: "от",
      openInConsumer: "Открыть на витрине ↗",
      backToCases: "← Вернуться к кейсам",
      storeCol: "Магазин",
      priceCol: "Цена",
      unitPriceCol: "За единицу",
      statusCol: "Статус",
      loadingDetail: "Загружаем историю цен…",
    },
    otherStores: {
      sectionTag: "СРАВНЕНИЕ ПО РЫНКУ",
      heading: "Цены в других магазинах",
      storeCol: "Магазин",
      priceCol: "Цена",
      diffCol: "Разница",
      promoCol: "Акция",
      ratingCol: "Рейтинг",
      lowestBadge: "Минимум",
      currentStoreBadge: "Магазин дела",
      promoReal: "Реальная",
      promoSuspicious: "Подозрит.",
      promoFake: "Фиктивная",
      loading: "Загружаем предложения других магазинов…",
      empty: "Предложения других магазинов для этого товара не найдены.",
      noProduct: "Это дело не привязано к конкретному товару.",
      error: "Не удалось загрузить предложения других магазинов.",
      retry: "Повторить",
    },
    notifications: {
      bellLabel: "Сообщения",
      bellUnreadLabel: "Сообщения, непрочитанных: {count}",
      prefix: "Новое уведомление",
      violationPrefix: "Новый сигнал для проверки",
      commissionWord: "комиссия",
      priceWord: "цена",
      dismissLabel: "Закрыть",
    },
    noticeStatuses: {
      PENDING: "На проверке",
      APPROVED: "Одобрено",
      REJECTED: "Отклонено",
      SUSPICIOUS: "Подозрительно",
    },
    currencyUnit: "сум",
  },
  en: {
    seller: SELLER_TRANSLATIONS.en,
    appTitle: "Fair Price — Competition / Inspector",
    skipToContent: "Skip to main content",
    kicker: "COMPETITION  /  INSPECTOR",
    demoBadge: "Synthetic data",
    toStorefront: "To storefront",
    langGroupLabel: "Select language",
    navLabel: "Inspector navigation",
    tabs: {
      overview: "Overview",
      cases: "Cases",
      messages: "Messages",
      commissions: "Commissions",
      stores: "Stores",
      ai_quality: "AI quality",
    },
    statuses: {
      FACT: "FACT",
      SIGNAL: "SIGNAL",
      INSUFFICIENT_DATA: "INSUFFICIENT_DATA",
      NORMAL: "NORMAL",
    },
    statusLabels: {
      boxTitle: "STATUS",
      factDetail: "FACT · price gap",
      signalDetail: "SIGNAL · review needed",
      insufficientDetail: "INSUFFICIENT DATA",
      normalDetail: "NORMAL · compliant",
    },
    caseKinds: {
      FAKE_DISCOUNT: {
        eyebrow: "INSPECTION / FAKE DISCOUNT",
        title: "Discount from inflated price",
      },
      NO_NOTICE_INCREASE: {
        eyebrow: "INSPECTION / PRICE INCREASE",
        title: "Unannounced price increase",
      },
      NOTICE_TOO_LATE: {
        eyebrow: "INSPECTION / NOTICE LEAD TIME",
        title: "Late price change notice",
      },
      NO_NOTICE_COMMISSION: {
        eyebrow: "INSPECTION / COMMISSION",
        title: "Unannounced commission hike",
      },
      SYNC_INCREASE: {
        eyebrow: "SIGNAL / SYNCHRONIZED HIKE",
        title: "Simultaneous price increase",
      },
      PRICE_ANOMALY: {
        eyebrow: "SIGNAL / PRICE ANOMALY",
        title: "Unusual price increase · needs review",
      },
      PRICE_GOUGING: {
        eyebrow: "SIGNAL / PRICE LEVEL",
        title: "Unusual price increase · needs review",
      },
      FAKE_SCARCITY: {
        eyebrow: "SIGNAL / SCARCITY SIGNAL",
        title: "Static low-stock badge · needs review",
      },
      INSTALLMENT_MARKUP: {
        eyebrow: "SIGNAL / INSTALLMENT",
        title: "Installment markup · needs review",
      },
      INSUFFICIENT_DATA: {
        eyebrow: "INSPECTION / INSUFFICIENT DATA",
        title: "Incomplete price history",
      },
    },
    sections: {
      chartTag: "01 / PRICE HISTORY",
      chartMetaPrefix: "DAYS",
      chartPaymentTerm: "CASH PAYMENT",
      evidenceTag: "02 / EVIDENCE",
      evidenceHeading: "Basis for decision",
      decisionTag: "03 / INSPECTOR DECISION",
    },
    chart: {
      beforePromo: "BEFORE PROMO",
      claimedOld: "Store claimed old price",
      historyMin: "Lowest price in history",
      promoStarted: "Promo started",
      promoStartedDate: "Observed date",
      insufficientTitle: "Insufficient verified price history",
      insufficientBody:
        "A continuous 30-day snapshot sequence is not available for this case. The system never fabricates missing points or issues automated violations without evidence.",
      emptyBody: "Time-series price history was not returned by the API for this case.",
      hoverPrompt: "Hover a point or use arrow keys to inspect exact prices",
      selectedPoint: "Selected observation",
    },
    evidenceLabels: {
      promoPrice: "Promo price",
      promoStartDate: "Promo start date",
      claimedOldPrice: "Claimed old price",
      min30Days: "30-day minimum",
      oldPrice: "Previous price",
      newPrice: "New price",
      increasePct: "Increase",
      observedAt: "Observed at",
      leadHours: "Notice lead time",
      medianPrice: "Market median",
      deviationPct: "Median deviation",
      stores: "Involved stores",
      coverageDays: "Observed window",
      reasonCode: "Coverage reason",
      stockLeft: "Reported stock",
      inCarts: "In carts",
      observationHours: "Observation window",
      snapshotsCount: "Snapshots observed",
      cartsFrozen: "Cart count unchanged",
      baseCashPrice: "Cash price",
      monthlyInstallment: "Monthly payment",
      installmentMonths: "Term (months)",
      installmentTotal: "Total installment price",
      installmentOverpay: "Overpayment",
      installmentMarkupPct: "Markup",
    },
    actions: {
      confirm: "Confirm",
      reject: "Reject",
      submitting: "Saving…",
      pdfLink: "Download PDF protocol ↗",
      pdfUnavailable: "PDF protocol is unavailable for this case",
      confirmedNotice: "Decision saved on server: approved (POST /demo/notices/{id}/review).",
      rejectedNotice: "Decision saved on server: rejected (POST /demo/notices/{id}/review).",
      confirmedLocal:
        "This record has no server-side review endpoint; marked confirmed in the current browser session only.",
      rejectedLocal:
        "This record has no server-side review endpoint; marked rejected in the current browser session only.",
      actionError: "Could not submit decision",
    },
    footer: {
      sourceLabel: "SOURCE / FAIR PRICE SYNTHETIC DATA",
      demoNote: "Synthetic data · Fair Price API",
    },
    queue: {
      title: "Case queue",
      all: "All",
      fact: "FACT",
      signal: "SIGNAL",
      insufficient: "Insufficient data",
      emptyFiltered: "No cases match the active filter.",
      countLabel: "cases",
    },
    states: {
      loadingEyebrow: "LOADING CASES",
      loadingTitle: "Fetching dossier data…",
      loadingBody: "Retrieving price history and evidence from the Fair Price API.",
      emptyEyebrow: "EMPTY QUEUE",
      emptyTitle: "No cases awaiting inspection",
      emptyBody: "There are currently no open items returned by the API.",
      errorEyebrow: "CONNECTION ERROR",
      errorTitle: "Failed to load server data",
      errorBody: "The API did not respond. Verify the local server is running and try again.",
      retry: "Retry",
    },
    overview: {
      eyebrow: "OVERVIEW / MARKET MONITORING",
      title: "Pricing compliance summary",
      subtitle: "Daily monitoring metrics across the synthetic retailer cohort.",
      kpiIndex: "Fair offer index",
      kpiClean: "Compliant offers",
      kpiViolations: "Flagged incidents",
      kpiNotices: "Price notices",
      formulaNote: "Formula",
    },
    commissions: {
      eyebrow: "MARKETPLACE COMMISSIONS",
      title: "Commission rates and notices",
      subtitle: "Recorded marketplace fee schedules and advance notices.",
      historyHeading: "Rate history",
      noticesHeading: "Commission notices",
      marketplaceCol: "Marketplace",
      dateCol: "Date",
      rateCol: "Rate",
      statusCol: "Status",
      actionCol: "Decision",
      noData: "No commission records found.",
    },
    stores: {
      eyebrow: "STORE DIRECTORY",
      title: "Monitored retail chains",
      subtitle: "Active offer counts and flagged cases per store.",
      storeCol: "Store",
      offersCol: "Offers",
      violationsCol: "Flags",
      factorCol: "Price level",
    },
    aiQuality: {
      eyebrow: "MODEL QUALITY / METRICS",
      title: "Validation against inspector labels",
      subtitle: "Figures are computed against violations deliberately planted in the synthetic database (the answer key).",
      unavailableTitle: "Live metrics unavailable",
      unavailableBody:
        "In a synthetic data environment, model accuracy numbers are never fabricated. Connect the primary /demo/metrics endpoint to view real labeling statistics.",
      labeledLabel: "Labeled cases",
      precisionLabel: "Precision",
      recallLabel: "Recall",
      f1Label: "F1",
      f15Label: "F1.5",
      syntheticNote: "Synthetic demo data: violations are planted by the generator, so 100% verifies that the rules work as designed, not accuracy on a real market.",
      byKindTitle: "Violation type",
      kindCol: "Violation type",
      expectedCol: "Expected",
      foundCol: "Found",
      matchingTitle: "Product matching (same product across stores)",
      methodCol: "Method",
      coverageCol: "Coverage",
      robustTitle: "Check on 10 other random databases",
      robustNote: "The rules were re-tested on 10 other random generator databases (different prices, stores and violation placement): {tp} found, {fp} false alerts, {fn} missed.",
      sensTitle: "Threshold sensitivity",
      thresholdCol: "Threshold",
      valueCol: "Value",
      currentLabel: "Current",
      groundingNote: "Gemini texts passed the number check: {g} of {t} (the rest use a template).",
    },
    messages: {
      eyebrow: "INCOMING NOTICES / PROPOSED 48H RULE",
      title: "Seller & marketplace notices",
      subtitle: "Incoming official notice stream for upcoming price and commission changes.",
      ruleDisclaimer:
        "Proposed project rule: at least 48h advance notice (not a current statutory requirement).",
      oneWayNotice: "One-way incoming official notices only · no two-way reply box",
      refreshBtn: "Refresh",
      refreshing: "Refreshing…",
      sendersHeading: "Senders",
      unreadLabel: "Unread",
      markRead: "Mark as read",
      senderMarketplace: "Marketplace",
      senderSeller: "Seller",
      syntheticBrandBadge: "Illustrative scenario, not real data",
      noticeKindCommission: "Commission change",
      noticeKindPrice: "Price change",
      categoryLabel: "Category",
      changeLabel: "Old → New",
      submittedAtLabel: "Submitted",
      effectiveAtLabel: "Effective",
      reasonLabel: "Reason",
      deadlineTitle: "DEADLINE",
      deadlineRuleHint: "effective − 48h",
      deadlineOnTime: "On time",
      deadlineLate: "Late",
      deadlineUnknownStatus: "Status unknown",
      deadlineMissing: "Deadline not specified",
      deadlineUnknownHint:
        "Submitted timestamp is missing; on-time compliance is not inferred.",
      deadlineCountdownLabel: "Until deadline",
      deadlineExpiredLabel: "Deadline passed",
      deadlineDayShort: "d",
      openCase: "Open case →",
      openCommissions: "Open commissions →",
      openStores: "Open stores →",
      emptyThread: "No notices for this sender.",
    },
    search: {
      placeholder: "Search: store, product, ID…",
      ariaLabel: "Global workspace search",
      clearLabel: "Clear",
      noResults: "No matching results",
      typeCase: "Case",
      typeProduct: "Product",
      typeNotice: "Notice",
      typeStore: "Store",
      typeMarketplace: "Marketplace",
      noCasesMeta: "No violations",
    },
    catalog: {
      eyebrow: "CATALOG / PRODUCT CARD",
      noCasesBadge: "NORMAL · no cases",
      noCasesDetail:
        "No violations or signals have been recorded for this product. Below are the current store offers and price history.",
      offersHeading: "Store offers",
      relatedCasesHeading: "Related cases",
      offersCountLabel: "offers",
      fromPrice: "from",
      openInConsumer: "Open in consumer view ↗",
      backToCases: "← Back to cases",
      storeCol: "Store",
      priceCol: "Price",
      unitPriceCol: "Unit price",
      statusCol: "Status",
      loadingDetail: "Loading price history…",
    },
    otherStores: {
      sectionTag: "MARKET COMPARISON",
      heading: "Prices in other stores",
      storeCol: "Store",
      priceCol: "Price",
      diffCol: "Delta",
      promoCol: "Promo",
      ratingCol: "Rating",
      lowestBadge: "Lowest",
      currentStoreBadge: "Case store",
      promoReal: "Real",
      promoSuspicious: "Suspicious",
      promoFake: "Fake",
      loading: "Loading offers from other stores…",
      empty: "No offers found for this product in other stores.",
      noProduct: "This case is not linked to a specific product.",
      error: "Could not load offers from other stores.",
      retry: "Retry",
    },
    notifications: {
      bellLabel: "Messages",
      bellUnreadLabel: "Messages, unread: {count}",
      prefix: "New notice",
      violationPrefix: "New review signal",
      commissionWord: "commission",
      priceWord: "price",
      dismissLabel: "Dismiss",
    },
    noticeStatuses: {
      PENDING: "Pending",
      APPROVED: "Approved",
      REJECTED: "Rejected",
      SUSPICIOUS: "Suspicious",
    },
    currencyUnit: "UZS",
  },
};

export const TRANSLATIONS: Record<Lang, TranslationDict> = { ...BASE_TRANSLATIONS, "uz-new": newAlphabetDictionary(BASE_TRANSLATIONS.uz) };
