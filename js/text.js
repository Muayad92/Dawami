// Interface text in both languages.
const VERSION = { number: '2.1', date: '2026-12-31' } // change both with every release
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const TEXT = {
  ar: {
    app: 'دوامي', tagline: 'الدوام والإجازات', other: 'English', switchTo: 'Switch to English', theme: { auto: 'المظهر: تلقائي حسب الجهاز', light: 'المظهر: نهاري', dark: 'المظهر: ليلي' },
    // employee
    employee: 'الموظف', version: 'الإصدار', noFile: 'لا يوجد ملف بعد', noFileHelp: 'اختر تايم شيت سابقاً لك ليكون القالب.', pick: 'اختيار ملف', change: 'تغيير الملف',
    empNo: 'رقم الموظف', igg: 'IGG', project: 'المشروع', private: 'يبقى الملف في هذا المتصفح فقط، ولا يُرسل إلى أي مكان.',
    // calendar
    prev: 'الشهر السابق', next: 'الشهر التالي', today: 'اليوم', month: 'الشهر', year: 'السنة', kinds: 'نوع الإجازة',
    hint: 'اضغط على اليوم ثم أكّد، أو اضغط عليه مرتين.', hintNone: 'لتسجيل إجازة، اختر نوعها أولاً.', askAdd: 'تسجيل {type}؟', askRemove: 'إزالة {type}؟', confirm: 'تأكيد', cancel: 'إلغاء', legend: 'دليل الألوان',
    // day details
    code: 'الرمز', row: 'الصف في التايم شيت', remove: 'إزالة الإجازة', pickDay: 'اضغط على أي يوم لعرض تفاصيله.', announcement: 'نص الإعلان',
    rows: { 14: 'دوام في البصرة', 15: 'عمل من البيت', 17: 'مهمة', 21: 'عطلة نهاية الأسبوع / رسمية', 22: 'إجازة' },
    // statistics
    work: 'أيام العمل', off: 'أيام بدون عمل', all: 'مجموع الأيام', allNote: 'أيام الشهر', finish: 'تنزيل Excel', finishNote: 'تراجع الإجازات والعطل قبل التنزيل.',
    // holidays
    monthHol: 'العطل الرسمية', none: 'لا توجد عطل مسجلة في هذا الشهر.', addTitle: 'إدارة العطل', addHelp: 'أضف عطلة وصلكم بها كتاب رسمي.', add: 'إضافة عطلة', date: 'تاريخ العطلة', occ: 'المناسبة', del: 'حذف',
    never: 'الفحص التلقائي لم يعمل بعد. تأكد من العطل بنفسك.', stopped: 'الفحص التلقائي متوقف. قارن العطل بإعلانات مجلس الوزراء.', last: 'آخر فحص: ',
    // monthly review
    rev: 'مراجعة شهر ', revLeave: 'إجازاتك وإيفاداتك', revLeaveNone: 'لم تسجل أي إجازة أو إيفاد في هذا الشهر.', revLeaveHelp: 'هذه الأيام ستنزل في ملف الإكسل. أزل العلامة عن أي يوم سُجّل سهواً.', revHol: 'العطل الرسمية', early: 'الشهر لم ينتهِ بعد، وقد تُعلن عطلة جديدة قبل نهايته.', approve: 'موافقة وتنزيل', back: 'رجوع',
    single: 'لم تُحسب تلقائياً: ذكرها مصدر واحد فقط. ضع علامة إذا كانت تشملك.', cancelled: 'لم تُحسب تلقائياً: يوجد خبر عن إلغائها. ضع علامة إذا كانت تشملك.', limited: 'لم تُحسب تلقائياً: الإعلان يخص محافظة أو فئة معينة. ضع علامة إذا كانت تشملك.',
    notCounted: 'عطلة غير محسوبة. تستطيع اعتمادها في مراجعة نهاية الشهر.',
    unread: 'إعلان لم يستطع البرنامج تحديد تاريخه. إذا كان يشملك فأضف العطلة يدوياً.', src: 'المصادر: ', open: 'فتح المصدر', hol: 'عطلة رسمية', manual: 'عطلة مضافة يدوياً',
    // messages
    blocked: 'هذا اليوم عطلة، ولا تُحسب فيه إجازة أو دورة.', needFile: 'اختر ملف التايم شيت أولاً.', badFile: 'هذا الملف لا يطابق شكل التايم شيت المعروف.',
    done: 'تم تنزيل الملف. راجعه قبل الإرسال.', fail: 'تعذر إنشاء الملف. جرّب اختيار القالب من جديد.', noSave: 'لم يستطع المتصفح حفظ التغييرات.',
    // day types: full name, then the short name used inside a calendar cell
    N: ['إجازة اعتيادية', 'اعتيادية'], S: ['إجازة مرضية', 'مرضية'], L: ['دورة', 'دورة'], P: ['موفد إلى بغداد', 'بغداد'], C: ['موفد خارج المحافظة', 'خارج المحافظة'],
    WH: ['عمل من البيت', 'من البيت'], T5: ['في المكتب', 'في المكتب'], F: ['الجمعة', 'عطلة أسبوعية'], Y: ['السبت', 'عطلة أسبوعية'], H: ['عطلة رسمية', 'عطلة رسمية'], weekend: 'الجمعة والسبت',
    count: { work: 'في المكتب', home: 'من البيت', course: 'دورة', mission: 'إيفاد', weekend: 'أسبوعية', holiday: 'رسمية', leave: 'إجازة' },
    months: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
    days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], short: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  },
  en: {
    app: 'Dawami', tagline: 'Attendance & leave', other: 'العربية', switchTo: 'التبديل إلى العربية', theme: { auto: 'Theme: automatic, follows your device', light: 'Theme: day', dark: 'Theme: night' },
    employee: 'Employee', version: 'Version', noFile: 'No file yet', noFileHelp: 'Choose one of your past timesheets as the template.', pick: 'Choose file', change: 'Change file',
    empNo: 'Employee no.', igg: 'IGG', project: 'Project', private: 'The file stays in this browser and is never sent anywhere.',
    prev: 'Previous month', next: 'Next month', today: 'Today', month: 'Month', year: 'Year', kinds: 'Leave type',
    hint: 'Select a day and confirm, or double-click it.', hintNone: 'To record leave, choose its type first.', askAdd: 'Record {type}?', askRemove: 'Remove {type}?', confirm: 'Confirm', cancel: 'Cancel', legend: 'Color guide',
    code: 'Code', row: 'Timesheet row', remove: 'Remove leave', pickDay: 'Select any day to see its details.', announcement: 'Announcement',
    rows: { 14: 'Service day in Basrah', 15: 'Work from home', 17: 'Mission trip', 21: 'Weekend / public holiday', 22: 'Leave' },
    work: 'Working days', off: 'Days off', all: 'Total days', allNote: 'Days in the month', finish: 'Export to Excel', finishNote: 'You review leave and holidays first.',
    monthHol: 'Official holidays', none: 'No holidays recorded this month.', addTitle: 'Holiday management', addHelp: 'Add a holiday you received an official letter for.', add: 'Add holiday', date: 'Holiday date', occ: 'Occasion', del: 'Delete',
    never: 'The automatic check has not run yet. Confirm the holidays yourself.', stopped: 'The automatic check has stopped. Compare the holidays with Council of Ministers announcements.', last: 'Last checked: ',
    rev: 'Review ', revLeave: 'Your leave and missions', revLeaveNone: 'You recorded no leave or missions this month.', revLeaveHelp: 'These days go into the Excel file. Untick any day recorded by mistake.', revHol: 'Official holidays', early: 'The month is not over yet. A new holiday may still be announced.', approve: 'Approve and download', back: 'Back',
    single: 'Not counted automatically: only one source reported it. Tick it if it applies to you.', cancelled: 'Not counted automatically: there is news that it was cancelled. Tick it if it applies to you.', limited: 'Not counted automatically: the announcement covers one province or group. Tick it if it applies to you.',
    notCounted: 'This holiday is not counted. You can accept it in the month-end review.',
    unread: 'The app could not find the date in this announcement. If it applies to you, add the holiday yourself.', src: 'Sources: ', open: 'Open source', hol: 'Public holiday', manual: 'Holiday added by you',
    blocked: 'This day is a holiday, so leave or a course does not count on it.', needFile: 'Choose your timesheet file first.', badFile: 'This file does not match the known timesheet layout.',
    done: 'File downloaded. Check it before you send it.', fail: 'The file could not be created. Try choosing the template again.', noSave: 'The browser could not save your changes.',
    N: ['Annual leave', 'Annual'], S: ['Sick leave', 'Sick'], L: ['Course', 'Course'], P: ['Mission in Baghdad', 'Baghdad'], C: ['Mission outside Basra', 'Outside Basra'],
    WH: ['Work from home', 'Home'], T5: ['In Office', 'In Office'], F: ['Friday', 'Weekend'], Y: ['Saturday', 'Weekend'], H: ['Official holiday', 'Holiday'], weekend: 'Weekend',
    count: { work: 'in office', home: 'home', course: 'course', mission: 'mission', weekend: 'weekend', holiday: 'holiday', leave: 'leave' },
    months: MONTHS_EN, days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
}

// Holidays with the same date every year: [Arabic, English]
const FIXED = {
  '01-01': ['رأس السنة الميلادية', "New Year's Day"], '01-06': ['عيد الجيش', 'Army Day'], '03-16': ['ذكرى جرائم النظام البائد', "Remembrance of the former regime's crimes"],
  '03-21': ['نوروز', 'Nowruz'], '05-01': ['عيد العمال', 'Labour Day'], '10-03': ['العيد الوطني', 'National Day'], '12-10': ['يوم النصر', 'Victory Day'],
}

// English names for announced occasions
const OCCASIONS = [
  [/أيام السيادة/, 'Sovereignty Days'], [/عطلة محلية في البصرة/, 'Basra local holiday'], [/(?:وفاة|استشهاد) الرسول/, 'Death of the Prophet'],
  [/النظام البائد/, "Remembrance of the former regime's crimes"], [/الكاظم|موسى بن جعفر/, 'Martyrdom of Imam al-Kadhim'],
  [/ميلاد السيد المسيح|الميلاد المجيد|أعياد الميلاد/, 'Christmas'], [/الفطر/, 'Eid al-Fitr'], [/الأضحى|الاضحى/, 'Eid al-Adha'], [/الغدير/, 'Eid al-Ghadir'],
  [/المولد النبوي|ولادة النبي/, "Prophet's Birthday"], [/السنة الهجرية|العام الهجري/, 'Islamic New Year'], [/عاشوراء|العاشر من (?:ال)?محرم/, 'Ashura'],
  [/أربعينية|اربعينية/, 'Arbaeen'], [/نوروز/, 'Nowruz'], [/عيد الجيش|تأسيس الجيش/, 'Army Day'], [/النصر/, 'Victory Day'], [/رأس السنة/, "New Year's Day"],
  [/الأحوال الجوية|الأمطار|الحرارة/, 'Weather closure'],
]

const SOURCE_NAMES = {
  'مجلس الوزراء': 'Council of Ministers', 'قناة الأمانة العامة لمجلس الوزراء': 'Council of Ministers channel', 'محافظة كربلاء (موقع حكومي)': 'Karbala Province (government site)',
  'محافظة البصرة': 'Basra Province', 'شفق نيوز': 'Shafaq News', 'وكالة اخر الاخبار': 'Last News Agency',
}
