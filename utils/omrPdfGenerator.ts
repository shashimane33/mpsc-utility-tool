// utils/omrPdfGenerator.ts

export type OmrPresetCount = 50 | 80 | 100;

export interface GenerateOmrOptions {
  questions: OmrPresetCount;
  customTitle?: string;
  candidateName?: string;
}

export async function downloadOmrPdf({ questions, customTitle, candidateName }: GenerateOmrOptions): Promise<void> {
  const W = 2480;
  const H = 3508;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const BRAND = '#FF6B00';
  const BRAND_LIGHT = '#FFF4EC';
  const BRAND_FADED = 'rgba(255, 107, 0, 0.22)';
  const INK = '#1F2937';

  // White A4 Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Diagonal Watermark
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-38 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(255, 107, 0, 0.045)';
  ctx.font = '900 310px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MPSC.ai', 0, -780);
  ctx.fillText('MPSC.ai', 0, 0);
  ctx.fillText('MPSC.ai', 0, 780);
  ctx.restore();

  // Outer Frame Geometry
  const M = 90; 
  const FW = W - M * 2; 
  const FH = H - M * 2; 

  ctx.strokeStyle = BRAND;
  ctx.lineWidth = 6;
  ctx.strokeRect(M, M, FW, FH);

  const drawHLine = (y: number, weight = 4) => {
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(M + FW, y);
    ctx.lineWidth = weight;
    ctx.strokeStyle = BRAND;
    ctx.stroke();
  };

  const drawVLine = (x: number, y1: number, y2: number, weight = 4) => {
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.lineWidth = weight;
    ctx.strokeStyle = BRAND;
    ctx.stroke();
  };

  const drawBubble = (cx: number, cy: number, r: number, label: string, filled = false) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (filled) {
      ctx.fillStyle = BRAND;
      ctx.fill();
    } else {
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = BRAND;
      ctx.stroke();
    }
    ctx.fillStyle = filled ? '#FFFFFF' : BRAND;
    ctx.font = `700 ${Math.round(r * 1.05)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
  };

  // ── SECTION 1: TOP HEADER ──
  const H1_Y = M + 140;
  ctx.fillStyle = BRAND_LIGHT;
  ctx.fillRect(M + 3, M + 3, FW - 6, 137);
  drawHLine(H1_Y, 4);

  ctx.fillStyle = BRAND;
  ctx.font = '900 68px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MPSC.ai', M + 45, M + 82);

  ctx.font = '800 24px Inter, system-ui, sans-serif';
  ctx.fillText('STANDARD PRACTICE OMR ANSWER SHEET', M + 45, M + 118);

  const pillW = 360;
  const pillH = 66;
  const pillX = M + FW - pillW - 45;
  const pillY = M + 37;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pillX, pillY, pillW, pillH);
  ctx.lineWidth = 4;
  ctx.strokeStyle = BRAND;
  ctx.strokeRect(pillX, pillY, pillW, pillH);

  ctx.fillStyle = BRAND;
  ctx.font = '900 30px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`QUESTIONS: ${questions}`, pillX + pillW / 2, pillY + pillH / 2 + 2);

  // ── SECTION 2: CANDIDATE & EXAM DETAILS ──
  const H2_Y = H1_Y + 180;
  drawHLine(H2_Y, 4);

  ctx.fillStyle = BRAND;
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillText('CANDIDATE NAME:', M + 45, H1_Y + 72);
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = BRAND_FADED;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(M + 340, H1_Y + 74);
  ctx.lineTo(M + 1520, H1_Y + 74);
  ctx.stroke();

  if (candidateName && candidateName.trim().length > 0) {
    ctx.fillStyle = INK;
    ctx.font = '700 30px Inter, system-ui, sans-serif';
    ctx.fillText(candidateName.trim().toUpperCase(), M + 355, H1_Y + 68);
  }

  ctx.fillStyle = BRAND;
  ctx.fillText('EXAM DATE:', M + 1580, H1_Y + 72);
  ctx.beginPath();
  ctx.moveTo(M + 1785, H1_Y + 74);
  ctx.lineTo(M + FW - 45, H1_Y + 74);
  ctx.stroke();

  ctx.fillText('TEST / SUBJECT:', M + 45, H1_Y + 142);
  ctx.beginPath();
  ctx.moveTo(M + 310, H1_Y + 144);
  ctx.lineTo(M + FW - 45, H1_Y + 144);
  ctx.stroke();
  ctx.restore();

  if (customTitle && customTitle.trim().length > 0) {
    ctx.fillStyle = INK;
    ctx.font = '700 30px Inter, system-ui, sans-serif';
    ctx.fillText(customTitle.trim().toUpperCase(), M + 325, H1_Y + 138);
  }

  // ── SECTION 3: METADATA GRIDS ──
  const H3_Y = H2_Y + 630;
  drawHLine(H3_Y, 4);

  const COL_A_X = M + 760;
  const COL_B_X = COL_A_X + 880;
  drawVLine(COL_A_X, H2_Y, H3_Y, 4);
  drawVLine(COL_B_X, H2_Y, H3_Y, 4);

  // Col A: Roll Number
  ctx.fillStyle = BRAND;
  ctx.font = '900 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROLL NUMBER (7 DIGITS)', M + 380, H2_Y + 48);

  const rollStartX = M + 108;
  const rollColGap = 90;
  const boxW = 66;
  const boxH = 74;
  const boxY = H2_Y + 70;

  for (let c = 0; c < 7; c++) {
    const cx = rollStartX + c * rollColGap;
    ctx.fillStyle = BRAND_LIGHT;
    ctx.fillRect(cx - boxW / 2, boxY, boxW, boxH);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = BRAND;
    ctx.strokeRect(cx - boxW / 2, boxY, boxW, boxH);

    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    for (let r = 0; r < 10; r++) {
      drawBubble(cx, boxY + boxH + 34 + r * 43, 17, digits[r]);
    }
  }

  // Col B Top: Question Booklet Number
  const H3_MID_Y = H2_Y + 220;
  ctx.beginPath();
  ctx.moveTo(COL_A_X, H3_MID_Y);
  ctx.lineTo(COL_B_X, H3_MID_Y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = BRAND;
  ctx.stroke();

  ctx.fillStyle = BRAND;
  ctx.font = '900 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('QUESTION BOOKLET NUMBER', COL_A_X + 440, H2_Y + 52);

  const bkStartX = COL_A_X + 165;
  for (let c = 0; c < 6; c++) {
    const bx = bkStartX + c * 110;
    ctx.fillStyle = BRAND_LIGHT;
    ctx.fillRect(bx - 40, H2_Y + 82, 80, 95);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = BRAND;
    ctx.strokeRect(bx - 40, H2_Y + 82, 80, 95);
  }

  // Col B Bottom Split
  const COL_B_MID_X = COL_A_X + 440;
  drawVLine(COL_B_MID_X, H3_MID_Y, H3_Y, 4);

  // Booklet Series
  ctx.fillStyle = BRAND;
  ctx.font = '900 26px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BOOKLET SERIES', COL_A_X + 220, H3_MID_Y + 52);

  ctx.fillStyle = BRAND_LIGHT;
  ctx.fillRect(COL_A_X + 175, H3_MID_Y + 82, 90, 96);
  ctx.strokeRect(COL_A_X + 175, H3_MID_Y + 82, 90, 96);

  const series = ['A', 'B', 'C', 'D'];
  for (let s = 0; s < 4; s++) {
    drawBubble(COL_A_X + 100 + s * 80, H3_MID_Y + 265, 24, series[s]);
  }

  // Subject Code
  ctx.fillStyle = BRAND;
  ctx.font = '900 26px Inter, system-ui, sans-serif';
  ctx.fillText('SUBJECT CODE', COL_B_MID_X + 220, H3_MID_Y + 52);

  for (let s = 0; s < 3; s++) {
    const sx = COL_B_MID_X + 115 + s * 105;
    ctx.fillStyle = BRAND_LIGHT;
    ctx.fillRect(sx - 40, H3_MID_Y + 82, 80, 96);
    ctx.strokeRect(sx - 40, H3_MID_Y + 82, 80, 96);
  }

  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText('CANDIDATE SIGNATURE', COL_B_MID_X + 220, H3_MID_Y + 355);
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(COL_B_MID_X + 55, H3_MID_Y + 215, 330, 105);
  ctx.restore();

  // Col C: Instructions Panel
  ctx.fillStyle = BRAND_LIGHT;
  ctx.fillRect(COL_B_X + 2, H2_Y + 2, FW - (COL_B_X - M) - 5, 626);

  ctx.fillStyle = BRAND;
  ctx.font = '900 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('IMPORTANT INSTRUCTIONS', COL_B_X + 45, H2_Y + 58);

  ctx.fillStyle = INK;
  ctx.font = '600 24px Inter, system-ui, sans-serif';
  const bullets = [
    '• Use Black or Blue ballpoint pen only.',
    '• Darken the bubble completely.',
    '• Half-filled or ticked bubbles are invalid.',
    '• Do not fold or make stray marks.',
  ];
  bullets.forEach((line, idx) => {
    ctx.fillText(line, COL_B_X + 45, H2_Y + 118 + idx * 46);
  });

  const exY = H2_Y + 465;
  ctx.fillStyle = BRAND;
  ctx.font = '900 24px Inter, system-ui, sans-serif';
  ctx.fillText('CORRECT METHOD:', COL_B_X + 45, exY);
  drawBubble(COL_B_X + 345, exY - 8, 22, '', true);

  ctx.fillText('WRONG METHODS:', COL_B_X + 45, exY + 78);
  drawBubble(COL_B_X + 330, exY + 70, 22, '✓');
  drawBubble(COL_B_X + 405, exY + 70, 22, '✕');
  drawBubble(COL_B_X + 480, exY + 70, 22, '•');

  // ── SECTION 4: MAIN BUBBLE GRID ──
  const H4_Y = H3_Y + 2228;
  drawHLine(H4_Y, 4);

  const cols = 4;
  const maxBlocksPerCol = 5;
  const gridPadX = 55;
  const gridPadY = 48;
  const colGap = 52;
  const rowGap = 36;

  const availW = FW - gridPadX * 2; 
  const blockW = (availW - colGap * (cols - 1)) / cols; 
  const availH = 2228 - gridPadY * 2; 
  const blockH = (availH - rowGap * (maxBlocksPerCol - 1)) / maxBlocksPerCol; 

  const totalBlocks = Math.ceil(questions / 5);
  const blocksPerCol = Math.ceil(totalBlocks / cols);
  const qPerCol = blocksPerCol * 5;

  for (let c = 0; c < cols; c++) {
    const bx = M + gridPadX + c * (blockW + colGap);

    for (let b = 0; b < blocksPerCol; b++) {
      const startQ = c * qPerCol + b * 5 + 1;
      const endQ = Math.min(startQ + 4, questions);
      if (startQ > questions) continue;

      const by = H3_Y + gridPadY + b * (blockH + rowGap);

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = BRAND;
      ctx.strokeRect(bx, by, blockW, blockH);

      const qNumX = bx + 82; 
      const firstBubbleX = bx + 158;
      const bubbleStepX = 96; 

      ctx.fillStyle = BRAND_LIGHT;
      ctx.fillRect(bx + 2, by + 2, blockW - 4, 52);
      ctx.beginPath();
      ctx.moveTo(bx, by + 54);
      ctx.lineTo(bx + blockW, by + 54);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = BRAND_FADED;
      ctx.stroke();

      ctx.fillStyle = BRAND;
      ctx.font = '900 24px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let opt = 0; opt < 4; opt++) {
        ctx.fillText(String(opt + 1), firstBubbleX + opt * bubbleStepX, by + 28);
      }

      const rowStartY = by + 92;
      const rowStepY = 66;

      for (let q = startQ; q <= endQ; q++) {
        const rIdx = q - startQ;
        const ry = rowStartY + rIdx * rowStepY;

        if (rIdx % 2 === 1) {
          ctx.fillStyle = 'rgba(255, 107, 0, 0.03)';
          ctx.fillRect(bx + 4, ry - 28, blockW - 8, 56);
        }

        ctx.fillStyle = BRAND;
        ctx.font = '800 29px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(q), qNumX, ry);

        for (let opt = 0; opt < 4; opt++) {
          drawBubble(firstBubbleX + opt * bubbleStepX, ry, 23, String(opt + 1));
        }
      }
    }
  }

  // ── SECTION 5: EVALUATION FOOTER ──
  ctx.fillStyle = BRAND_LIGHT;
  ctx.fillRect(M + 3, H4_Y + 3, FW - 6, FH - (H4_Y - M) - 6);

  const SCORE_DIV_X = M + FW - 520;
  drawVLine(SCORE_DIV_X, H4_Y, M + FH, 4);

  const metrics = [
    { label: 'TOTAL ATTEMPTED:', color: BRAND, x: M + 55 },
    { label: 'CORRECT ANSWERS:', color: '#047857', x: M + 650 },
    { label: 'WRONG ANSWERS:', color: '#B91C1C', x: M + 1245 },
  ];

  metrics.forEach((m) => {
    ctx.fillStyle = m.color;
    ctx.font = '900 27px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.label, m.x, H4_Y + 75);

    ctx.beginPath();
    ctx.moveTo(m.x + 310, H4_Y + 88);
    ctx.lineTo(m.x + 515, H4_Y + 88);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = m.color;
    ctx.stroke();
  });

  ctx.fillStyle = BRAND;
  ctx.font = '900 30px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FINAL SCORE:', SCORE_DIV_X + 45, H4_Y + 75);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(SCORE_DIV_X + 275, H4_Y + 30, 200, 90);
  ctx.lineWidth = 4;
  ctx.strokeStyle = BRAND;
  ctx.strokeRect(SCORE_DIV_X + 275, H4_Y + 30, 200, 90);

  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const pdfBlob = buildPdfFromJpegDataUrl(jpegDataUrl, W, H);

  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `MPSC_ai_OMR_${questions}_Questions.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildPdfFromJpegDataUrl(dataUrl: string, imgWidth: number, imgHeight: number): Blob {
  const base64 = dataUrl.split(',')[1];
  const binaryImg = atob(base64);
  const imgBytes = new Uint8Array(binaryImg.length);
  for (let i = 0; i < binaryImg.length; i++) {
    imgBytes[i] = binaryImg.charCodeAt(i);
  }

  const pageW = 595.28; 
  const pageH = 841.89; 

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLength = 0;

  const pushStr = (str: string) => {
    const arr = encoder.encode(str);
    chunks.push(arr);
    byteLength += arr.length;
  };

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    byteLength += arr.length;
  };

  const startObj = (id: number) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`
  );

  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  );
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefOffset = byteLength;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}