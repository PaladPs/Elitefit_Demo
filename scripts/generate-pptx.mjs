import PptxGenJS from 'pptxgenjs';
import path from 'node:path';
import fs from 'node:fs';

const EVIDENCE_DIR =
  'C:/Users/Palad/.gemini/antigravity/brain/390eb944-95e4-4fe1-9b96-411640fd68a5/browser_evidence/c86bcf82-8a1e-44f8-9bbc-7d141b02cd6d';

const SHOTS = {
  dashboard: path.join(EVIDENCE_DIR, 'final_step_2.png'),
  newMember: path.join(EVIDENCE_DIR, 'final_step_10.png'),
  amendment: path.join(EVIDENCE_DIR, 'final_step_18.png'),
  pt: path.join(EVIDENCE_DIR, 'final_step_26.png'),
  directory: path.join(EVIDENCE_DIR, 'final_step_34.png'),
  printMembership: path.join(EVIDENCE_DIR, 'final_step_44.png'),
  printPt: path.join(EVIDENCE_DIR, 'final_step_56.png'),
};

for (const [k, p] of Object.entries(SHOTS)) {
  if (!fs.existsSync(p)) {
    throw new Error(`Missing screenshot for ${k}: ${p}`);
  }
}

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'ELITEFIT Digital System';
pptx.title = 'ELITEFIT — Digital Membership & Form System';
pptx.subject = 'Client Presentation & Web App Demo';

const COLORS = {
  dark: '0F172A',
  darkCard: '1E293B',
  coral: 'E85349',
  coralSoft: 'FEF2F2',
  bg: 'F8FAFC',
  white: 'FFFFFF',
  text: '0F172A',
  muted: '64748B',
  border: 'E2E8F0',
  emerald: '10B981',
  emeraldSoft: 'ECFDF5',
  amber: 'F59E0B',
};

const FONT = 'Leelawadee UI'; // Built-in Windows font with crisp Thai + English rendering

function addHeader(slide, tag, title, subtitle) {
  slide.background = { color: COLORS.bg };
  // Top coral accent bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.08,
    fill: { color: COLORS.coral },
  });
  // Tag pill
  slide.addText(tag, {
    x: 0.6,
    y: 0.28,
    w: 4.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: COLORS.coral,
  });
  // Title
  slide.addText(title, {
    x: 0.6,
    y: 0.52,
    w: 10.5,
    h: 0.45,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: COLORS.text,
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.6,
      y: 0.96,
      w: 11.5,
      h: 0.3,
      fontFace: FONT,
      fontSize: 12,
      color: COLORS.muted,
    });
  }
  // Brand watermark top-right
  slide.addText(
    [
      { text: 'ELITE', options: { color: '64748B', bold: true } },
      { text: 'FIT', options: { color: COLORS.coral, bold: true } },
    ],
    {
      x: 11.4,
      y: 0.38,
      w: 1.4,
      h: 0.4,
      align: 'right',
      fontFace: FONT,
      fontSize: 18,
    }
  );
}

function addFooter(slide, pageNum) {
  slide.addText('ELITEFIT Digital Membership & Form System  •  Client Demo Presentation', {
    x: 0.6,
    y: 7.12,
    w: 9.0,
    h: 0.25,
    fontFace: FONT,
    fontSize: 9,
    color: '94A3B8',
  });
  slide.addText(`${pageNum} / 10`, {
    x: 11.7,
    y: 7.12,
    w: 1.0,
    h: 0.25,
    align: 'right',
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: '94A3B8',
  });
}

function addScreenSlide({ pageNum, tag, title, subtitle, imagePath, bullets }) {
  const slide = pptx.addSlide();
  addHeader(slide, tag, title, subtitle);

  // Screenshot card frame (16:10 aspect ratio matching 1280x800)
  const imgX = 0.6;
  const imgY = 1.42;
  const imgW = 8.45;
  const imgH = 5.28;

  slide.addShape(pptx.ShapeType.roundRect, {
    x: imgX - 0.06,
    y: imgY - 0.06,
    w: imgW + 0.12,
    h: imgH + 0.12,
    fill: { color: COLORS.white },
    line: { color: 'CBD5E1', pt: 1.2 },
    rectRadius: 0.08,
  });

  slide.addImage({
    path: imagePath,
    x: imgX,
    y: imgY,
    w: imgW,
    h: imgH,
  });

  // Right highlights panel
  const panelX = 9.3;
  const panelY = 1.38;
  const panelW = 3.45;
  const panelH = 5.36;

  slide.addShape(pptx.ShapeType.roundRect, {
    x: panelX,
    y: panelY,
    w: panelW,
    h: panelH,
    fill: { color: COLORS.white },
    line: { color: COLORS.border, pt: 1 },
    rectRadius: 0.1,
  });

  slide.addText('Key Highlights / จุดเด่น', {
    x: panelX + 0.22,
    y: panelY + 0.22,
    w: panelW - 0.44,
    h: 0.35,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: COLORS.coral,
  });

  bullets.forEach((b, i) => {
    const by = panelY + 0.72 + i * 1.1;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: panelX + 0.22,
      y: by,
      w: panelW - 0.44,
      h: 0.96,
      fill: { color: COLORS.bg },
      line: { color: COLORS.border, pt: 0.75 },
      rectRadius: 0.08,
    });
    slide.addText(b.head, {
      x: panelX + 0.34,
      y: by + 0.1,
      w: panelW - 0.68,
      h: 0.28,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: COLORS.text,
    });
    slide.addText(b.body, {
      x: panelX + 0.34,
      y: by + 0.38,
      w: panelW - 0.68,
      h: 0.52,
      fontFace: FONT,
      fontSize: 9.5,
      color: COLORS.muted,
      valign: 'top',
    });
  });

  addFooter(slide, pageNum);
}

// ── SLIDE 1: COVER ───────────────────────────────────────────────────────────
{
  const s = pptx.addSlide();
  s.background = { color: COLORS.dark };

  // Left vertical coral stripe
  s.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.22,
    h: 7.5,
    fill: { color: COLORS.coral },
  });

  // Subtle decorative shape right
  s.addShape(pptx.ShapeType.roundRect, {
    x: 8.5,
    y: 1.1,
    w: 4.3,
    h: 5.3,
    fill: { color: COLORS.darkCard },
    line: { color: '334155', pt: 1 },
    rectRadius: 0.15,
  });

  // Brand title
  s.addText(
    [
      { text: 'ELITE', options: { color: 'CBD5E1', bold: true } },
      { text: 'FIT', options: { color: COLORS.coral, bold: true } },
    ],
    {
      x: 0.9,
      y: 1.25,
      w: 6,
      h: 0.8,
      fontFace: FONT,
      fontSize: 44,
    }
  );

  s.addText('Digital Membership & Form System', {
    x: 0.9,
    y: 2.15,
    w: 7.2,
    h: 0.6,
    fontFace: FONT,
    fontSize: 28,
    bold: true,
    color: COLORS.white,
  });

  s.addText(
    'ระบบกรอกแบบฟอร์มสมาชิกออนไลน์ (ใบสมัครสมาชิก • ต่ออายุ/พักสมาชิก • สัญญา PT)\nพร้อมฐานข้อมูลสมาชิกในตัว และพิมพ์เอกสาร PDF รูปแบบทางการได้ทันที',
    {
      x: 0.9,
      y: 2.9,
      w: 7.2,
      h: 1.1,
      fontFace: FONT,
      fontSize: 14,
      color: '94A3B8',
      lineSpacingMultiple: 1.35,
    }
  );

  // Badges on cover
  const badges = [
    'Bilingual Thai + English',
    'Tablet & PC Signature Pad',
    'Auto VAT 7% & Expiry',
    'Official A4 PDF Print',
  ];
  badges.forEach((b, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.9 + col * 3.25,
      y: 4.45 + row * 0.65,
      w: 3.05,
      h: 0.48,
      fill: { color: COLORS.darkCard },
      line: { color: COLORS.coral, pt: 1 },
      rectRadius: 0.08,
    });
    s.addText(`✓  ${b}`, {
      x: 1.05 + col * 3.25,
      y: 4.53 + row * 0.65,
      w: 2.8,
      h: 0.32,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: COLORS.white,
    });
  });

  // Mini preview image on right card
  s.addText('LIVE WEB APPLICATION', {
    x: 8.75,
    y: 1.35,
    w: 3.8,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: COLORS.coral,
  });
  s.addImage({
    path: SHOTS.dashboard,
    x: 8.75,
    y: 1.75,
    w: 3.8,
    h: 2.38,
  });
  s.addImage({
    path: SHOTS.printMembership,
    x: 8.75,
    y: 4.3,
    w: 3.8,
    h: 1.85,
    sizing: { type: 'cover', w: 3.8, h: 1.85 },
  });

  s.addText('Prepared for ELITEFIT Client Presentation  •  2026', {
    x: 0.9,
    y: 6.75,
    w: 7,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    color: '64748B',
  });
}

// ── SLIDE 2: CHALLENGE VS SOLUTION ───────────────────────────────────────────
{
  const s = pptx.addSlide();
  addHeader(
    s,
    '01 • WHY DIGITALIZE?',
    'จากแบบฟอร์มกระดาษ สู่ระบบดิจิทัลครบวงจร (Paper to Digital)',
    'ลดเวลาทำงานหน้าเคาน์เตอร์ ลดความผิดพลาดในการคำนวณ และค้นหาประวัติสมาชิกได้ในไม่กี่วินาที'
  );

  // Left card: Before
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.5,
    w: 5.85,
    h: 5.2,
    fill: { color: COLORS.white },
    line: { color: 'FECACA', pt: 1.5 },
    rectRadius: 0.12,
  });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.5,
    w: 5.85,
    h: 0.65,
    fill: { color: 'FEE2E2' },
    rectRadius: 0.12,
  });
  s.addText('Before: แบบฟอร์มกระดาษเดิม (Paper Process)', {
    x: 0.85,
    y: 1.66,
    w: 5.3,
    h: 0.35,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    color: 'B91C1C',
  });

  const beforeItems = [
    'ต้องเขียนข้อมูลชื่อ-ที่อยู่ซ้ำทุกครั้งที่ลูกค้าต่ออายุ (Amendment) หรือซื้อ PT',
    'คำนวณ VAT 7%, ยอดแบ่งชำระ, วันหมดอายุ และการยืดวันพักสมาชิก (Freeze) ด้วยมือ เสี่ยงผิดพลาด',
    'ติดตามจำนวนครั้งคงเหลือของ Gym Pass (5/10 ครั้ง) และชั่วโมง PT ได้ยาก',
    'เก็บแฟ้มเอกสารกระดาษจำนวนมาก ค้นหาย้อนหลังใช้เวลานาน และเสี่ยงสูญหาย',
    'ต้องนำข้อมูลจากกระดาษไปคีย์ลงระบบอีกรอบ (Double Data Entry)',
  ];
  beforeItems.forEach((txt, i) => {
    s.addText(`✕  ${txt}`, {
      x: 0.88,
      y: 2.38 + i * 0.82,
      w: 5.3,
      h: 0.72,
      fontFace: FONT,
      fontSize: 12,
      color: '475569',
      valign: 'top',
    });
  });

  // Right card: After
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.85,
    y: 1.5,
    w: 5.88,
    h: 5.2,
    fill: { color: COLORS.white },
    line: { color: 'A7F3D0', pt: 1.5 },
    rectRadius: 0.12,
  });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.85,
    y: 1.5,
    w: 5.88,
    h: 0.65,
    fill: { color: COLORS.emeraldSoft },
    rectRadius: 0.12,
  });
  s.addText('After: ระบบ ELITEFIT Digital Form System', {
    x: 7.1,
    y: 1.66,
    w: 5.3,
    h: 0.35,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    color: '047857',
  });

  const afterItems = [
    'กรอกข้อมูลลูกค้าครั้งเดียว สร้างรหัสสมาชิก (01-XXXXXX) อัตโนมัติ และดึงใช้ซ้ำได้ทุกฟอร์ม',
    'คำนวณ VAT 7%, วันหมดอายุ, และการขยายวันหมดอายุเมื่อ Freeze ให้อัตโนมัติ 100%',
    'มีปุ่ม + / - ตัดจำนวนครั้ง Gym Pass (5/10 ครั้ง) และชั่วโมง Personal Training แบบเรียลไทม์',
    'ลูกค้าเซ็นชื่อบนหน้าจอ iPad / แท็บเล็ตได้เลย พร้อมพิมพ์ PDF รูปแบบ ELITEFIT ทันที',
    'จัดเก็บข้อมูลปลอดภัยในฐานข้อมูล SQLite ค้นหาได้ทันทีด้วยรหัส ชื่อ หรือเบอร์โทร',
  ];
  afterItems.forEach((txt, i) => {
    s.addText(`✓  ${txt}`, {
      x: 7.13,
      y: 2.38 + i * 0.82,
      w: 5.32,
      h: 0.72,
      fontFace: FONT,
      fontSize: 12,
      color: COLORS.text,
      valign: 'top',
    });
  });

  addFooter(s, 2);
}

// ── SLIDE 3: SYSTEM OVERVIEW & MODULES ───────────────────────────────────────
{
  const s = pptx.addSlide();
  addHeader(
    s,
    '02 • WHAT WE BUILT',
    'โครงสร้างระบบทั้งหมด (4 Core Modules)',
    'ครอบคลุมทุกบริการของฟิตเนส เชื่อมโยงข้อมูลสมาชิกเป็นหนึ่งเดียว (Single Member Profile)'
  );

  const modules = [
    {
      num: '01',
      title: 'ใบสมัครสมาชิก\nMembership Application',
      desc: '• ออกรหัสสมาชิก & เลขที่สัญญาอัตโนมัติ\n• รองรับ Gym Only / Gym Unlimited / Corporate (3, 6, 12 เดือน)\n• รองรับ Gym Pass รายครั้ง (5 / 10 ครั้ง)\n• แบบประเมินสุขภาพ PAR-Q 7 ข้อ + ลายเซ็นดิจิทัล',
    },
    {
      num: '02',
      title: 'แบบฟอร์มแก้ไข / ต่ออายุ\nMembership Amendment',
      desc: '• ค้นหาและดึงข้อมูลสมาชิกเดิมอัตโนมัติ\n• รองรับต่ออายุ (Recommit), พักสมาชิก (Freeze), อัปเกรด, เปลี่ยนแผน\n• ยืดวันหมดอายุสัญญาให้อัตโนมัติเมื่อ Freeze\n• บันทึกข้อมูลบัตรอย่างปลอดภัย (เฉพาะเลขท้าย 4 หลัก)',
    },
    {
      num: '03',
      title: 'สัญญาครูฝึกส่วนตัว\nPersonal Training (PT)',
      desc: '• ระบุเทรนเนอร์ 1-2 คน พร้อม Grading\n• แพ็กเกจครบตามใบจริง: สมาชิกใหม่, Value, Freedom\n• กำหนดจำนวนชั่วโมงและระยะเวลาเองได้ (Custom)\n• คำนวณวันหมดอายุและ VAT 7% พร้อมเงื่อนไข 6 ข้อ',
    },
    {
      num: '04',
      title: 'ทะเบียนสมาชิก & พิมพ์ PDF\nDirectory & A4 Printing',
      desc: '• ค้นหาประวัติสมาชิก สัญญา และเอกสารย้อนหลัง\n• กดตัดจำนวนครั้ง Gym Pass และ PT ได้ทันที\n• พิมพ์หรือบันทึกเป็นไฟล์ PDF ขนาด A4 รูปแบบทางการ\n• แสดงวันที่ พ.ศ. และลายเซ็นครบถ้วน',
    },
  ];

  modules.forEach((m, idx) => {
    const x = 0.6 + idx * 3.1;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.55,
      w: 2.9,
      h: 4.45,
      fill: { color: COLORS.white },
      line: { color: COLORS.border, pt: 1.2 },
      rectRadius: 0.12,
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.2,
      y: 1.78,
      w: 0.62,
      h: 0.42,
      fill: { color: COLORS.coral },
      rectRadius: 0.08,
    });
    s.addText(m.num, {
      x: x + 0.2,
      y: 1.82,
      w: 0.62,
      h: 0.34,
      align: 'center',
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: COLORS.white,
    });
    s.addText(m.title, {
      x: x + 0.2,
      y: 2.32,
      w: 2.5,
      h: 0.72,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: COLORS.text,
    });
    s.addText(m.desc, {
      x: x + 0.2,
      y: 3.12,
      w: 2.5,
      h: 2.7,
      fontFace: FONT,
      fontSize: 10.5,
      color: COLORS.muted,
      lineSpacingMultiple: 1.35,
      valign: 'top',
    });
  });

  // Bottom tech bar
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 6.2,
    w: 12.13,
    h: 0.72,
    fill: { color: COLORS.dark },
    rectRadius: 0.1,
  });
  s.addText(
    'Tech Stack:  React + TypeScript + Tailwind CSS (Responsive PC & iPad)   |   Node.js + Express + Built-in SQLite (Zero Cloud Cost)   |   PCI-DSS Safe Payment Handling',
    {
      x: 0.85,
      y: 6.36,
      w: 11.6,
      h: 0.38,
      align: 'center',
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: COLORS.white,
    }
  );

  addFooter(s, 3);
}

// ── SLIDE 4: DASHBOARD SCREENSHOT ────────────────────────────────────────────
addScreenSlide({
  pageNum: 4,
  tag: '03 • WEB APP SCREENSHOT',
  title: 'หน้าหลักระบบ (Front-Desk Dashboard)',
  subtitle: 'ภาพรวมสถานะสมาชิกทั้งหมด พร้อมปุ่มลัดสร้างเอกสารและพิมพ์ PDF ได้ใน 1 คลิก',
  imagePath: SHOTS.dashboard,
  bullets: [
    {
      head: '4 KPI Cards แบบเรียลไทม์',
      body: 'แสดงจำนวนสมาชิกทั้งหมด, สัญญาที่ใช้งานอยู่, Gym Pass คงเหลือ และแพ็กเกจ PT คงเหลือ',
    },
    {
      head: 'ปุ่มลัดสร้างฟอร์มทันที',
      body: 'เข้าถึงใบสมัครใหม่, Amendment และสัญญา PT จากแถบด้านบนได้ทันที',
    },
    {
      head: 'รายการล่าสุดแยก 3 หมวด',
      body: 'ดูใบสมัครล่าสุด, รายการต่ออายุ/พักสมาชิก และสัญญา PT ล่าสุดในหน้าเดียว',
    },
    {
      head: 'พิมพ์ PDF ย้อนหลัง 1 คลิก',
      body: 'กดไอคอนเครื่องพิมพ์หลังชื่อลูกค้าเพื่อเปิดหน้าเอกสาร PDF พร้อมพิมพ์ได้ทันที',
    },
  ],
});

// ── SLIDE 5: NEW MEMBERSHIP FORM ─────────────────────────────────────────────
addScreenSlide({
  pageNum: 5,
  tag: '04 • WEB APP SCREENSHOT',
  title: 'ใบสมัครสมาชิกใหม่ (Membership Application Form)',
  subtitle: 'กรอกข้อมูลสมาชิก เลือกแพ็กเกจ คำนวณ VAT 7% ประเมินสุขภาพ PAR-Q และเซ็นชื่อบนหน้าจอ',
  imagePath: SHOTS.newMember,
  bullets: [
    {
      head: 'รหัสอัตโนมัติ (Auto ID)',
      body: 'รันเลขที่สมาชิก (01-XXXXXX) และเลขที่สัญญา (XXXX) ให้อัตโนมัติ ไม่ซ้ำกัน',
    },
    {
      head: 'รองรับทุกประเภทสมาชิก',
      body: 'Gym Only, Gym Unlimited, Corporate (3/6/12 เดือน) และ Gym Pass (5/10 ครั้ง)',
    },
    {
      head: 'คำนวณ VAT 7% & วันหมดอายุ',
      body: 'รองรับยอดเหมาจ่าย, รายเดือน, แบ่งชำระ 2 งวด และแสดงวันที่ พ.ศ. อัตโนมัติ',
    },
    {
      head: 'PAR-Q + ลายเซ็นดิจิทัล',
      body: 'แบบประเมินสุขภาพ 7 ข้อ พร้อมช่องเซ็นชื่อรองรับทั้งเมาส์และปากกาบน iPad',
    },
  ],
});

// ── SLIDE 6: AMENDMENT FORM ──────────────────────────────────────────────────
addScreenSlide({
  pageNum: 6,
  tag: '05 • WEB APP SCREENSHOT',
  title: 'แบบฟอร์มแก้ไข / ต่ออายุ / พักสมาชิก (Amendment Form)',
  subtitle: 'ใช้เมื่อลูกค้าต่ออายุสัญญา (Recommit), พักสมาชิกชั่วคราว (Freeze), เปลี่ยนแผน หรืออัพเดตการชำระเงิน',
  imagePath: SHOTS.amendment,
  bullets: [
    {
      head: 'ค้นหาสมาชิกเดิมอัตโนมัติ',
      body: 'พิมพ์ชื่อ รหัส หรือเบอร์โทร ดึงข้อมูลและสัญญาปัจจุบันขึ้นมาโดยไม่ต้องกรอกใหม่',
    },
    {
      head: 'ต่ออายุ (Recommit) อัตโนมัติ',
      body: 'เลือกแผนใหม่และระยะเวลา (1/3/6/12 เดือน) ระบบคำนวณวันหมดอายุใหม่ทันที',
    },
    {
      head: 'พักสมาชิก (Freeze) + ยืดวัน',
      body: 'คำนวณค่าธรรมเนียม (เช่น 200 + VAT 7% = 214 ฿) และขยายวันหมดอายุให้อัตโนมัติ',
    },
    {
      head: 'Auto-fill รายละเอียดเอกสาร',
      body: 'สร้างข้อความสรุปรายละเอียดภาษาอังกฤษ/ไทยให้พร้อมพิมพ์ลงแบบฟอร์ม Amendment',
    },
  ],
});

// ── SLIDE 7: PT AGREEMENT FORM ───────────────────────────────────────────────
addScreenSlide({
  pageNum: 7,
  tag: '06 • WEB APP SCREENSHOT',
  title: 'สัญญาครูฝึกส่วนตัว (Personal Training Agreement)',
  subtitle: 'เลือกแพ็กเกจ PT ตามตารางมาตรฐานหรือกำหนดจำนวนชั่วโมงเอง พร้อมคำนวณวันหมดอายุอัตโนมัติ',
  imagePath: SHOTS.pt,
  bullets: [
    {
      head: 'ครบทุกแพ็กเกจตามแบบฟอร์มจริง',
      body: 'สมาชิกใหม่ (Health Check 3 / PT Start Up 5), Value (10-50) และ Freedom (10-50)',
    },
    {
      head: 'กำหนดชั่วโมงเองได้ (Custom)',
      body: 'สามารถพิมพ์จำนวนชั่วโมงและระยะเวลา (วัน) ตามที่ลูกค้าต้องการได้อิสระ',
    },
    {
      head: 'คำนวณวันหมดอายุ & VAT 7%',
      body: 'ใส่วันที่ซื้อ ระบบคำนวณวันฝึกวันสุดท้ายและราคารวม VAT 7% ให้อัตโนมัติ',
    },
    {
      head: 'เงื่อนไข 6 ข้อ + ลายเซ็นครบ',
      body: 'แสดงข้อตกลงมาตรฐาน ELITEFIT ครบ 6 ข้อ พร้อมลายเซ็นลูกค้าและผู้จัดการ',
    },
  ],
});

// ── SLIDE 8: MEMBERS DIRECTORY ───────────────────────────────────────────────
addScreenSlide({
  pageNum: 8,
  tag: '07 • WEB APP SCREENSHOT',
  title: 'ทะเบียนสมาชิกและติดตามสิทธิ์ (Members Directory)',
  subtitle: 'ค้นหาสมาชิกทุกคน ดูวันหมดอายุ กดตัดสิทธิ์ Gym Pass / PT และเปิดดูประวัติเอกสารย้อนหลัง',
  imagePath: SHOTS.directory,
  bullets: [
    {
      head: 'ค้นหาทันใจ (Live Search)',
      body: 'ค้นหาได้จากรหัสสมาชิก, ชื่อ-นามสกุล, เบอร์โทรศัพท์ หรือเลขบัตรประชาชน',
    },
    {
      head: 'ติดตาม Gym Pass & PT',
      body: 'กดปุ่ม + / - เพื่อบันทึกการเข้าใช้บริการ Gym Pass (5/10 ครั้ง) และชั่วโมง PT',
    },
    {
      head: 'สถานะชัดเจน (Color Badges)',
      body: 'แยกสีสถานะ Active (เขียว), Frozen (ฟ้า), และจำนวนครั้งคงเหลือ (เหลือง)',
    },
    {
      head: 'ต่อยอดงานหน้าเคาน์เตอร์',
      body: 'กดปุ่ม Amend หรือ +PT หลังชื่อลูกค้าเพื่อเปิดฟอร์มพร้อมดึงชื่อสมาชิกทันที',
    },
  ],
});

// ── SLIDE 9: PRINTING SCREENS (SIDE-BY-SIDE) ─────────────────────────────────
{
  const s = pptx.addSlide();
  addHeader(
    s,
    '08 • OFFICIAL PRINTING SCREEN',
    'หน้าจอพิมพ์เอกสาร A4 (Official ELITEFIT PDF Print Layout)',
    'รูปแบบเอกสารตรงตามแบบฟอร์มกระดาษเดิมของ ELITEFIT รองรับการสั่งพิมพ์ออกเครื่องพิมพ์ หรือบันทึกเป็นไฟล์ PDF'
  );

  // Left Print Screen: Membership Application
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.42,
    w: 5.95,
    h: 5.35,
    fill: { color: COLORS.white },
    line: { color: 'CBD5E1', pt: 1.2 },
    rectRadius: 0.1,
  });
  s.addText('1. ใบสมัครสมาชิก (Membership Application — Print Preview)', {
    x: 0.8,
    y: 1.52,
    w: 5.5,
    h: 0.3,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: COLORS.coral,
  });
  s.addImage({
    path: SHOTS.printMembership,
    x: 0.78,
    y: 1.88,
    w: 5.58,
    h: 3.49,
  });
  s.addText(
    '• ครบทุกส่วน: ข้อมูลสมาชิก, ช่องติ๊กประเภทสมาชิก, ค่าใช้จ่ายวันทำสัญญา, PAR-Q 7 ข้อ\n• แสดงวันที่ พ.ศ. และลายเซ็นดิจิทัลของลูกค้าและผู้จัดการฟิตเนส',
    {
      x: 0.8,
      y: 5.48,
      w: 5.55,
      h: 1.15,
      fontFace: FONT,
      fontSize: 10,
      color: COLORS.muted,
      lineSpacingMultiple: 1.35,
    }
  );

  // Right Print Screen: PT Agreement
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.78,
    y: 1.42,
    w: 5.95,
    h: 5.35,
    fill: { color: COLORS.white },
    line: { color: 'CBD5E1', pt: 1.2 },
    rectRadius: 0.1,
  });
  s.addText('2. สัญญาครูฝึกส่วนตัว (PT Agreement — Print Preview)', {
    x: 6.98,
    y: 1.52,
    w: 5.5,
    h: 0.3,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: COLORS.coral,
  });
  s.addImage({
    path: SHOTS.printPt,
    x: 6.96,
    y: 1.88,
    w: 5.58,
    h: 3.49,
  });
  s.addText(
    '• ไฮไลต์แพ็กเกจที่ลูกค้าเลือกในตาราง New Member / Value / Freedom อัตโนมัติ\n• แสดงราคาก่อน VAT + VAT 7% = ยอดสุทธิ, ข้อตกลง 6 ข้อ และปุ่ม Print / Save PDF',
    {
      x: 6.98,
      y: 5.48,
      w: 5.55,
      h: 1.15,
      fontFace: FONT,
      fontSize: 10,
      color: COLORS.muted,
      lineSpacingMultiple: 1.35,
    }
  );

  addFooter(s, 9);
}

// ── SLIDE 10: BENEFITS & NEXT STEPS ──────────────────────────────────────────
{
  const s = pptx.addSlide();
  s.background = { color: COLORS.dark };

  s.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.1,
    fill: { color: COLORS.coral },
  });

  s.addText('09 • SUMMARY & NEXT STEPS', {
    x: 0.8,
    y: 0.55,
    w: 5,
    h: 0.3,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: COLORS.coral,
  });

  s.addText('พร้อมใช้งานจริงและต่อยอดได้ทันที', {
    x: 0.8,
    y: 0.9,
    w: 10,
    h: 0.55,
    fontFace: FONT,
    fontSize: 28,
    bold: true,
    color: COLORS.white,
  });

  const pillars = [
    {
      title: 'ประหยัดเวลาหน้าเคาน์เตอร์',
      body: 'สมัครสมาชิก ต่ออายุ และทำสัญญา PT ได้เร็วขึ้นกว่าเดิม 3 เท่า ไม่ต้องเขียนข้อมูลซ้ำ',
    },
    {
      title: 'แม่นยำ ตรวจสอบย้อนหลังได้',
      body: 'คำนวณ VAT 7%, วันหมดอายุ และยอดคงเหลือ Gym Pass / PT อัตโนมัติ ลดความผิดพลาด',
    },
    {
      title: 'ติดตั้งง่าย ใช้ได้ทั้ง PC & iPad',
      body: 'รันบนเครื่องคอมพิวเตอร์ฟิตเนส (Local SQLite ฟรี) หรือขึ้น Cloud เพื่อใช้งานหลายสาขาได้ทันที',
    },
  ];

  pillars.forEach((p, i) => {
    const x = 0.8 + i * 4.0;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.85,
      w: 3.7,
      h: 2.35,
      fill: { color: COLORS.darkCard },
      line: { color: '334155', pt: 1 },
      rectRadius: 0.12,
    });
    s.addText(`0${i + 1}`, {
      x: x + 0.25,
      y: 2.05,
      w: 0.6,
      h: 0.35,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: COLORS.coral,
    });
    s.addText(p.title, {
      x: x + 0.25,
      y: 2.48,
      w: 3.2,
      h: 0.4,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: COLORS.white,
    });
    s.addText(p.body, {
      x: x + 0.25,
      y: 2.95,
      w: 3.2,
      h: 1.05,
      fontFace: FONT,
      fontSize: 11,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.35,
    });
  });

  // Next Steps Box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8,
    y: 4.55,
    w: 11.7,
    h: 1.9,
    fill: { color: COLORS.coral },
    rectRadius: 0.12,
  });

  s.addText('Next Steps / ขั้นตอนถัดไปสำหรับลูกค้า', {
    x: 1.1,
    y: 4.78,
    w: 8,
    h: 0.4,
    fontFace: FONT,
    fontSize: 16,
    bold: true,
    color: COLORS.white,
  });

  s.addText(
    '1. ทดลองใช้งาน Live Web App Demo และตรวจสอบความครบถ้วนของช่องข้อมูลบนเอกสาร PDF\n' +
      '2. ปรับแต่งราคาแพ็กเกจมาตรฐาน (Price List), รายชื่อเทรนเนอร์ และโลโก้/เงื่อนไขเพิ่มเติม (ถ้ามี)\n' +
      '3. เลือกรูปแบบการติดตั้ง: เครื่อง PC หน้าเคาน์เตอร์ + iPad (LAN) หรือ Cloud Server ออนไลน์ 24 ชม.',
    {
      x: 1.1,
      y: 5.22,
      w: 11.1,
      h: 1.1,
      fontFace: FONT,
      fontSize: 12,
      color: COLORS.white,
      lineSpacingMultiple: 1.4,
    }
  );

  s.addText('ELITEFIT Digital Membership & Form System  •  Thank You', {
    x: 0.8,
    y: 6.9,
    w: 9,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    color: '64748B',
  });
  s.addText('10 / 10', {
    x: 11.5,
    y: 6.9,
    w: 1.0,
    h: 0.3,
    align: 'right',
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: '64748B',
  });
}

const outPath = path.join(process.cwd(), 'ELITEFIT_Digital_Form_System_Presentation.pptx');
await pptx.writeFile({ fileName: outPath });
console.log(`Generated presentation: ${outPath}`);
