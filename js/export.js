// =========================================================
// EXPORT TO EXCEL (.xlsx) WITH COMPREHENSIVE STYLING
// =========================================================

    // FULL PROFESSIONAL EXPORT TO EXCEL (.xlsx) WITH BEAUTIFUL STYLING & BORDERS
    async function exportToExcel() {
      showToast("⏳ กำลังสร้างไฟล์ Excel รูปแบบตารางสวยงาม กรุณารอสักครู่...");

      const yearAD = parseInt(document.getElementById("yearSelect").value, 10);
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      const yearTH = yearAD + 543;
      const monthName = THAI_MONTHS[month];
      const leaves = getMonthLeaves(yearAD, month);
      const fileName = `ตารางเวร_First_Tier_${yearAD}_${String(month).padStart(2, '0')}.xlsx`;

      // If ExcelJS is available, generate fully styled workbook
      if (typeof ExcelJS !== 'undefined') {
        try {
          const wb = new ExcelJS.Workbook();
          wb.creator = "First Tier Workforce System";
          wb.created = new Date();

          const thinBorder = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };

          const headerBorder = {
            top: { style: 'thin', color: { argb: 'FF94A3B8' } },
            left: { style: 'thin', color: { argb: 'FF94A3B8' } },
            bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
            right: { style: 'thin', color: { argb: 'FF94A3B8' } }
          };

          // =========================================================
          // 1. SHEET: เวรวันทำการ (Weekday Shifts)
          // =========================================================
          const wsWd = wb.addWorksheet('เวรวันทำการ', {
            views: [{ showGridLines: true }],
            pageSetup: { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 }
          });

          // Set Column Widths (A=24, B-Q=28)
          const wdCols = [{ key: 'col_week', width: 24 }];
          WEEKDAY_COLUMNS.forEach((c, idx) => {
            wdCols.push({ key: `col_${idx}`, width: 28 });
          });
          wsWd.columns = wdCols;

          // Row 1: Main Title Banner
          wsWd.mergeCells('A1:Q1');
          for (let c = 1; c <= 17; c++) {
            const cell = wsWd.getCell(1, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
          }
          const titleCell = wsWd.getCell('A1');
          titleCell.value = `ตารางเวร First Tier ประจำเดือน ${monthName} พ.ศ. ${yearTH}`;
          titleCell.font = { name: 'Sarabun', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
          titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
          wsWd.getRow(1).height = 42;

          // Row 2: Subtitle Info Banner
          wsWd.mergeCells('A2:Q2');
          for (let c = 1; c <= 17; c++) {
            const cell = wsWd.getCell(2, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
          }
          const subCell = wsWd.getCell('A2');
          subCell.value = 'ฝ่ายปฏิบัติการเทคโนโลยีสารสนเทศ • First Tier Support Group (16 ช่องงาน)';
          subCell.font = { name: 'Sarabun', size: 10, italic: true, color: { argb: 'FF7DD3FC' } };
          subCell.alignment = { horizontal: 'center', vertical: 'middle' };
          wsWd.getRow(2).height = 22;

          // Merge A3:A6 for Week Column Header
          wsWd.mergeCells('A3:A6');
          for (let r = 3; r <= 6; r++) {
            const cell = wsWd.getCell(r, 1);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
            cell.border = headerBorder;
          }
          const weekHCell = wsWd.getCell('A3');
          weekHCell.value = 'สัปดาห์ / วันที่';
          weekHCell.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
          weekHCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

          // Row 3: ช่องที่ 1-16
          wsWd.getRow(3).height = 28;
          WEEKDAY_COLUMNS.forEach((col, idx) => {
            const cell = wsWd.getCell(3, idx + 2);
            cell.value = `ช่องที่ ${idx + 1}`;
            cell.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          // Row 4: เวลาทำงาน
          wsWd.getRow(4).height = 24;
          WEEKDAY_COLUMNS.forEach((col, idx) => {
            const cell = wsWd.getCell(4, idx + 2);
            cell.value = `${col.time} น.`;
            cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF1E3A8A' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          // Row 5: เวลาพัก
          wsWd.getRow(5).height = 22;
          WEEKDAY_COLUMNS.forEach((col, idx) => {
            const cell = wsWd.getCell(5, idx + 2);
            cell.value = col.breakTime;
            cell.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF9A3412' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          // Row 6: Role & Code
          wsWd.getRow(6).height = 26;
          WEEKDAY_COLUMNS.forEach((col, idx) => {
            const cell = wsWd.getCell(6, idx + 2);
            cell.value = col.role;
            cell.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cell.border = headerBorder;
          });

          // Row 7: รายละเอียดงาน (Job Description - JD)
          wsWd.getRow(7).height = 70;
          const cellJdHeader = wsWd.getCell(7, 1);
          cellJdHeader.value = 'รายละเอียดงาน (JD)';
          cellJdHeader.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
          cellJdHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          cellJdHeader.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          cellJdHeader.border = headerBorder;

          WEEKDAY_COLUMNS.forEach((col, idx) => {
            const cell = wsWd.getCell(7, idx + 2);
            cell.value = col.jd.map(line => `• ${line}`).join('\n');
            cell.font = { name: 'Sarabun', size: 8.5, color: { argb: 'FF334155' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            cell.border = headerBorder;
          });

          // Data Rows (Weeks)
          let currentRowNum = 8;
          currentSchedule.weeks.forEach((w, wIdx) => {
            const isEvenWeek = wIdx % 2 === 0;
            const defaultRowBg = isEvenWeek ? 'FFFFFFFF' : 'FFF8FAFC';
            const customTimes = w.customTimes || {};
            const isCustomWeek = Object.keys(customTimes).length > 0;

            let maxAgents = 1;
            WEEKDAY_COLUMNS.forEach((col, cIdx) => {
              const len = (w.assignments[cIdx] || []).length;
              if (len > maxAgents) maxAgents = len;
            });

            const rowHeight = maxAgents >= 4 ? 85 : (maxAgents >= 2 ? 55 : 38);
            wsWd.getRow(currentRowNum).height = rowHeight;

            // Week label cell
            const weekCell = wsWd.getCell(currentRowNum, 1);
            let cleanWeekLabel = w.label;
            if (isCustomWeek) cleanWeekLabel += '\n(⚡ ปรับเวลาพิเศษ)';
            weekCell.value = cleanWeekLabel;
            weekCell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: isCustomWeek ? 'FFC2410C' : 'FF1E3A8A' } };
            weekCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isCustomWeek ? 'FFFFEDD5' : 'FFF1F5F9' } };
            weekCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            weekCell.border = thinBorder;

            // Shift slots
            WEEKDAY_COLUMNS.forEach((col, cIdx) => {
              const cell = wsWd.getCell(currentRowNum, cIdx + 2);
              const assigned = w.assignments[cIdx] || [];
              let hasLeaveInSlot = false;

              const formattedLines = assigned.map((rawName, sIdx) => {
                const th = AGENT_NAME_MAP[rawName] ? ` (${AGENT_NAME_MAP[rawName]})` : '';
                const lKey = `W_${wIdx}_${cIdx}_${sIdx}`;
                const leave = leaves[lKey];
                let leaveText = '';
                if (leave) {
                  hasLeaveInSlot = true;
                  const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[month]) ? THAI_MONTHS_SHORT[month] : "";
                  const dText = getLeaveDatesBadgeText(leave, mShort);
                  const dLabel = dText ? ` (${dText})` : '';
                  leaveText = ` [${leave.leaveType}${dLabel}${leave.note ? ': ' + leave.note : ''}]`;
                }
                const customNote = customTimes[cIdx] ? ` [เวลา: ${customTimes[cIdx].time}]` : '';
                return `${rawName}${th}${leaveText}${customNote}`;
              });

              cell.value = formattedLines.join('\n') || '-';
              cell.font = { name: 'Sarabun', size: 10, color: { argb: hasLeaveInSlot ? 'FFC2410C' : 'FF0F172A' } };
              
              if (hasLeaveInSlot) {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
                cell.border = {
                  top: { style: 'thin', color: { argb: 'FFF97316' } },
                  left: { style: 'thin', color: { argb: 'FFF97316' } },
                  bottom: { style: 'thin', color: { argb: 'FFF97316' } },
                  right: { style: 'thin', color: { argb: 'FFF97316' } }
                };
              } else if (customTimes[cIdx]) {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };
                cell.border = thinBorder;
              } else {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: defaultRowBg } };
                cell.border = thinBorder;
              }

              cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });

            currentRowNum++;
          });

          // =========================================================
          // 2. SHEET: เวรวันหยุด (Weekend & BOT Holidays)
          // =========================================================
          const wsWe = wb.addWorksheet('เวรวันหยุด', {
            views: [{ showGridLines: true }],
            pageSetup: { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 }
          });

          wsWe.columns = [
            { key: 'day', width: 14 },
            { key: 'date', width: 14 },
            { key: 'note', width: 30 },
            { key: 's1', width: 28 },
            { key: 's2', width: 28 },
            { key: 's3', width: 28 },
            { key: 's4', width: 28 }
          ];

          // Title Row
          wsWe.mergeCells('A1:G1');
          for (let c = 1; c <= 7; c++) {
            const cell = wsWe.getCell(1, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
          }
          const weTitle = wsWe.getCell('A1');
          weTitle.value = `ตารางเวร First Tier วันหยุด ประจำเดือน ${monthName} พ.ศ. ${yearTH}`;
          weTitle.font = { name: 'Sarabun', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
          weTitle.alignment = { horizontal: 'center', vertical: 'middle' };
          wsWe.getRow(1).height = 42;

          // Subtitle
          wsWe.mergeCells('A2:G2');
          for (let c = 1; c <= 7; c++) {
            const cell = wsWe.getCell(2, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
          }
          const weSub = wsWe.getCell('A2');
          weSub.value = 'ประจำวันเสาร์-อาทิตย์ และวันหยุดตามประกาศ ธปท. (4 กะเวลา)';
          weSub.font = { name: 'Sarabun', size: 10, italic: true, color: { argb: 'FFA7F3D0' } };
          weSub.alignment = { horizontal: 'center', vertical: 'middle' };
          wsWe.getRow(2).height = 22;

          // Header 1: Shift Names
          wsWe.getRow(3).height = 28;
          const weH1 = ['วัน', 'วันที่', 'หมายเหตุวันหยุดพิเศษ', 'เวร 08:00 - 17:00 น.', 'เวร 09:00 - 18:00 น.', 'เวร 10:00 - 19:00 น.', 'เวร 13:30 - 22:30 น.'];
          weH1.forEach((txt, idx) => {
            const cell = wsWe.getCell(3, idx + 1);
            cell.value = txt;
            cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          // Header 2: Break Times
          wsWe.getRow(4).height = 22;
          const weH2 = ['', '', '', 'พัก 13:30 - 14:30', 'พัก 14:30 - 15:30', 'พัก 14:00 - 15:00', 'พัก 16:00 - 17:00'];
          weH2.forEach((txt, idx) => {
            const cell = wsWe.getCell(4, idx + 1);
            cell.value = txt;
            cell.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF9A3412' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          // Header 3: Job Description (JD)
          wsWe.getRow(5).height = 65;
          const cellHolJdHeader = wsWe.getCell(5, 3);
          cellHolJdHeader.value = 'รายละเอียดงาน (JD)';
          cellHolJdHeader.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: 'FF065F46' } };
          cellHolJdHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F4EA' } };
          cellHolJdHeader.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          cellHolJdHeader.border = headerBorder;

          for (let s = 0; s < 4; s++) {
            const cell = wsWe.getCell(5, s + 4);
            const meta = HOLIDAY_SHIFT_META[s];
            cell.value = (meta && meta.jd) ? meta.jd.map(l => `• ${l}`).join('\n') : '-';
            cell.font = { name: 'Sarabun', size: 8.5, color: { argb: 'FF1E293B' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            cell.border = headerBorder;
          }

          // Holiday Data Rows
          let holRowNum = 6;
          currentSchedule.holidays.forEach((h, hIdx) => {
            const isSun = h.dayName === 'อาทิตย์';
            const isSat = h.dayName === 'เสาร์';
            const dayBgColor = isSun ? 'FFFFF1F2' : (isSat ? 'FFFFFBEB' : 'FFEFF6FF');
            const dayTextColor = isSun ? 'FFE11D48' : (isSat ? 'FFB45309' : 'FF1E3A8A');

            wsWe.getRow(holRowNum).height = 34;

            const cDay = wsWe.getCell(holRowNum, 1);
            cDay.value = h.dayName;
            cDay.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: dayTextColor } };
            cDay.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: dayBgColor } };
            cDay.alignment = { horizontal: 'center', vertical: 'middle' };
            cDay.border = thinBorder;

            const cDate = wsWe.getCell(holRowNum, 2);
            cDate.value = `${h.date} ${THAI_MONTHS_SHORT[month]}`;
            cDate.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
            cDate.alignment = { horizontal: 'center', vertical: 'middle' };
            cDate.border = thinBorder;

            const cNote = wsWe.getCell(holRowNum, 3);
            const cleanNote = (h.note || h.holidayName || '').replace(/^วันหยุด\s*ธปท\.?\s*:\s*/i, '').replace(/\(ธปท\.?\)/i, '').trim();
            cNote.value = cleanNote ? `🏦 ${cleanNote}` : '-';
            cNote.font = { name: 'Sarabun', size: 9.5, color: { argb: cleanNote ? 'FFB45309' : 'FF64748B' } };
            cNote.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cleanNote ? 'FFFEF3C7' : 'FFFFFFFF' } };
            cNote.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cNote.border = thinBorder;

            for (let s = 0; s < 4; s++) {
              const cShift = wsWe.getCell(holRowNum, 4 + s);
              const ag = h.shifts[s] || '-';
              const th = AGENT_NAME_MAP[ag] ? ` (${AGENT_NAME_MAP[ag]})` : '';
              const lKey = `H_${hIdx}_${s}`;
              const leave = leaves[lKey];
              let leaveText = '';
              if (leave) leaveText = ` [${leave.leaveType}]`;

              cShift.value = `${ag}${th}${leaveText}`;
              cShift.font = { name: 'Sarabun', size: 10, color: { argb: leave ? 'FFC2410C' : 'FF0F172A' } };
              cShift.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: leave ? 'FFFFEDD5' : 'FFFFFFFF' } };
              cShift.alignment = { horizontal: 'center', vertical: 'middle' };
              cShift.border = leave ? {
                top: { style: 'thin', color: { argb: 'FFF97316' } },
                left: { style: 'thin', color: { argb: 'FFF97316' } },
                bottom: { style: 'thin', color: { argb: 'FFF97316' } },
                right: { style: 'thin', color: { argb: 'FFF97316' } }
              } : thinBorder;
            }

            holRowNum++;
          });

          // =========================================================
          // 3. SHEET: สรุปสถิติรายบุคคล (Agent Summary)
          // =========================================================
          const wsSum = wb.addWorksheet('สรุปรายบุคคล', {
            views: [{ showGridLines: true }],
            pageSetup: { fitToWidth: 1, fitToHeight: 0 }
          });

          wsSum.columns = [
            { key: 'no', width: 10 },
            { key: 'user', width: 24 },
            { key: 'thName', width: 24 },
            { key: 'call', width: 26 },
            { key: 'hol', width: 20 },
            { key: 'leave', width: 20 }
          ];

          wsSum.mergeCells('A1:F1');
          for (let c = 1; c <= 6; c++) {
            const cell = wsSum.getCell(1, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
          }
          const sumTitle = wsSum.getCell('A1');
          sumTitle.value = `สรุปสถิติการปฏิบัติงาน First Tier ประจำเดือน ${monthName} พ.ศ. ${yearTH}`;
          sumTitle.font = { name: 'Sarabun', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
          sumTitle.alignment = { horizontal: 'center', vertical: 'middle' };
          wsSum.getRow(1).height = 42;

          wsSum.getRow(2).height = 28;
          const sumH = ['ลำดับ', 'ชื่อผู้ใช้ (Username)', 'ชื่อภาษาไทย', 'กะ Call Center (8C/8.3C)', 'เวรวันหยุด (วัน)', 'จำนวนวันลา (วัน)'];
          sumH.forEach((txt, idx) => {
            const cell = wsSum.getCell(2, idx + 1);
            cell.value = txt;
            cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          const monthLeaveRecs = (typeof collectMonthLeaveRecords === 'function') ? collectMonthLeaveRecords(yearAD, month) : [];

          AGENTS.forEach((a, idx) => {
            let callCount = 0, holCount = 0;
            let leaveCount = monthLeaveRecs
              .filter(r => r.agent === a)
              .reduce((sum, r) => sum + (r.dayCount || 0), 0);
            currentSchedule.weeks.forEach((w, wIdx) => {
              WEEKDAY_COLUMNS.forEach((col, cIdx) => {
                const list = w.assignments[cIdx] || [];
                list.forEach((ag, sIdx) => {
                  if (ag === a) {
                    if (col.code === '8C' || col.code === '8.3C') callCount++;
                  }
                });
              });
            });

            currentSchedule.holidays.forEach((h, hIdx) => {
              h.shifts.forEach((ag, sIdx) => {
                if (ag === a) {
                  holCount++;
                }
              });
            });

            const rNum = idx + 3;
            const isEven = idx % 2 === 0;
            const rBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';
            wsSum.getRow(rNum).height = 26;

            const cNo = wsSum.getCell(rNum, 1);
            cNo.value = idx + 1;
            cNo.alignment = { horizontal: 'center', vertical: 'middle' };
            cNo.border = thinBorder;
            cNo.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };

            const cUser = wsSum.getCell(rNum, 2);
            cUser.value = a;
            cUser.font = { name: 'Sarabun', size: 10, bold: true };
            cUser.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
            cUser.border = thinBorder;
            cUser.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };

            const cTh = wsSum.getCell(rNum, 3);
            cTh.value = AGENT_NAME_MAP[a] || a;
            cTh.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
            cTh.border = thinBorder;
            cTh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };

            const cCall = wsSum.getCell(rNum, 4);
            cCall.value = `${callCount} สัปดาห์`;
            cCall.alignment = { horizontal: 'center', vertical: 'middle' };
            cCall.border = thinBorder;
            cCall.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };

            const cHol = wsSum.getCell(rNum, 5);
            cHol.value = `${holCount} วัน`;
            cHol.alignment = { horizontal: 'center', vertical: 'middle' };
            cHol.border = thinBorder;
            cHol.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };

            const cLeave = wsSum.getCell(rNum, 6);
            cLeave.value = `${leaveCount} วัน`;
            cLeave.alignment = { horizontal: 'center', vertical: 'middle' };
            cLeave.border = thinBorder;
            cLeave.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: leaveCount > 0 ? 'FFFFEDD5' : rBg } };
            if (leaveCount > 0) {
              cLeave.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FFC2410C' } };
            }
          });

          // =========================================================
          // 4B. SHEET: ตารางการลาประจำเดือน (1-31 Calendar Matrix Grid)
          // =========================================================
          if (typeof buildLeaveCalendarGridData === 'function') {
            const lvGrid = buildLeaveCalendarGridData(yearAD, month, monthLeaveRecs);
            const totalCols = lvGrid.daysInMonth + 2; // Col 1 = Name, Col 2..N+1 = Days 1..N, Last Col = Total
            const wsLeave = wb.addWorksheet('ตารางการลาประจำเดือน', {
              views: [{ showGridLines: true, state: 'frozen', xSplit: 1, ySplit: 6 }],
              pageSetup: { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 }
            });

            wsLeave.getColumn(1).width = 26;
            for (let d = 1; d <= lvGrid.daysInMonth; d++) {
              wsLeave.getColumn(d + 1).width = 4.2;
            }
            wsLeave.getColumn(totalCols).width = 11;

            // Row 1: Title + Holiday Notes
            wsLeave.getRow(1).height = 34;
            wsLeave.mergeCells(1, 1, 1, Math.min(14, totalCols));
            const lvTitle = wsLeave.getCell(1, 1);
            lvTitle.value = `ตารางการลา ประจำเดือน${monthName} ${yearTH}`;
            lvTitle.font = { name: 'Sarabun', size: 18, bold: true, color: { argb: 'FF5C2416' } };
            lvTitle.alignment = { horizontal: 'left', vertical: 'middle' };

            if (lvGrid.holidayNotesList.length > 0 && totalCols > 15) {
              wsLeave.mergeCells(1, 15, 2, totalCols);
              const holNoteCell = wsLeave.getCell(1, 15);
              holNoteCell.value = lvGrid.holidayNotesList.map(h => `วันที่ ${h.date} ${h.name}`).join('\n');
              holNoteCell.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: 'FF111827' } };
              holNoteCell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            }

            // Row 2: Legend Key (คีย์ประเภทการขาดงาน)
            wsLeave.getRow(2).height = 22;
            const legendSpec = [
              { col: 1, label: 'คีย์ประเภทการขาดงาน', bg: 'FFD8E4BC', fg: 'FF1F2937' },
              { col: 2, span: 2, label: 'วันหยุด', bg: 'FFD9654F', fg: 'FFFFFFFF' },
              { col: 4, span: 2, label: 'ลาพักร้อน', bg: 'FF00B050', fg: 'FF052E16' },
              { col: 6, span: 2, label: 'ลากิจ', bg: 'FFFFC000', fg: 'FF111827' },
              { col: 8, span: 2, label: 'ลาป่วย', bg: 'FFF43F5E', fg: 'FFFFFFFF' },
              { col: 10, span: 2, label: 'อบรม', bg: 'FF06B6D4', fg: 'FFFFFFFF' },
              { col: 12, span: 2, label: 'ห้ามลา', bg: 'FFA6A6A6', fg: 'FFFFFFFF' }
            ];
            legendSpec.forEach(item => {
              if (item.span && item.col + item.span - 1 <= totalCols) {
                wsLeave.mergeCells(2, item.col, 2, item.col + item.span - 1);
              }
              const cell = wsLeave.getCell(2, item.col);
              cell.value = item.label;
              cell.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: item.fg } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: item.bg } };
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
              cell.border = thinBorder;
            });

            // Row 3: Blank spacer
            wsLeave.getRow(3).height = 8;

            // Row 4: Banner Row (Month | วันที่ที่ขาดงาน | Year AD)
            wsLeave.getRow(4).height = 26;
            const bannerMonth = wsLeave.getCell(4, 1);
            bannerMonth.value = monthName;
            bannerMonth.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
            bannerMonth.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            bannerMonth.alignment = { horizontal: 'center', vertical: 'middle' };
            bannerMonth.border = thinBorder;

            wsLeave.mergeCells(4, 2, 4, lvGrid.daysInMonth + 1);
            const bannerDays = wsLeave.getCell(4, 2);
            bannerDays.value = 'วันที่ที่ขาดงาน';
            bannerDays.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
            bannerDays.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            bannerDays.alignment = { horizontal: 'center', vertical: 'middle' };
            for (let c = 2; c <= lvGrid.daysInMonth + 1; c++) {
              wsLeave.getCell(4, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
              wsLeave.getCell(4, c).border = thinBorder;
            }

            const bannerYear = wsLeave.getCell(4, totalCols);
            bannerYear.value = yearAD;
            bannerYear.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
            bannerYear.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            bannerYear.alignment = { horizontal: 'center', vertical: 'middle' };
            bannerYear.border = thinBorder;

            // Row 5: Day-of-week row
            wsLeave.getRow(5).height = 18;
            wsLeave.getCell(5, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAF5' } };
            wsLeave.getCell(5, 1).border = thinBorder;
            lvGrid.dayMeta.forEach((dm, idx) => {
              const c = wsLeave.getCell(5, idx + 2);
              c.value = dm.dowShort;
              c.font = { name: 'Sarabun', size: 9, bold: true, color: { argb: dm.isHoliday ? 'FFB91C1C' : 'FF334155' } };
              c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: dm.isHoliday ? 'FFFEF2F2' : 'FFFAFAF5' } };
              c.alignment = { horizontal: 'center', vertical: 'middle' };
              c.border = thinBorder;
            });
            wsLeave.getCell(5, totalCols).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAF5' } };
            wsLeave.getCell(5, totalCols).border = thinBorder;

            // Row 6: Date numbers header (ชื่อพนักงาน | 1..31 | จำนวนวัน:)
            wsLeave.getRow(6).height = 22;
            const hName = wsLeave.getCell(6, 1);
            hName.value = 'ชื่อพนักงาน';
            hName.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF111827' } };
            hName.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            hName.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
            hName.border = headerBorder;

            lvGrid.dayMeta.forEach((dm, idx) => {
              const c = wsLeave.getCell(6, idx + 2);
              c.value = dm.day;
              c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: dm.isNoLeave ? 'FFFFFFFF' : 'FF111827' } };
              c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: dm.isNoLeave ? 'FF9CA3AF' : 'FFEEECE1' } };
              c.alignment = { horizontal: 'center', vertical: 'middle' };
              c.border = headerBorder;
            });

            const hTot = wsLeave.getCell(6, totalCols);
            hTot.value = 'จำนวนวัน:';
            hTot.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
            hTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            hTot.alignment = { horizontal: 'center', vertical: 'middle' };
            hTot.border = headerBorder;

            // Body Rows: One row per employee
            const leaveTypeArgb = {
              'ลาพักร้อน': { bg: 'FF00B050', fg: 'FF052E16' },
              'ลากิจ': { bg: 'FFFFC000', fg: 'FF111827' },
              'ลาป่วย': { bg: 'FFF43F5E', fg: 'FFFFFFFF' },
              'อบรม': { bg: 'FF06B6D4', fg: 'FFFFFFFF' }
            };

            lvGrid.agentsList.forEach((ag, aIdx) => {
              const rNum = 7 + aIdx;
              wsLeave.getRow(rNum).height = 22;
              const thName = AGENT_NAME_MAP[ag] || ag;

              const cName = wsLeave.getCell(rNum, 1);
              cName.value = `${thName} (${ag})`;
              cName.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
              cName.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
              cName.border = thinBorder;

              lvGrid.dayMeta.forEach((dm, dIdx) => {
                const c = wsLeave.getCell(rNum, dIdx + 2);
                c.border = thinBorder;
                c.alignment = { horizontal: 'center', vertical: 'middle' };

                const entry = lvGrid.dayOrderMap[dm.day][ag];
                if (entry) {
                  const style = leaveTypeArgb[entry.rec.leaveType] || { bg: 'FF8B5CF6', fg: 'FFFFFFFF' };
                  c.value = entry.orderNum;
                  c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: style.fg } };
                  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.bg } };
                } else if (dm.isHoliday) {
                  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9654F' } };
                } else if (dm.isNoLeave) {
                  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA6A6A6' } };
                }
              });

              const cAgentTot = wsLeave.getCell(rNum, totalCols);
              const tot = lvGrid.agentTotals[ag] || 0;
              cAgentTot.value = tot;
              cAgentTot.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
              cAgentTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: tot > 0 ? 'FFEDEADD' : 'FFFFFFFF' } };
              cAgentTot.alignment = { horizontal: 'center', vertical: 'middle' };
              cAgentTot.border = thinBorder;
            });

            // Footer Row (ผลรวม)
            const footRowNum = 7 + lvGrid.agentsList.length;
            wsLeave.getRow(footRowNum).height = 25;
            const cFootLabel = wsLeave.getCell(footRowNum, 1);
            cFootLabel.value = `${monthName} ผลรวม`;
            cFootLabel.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
            cFootLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8FAADC' } };
            cFootLabel.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
            cFootLabel.border = headerBorder;

            lvGrid.dayMeta.forEach((dm, dIdx) => {
              const cnt = lvGrid.dailySums[dm.day] || 0;
              const c = wsLeave.getCell(footRowNum, dIdx + 2);
              c.value = cnt;
              c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: cnt >= 3 ? 'FFB91C1C' : 'FF111827' } };
              c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cnt >= 3 ? 'FFFEF2F2' : 'FFF8FAFC' } };
              c.alignment = { horizontal: 'center', vertical: 'middle' };
              c.border = headerBorder;
            });

            const cGrand = wsLeave.getCell(footRowNum, totalCols);
            cGrand.value = lvGrid.grandTotal;
            cGrand.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FF1E3A8A' } };
            cGrand.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2FF' } };
            cGrand.alignment = { horizontal: 'center', vertical: 'middle' };
            cGrand.border = headerBorder;
          }

          // =========================================================
          // 4. SHEET: ประวัติการสลับเวร (Swap History Audit Log)
          // =========================================================
          const wsSwap = wb.addWorksheet('ประวัติการสลับเวร', {
            views: [{ showGridLines: true }],
            pageSetup: { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 }
          });

          wsSwap.columns = [
            { key: 'no', width: 8 },
            { key: 'datetime', width: 22 },
            { key: 'type', width: 20 },
            { key: 'agentA', width: 28 },
            { key: 'origA', width: 34 },
            { key: 'agentB', width: 28 },
            { key: 'origB', width: 34 },
            { key: 'resultA', width: 40 },
            { key: 'resultB', width: 40 }
          ];

          wsSwap.mergeCells('A1:I1');
          for (let c = 1; c <= 9; c++) {
            const cell = wsSwap.getCell(1, c);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
          }
          const swapTitle = wsSwap.getCell('A1');
          swapTitle.value = `บันทึกประวัติการสลับเวร First Tier ประจำเดือน ${monthName} พ.ศ. ${yearTH}`;
          swapTitle.font = { name: 'Sarabun', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
          swapTitle.alignment = { horizontal: 'center', vertical: 'middle' };
          wsSwap.getRow(1).height = 42;

          wsSwap.getRow(2).height = 28;
          const swapHeaders = [
            'ลำดับ',
            'วัน-เวลาที่สลับ',
            'ประเภทการสลับ',
            'ผู้ขอสลับ A',
            'เวรเดิมของ A',
            'สลับกับ B',
            'เวรเดิมของ B',
            'ผลลัพธ์: A ย้ายไปทำ',
            'ผลลัพธ์: B ย้ายไปทำ'
          ];
          swapHeaders.forEach((txt, idx) => {
            const cell = wsSwap.getCell(2, idx + 1);
            cell.value = txt;
            cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          const currentMonthSwaps = (swapHistory || []);
          if (currentMonthSwaps.length === 0) {
            wsSwap.getRow(3).height = 32;
            wsSwap.mergeCells('A3:I3');
            const emptyCell = wsSwap.getCell('A3');
            emptyCell.value = 'ไม่มีรายการสลับเวรในเดือนนี้ (ตารางปฏิบัติงานตรงตามต้นฉบับ)';
            emptyCell.font = { name: 'Sarabun', size: 11, italic: true, color: { argb: 'FF64748B' } };
            emptyCell.alignment = { horizontal: 'center', vertical: 'middle' };
            for (let c = 1; c <= 9; c++) {
              wsSwap.getCell(3, c).border = thinBorder;
            }
          } else {
            currentMonthSwaps.forEach((item, idx) => {
              const rNum = idx + 3;
              const isEven = idx % 2 === 0;
              const rBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';
              wsSwap.getRow(rNum).height = 28;

              const isRich = !!(item.agentA && item.agentB);
              const tag = item.swapTag || (item.detail && item.detail.match(/\[(.*?)\]/) ? `[${item.detail.match(/\[(.*?)\]/)[1]}]` : '[สลับเวร]');
              const timeDisplay = item.dateStr ? `${item.dateStr} ${item.timeStr || ''}` : (item.time || '-');

              const rowData = [
                idx + 1,
                timeDisplay,
                tag,
                isRich ? `${item.agentA.username} (${item.agentA.thName})` : (item.detail || '-'),
                isRich ? item.agentA.desc : '-',
                isRich ? `${item.agentB.username} (${item.agentB.thName})` : '-',
                isRich ? item.agentB.desc : '-',
                isRich ? item.summaryAtoB : '-',
                isRich ? item.summaryBtoA : '-'
              ];

              rowData.forEach((val, cIdx) => {
                const cell = wsSwap.getCell(rNum, cIdx + 1);
                cell.value = val;
                cell.font = { name: 'Sarabun', size: 10 };
                cell.border = thinBorder;
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rBg } };
                if (cIdx === 0 || cIdx === 1 || cIdx === 2) {
                  cell.alignment = { horizontal: 'center', vertical: 'middle' };
                } else {
                  cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
                }
              });
            });
          }

          // =========================================================
          // 4. SHEET: รายละเอียดหน้าที่ (Job Description Reference)
          // =========================================================
          const wsJdRef = wb.addWorksheet('รายละเอียดหน้าที่ (JD)', {
            views: [{ showGridLines: true }]
          });

          wsJdRef.columns = [
            { key: 'category', width: 16 },
            { key: 'slot', width: 14 },
            { key: 'code', width: 14 },
            { key: 'role', width: 28 },
            { key: 'time', width: 20 },
            { key: 'break', width: 26 },
            { key: 'jd', width: 65 }
          ];

          wsJdRef.mergeCells('A1:G1');
          for (let c = 1; c <= 7; c++) {
            wsJdRef.getCell(1, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
          }
          const jdTitleCell = wsJdRef.getCell('A1');
          jdTitleCell.value = 'คู่มือรายละเอียดหน้าที่และเวลาปฏิบัติงาน (First Tier Support Job Description)';
          jdTitleCell.font = { name: 'Sarabun', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
          jdTitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
          wsJdRef.getRow(1).height = 36;

          wsJdRef.getRow(2).height = 26;
          const jdHeaders = ['หมวดหมู่', 'ลำดับช่อง', 'รหัสกะ', 'บทบาท / หน้าที่', 'เวลาทำงาน', 'เวลาพัก', 'รายละเอียดงาน (Job Description)'];
          jdHeaders.forEach((txt, idx) => {
            const cell = wsJdRef.getCell(2, idx + 1);
            cell.value = txt;
            cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = headerBorder;
          });

          let jdRowIdx = 3;
          WEEKDAY_COLUMNS.forEach((col, idx) => {
            wsJdRef.getRow(jdRowIdx).height = Math.max(30, col.jd.length * 18);
            const rowData = [
              'เวรวันทำการ',
              `ช่องที่ ${idx + 1}`,
              'กะที่ ' + (idx + 1),
              col.role,
              `${col.time} น.`,
              col.breakTime,
              col.jd.map(line => `• ${line}`).join('\n')
            ];
            rowData.forEach((val, cIdx) => {
              const cell = wsJdRef.getCell(jdRowIdx, cIdx + 1);
              cell.value = val;
              cell.font = { name: 'Sarabun', size: 9.5 };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } };
              cell.alignment = { horizontal: cIdx === 6 ? 'left' : 'center', vertical: 'middle', wrapText: true };
              cell.border = thinBorder;
            });
            jdRowIdx++;
          });

          HOLIDAY_SHIFT_META.forEach((meta, idx) => {
            wsJdRef.getRow(jdRowIdx).height = Math.max(30, (meta.jd || []).length * 18);
            const rowData = [
              'เวรวันหยุด',
              `กะที่ ${idx + 1}`,
              `วันหยุด-${idx + 1}`,
              meta.role || `เวรวันหยุด กะที่ ${idx + 1}`,
              meta.time,
              meta.breakTime,
              (meta.jd || []).map(line => `• ${line}`).join('\n')
            ];
            rowData.forEach((val, cIdx) => {
              const cell = wsJdRef.getCell(jdRowIdx, cIdx + 1);
              cell.value = val;
              cell.font = { name: 'Sarabun', size: 9.5 };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
              cell.alignment = { horizontal: cIdx === 6 ? 'left' : 'center', vertical: 'middle', wrapText: true };
              cell.border = thinBorder;
            });
            jdRowIdx++;
          });

          // Write buffer and download
          const buffer = await wb.xlsx.writeBuffer();
          const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);

          showToast(`📊 ส่งออกไฟล์ Excel "${fileName}" สวยงามระดับมืออาชีพเรียบร้อยแล้ว!`);
          return;
        } catch (excelErr) {
          console.error("ExcelJS styling export error, falling back to basic:", excelErr);
        }
      }

      // Fallback to SheetJS if ExcelJS is not ready
      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const wdAoa = [[`ตารางเวร First Tier ประจำเดือน ${monthName} พ.ศ. ${yearTH}`]];
        const hSlot = ["สัปดาห์ / วันที่"];
        const hTime = ["เวลาทำงาน"];
        const hBreak = ["เวลาพัก"];
        const hRole = ["หน้าที่ / ช่อง"];
        const hJd = ["รายละเอียดงาน (JD)"];
        WEEKDAY_COLUMNS.forEach((c, idx) => {
          hSlot.push(`ช่องที่ ${idx + 1}`);
          hTime.push(c.time);
          hBreak.push(c.breakTime);
          hRole.push(c.role);
          hJd.push(c.jd.join("\n"));
        });
        wdAoa.push(hSlot); wdAoa.push(hTime); wdAoa.push(hBreak); wdAoa.push(hRole); wdAoa.push(hJd);

        currentSchedule.weeks.forEach((w, wIdx) => {
          let maxSlots = 1;
          WEEKDAY_COLUMNS.forEach((col, cIdx) => {
            const len = (w.assignments[cIdx] || []).length;
            if (len > maxSlots) maxSlots = len;
          });
          const customTimes = w.customTimes || {};
          const isCustomWeek = Object.keys(customTimes).length > 0;
          const weekTitle = isCustomWeek ? `${w.label} (⚡ ปรับเวลาพิเศษ)` : w.label;

          for (let r = 0; r < maxSlots; r++) {
            const rowVals = [r === 0 ? weekTitle : ""];
            WEEKDAY_COLUMNS.forEach((col, cIdx) => {
              const rawName = (w.assignments[cIdx] || [])[r] || "";
              if (!rawName) { rowVals.push(""); return; }
              const thName = AGENT_NAME_MAP[rawName] ? ` (${AGENT_NAME_MAP[rawName]})` : "";
              const lKey = `W_${wIdx}_${cIdx}_${r}`;
              const leave = leaves[lKey];
              const leaveText = leave ? ` [${leave.leaveType}]` : "";
              const timeOverride = customTimes[cIdx] ? ` [เวลา: ${customTimes[cIdx].time}]` : "";
              rowVals.push(`${rawName}${thName}${leaveText}${timeOverride}`);
            });
            wdAoa.push(rowVals);
          }
        });

        const wsWd = XLSX.utils.aoa_to_sheet(wdAoa);
        wsWd['!cols'] = [{ wch: 28 }];
        WEEKDAY_COLUMNS.forEach(() => wsWd['!cols'].push({ wch: 26 }));
        XLSX.utils.book_append_sheet(wb, wsWd, "เวรวันทำการ");

        const weAoa = [[`ตารางเวร First Tier วันหยุด ประจำเดือน ${monthName} พ.ศ. ${yearTH}`]];
        weAoa.push(["วัน", "วันที่", "หมายเหตุวันหยุด", "เวร 08:00 - 17:00 น.", "เวร 09:00 - 18:00 น.", "เวร 10:00 - 19:00 น.", "เวร 13:30 - 22:30 น."]);
        const weJdRow = ["", "", "รายละเอียดหน้าที่ (JD)"];
        for (let s = 0; s < 4; s++) {
          weJdRow.push((HOLIDAY_SHIFT_META[s] && HOLIDAY_SHIFT_META[s].jd) ? HOLIDAY_SHIFT_META[s].jd.join("\n") : "");
        }
        weAoa.push(weJdRow);
        currentSchedule.holidays.forEach((h, hIdx) => {
          const row = [h.dayName, `${h.date} ${THAI_MONTHS_SHORT[month]}`, h.note || ""];
          for (let s = 0; s < 4; s++) {
            const rawName = h.shifts[s] || "";
            const thName = AGENT_NAME_MAP[rawName] ? ` (${AGENT_NAME_MAP[rawName]})` : "";
            row.push(rawName ? `${rawName}${thName}` : "-");
          }
          weAoa.push(row);
        });
        const wsWe = XLSX.utils.aoa_to_sheet(weAoa);
        XLSX.utils.book_append_sheet(wb, wsWe, "เวรวันหยุด");

        // Sheet 4 Fallback: ประวัติการสลับเวร
        const swapAoa = [[`ประวัติการสลับเวร First Tier ประจำเดือน ${monthName} พ.ศ. ${yearTH}`]];
        swapAoa.push(["ลำดับ", "วัน-เวลาที่สลับ", "ประเภท", "ผู้ขอสลับ A", "เวรเดิม A", "สลับกับ B", "เวรเดิม B", "ผลลัพธ์"]);
        (swapHistory || []).forEach((item, idx) => {
          const isRich = !!(item.agentA && item.agentB);
          const timeDisplay = item.dateStr ? `${item.dateStr} ${item.timeStr || ''}` : (item.time || '-');
          const tag = item.swapTag || '[สลับเวร]';
          if (isRich) {
            swapAoa.push([
              idx + 1,
              timeDisplay,
              tag,
              `${item.agentA.username} (${item.agentA.thName})`,
              item.agentA.desc,
              `${item.agentB.username} (${item.agentB.thName})`,
              item.agentB.desc,
              `${item.summaryAtoB} | ${item.summaryBtoA}`
            ]);
          } else {
            swapAoa.push([idx + 1, timeDisplay, tag, item.detail || '-', '', '', '', '']);
          }
        });
        const wsSwapFb = XLSX.utils.aoa_to_sheet(swapAoa);
        XLSX.utils.book_append_sheet(wb, wsSwapFb, "ประวัติการสลับเวร");

        // Sheet 5 Fallback: สรุปการลาประจำเดือน
        const lvFbRecs = (typeof collectMonthLeaveRecords === 'function') ? collectMonthLeaveRecords(yearAD, month) : [];
        const lvAoa = [[`สรุปภาพรวมการลาประจำเดือน ${monthName} พ.ศ. ${yearTH}`]];
        lvAoa.push(["ลำดับ", "พนักงาน", "ประเภทการลา", "วันที่ลา", "จำนวน (วัน)", "กะเดิม", "หมายเหตุ"]);
        lvFbRecs.forEach((r, idx) => {
          lvAoa.push([idx + 1, `${r.agent} (${r.thName})`, r.leaveType, r.datesDisplay, r.dayCount, `${r.weekLabel} ${r.shiftTime}`, r.note || '-']);
        });
        const wsLvFb = XLSX.utils.aoa_to_sheet(lvAoa);
        XLSX.utils.book_append_sheet(wb, wsLvFb, "สรุปการลาประจำเดือน");

        XLSX.writeFile(wb, fileName);
        showToast(`📊 ส่งออกไฟล์ Excel "${fileName}" เรียบร้อยแล้ว`);
      }
    }

    // STANDALONE LEAVE CALENDAR EXPORT (Supports up to +4 months ahead from Tab 5)
    async function exportLeaveCalendarExcel() {
      const active = (typeof getLeaveCalendarActiveMonth === 'function')
        ? getLeaveCalendarActiveMonth()
        : {
            yearAD: parseInt(document.getElementById("yearSelect").value, 10),
            month: parseInt(document.getElementById("monthSelect").value, 10)
          };
      const mainYear = parseInt(document.getElementById("yearSelect").value, 10);
      const mainMonth = parseInt(document.getElementById("monthSelect").value, 10);

      // If viewing the same month as the main header, use full exportToExcel (includes calendar sheet!)
      if (active.yearAD === mainYear && active.month === mainMonth) {
        return exportToExcel();
      }

      if (typeof buildLeaveCalendarGridData !== 'function') {
        return exportToExcel();
      }

      showToast("⏳ กำลังสร้างไฟล์ Excel ตารางการลา...");
      const { yearAD, month } = active;
      const yearTH = yearAD + 543;
      const monthName = THAI_MONTHS[month];
      const fileName = `ตารางการลา_${yearAD}_${String(month).padStart(2, '0')}.xlsx`;
      const lvGrid = buildLeaveCalendarGridData(yearAD, month);

      if (typeof ExcelJS !== 'undefined') {
        try {
          const wb = new ExcelJS.Workbook();
          wb.creator = "First Tier Workforce System";
          wb.created = new Date();
          const thinBorder = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
          const headerBorder = {
            top: { style: 'thin', color: { argb: 'FF94A3B8' } },
            left: { style: 'thin', color: { argb: 'FF94A3B8' } },
            bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
            right: { style: 'thin', color: { argb: 'FF94A3B8' } }
          };

          const totalCols = lvGrid.daysInMonth + 2;
          const wsLeave = wb.addWorksheet('ตารางการลาประจำเดือน', {
            views: [{ showGridLines: true, state: 'frozen', xSplit: 1, ySplit: 6 }],
            pageSetup: { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 }
          });

          wsLeave.getColumn(1).width = 26;
          for (let d = 1; d <= lvGrid.daysInMonth; d++) wsLeave.getColumn(d + 1).width = 4.2;
          wsLeave.getColumn(totalCols).width = 11;

          wsLeave.getRow(1).height = 34;
          wsLeave.mergeCells(1, 1, 1, Math.min(14, totalCols));
          const lvTitle = wsLeave.getCell(1, 1);
          lvTitle.value = `ตารางการลา ประจำเดือน${monthName} ${yearTH}`;
          lvTitle.font = { name: 'Sarabun', size: 18, bold: true, color: { argb: 'FF5C2416' } };
          lvTitle.alignment = { horizontal: 'left', vertical: 'middle' };

          if (lvGrid.holidayNotesList.length > 0 && totalCols > 15) {
            wsLeave.mergeCells(1, 15, 2, totalCols);
            const holNoteCell = wsLeave.getCell(1, 15);
            holNoteCell.value = lvGrid.holidayNotesList.map(h => `วันที่ ${h.date} ${h.name}`).join('\n');
            holNoteCell.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: 'FF111827' } };
            holNoteCell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
          }

          wsLeave.getRow(2).height = 22;
          [
            { col: 1, label: 'คีย์ประเภทการขาดงาน', bg: 'FFD8E4BC', fg: 'FF1F2937' },
            { col: 2, span: 2, label: 'วันหยุด', bg: 'FFD9654F', fg: 'FFFFFFFF' },
            { col: 4, span: 2, label: 'ลาพักร้อน', bg: 'FF00B050', fg: 'FF052E16' },
            { col: 6, span: 2, label: 'ลากิจ', bg: 'FFFFC000', fg: 'FF111827' },
            { col: 8, span: 2, label: 'ลาป่วย', bg: 'FFF43F5E', fg: 'FFFFFFFF' },
            { col: 10, span: 2, label: 'อบรม', bg: 'FF06B6D4', fg: 'FFFFFFFF' },
            { col: 12, span: 2, label: 'ห้ามลา (ลาป่วยได้)', bg: 'FFA6A6A6', fg: 'FFFFFFFF' }
          ].forEach(item => {
            if (item.span && item.col + item.span - 1 <= totalCols) {
              wsLeave.mergeCells(2, item.col, 2, item.col + item.span - 1);
            }
            const cell = wsLeave.getCell(2, item.col);
            cell.value = item.label;
            cell.font = { name: 'Sarabun', size: 9.5, bold: true, color: { argb: item.fg } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: item.bg } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = thinBorder;
          });

          wsLeave.getRow(3).height = 8;
          wsLeave.getRow(4).height = 26;
          const bM = wsLeave.getCell(4, 1);
          bM.value = monthName;
          bM.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
          bM.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
          bM.alignment = { horizontal: 'center', vertical: 'middle' };
          bM.border = thinBorder;

          wsLeave.mergeCells(4, 2, 4, lvGrid.daysInMonth + 1);
          const bD = wsLeave.getCell(4, 2);
          bD.value = 'วันที่ที่ขาดงาน';
          bD.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
          bD.alignment = { horizontal: 'center', vertical: 'middle' };
          for (let c = 2; c <= lvGrid.daysInMonth + 1; c++) {
            wsLeave.getCell(4, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
            wsLeave.getCell(4, c).border = thinBorder;
          }

          const bY = wsLeave.getCell(4, totalCols);
          bY.value = yearAD;
          bY.font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF5C2416' } };
          bY.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
          bY.alignment = { horizontal: 'center', vertical: 'middle' };
          bY.border = thinBorder;

          wsLeave.getRow(5).height = 18;
          wsLeave.getCell(5, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAF5' } };
          wsLeave.getCell(5, 1).border = thinBorder;
          lvGrid.dayMeta.forEach((dm, idx) => {
            const c = wsLeave.getCell(5, idx + 2);
            c.value = dm.dowShort;
            c.font = { name: 'Sarabun', size: 9, bold: true, color: { argb: dm.isHoliday ? 'FFB91C1C' : 'FF334155' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: dm.isHoliday ? 'FFFEF2F2' : 'FFFAFAF5' } };
            c.alignment = { horizontal: 'center', vertical: 'middle' };
            c.border = thinBorder;
          });
          wsLeave.getCell(5, totalCols).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAF5' } };
          wsLeave.getCell(5, totalCols).border = thinBorder;

          wsLeave.getRow(6).height = 22;
          const hN = wsLeave.getCell(6, 1);
          hN.value = 'ชื่อพนักงาน';
          hN.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF111827' } };
          hN.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
          hN.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
          hN.border = headerBorder;
          lvGrid.dayMeta.forEach((dm, idx) => {
            const c = wsLeave.getCell(6, idx + 2);
            c.value = dm.day;
            c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: dm.isNoLeave ? 'FFFFFFFF' : 'FF111827' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: dm.isNoLeave ? 'FF9CA3AF' : 'FFEEECE1' } };
            c.alignment = { horizontal: 'center', vertical: 'middle' };
            c.border = headerBorder;
          });
          const hT = wsLeave.getCell(6, totalCols);
          hT.value = 'จำนวนวัน:';
          hT.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
          hT.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEECE1' } };
          hT.alignment = { horizontal: 'center', vertical: 'middle' };
          hT.border = headerBorder;

          const leaveTypeArgb = {
            'ลาพักร้อน': { bg: 'FF00B050', fg: 'FF052E16' },
            'ลากิจ': { bg: 'FFFFC000', fg: 'FF111827' },
            'ลาป่วย': { bg: 'FFF43F5E', fg: 'FFFFFFFF' },
            'อบรม': { bg: 'FF06B6D4', fg: 'FFFFFFFF' }
          };

          lvGrid.agentsList.forEach((ag, aIdx) => {
            const rNum = 7 + aIdx;
            wsLeave.getRow(rNum).height = 22;
            const cN = wsLeave.getCell(rNum, 1);
            cN.value = `${AGENT_NAME_MAP[ag] || ag} (${ag})`;
            cN.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
            cN.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
            cN.border = thinBorder;

            lvGrid.dayMeta.forEach((dm, dIdx) => {
              const c = wsLeave.getCell(rNum, dIdx + 2);
              c.border = thinBorder;
              c.alignment = { horizontal: 'center', vertical: 'middle' };
              const entry = lvGrid.dayOrderMap[dm.day][ag];
              if (entry) {
                const st = leaveTypeArgb[entry.rec.leaveType] || { bg: 'FF8B5CF6', fg: 'FFFFFFFF' };
                c.value = entry.orderNum;
                c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: st.fg } };
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } };
              } else if (dm.isHoliday) {
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9654F' } };
              } else if (dm.isNoLeave) {
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA6A6A6' } };
              }
            });

            const tot = lvGrid.agentTotals[ag] || 0;
            const cAT = wsLeave.getCell(rNum, totalCols);
            cAT.value = tot;
            cAT.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF111827' } };
            cAT.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: tot > 0 ? 'FFEDEADD' : 'FFFFFFFF' } };
            cAT.alignment = { horizontal: 'center', vertical: 'middle' };
            cAT.border = thinBorder;
          });

          const fNum = 7 + lvGrid.agentsList.length;
          wsLeave.getRow(fNum).height = 25;
          const cFL = wsLeave.getCell(fNum, 1);
          cFL.value = `${monthName} ผลรวม`;
          cFL.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
          cFL.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8FAADC' } };
          cFL.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
          cFL.border = headerBorder;

          lvGrid.dayMeta.forEach((dm, dIdx) => {
            const cnt = lvGrid.dailySums[dm.day] || 0;
            const c = wsLeave.getCell(fNum, dIdx + 2);
            c.value = cnt;
            c.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: cnt >= 3 ? 'FFB91C1C' : 'FF111827' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cnt >= 3 ? 'FFFEF2F2' : 'FFF8FAFC' } };
            c.alignment = { horizontal: 'center', vertical: 'middle' };
            c.border = headerBorder;
          });

          const cGT = wsLeave.getCell(fNum, totalCols);
          cGT.value = lvGrid.grandTotal;
          cGT.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FF1E3A8A' } };
          cGT.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2FF' } };
          cGT.alignment = { horizontal: 'center', vertical: 'middle' };
          cGT.border = headerBorder;

          const buffer = await wb.xlsx.writeBuffer();
          const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          setTimeout(() => window.URL.revokeObjectURL(url), 1000);
          showToast(`📊 ส่งออกตารางการลาเดือน ${monthName} ${yearTH} เรียบร้อยแล้ว`);
        } catch (err) {
          console.error(err);
          showToast("⚠️ ไม่สามารถส่งออกไฟล์ Excel ได้ กรุณาลองใหม่อีกครั้ง");
        }
      }
    }

    if (typeof window !== 'undefined') {
      window.exportLeaveCalendarExcel = exportLeaveCalendarExcel;
    }

