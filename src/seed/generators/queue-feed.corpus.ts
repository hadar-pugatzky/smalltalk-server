// @ts-nocheck
/* ============================================================
   Mock server fixture — extra messages that feed the queues
   Ported verbatim from the Smalltalk prototype. Globals are written to the
   registry object `g` instead of `window`.
   ============================================================ */
export function installQueueFeed(globalScope: any): void {
  /* Extra messages that feed the queues (תורים) — appended into existing chat days after data.js */
  (() => {
    const data = globalScope.STData;
    if (!data) {
      return;
    }
    const ROWS = [
      ['c_build', -1, 'yossi', '06:50', 'המשלוח של הבלוקים יוצא מהמפעל בשמונה'],
      ['c_build', -1, 'avi', '07:05', 'קיבלתי מספר מעקב מהמוביל, מעביר לכם'],
      [
        'c_build',
        -2,
        'sarah',
        '14:20',
        'Tracking shows the cement is stuck at the port',
        'en',
        'המעקב מראה שהמלט תקוע בנמל',
      ],
      ['c_sales', -1, 'gil', '09:10', 'לקוח מחיפה שואל מתי המשלוח שלו מגיע'],
      ['c_sales', -1, 'hadas', '09:25', 'שלחתי לו את קישור המעקב, שיבדוק שם'],
      [
        'c_suppliers',
        -1,
        'david',
        '11:15',
        'Packing list attached, two pallets this time.',
        'en',
        'רשימת האריזה מצורפת, שני משטחים הפעם.',
      ],
      ['c_suppliers', -1, 'yossi', '12:30', 'מי מאשר את המשלוח של יום ראשון?'],
      ['c_khaled_ops', -1, 'omar', '09:20', 'الشحنة وصلت إلى العقبة صباح اليوم.', 'ar', 'המשלוח הגיע לעקבה הבוקר.'],
      ['c_khaled_ops', -1, 'youssef', '10:05', 'أرسلت رقم التتبع للسائق.', 'ar', 'שלחתי את מספר המעקב לנהג.'],
      ['c_youssef', -1, 'youssef', '19:40', 'الشحنة الثانية تتأخر يومين.', 'ar', 'המשלוח השני מתעכב ביומיים.'],
      ['c_ali', -1, 'ali', '08:20', 'המשלוח של הברגים יוצא היום אחה״צ'],
      [
        'c_david',
        -1,
        'david',
        '17:30',
        'The tracking link expired, sending a new one.',
        'en',
        'קישור המעקב פג, שולח חדש.',
      ],
      [
        'c_london',
        -1,
        'tom',
        '15:10',
        'Courier says tracking will update by tonight.',
        'en',
        'השליח אומר שהמעקב יתעדכן עד הלילה.',
      ],
      ['c_family', -1, 'eitan', '08:40', 'ההזמנה מאמזון בדרך, יש מספר מעקב'],
      ['c_shira', -1, 'shira', '09:50', 'הוא רוצה את הכסף עד מחר בצהריים'],
      ['c_shira', -2, 'shira', '21:15', 'אמרתי לו שהתשלום יהיה במזומן בלבד'],
      ['c_tamar', -1, 'tamar', '09:15', 'קיבלתי ממך תשלום חלקי, חסרים עוד 2,000'],
      ['c_tamar', -2, 'tamar', '16:30', 'תזכיר לי כמה מזומן נכנס בספטמבר'],
      ['c_sales', -1, 'ron', '09:40', 'הלקוח מנהריה שילם במזומן, הכנסתי לכספת'],
      ['c_sales', -2, 'shira', '13:00', 'העברתי ללקוח חשבונית, מחכה לאישור'],
      ['c_build', -1, 'avi', '07:15', 'הקבלן מבקש תשלום מקדמה לפני שמתחיל'],
      ['c_build', -2, 'yossi', '17:45', 'הכסף לפועלים הועבר? הם שואלים'],
      ['c_family', -1, 'rinat', '08:15', 'העברתי לך כסף לקניות של השבת'],
      ['c_mom', -1, 'rinat', '18:40', 'השארתי לך מזומן במגירה במטבח'],
      ['c_suppliers', -1, 'avi', '12:50', 'התשלום לספק הסיני יוצא ביום שלישי'],
      ['c_ali', -1, 'ali', '08:35', 'התשלום הגיע? לא ראיתי אישור'],
      ['c_dmitri', -1, 'dmitri', '10:20', 'Детали уже на складе в Хайфе.', 'ru', 'החלקים כבר במחסן בחיפה.'],
      [
        'c_dmitri',
        -1,
        'dmitri',
        '10:45',
        'Запчасти для насоса будут к пятнице.',
        'ru',
        'חלקי החילוף למשאבה יגיעו עד שישי.',
      ],
      ['c_dmitri', -2, 'dmitri', '12:00', 'Доставка через Турцию дешевле.', 'ru', 'משלוח דרך טורקיה זול יותר.'],
      ['c_olga', -1, 'olga', '08:30', 'Груз прошёл таможню, ждём машину.', 'ru', 'המטען עבר מכס, מחכים למשאית.'],
      ['c_olga', -1, 'olga', '08:50', 'Доставку перенесли на завтра утром.', 'ru', 'המשלוח נדחה למחר בבוקר.'],
      ['c_olga', -2, 'dmitri', '15:20', 'Сколько мест на складе осталось?', 'ru', 'כמה מקומות נשארו במחסן?'],
      [
        'c_ru_group',
        -1,
        'sergei',
        '17:10',
        'Груз в Новороссийске, документы готовы.',
        'ru',
        'המטען בנובורוסיסק, המסמכים מוכנים.',
      ],
      ['c_ru_group', -1, 'katya', '17:40', 'Детали по оплате пришлю отдельно.', 'ru', 'את פרטי התשלום אשלח בנפרד.'],
      ['c_ru_group', -2, 'olga', '12:15', 'Склад в Ашдоде подтвердил приём.', 'ru', 'המחסן באשדוד אישר קבלה.'],
      ['c_ball', -1, 'dmitri', '19:50', 'Привёз запчасти для машины Йоси', 'ru', 'הבאתי חלקי חילוף לרכב של יוסי'],
      [
        'c_suppliers',
        -1,
        'dmitri',
        '11:40',
        'Запчасти отгружены, жду подтверждения.',
        'ru',
        'חלקי החילוף נשלחו, מחכה לאישור.',
      ],
      ['c_bank', -1, 'bank', '09:30', 'בוצעה העברה בינלאומית בחו״ל לחשבונך, ממתינה לאישור'],
      ['c_bank', -2, 'bank', '11:00', 'נא לעדכן קוד SWIFT של הבנק המקבל'],
      [
        'c_david',
        -1,
        'david',
        '17:50',
        'Wire transfer sent from Barclays this morning.',
        'en',
        'ההעברה הבנקאית נשלחה מברקליס הבוקר.',
      ],
      [
        'c_sarah',
        -1,
        'sarah',
        '12:20',
        'Can you confirm the IBAN before I send it?',
        'en',
        'אפשר לאשר את ה-IBAN לפני שאני שולחת?',
      ],
      [
        'c_emma',
        -1,
        'emma',
        '10:40',
        'The wire transfer needs a second signature.',
        'en',
        'ההעברה הבנקאית צריכה חתימה שנייה.',
      ],
      ['c_lina', -1, 'lina', '10:30', 'التحويل من دبي وصل إلى الحساب.', 'ar', 'ההעברה מדובאי הגיעה לחשבון.'],
      ['c_lina', -2, 'lina', '14:00', 'أرسل لي رقم IBAN الجديد من فضلك.', 'ar', 'שלח לי את מספר ה-IBAN החדש בבקשה.'],
      ['c_khaled_ops', -1, 'ali', '10:30', 'الحوالة الأولى خرجت من عمّان.', 'ar', 'ההעברה הראשונה יצאה מעמאן.'],
      [
        'c_mike',
        -1,
        'mike',
        '08:10',
        'SWIFT code for the NY account is in my email.',
        'en',
        'קוד ה-SWIFT של החשבון בניו יורק במייל שלי.',
      ],
      ['c_tamar', -1, 'tamar', '09:30', 'צריך דיווח על הכנסות בחו״ל עד סוף החודש'],
      ['c_channel', -1, 'hadas', '07:30', 'דרושים נהגים לאזור הקריות, הצטרפו לקבוצה'],
      ['c_channel', -1, 'gil', '07:40', 'הצטרפו עכשיו, משמרות לילה, שכר יומי'],
      ['c_channel', -2, 'avi', '10:00', 'הצטרפו לערוץ החדש שלנו, קישור בביו'],
      ['c_gym', -1, 'ron', '06:10', 'הצטרפו מחר לאימון בחוף 🏃'],
      ['c_gym', -1, 'tamar', '06:20', 'חברים מהעבודה הצטרפו לקבוצה, תקבלו אותם יפה'],
      ['c_neighbors', -1, 'maya', '19:10', 'הצטרפו לקבוצה של הבניין'],
      ['c_ball', -1, 'eitan', '19:30', 'שני חברים חדשים הצטרפו, נהיה 12'],
      ['c_suppliers', -1, 'ali', '12:10', 'ספקים חדשים הצטרפו לקבוצה, ברוכים הבאים'],
      ['c_lior_dm', -1, 'avi', '09:00', 'חבר׳ה מהצפון הצטרפו, צריך עוד שניים'],
    ];
    const touched = new Set();
    ROWS.forEach(([chatId, dayOffset, sender, time, text, lang, translation], index) => {
      const chat = data.chats.find((candidate) => candidate.id === chatId);
      if (!chat) {
        return;
      }
      const day = chat.days[chat.days.length + dayOffset] || chat.days[chat.days.length - 1];
      const message = {
        id: 'm' + (901 + index),
        reactions: [],
        sender: sender,
        dir: sender === chat.owner ? 'out' : 'in',
        t: time,
        text,
      };
      if (lang) {
        message.lang = lang;
        message.tr = translation;
      }
      day.msgs.push(message);
      touched.add(day);
    });

    /* bulk: 2 shipping items in every chat (so grouped columns pass 20) + 2 cash items in every Hebrew chat */
    const LANG = {
      c_david: 'en',
      c_sarah: 'en',
      c_emma: 'en',
      c_london: 'en',
      c_mike: 'en',
      c_khaled_ops: 'ar',
      c_lina: 'ar',
      c_youssef: 'ar',
      c_dmitri: 'ru',
      c_olga: 'ru',
      c_ru_group: 'ru',
      c_katya: 'ru',
    };
    const TEXTS_BY_LANG = {
      he: [
        ['המשלוח יצא, מספר המעקב בהודעה הבאה'],
        ['מתי המשלוח אמור להגיע?'],
        ['שלחו לי קישור מעקב, תבדוק אם עובד'],
        ['המשלוח נתקע במכס, מחכים לשחרור'],
        ['עדכון: המשלוח יגיע מחר בין 8 ל-12'],
        ['מספר המעקב לא מופיע באתר של החברה'],
      ],
      en: [
        ['Tracking shows it left the warehouse.', 'המעקב מראה שזה יצא מהמחסן.'],
        ['Can you resend the tracking number?', 'אפשר לשלוח שוב את מספר המעקב?'],
        ['Packing slip is missing from the box.', 'תעודת האריזה חסרה בקופסה.'],
        ['Tracking says delivered, but nothing arrived.', 'המעקב אומר שנמסר, אבל שום דבר לא הגיע.'],
      ],
      ar: [
        ['الشحنة خرجت من الميناء اليوم.', 'המשלוח יצא מהנמל היום.'],
        ['هل وصلت الشحنة؟', 'המשלוח הגיע?'],
        ['رقم التتبع لا يعمل.', 'מספר המעקב לא עובד.'],
        ['الشحنة متأخرة يوم واحد.', 'המשלוח מתעכב ביום.'],
      ],
      ru: [
        ['Tracking-номер пришлю вечером.', 'את מספר המעקב אשלח בערב.'],
        ['Tracking не обновляется второй день.', 'המעקב לא מתעדכן כבר יומיים.'],
        ['Packing list в приложении.', 'רשימת האריזה מצורפת.'],
        ['Проверь tracking, там новый статус.', 'תבדוק את המעקב, יש סטטוס חדש.'],
      ],
    };
    const EXTRA_TEXTS = [
      'הכסף אצלי, מתי נפגשים?',
      'שילמתי במזומן, תאשר שקיבלת',
      'התשלום יגיע עד סוף השבוע',
      'העברתי את הסכום, תבדוק',
      'מי מחזיק את המזומן מאתמול?',
      'הכסף הועבר לחשבון של אבא',
    ];
    const sequence = { id: 1001 };
    const CORE = [
      'c_family',
      'c_ali',
      'c_david',
      'c_build',
      'c_dmitri',
      'c_mom',
      'c_ball',
      'c_sarah',
      'c_sales',
      'c_shira',
      'c_tamar',
      'c_bank',
      'c_khaled_ops',
      'c_lina',
      'c_youssef',
      'c_olga',
      'c_ru_group',
      'c_katya',
      'c_emma',
      'c_london',
      'c_mike',
      'c_channel',
      'c_suppliers',
      'c_lior_dm',
      'c_gym',
      'c_neighbors',
    ];
    data.chats
      .filter((chat) => CORE.includes(chat.id))
      .forEach((chat, index) => {
        const chatLang = LANG[chat.id] || 'he',
          day = chat.days[0],
          who = chat.participants.filter((participant) => participant !== chat.owner),
          sender = (offset) => who[(index + offset) % who.length] || chat.participants[0];
        const add = (offset, time, text, translation, lang) => {
          const message = {
            id: 'm' + sequence.id++,
            reactions: [],
            sender: sender(offset),
            dir: 'in',
            t: time,
            text: text,
          };
          if (lang && lang !== 'he') {
            message.lang = lang;
            message.tr = translation;
          }
          day.msgs.push(message);
          touched.add(day);
        };
        const langTexts = TEXTS_BY_LANG[chatLang];
        add(0, '05:10', ...langTexts[index % langTexts.length], chatLang);
        add(1, '05:25', ...langTexts[(index + 1) % langTexts.length], chatLang);
        if (chatLang === 'he') {
          add(2, '05:40', EXTRA_TEXTS[index % EXTRA_TEXTS.length]);
          add(3, '05:55', EXTRA_TEXTS[(index + 3) % EXTRA_TEXTS.length]);
        }
      });
    touched.forEach((day) => day.msgs.sort((first, second) => (first.t || '').localeCompare(second.t || '')));
  })();
}
