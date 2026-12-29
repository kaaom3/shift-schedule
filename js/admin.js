// =========================================================
// ADMIN AUTHENTICATION, SETTINGS EDITORS & MODAL MANAGERS
// =========================================================

    function handleAdminToggle() {
      if (isAdminMode || (currentUser && currentUser.role === "ADMIN")) {
        exitAdminMode();
      } else {
        if (currentUser && currentUser.role === "MEMBER") {
          showToast(`ℹ️ ขณะนี้คุณกำลังเข้าสู่ระบบในชื่อ คุณ${currentUser.nameTH || currentUser.username} (หากต้องการเข้าโหมดหัวหน้า กรุณาสลับบัญชีผู้ใช้)`);
          if (typeof openUserProfileModal === "function") openUserProfileModal();
          return;
        }
        openPinModal();
      }
    }

    function openPinModal() {
      document.getElementById("pinInput").value = "";
      document.getElementById("pinErrorMsg").style.display = "none";
      document.getElementById("pinModal").classList.add("show");
      setTimeout(() => document.getElementById("pinInput").focus(), 150);
    }

    function closePinModal() {
      document.getElementById("pinModal").classList.remove("show");
    }

    function submitAdminPin() {
      const enteredPin = document.getElementById("pinInput").value.trim();
      if (enteredPin === currentAdminPin) {
        isAdminMode = true;
        currentUser = {
          username: "admin",
          nameTH: "หัวหน้างาน",
          role: "ADMIN",
          loginTime: new Date().toISOString()
        };
        saveCurrentUserToStorage(currentUser);
        closePinModal();
        updateAdminModeUI();
        if (typeof updateUserProfileHeaderUI === "function") updateUserProfileHeaderUI();
        if (typeof renderAllViews === "function") renderAllViews();
        showToast("🔓 เข้าสู่โหมดหัวหน้างานเรียบร้อยแล้ว");
      } else {
        document.getElementById("pinErrorMsg").style.display = "block";
      }
    }

    function exitAdminMode() {
      isAdminMode = false;
      if (currentUser && currentUser.role === "ADMIN") {
        currentUser = null;
        saveCurrentUserToStorage(null);
      }
      if (isViewingOriginal) setScheduleViewMode(false);
      updateAdminModeUI();
      if (typeof updateUserProfileHeaderUI === "function") updateUserProfileHeaderUI();
      if (document.getElementById("tabBtnMatrix")?.classList.contains("active") || 
          document.getElementById("tabBtnAgents")?.classList.contains("active")) {
        switchTab("masterTab", document.getElementById("tabBtnMaster"));
      }
      showToast("🔒 ออกจากโหมดหัวหน้าแล้ว");
      if (typeof checkLoginGate === "function") checkLoginGate();
    }

    function updateAdminModeUI() {
      const body = document.body;
      const toggleBtn = document.getElementById("adminToggleBtn");

      if (isAdminMode || (currentUser && currentUser.role === "ADMIN")) {
        body.classList.add("is-admin");
        if (toggleBtn) {
          toggleBtn.style.display = "inline-flex";
          toggleBtn.innerHTML = "🔓 ออกจากโหมดหัวหน้า";
          toggleBtn.style.background = "linear-gradient(135deg, #b45309, #d97706)";
          toggleBtn.style.borderColor = "#f59e0b";
        }
      } else {
        body.classList.remove("is-admin");
        if (toggleBtn) {
          // If logged in as normal staff (MEMBER), hide admin button completely
          if (currentUser && currentUser.role === "MEMBER") {
            toggleBtn.style.display = "none";
          } else {
            toggleBtn.style.display = "inline-flex";
            toggleBtn.innerHTML = "🔒 โหมดหัวหน้า (Admin)";
            toggleBtn.style.background = "rgba(255,255,255,0.14)";
            toggleBtn.style.borderColor = "rgba(255,255,255,0.3)";
          }
        }
      }
      updateSwapPermissionUI();
      if (typeof updateMonthSelectorPermissions === "function") updateMonthSelectorPermissions();
      renderMasterWeekdayTable();
      renderMasterHolidayTable();
      if (typeof renderLeaveSummaryTab === "function") renderLeaveSummaryTab();
    }

    function openChangePinModal() {
      document.getElementById("newPinInput").value = "";
      document.getElementById("changePinModal").classList.add("show");
    }

    function closeChangePinModal() {
      document.getElementById("changePinModal").classList.remove("show");
    }

    function saveNewPin() {
      const newPin = document.getElementById("newPinInput").value.trim();
      if (!newPin || newPin.length < 4) {
        alert("กรุณากรอกรหัส PIN เป็นตัวเลขอย่างน้อย 4 หลัก");
        return;
      }
      currentAdminPin = newPin;
      try {
        localStorage.setItem("ft_admin_pin", newPin);
      } catch (e) {}
      closeChangePinModal();
      showToast("🔑 เปลี่ยนรหัส PIN เรียบร้อยแล้ว (บันทึกขึ้นระบบแล้ว)");
      saveScheduleToCloud("Admin เปลี่ยนรหัส PIN ใหม่");
    }



    // =========================================================================
    // LEAVE MANAGEMENT MODAL (ปุ่มแจ้งลงลาแถบด้านบน + ลาล่วงหน้าสูงสุด 4 เดือน)
    // =========================================================================
    let currentEditingLeaveSlot = null;

    function getLeaveAdvanceMonthBounds(isAdmin) {
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      const maxAdvance = isAdmin ? 12 : 4;
      let maxYear = curYear;
      let maxMonth = curMonth + maxAdvance;
      while (maxMonth > 12) {
        maxMonth -= 12;
        maxYear += 1;
      }
      return { curYear, curMonth, maxYear, maxMonth, maxAdvance };
    }

    function isMonthBeyondAdvanceLimit(yearAD, month, maxMonthsAhead) {
      const now = new Date();
      const curTotal = now.getFullYear() * 12 + (now.getMonth() + 1);
      const targetTotal = yearAD * 12 + month;
      return (targetTotal - curTotal) > maxMonthsAhead;
    }

    function getLeaveModalTargetYearMonth() {
      const monthSel = document.getElementById("leaveModalMonthSelect");
      if (monthSel && monthSel.value && monthSel.value.includes("-")) {
        const [yStr, mStr] = monthSel.value.split("-");
        const y = parseInt(yStr, 10);
        const m = parseInt(mStr, 10);
        if (y && m) return { yearAD: y, month: m };
      }
      const yearAD = parseInt(document.getElementById("yearSelect").value, 10);
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      return { yearAD, month };
    }

    function populateLeaveModalMonthOptions(targetYearAD, targetMonth) {
      const monthSel = document.getElementById("leaveModalMonthSelect");
      if (!monthSel) return;

      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) ||
                      (typeof currentUser !== "undefined" && currentUser && currentUser.role === "ADMIN");
      const bounds = getLeaveAdvanceMonthBounds(isAdmin);

      // List from Sep 2026 (earliest schedule) up to maxYear/maxMonth
      const startTotal = 2026 * 12 + 9;
      const endTotal = bounds.maxYear * 12 + bounds.maxMonth;
      const curTotal = bounds.curYear * 12 + bounds.curMonth;

      let html = "";
      for (let t = startTotal; t <= endTotal; t++) {
        const y = Math.floor((t - 1) / 12);
        const m = ((t - 1) % 12) + 1;
        const mName = (typeof THAI_MONTHS !== "undefined" && THAI_MONTHS[m]) ? THAI_MONTHS[m] : `เดือน ${m}`;
        const diff = t - curTotal;
        const tag = diff === 0 ? " (เดือนปัจจุบัน)" : (diff > 0 ? ` (+${diff} เดือน)` : "");
        html += `<option value="${y}-${m}">${mName} ${y + 543}${tag}</option>`;
      }
      monthSel.innerHTML = html;

      const desiredTotal = targetYearAD * 12 + targetMonth;
      const clampedTotal = Math.min(Math.max(desiredTotal, startTotal), endTotal);
      const selY = Math.floor((clampedTotal - 1) / 12);
      const selM = ((clampedTotal - 1) % 12) + 1;
      monthSel.value = `${selY}-${selM}`;
    }

    function openDirectLeaveModal(customYearAD, customMonth) {
      if (!currentUser) {
        showToast("🔒 กรุณาเข้าสู่ระบบ (Login) ก่อนดำเนินการบันทึกการลา");
        if (typeof openLoginGateModal === "function") openLoginGateModal();
        return;
      }

      let yearAD = customYearAD;
      let month = customMonth;
      if (!yearAD || !month) {
        const leaveTabEl = document.getElementById("leaveSummaryTab");
        if (leaveTabEl && leaveTabEl.classList.contains("active") && typeof getLeaveCalendarActiveMonth === "function") {
          const active = getLeaveCalendarActiveMonth();
          yearAD = active.yearAD;
          month = active.month;
        } else {
          yearAD = parseInt(document.getElementById("yearSelect").value, 10);
          month = parseInt(document.getElementById("monthSelect").value, 10);
        }
      }

      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) || (currentUser && currentUser.role === "ADMIN");
      let preselectedAgent = null;
      if (!isAdmin && currentUser && currentUser.username && AGENTS.includes(currentUser.username)) {
        preselectedAgent = currentUser.username;
      } else {
        const userFilter = document.getElementById("userFilterSelect");
        preselectedAgent = (userFilter && userFilter.value !== "ALL") ? userFilter.value : null;
      }

      populateLeaveModalSelectors(preselectedAgent, undefined, undefined, undefined, yearAD, month);
      document.getElementById("leaveRecordModal").classList.add("show");
    }

    function openLeaveRecordModal(yearAD, month, type, idx1, idx2, sIdx, agentName, label, shiftInfo) {
      if (!currentUser) {
        showToast("🔒 กรุณาเข้าสู่ระบบ (Login) ก่อนดำเนินการบันทึกการลา");
        if (typeof openLoginGateModal === "function") openLoginGateModal();
        return;
      }
      if (type === "HOLIDAY") {
        showToast("⚠️ เวรวันหยุดไม่สามารถลงลาได้ (หากไม่สะดวกปฏิบัติงาน กรุณาใช้การสลับเวร)");
        return;
      }
      if (!agentName || agentName === "-") {
        showToast("⚠️ ไม่มีพนักงานในช่องนี้");
        return;
      }
      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) || (currentUser && currentUser.role === "ADMIN");
      const isSelf = (typeof isCurrentUserAgent === "function") ? isCurrentUserAgent(agentName) : (agentName === currentUser.username);
      if (!isAdmin && !isSelf) {
        const myName = currentUser.nameTH || currentUser.username;
        showToast(`⚠️ ท่านสามารถลงบันทึกการลาเฉพาะของตนเอง (คุณ${myName}) เท่านั้น (หากลาแทนผู้อื่น กรุณาติดต่อหัวหน้างาน)`);
        return;
      }
      if (!isAdmin && isMonthBeyondAdvanceLimit(yearAD, month, 4)) {
        const b = getLeaveAdvanceMonthBounds(false);
        showToast(`🔒 สมาชิกทั่วไปสามารถแจ้งลงลาล่วงหน้าได้สูงสุด 4 เดือน (ถึงเดือน ${THAI_MONTHS[b.maxMonth]} ${b.maxYear + 543})`);
        return;
      }

      populateLeaveModalSelectors(agentName, idx1, idx2, sIdx, yearAD, month);
      document.getElementById("leaveRecordModal").classList.add("show");
    }

    function populateLeaveModalSelectors(selectedAgent, targetWIdx, targetCIdx, targetSIdx, targetYearAD, targetMonth) {
      const yearAD = targetYearAD || parseInt(document.getElementById("yearSelect").value, 10);
      const month = targetMonth || parseInt(document.getElementById("monthSelect").value, 10);

      populateLeaveModalMonthOptions(yearAD, month);

      const agentSelect = document.getElementById("leaveModalAgentSelect");
      if (!agentSelect) return;

      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) ||
                      (typeof currentUser !== "undefined" && currentUser && currentUser.role === "ADMIN");

      // Populate Agents (non-admin sees only themselves if matched, preventing accidental edits for others)
      let agentHTML = "";
      AGENTS.forEach(ag => {
        const isSelf = (typeof isCurrentUserAgent === "function") ? isCurrentUserAgent(ag) : (currentUser && ag === currentUser.username);
        if (!isAdmin && currentUser && currentUser.username && AGENTS.includes(currentUser.username) && !isSelf) {
          return;
        }
        const thName = AGENT_NAME_MAP[ag] ? ` (${AGENT_NAME_MAP[ag]})` : "";
        agentHTML += `<option value="${ag}">${ag}${thName}</option>`;
      });
      agentSelect.innerHTML = agentHTML;

      if (selectedAgent && AGENTS.includes(selectedAgent) && Array.from(agentSelect.options).some(o => o.value === selectedAgent)) {
        agentSelect.value = selectedAgent;
      } else if (agentSelect.options.length > 0) {
        const userFilter = document.getElementById("userFilterSelect");
        if (userFilter && userFilter.value !== "ALL" && Array.from(agentSelect.options).some(o => o.value === userFilter.value)) {
          agentSelect.value = userFilter.value;
        } else {
          agentSelect.value = agentSelect.options[0].value;
        }
      }

      // Populate Weeks for this agent & selected month
      updateLeaveModalWeekOptions(targetWIdx, targetCIdx, targetSIdx);
      syncLeaveModalSlotData();
    }

    function onLeaveModalMonthChange() {
      updateLeaveModalWeekOptions();
      syncLeaveModalSlotData();
    }

    function updateLeaveModalWeekOptions(targetWIdx, targetCIdx, targetSIdx) {
      const { yearAD, month } = getLeaveModalTargetYearMonth();
      const mData = (typeof getOrInitMonthSchedule === "function") ? getOrInitMonthSchedule(yearAD, month) : null;
      const sched = (mData && mData.schedule) ? mData.schedule : (isViewingOriginal ? originalSchedule : currentSchedule);

      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) ||
                      (typeof currentUser !== "undefined" && currentUser && currentUser.role === "ADMIN");
      const hideFutureShiftDetails = !isAdmin && isMonthBeyondAdvanceLimit(yearAD, month, 2);

      const agentSelect = document.getElementById("leaveModalAgentSelect");
      const weekSelect = document.getElementById("leaveModalWeekSelect");
      if (!agentSelect || !weekSelect) return;

      const currentAgent = agentSelect.value;
      const matchedSlots = [];

      if (sched && Array.isArray(sched.weeks)) {
        sched.weeks.forEach((w, wIdx) => {
          if (Array.isArray(w.assignments)) {
            w.assignments.forEach((names, cIdx) => {
              if (Array.isArray(names)) {
                names.forEach((name, sIdx) => {
                  if (name === currentAgent) {
                    const col = WEEKDAY_COLUMNS[cIdx] || {};
                    const role = col.role || `ช่อง ${cIdx + 1}`;
                    const time = col.time || "";
                    const labelStr = hideFutureShiftDetails
                      ? `สัปดาห์ที่ ${wIdx + 1}: ${w.label}`
                      : `${w.label} • ${time} (${role})`;
                    matchedSlots.push({
                      wIdx,
                      cIdx,
                      sIdx,
                      key: `${wIdx}_${cIdx}_${sIdx}`,
                      label: labelStr
                    });
                  }
                });
              }
            });
          }
        });
      }

      if (matchedSlots.length === 0) {
        weekSelect.innerHTML = `<option value="">-- ไม่มีกะวันทำการในเดือนนี้ --</option>`;
        weekSelect.disabled = true;
      } else {
        weekSelect.disabled = false;
        weekSelect.innerHTML = matchedSlots.map(s => `
          <option value="${s.key}">${s.label}</option>
        `).join("");

        if (targetWIdx !== undefined && targetCIdx !== undefined && targetSIdx !== undefined) {
          const targetKey = `${targetWIdx}_${targetCIdx}_${targetSIdx}`;
          if (matchedSlots.some(s => s.key === targetKey)) {
            weekSelect.value = targetKey;
          }
        }
      }
    }

    function onLeaveModalAgentChange() {
      updateLeaveModalWeekOptions();
      syncLeaveModalSlotData();
    }

    function onLeaveModalWeekChange() {
      syncLeaveModalSlotData();
    }

    function syncLeaveModalSlotData() {
      const { yearAD, month } = getLeaveModalTargetYearMonth();
      const mData = (typeof getOrInitMonthSchedule === "function") ? getOrInitMonthSchedule(yearAD, month) : null;
      const sched = (mData && mData.schedule) ? mData.schedule : (isViewingOriginal ? originalSchedule : currentSchedule);

      const agentSelect = document.getElementById("leaveModalAgentSelect");
      const weekSelect = document.getElementById("leaveModalWeekSelect");
      const statusEl = document.getElementById("leaveModalCurrentStatus");
      const noteInput = document.getElementById("leaveModalNoteInput");
      const delBtn = document.getElementById("leaveModalDeleteBtn");
      const daysContainer = document.getElementById("leaveModalDaysContainer");

      if (!agentSelect || !weekSelect) return;

      const agentName = agentSelect.value;
      const weekVal = weekSelect.value;

      if (!weekVal) {
        currentEditingLeaveSlot = null;
        if (statusEl) statusEl.innerHTML = `<span style="color:#64748b;">ไม่มีกะวันทำการที่เลือก</span>`;
        if (daysContainer) daysContainer.innerHTML = `<div style="color:#94a3b8; font-size:12px;">ไม่มีวันที่ในสัปดาห์นี้</div>`;
        if (delBtn) delBtn.style.display = "none";
        updateLeaveDaysSummary();
        return;
      }

      const [wIdxStr, cIdxStr, sIdxStr] = weekVal.split("_");
      const idx1 = parseInt(wIdxStr, 10);
      const idx2 = parseInt(cIdxStr, 10);
      const sIdx = parseInt(sIdxStr, 10);

      const week = sched.weeks && sched.weeks[idx1];
      const weekDays = getWeekWorkingDays(week, yearAD, month, sched);
      const slotKey = `W_${idx1}_${idx2}_${sIdx}`;
      const noLeaveDays = (typeof getMonthNoLeaveDays === "function") ? getMonthNoLeaveDays(yearAD, month) : [];

      currentEditingLeaveSlot = { yearAD, month, type: "WEEKDAY", idx1, idx2, sIdx, agentName, slotKey, weekDays, weekLabel: week?.label || "" };

      const currentLeave = getSlotLeave(yearAD, month, slotKey);

      // กำหนดวันที่ถูกเลือกเริ่มต้น
      let checkedDays = [];
      if (currentLeave) {
        if (Array.isArray(currentLeave.dates) && currentLeave.dates.length > 0) {
          checkedDays = [...currentLeave.dates];
        } else {
          checkedDays = [...weekDays];
        }
      } else {
        checkedDays = [...weekDays];
      }

      // แสดง Checkbox วันที่ของสัปดาห์นี้ (แสดงไอคอน 🔒 สำหรับวันห้ามลา)
      const THAI_DAY_NAMES_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
      const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[month]) ? THAI_MONTHS_SHORT[month] : "";

      let daysHTML = "";
      weekDays.forEach(d => {
        const dt = new Date(yearAD, month - 1, d);
        const dayName = THAI_DAY_NAMES_SHORT[dt.getDay()] || "";
        const isChecked = checkedDays.includes(d);
        const isBlocked = noLeaveDays.includes(d);
        const blockedTitle = isBlocked ? ` title="วันที่ ${d} ${mShort} ห้ามลา"` : "";
        daysHTML += `
          <label class="leave-day-item ${isChecked ? 'active' : ''} ${isBlocked ? 'leave-day-blocked' : ''}" id="leave_day_label_${d}"${blockedTitle}>
            <input type="checkbox" name="leaveDayCheckbox" value="${d}" ${isChecked ? 'checked' : ''} onchange="onLeaveDayCheckboxChange(this, ${d})">
            <span>${dayName} ${d} ${mShort}${isBlocked ? ' 🔒' : ''}</span>
          </label>
        `;
      });
      if (daysContainer) {
        daysContainer.innerHTML = daysHTML || `<div style="color:#94a3b8; font-size:12px;">ไม่มีวันที่ในสัปดาห์นี้</div>`;
      }

      if (currentLeave) {
        const datesStr = currentLeave.datesText ? ` [${currentLeave.datesText}]` : "";
        if (statusEl) {
          statusEl.innerHTML = `สถานะปัจจุบัน: <strong style="color:#c2410c;">${getLeaveIcon(currentLeave.leaveType)} ${currentLeave.leaveType}${datesStr}</strong> ${currentLeave.note ? `(หมายเหตุ: ${currentLeave.note})` : ''}`;
        }
        if (noteInput) noteInput.value = currentLeave.note || "";
        const radios = document.getElementsByName("leaveTypeRadio");
        for (let r of radios) {
          if (r.value === currentLeave.leaveType) r.checked = true;
        }
        if (delBtn) delBtn.style.display = "inline-block";
      } else {
        if (statusEl) {
          statusEl.innerHTML = `สถานะปัจจุบัน: <span style="color:#16a34a; font-weight:700;">🟢 ปฏิบัติงานตามปกติ (ยังไม่มีบันทึกการลา)</span>`;
        }
        if (noteInput) noteInput.value = "";
        if (delBtn) delBtn.style.display = "none";
      }

      updateLeaveDaysSummary();
    }

    function onLeaveDayCheckboxChange(el, day) {
      const parent = document.getElementById(`leave_day_label_${day}`);
      if (parent) {
        if (el.checked) parent.classList.add("active");
        else parent.classList.remove("active");
      }
      updateLeaveDaysSummary();
    }

    function selectAllLeaveDays(selectAll) {
      const checkboxes = document.querySelectorAll('input[name="leaveDayCheckbox"]');
      checkboxes.forEach(cb => {
        cb.checked = selectAll;
        const parent = document.getElementById(`leave_day_label_${cb.value}`);
        if (parent) {
          if (selectAll) parent.classList.add("active");
          else parent.classList.remove("active");
        }
      });
      updateLeaveDaysSummary();
    }

    // =========================================================================
    // DAILY LEAVE QUOTA RULES (1 วัน: ลาพักร้อนสูงสุด 2 คน, ลากิจสูงสุด 1 คน)
    // =========================================================================
    const DAILY_LEAVE_QUOTA_LIMITS = {
      "ลาพักร้อน": 2,
      "ลากิจ": 1
    };

    function getDailyLeaveQuotaStatus(yearAD, month, day, leaveType, excludeAgent, excludeSlotKey) {
      const targetDay = Number(day);
      const normType = (typeof normalizeLeaveType === "function")
        ? normalizeLeaveType(leaveType)
        : String(leaveType || "").trim();
      const limit = Object.prototype.hasOwnProperty.call(DAILY_LEAVE_QUOTA_LIMITS, normType)
        ? DAILY_LEAVE_QUOTA_LIMITS[normType]
        : null;

      const records = (typeof collectMonthLeaveRecords === "function")
        ? collectMonthLeaveRecords(yearAD, month)
        : [];

      const takers = [];
      const seenAgents = new Set();

      records.forEach(rec => {
        if (!rec) return;
        if (excludeSlotKey && rec.slotKey === excludeSlotKey) return;
        if (excludeAgent && (
          rec.agent === excludeAgent ||
          (typeof isSameAgent === "function" && isSameAgent(rec.agent, excludeAgent))
        )) return;

        const recType = (typeof normalizeLeaveType === "function")
          ? normalizeLeaveType(rec.leaveType)
          : String(rec.leaveType || "").trim();
        if (recType !== normType) return;

        const recDays = Array.isArray(rec.dates) ? rec.dates.map(Number) : [];
        if (!recDays.includes(targetDay)) return;

        if (!seenAgents.has(rec.agent)) {
          seenAgents.add(rec.agent);
          const thName = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[rec.agent])
            ? AGENT_NAME_MAP[rec.agent]
            : (rec.thName || rec.agent);
          takers.push({ agent: rec.agent, thName });
        }
      });

      const takerNamesText = takers.map(t => `คุณ${t.thName}`).join(", ");
      const used = takers.length;
      const isFull = (limit !== null) && (used >= limit);
      const remaining = (limit !== null) ? Math.max(0, limit - used) : Infinity;

      return {
        day: targetDay,
        leaveType: normType,
        limit,
        used,
        remaining,
        isFull,
        takers,
        takerNamesText
      };
    }

    function checkLeaveQuotaConflicts(yearAD, month, daysArr, leaveType, excludeAgent, excludeSlotKey) {
      const conflicts = [];
      const partials = [];
      (daysArr || []).forEach(d => {
        const st = getDailyLeaveQuotaStatus(yearAD, month, d, leaveType, excludeAgent, excludeSlotKey);
        if (st.limit === null) return;
        if (st.isFull) conflicts.push(st);
        else if (st.used > 0) partials.push(st);
      });
      return { conflicts, partials };
    }

    function formatQuotaConflictPlainText(conflicts, month, leaveType) {
      const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[month])
        ? THAI_MONTHS_SHORT[month] : "";
      const lines = conflicts.map(c =>
        `• วันที่ ${c.day} ${mShort} — ${c.leaveType}เต็มแล้ว (ครบ ${c.used}/${c.limit} คน)\n  ผู้ที่ลาไปแล้ว: ${c.takerNamesText}`
      );
      return `🚫 ไม่สามารถลง${leaveType}ได้ เนื่องจากโควตาเต็มแล้ว\n\n${lines.join("\n\n")}`;
    }

    function updateLeaveDaysSummary() {
      const summaryEl = document.getElementById("leaveModalDaysSummaryText");
      const noticeEl = document.getElementById("leaveModalNoLeaveNotice");
      const quotaEl = document.getElementById("leaveModalQuotaNotice");
      if (!summaryEl || !currentEditingLeaveSlot) {
        if (noticeEl) noticeEl.style.display = "none";
        if (quotaEl) quotaEl.style.display = "none";
        return;
      }
      const checkboxes = Array.from(document.querySelectorAll('input[name="leaveDayCheckbox"]:checked'));
      const selectedDays = checkboxes.map(cb => parseInt(cb.value, 10)).sort((a, b) => a - b);
      const totalDays = currentEditingLeaveSlot.weekDays.length;

      if (selectedDays.length === 0) {
        summaryEl.innerHTML = `<span style="color:#dc2626; font-weight:600;">⚠️ ยังไม่ได้เลือกวันที่จะลา</span>`;
      } else if (selectedDays.length === totalDays) {
        summaryEl.innerHTML = `<span style="color:#ea580c; font-weight:600;">📅 ลาทั้งสัปดาห์ (${selectedDays.length} วัน)</span>`;
      } else {
        const datesStr = formatLeaveDatesLabel(selectedDays, false, currentEditingLeaveSlot.month);
        summaryEl.innerHTML = `<span style="color:#0284c7; font-weight:600;">📅 ลาเฉพาะวัน: <strong>${datesStr}</strong> (${selectedDays.length} วัน)</span>`;
      }

      let selectedType = "ลาพักร้อน";
      const radios = document.getElementsByName("leaveTypeRadio");
      for (let r of radios) { if (r.checked) selectedType = r.value; }

      const isAdmin = (typeof isAdminMode !== "undefined" && isAdminMode) ||
                      (typeof currentUser !== "undefined" && currentUser && currentUser.role === "ADMIN");
      const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[currentEditingLeaveSlot.month])
        ? THAI_MONTHS_SHORT[currentEditingLeaveSlot.month] : "";

      const blockedDays = (typeof getMonthNoLeaveDays === "function")
        ? getMonthNoLeaveDays(currentEditingLeaveSlot.yearAD, currentEditingLeaveSlot.month)
        : [];

      // Highlight day chips in the current week that have reached daily quota for selectedType
      (currentEditingLeaveSlot.weekDays || []).forEach(d => {
        const lbl = document.getElementById(`leave_day_label_${d}`);
        if (!lbl) return;
        const st = getDailyLeaveQuotaStatus(
          currentEditingLeaveSlot.yearAD,
          currentEditingLeaveSlot.month,
          d,
          selectedType,
          currentEditingLeaveSlot.agentName,
          currentEditingLeaveSlot.slotKey
        );
        const isBlocked = blockedDays.includes(d);
        if (st.isFull) {
          lbl.classList.add("leave-day-quota-full");
          lbl.title = `วันที่ ${d} ${mShort} — ${st.leaveType}เต็มแล้ว (${st.used}/${st.limit} คน): ${st.takerNamesText}`;
        } else {
          lbl.classList.remove("leave-day-quota-full");
          if (isBlocked) {
            lbl.title = `วันที่ ${d} ${mShort} ห้ามลา`;
          } else if (st.limit !== null && st.used > 0) {
            lbl.title = `วันที่ ${d} ${mShort} — ${st.leaveType}แล้ว ${st.used}/${st.limit} คน (${st.takerNamesText})`;
          } else {
            lbl.title = "";
          }
        }
      });

      // Show dynamic notice when selected days include a closed (ห้ามลา) date
      if (noticeEl) {
        const conflictDays = selectedDays.filter(d => blockedDays.includes(d));
        if (conflictDays.length > 0) {
          if (isAdmin) {
            noticeEl.style.display = "block";
            noticeEl.style.background = "#eff6ff";
            noticeEl.style.border = "1px solid #93c5fd";
            noticeEl.style.color = "#1e40af";
            noticeEl.innerHTML = `👑 <strong>วันที่ ${conflictDays.join(", ")} ${mShort}</strong> ถูกปิดการลา (ห้ามลา) — หัวหน้างานสามารถบันทึกได้ทุกประเภทการลา`;
          } else if (selectedType === "ลาป่วย") {
            noticeEl.style.display = "none";
          } else {
            noticeEl.style.display = "block";
            noticeEl.style.background = "#fff1f2";
            noticeEl.style.border = "1px solid #fda4af";
            noticeEl.style.color = "#9f1239";
            noticeEl.innerHTML = `🔒 <strong>วันที่ ${conflictDays.join(", ")} ${mShort}</strong> ถูกหัวหน้างานปิดการลา (ห้ามลา)`;
          }
        } else {
          noticeEl.style.display = "none";
        }
      }

      // Show live daily quota banner (ลาพักร้อน <= 2 คน/วัน, ลากิจ <= 1 คน/วัน) + list who already took leave
      if (quotaEl) {
        const { conflicts, partials } = checkLeaveQuotaConflicts(
          currentEditingLeaveSlot.yearAD,
          currentEditingLeaveSlot.month,
          selectedDays,
          selectedType,
          currentEditingLeaveSlot.agentName,
          currentEditingLeaveSlot.slotKey
        );
        if (conflicts.length > 0) {
          const esc = (typeof escapeHtml === "function") ? escapeHtml : (s => String(s));
          const rowsHtml = conflicts.map(c =>
            `<div style="margin-top:3px;">• <strong>วันที่ ${c.day} ${mShort}</strong> — ${esc(c.leaveType)}เต็มแล้ว (ครบ ${c.used}/${c.limit} คน)<br><span style="padding-left:10px; color:#881337;">👤 ผู้ที่ลาไปแล้ว: <strong>${esc(c.takerNamesText)}</strong></span></div>`
          ).join("");
          quotaEl.style.display = "block";
          quotaEl.style.background = "#fff1f2";
          quotaEl.style.border = "1.5px solid #f43f5e";
          quotaEl.style.color = "#9f1239";
          quotaEl.innerHTML = `<div>🚫 <strong>ไม่สามารถลง${esc(selectedType)}ได้ (โควตาเต็มแล้ว)</strong></div>${rowsHtml}`;
        } else if (partials.length > 0) {
          const esc = (typeof escapeHtml === "function") ? escapeHtml : (s => String(s));
          const rowsHtml = partials.map(p =>
            `<div style="margin-top:2px;">• วันที่ ${p.day} ${mShort} — มีผู้${esc(p.leaveType)}แล้ว ${p.used}/${p.limit} คน (${esc(p.takerNamesText)}) • <strong>เหลืออีก ${p.remaining} สิทธิ์</strong></div>`
          ).join("");
          quotaEl.style.display = "block";
          quotaEl.style.background = "#fffbeb";
          quotaEl.style.border = "1px solid #fcd34d";
          quotaEl.style.color = "#92400e";
          quotaEl.innerHTML = `<div>ℹ️ <strong>สถานะโควตา${esc(selectedType)}ประจำวัน:</strong></div>${rowsHtml}`;
        } else {
          quotaEl.style.display = "none";
        }
      }
    }

    function closeLeaveRecordModal() {
      document.getElementById("leaveRecordModal").classList.remove("show");
      currentEditingLeaveSlot = null;
    }

    function saveCurrentSlotLeave() {
      if (!currentUser) {
        showToast("🔒 กรุณาเข้าสู่ระบบ (Login) ก่อนบันทึกการลา");
        if (typeof openLoginGateModal === "function") openLoginGateModal();
        return;
      }
      if (!currentEditingLeaveSlot) return;
      const { yearAD, month, slotKey, agentName, weekDays } = currentEditingLeaveSlot;

      const isAdminUser = (typeof isAdminMode !== "undefined" && isAdminMode) || (currentUser && currentUser.role === "ADMIN");
      const isSelf = (typeof isCurrentUserAgent === "function") ? isCurrentUserAgent(agentName) : (agentName === currentUser.username);
      if (!isAdminUser && !isSelf) {
        const myName = currentUser.nameTH || currentUser.username;
        showToast(`⚠️ ท่านสามารถบันทึกการลาเฉพาะของตนเอง (คุณ${myName}) เท่านั้น`);
        return;
      }

      if (!isAdminUser && isMonthBeyondAdvanceLimit(yearAD, month, 4)) {
        const b = getLeaveAdvanceMonthBounds(false);
        showToast(`🔒 สมาชิกทั่วไปสามารถแจ้งลงลาล่วงหน้าได้สูงสุด 4 เดือน (ถึงเดือน ${THAI_MONTHS[b.maxMonth]} ${b.maxYear + 543})`);
        return;
      }

      const checkboxes = Array.from(document.querySelectorAll('input[name="leaveDayCheckbox"]:checked'));
      const selectedDays = checkboxes.map(cb => parseInt(cb.value, 10)).sort((a, b) => a - b);
      if (selectedDays.length === 0) {
        showToast("⚠️ กรุณาเลือกวันที่ต้องการลาอย่างน้อย 1 วัน (หรือกด 'ล้างสถานะการลา' หากต้องการยกเลิก)");
        return;
      }

      let selectedType = "ลาพักร้อน";
      const radios = document.getElementsByName("leaveTypeRadio");
      for (let r of radios) {
        if (r.checked) selectedType = r.value;
      }

      // กฎห้ามลา: Admin ปิดวันไหนก็ได้ ยกเว้น "ลาป่วย" ที่สมาชิกทั่วไปยังสามารถลงได้
      if (!isAdminUser && selectedType !== "ลาป่วย" && typeof getMonthNoLeaveDays === "function") {
        const blockedDays = getMonthNoLeaveDays(yearAD, month);
        const conflictDays = selectedDays.filter(d => blockedDays.includes(d));
        if (conflictDays.length > 0) {
          const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[month]) ? THAI_MONTHS_SHORT[month] : "";
          showToast(`🔒 วันที่ ${conflictDays.join(", ")} ${mShort} ถูกปิดการลา (ห้ามลา) ไม่สามารถลง${selectedType}ได้`);
          return;
        }
      }

      // กฎโควตารายวัน: 1 วัน ลาพักร้อนได้สูงสุด 2 คน และ ลากิจได้สูงสุด 1 คน
      const { conflicts: quotaConflicts } = checkLeaveQuotaConflicts(yearAD, month, selectedDays, selectedType, agentName, slotKey);
      if (quotaConflicts.length > 0) {
        const mShort = (typeof THAI_MONTHS_SHORT !== "undefined" && THAI_MONTHS_SHORT[month]) ? THAI_MONTHS_SHORT[month] : "";
        const plainMsg = formatQuotaConflictPlainText(quotaConflicts, month, selectedType);
        const firstC = quotaConflicts[0];
        const shortToast = `🚫 วันที่ ${firstC.day} ${mShort} ${firstC.leaveType}เต็มแล้ว (${firstC.used}/${firstC.limit} คน) — ลาไปแล้ว: ${firstC.takerNamesText}`;

        if (!isAdminUser) {
          showToast(shortToast);
          alert(plainMsg);
          return;
        } else {
          const proceed = confirm(`${plainMsg}\n\n⚠️ คุณกำลังใช้งานในโหมดหัวหน้างาน (Admin) ต้องการยืนยันบันทึกเกินโควตาหรือไม่?`);
          if (!proceed) {
            showToast(shortToast);
            return;
          }
        }
      }

      const note = document.getElementById("leaveModalNoteInput").value.trim();

      const isAllWeek = selectedDays.length === weekDays.length;
      const datesText = formatLeaveDatesLabel(selectedDays, isAllWeek, month);

      const opName = typeof getCurrentOperatorName === "function" ? getCurrentOperatorName() : "ผู้ใช้งานในระบบ";
      setSlotLeave(yearAD, month, slotKey, {
        agent: agentName,
        leaveType: selectedType,
        note: note,
        dates: selectedDays,
        allWeek: isAllWeek,
        datesText: datesText,
        recordedBy: opName,
        recordedAt: new Date().toISOString()
      });

      closeLeaveRecordModal();
      if (typeof syncLeaveCalendarMonth === "function") syncLeaveCalendarMonth(yearAD, month);
      renderMasterWeekdayTable();
      renderMasterHolidayTable();
      renderIndividualCards();
      if (typeof renderLeaveSummaryTab === "function") renderLeaveSummaryTab();
      if (typeof updateBadgesAndTitles === "function") updateBadgesAndTitles();
      const savedMonthLabel = (typeof THAI_MONTHS !== "undefined" && THAI_MONTHS[month]) ? `${THAI_MONTHS[month]} ${yearAD + 543}` : "";
      showToast(`✅ บันทึกสถานะ ${selectedType} (${datesText} • ${savedMonthLabel}) ของคุณ${agentName} เรียบร้อยแล้ว`);
      saveScheduleToCloud(`บันทึกการลา: ${agentName} (${selectedType} ${datesText} ${savedMonthLabel}) โดย ${opName}`);
    }

    function deleteCurrentSlotLeave() {
      if (!currentUser) {
        showToast("🔒 กรุณาเข้าสู่ระบบ (Login) ก่อนล้างสถานะการลา");
        if (typeof openLoginGateModal === "function") openLoginGateModal();
        return;
      }
      if (!currentEditingLeaveSlot) return;
      const { yearAD, month, slotKey, agentName } = currentEditingLeaveSlot;
      const isAdminUser = (typeof isAdminMode !== "undefined" && isAdminMode) || (currentUser && currentUser.role === "ADMIN");
      const isSelf = (typeof isCurrentUserAgent === "function") ? isCurrentUserAgent(agentName) : (agentName === currentUser.username);
      if (!isAdminUser && !isSelf) {
        const myName = currentUser.nameTH || currentUser.username;
        showToast(`⚠️ ท่านสามารถยกเลิกการลาเฉพาะของตนเอง (คุณ${myName}) เท่านั้น`);
        return;
      }

      setSlotLeave(yearAD, month, slotKey, null);
      closeLeaveRecordModal();
      if (typeof syncLeaveCalendarMonth === "function") syncLeaveCalendarMonth(yearAD, month);
      renderMasterWeekdayTable();
      renderMasterHolidayTable();
      renderIndividualCards();
      if (typeof renderLeaveSummaryTab === "function") renderLeaveSummaryTab();
      if (typeof updateBadgesAndTitles === "function") updateBadgesAndTitles();
      showToast(`🗑️ ลบสถานะการลาของคุณ${agentName} เรียบร้อยแล้ว`);
      saveScheduleToCloud(`ยกเลิกการลา: ${agentName}`);
    }



    // =========================================================================
    // WEEK-SPECIFIC TIME OVERRIDE MODAL
    // =========================================================================
    let currentEditingWeekIdx = null;

    function openWeekTimeModal(wIdx) {
      if (!currentUser || (!isAdminMode && currentUser.role !== "ADMIN")) {
        showToast("🔒 เฉพาะหัวหน้างาน (Admin) จึงจะสามารถปรับเวลาเฉพาะสัปดาห์ได้");
        if (typeof openLoginGateModal === "function") openLoginGateModal();
        return;
      }
      const sched = isViewingOriginal ? originalSchedule : currentSchedule;
      const week = sched.weeks && sched.weeks[wIdx];
      if (!week) return;

      currentEditingWeekIdx = wIdx;
      document.getElementById("weekTimeModalTitle").innerText = `ปรับเวลาทำงานเฉพาะสัปดาห์: ${week.label}`;

      const customTimes = week.customTimes || {};
      const container = document.getElementById("weekTimeModalGrid");

      let html = "";
      WEEKDAY_COLUMNS.forEach((col, cIdx) => {
        const curTime = customTimes[cIdx]?.time || col.time;
        const curBreak = customTimes[cIdx]?.breakTime || col.breakTime;
        const isOverridden = !!customTimes[cIdx];

        html += `
          <div style="background:${isOverridden ? '#fff7ed' : '#f8fafc'}; border:1px solid ${isOverridden ? '#fed7aa' : 'var(--border)'}; border-radius:8px; padding:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-weight:700; font-size:12px; color:var(--primary);">ช่องที่ ${cIdx + 1} • ${col.role}</span>
              ${isOverridden ? `<span style="font-size:10px; color:#c2410c; font-weight:700; background:#ffedd5; padding:1px 5px; border-radius:4px;">⚡ กำหนดเอง</span>` : ''}
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
              <div>
                <label style="font-size:10.5px; color:var(--muted); display:block; margin-bottom:2px;">เวลาทำงาน:</label>
                <input type="text" id="wt_time_${cIdx}" value="${curTime}" style="width:100%; font-size:12px; padding:4px 6px; border:1px solid var(--border); border-radius:4px;">
              </div>
              <div>
                <label style="font-size:10.5px; color:var(--muted); display:block; margin-bottom:2px;">เวลาพัก:</label>
                <input type="text" id="wt_break_${cIdx}" value="${curBreak}" style="width:100%; font-size:12px; padding:4px 6px; border:1px solid var(--border); border-radius:4px;">
              </div>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
      document.getElementById("weekTimeModal").classList.add("show");
    }

    function closeWeekTimeModal() {
      document.getElementById("weekTimeModal").classList.remove("show");
      currentEditingWeekIdx = null;
    }

    function saveWeekTimeOverrides() {
      if (currentEditingWeekIdx === null) return;
      const sched = isViewingOriginal ? originalSchedule : currentSchedule;
      const week = sched.weeks && sched.weeks[currentEditingWeekIdx];
      if (!week) return;

      const overrides = {};
      let changeCount = 0;

      WEEKDAY_COLUMNS.forEach((col, cIdx) => {
        const inputTime = document.getElementById(`wt_time_${cIdx}`).value.trim();
        const inputBreak = document.getElementById(`wt_break_${cIdx}`).value.trim();

        if (inputTime !== col.time || inputBreak !== col.breakTime) {
          overrides[cIdx] = { time: inputTime, breakTime: inputBreak };
          changeCount++;
        }
      });

      if (changeCount > 0) {
        week.customTimes = overrides;
      } else {
        delete week.customTimes;
      }

      closeWeekTimeModal();
      renderMasterWeekdayTable();
      renderIndividualCards();
      showToast(`✅ บันทึกเวลาเฉพาะสัปดาห์ ${week.label} เรียบร้อยแล้ว (${changeCount} ช่องที่มีการปรับเวลา)`);
      saveScheduleToCloud(`ปรับเวลาเฉพาะสัปดาห์: ${week.label}`);
    }

    function resetWeekTimeToDefault() {
      if (currentEditingWeekIdx === null) return;
      const sched = isViewingOriginal ? originalSchedule : currentSchedule;
      const week = sched.weeks && sched.weeks[currentEditingWeekIdx];
      if (!week) return;

      if (confirm(`ต้องการคืนค่าเวลาทำงานของสัปดาห์ "${week.label}" กลับเป็นเวลามาตรฐานทั้งหมดหรือไม่?`)) {
        delete week.customTimes;
        closeWeekTimeModal();
        renderMasterWeekdayTable();
        renderIndividualCards();
        showToast(`🔄 คืนค่าเวลามาตรฐานของสัปดาห์ ${week.label} แล้ว`);
        saveScheduleToCloud(`คืนค่าเวลามาตรฐานสัปดาห์: ${week.label}`);
      }
    }



    function renderAgentsEditor() {
      const grid = document.getElementById("agentsEditorGrid");
      if (!grid) return;
      grid.innerHTML = "";
      const uList = (typeof getSystemUsers === "function") ? getSystemUsers() : AGENTS.map(ag => ({ username: ag, nameTH: AGENT_NAME_MAP[ag] || ag, pin: "1234" }));

      uList.forEach((u, idx) => {
        const ag = u.username;
        const thName = u.nameTH || AGENT_NAME_MAP[ag] || "";
        const pin = u.pin || (typeof getUserStoredPin === "function" ? getUserStoredPin(ag) : "1234");
        grid.innerHTML += `
          <div style="background:#ffffff; border:1px solid var(--border); border-radius:8px; padding:10px 12px; box-shadow:0 1px 3px rgba(0,0,0,0.04); display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-weight:700; color:var(--primary); font-size:12px;">👤 เจ้าหน้าที่คนที่ ${idx+1}</span>
              <div style="display:flex; gap:4px; align-items:center;">
                <span style="font-size:10px; font-weight:700; background:#e0f2fe; color:#0369a1; padding:2px 6px; border-radius:4px;">🔑 PIN: ${pin}</span>
                <span style="font-size:10px; color:var(--muted); background:#f1f5f9; padding:2px 6px; border-radius:4px;">#${idx+1}</span>
              </div>
            </div>
            <div>
              <label style="font-size:10.5px; font-weight:600; color:var(--muted); display:block; margin-bottom:2px;">Username (ภาษาอังกฤษ):</label>
              <input type="text" class="agent-name-input agent-username-input" data-idx="${idx}" value="${ag}" placeholder="เช่น ${ag}" style="width:100%; border:1px solid var(--border); padding:5px 8px; border-radius:6px; font-size:12px; font-weight:600; font-family:inherit; color:var(--primary);">
            </div>
            <div>
              <label style="font-size:10.5px; font-weight:600; color:var(--muted); display:block; margin-bottom:2px;">ชื่อ-นามสกุล / ชื่อเล่น (ไทย):</label>
              <input type="text" class="agent-thname-input" data-idx="${idx}" value="${thName}" placeholder="เช่น ${thName || 'ชื่อภาษาไทย'}" style="width:100%; border:1px solid var(--border); padding:5px 8px; border-radius:6px; font-size:12px; font-family:inherit;">
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:2px;">
              <button type="button" class="btn btn-outline btn-sm" onclick="adminResetUserPin('${ag}')" style="font-size:10px; padding:2px 8px; color:#475569;" title="รีเซ็ตรหัส PIN ของผู้ใช้นี้กลับเป็น 1234">🔄 รีเซ็ต PIN เป็น 1234</button>
            </div>
          </div>
        `;
      });
    }

    function adminResetUserPin(username) {
      if (!confirm(`ยืนยันการรีเซ็ตรหัส PIN ของคุณ "${username}" กลับเป็น 1234 ในฐานข้อมูลหรือไม่?`)) return;
      if (typeof setUserStoredPin === "function") {
        setUserStoredPin(username, "1234");
      }
      renderAgentsEditor();
      showToast(`🔑 รีเซ็ตรหัส PIN ของคุณ ${username} เป็น 1234 ใน Database เรียบร้อยแล้ว`);
      if (typeof triggerAutoSaveToCloud === "function") {
        triggerAutoSaveToCloud(`หัวหน้างานรีเซ็ต PIN ของคุณ ${username}`);
      }
    }

    
    // Swap Permission & Master Baseline Management
    function toggleUserSwapPermission() {
      allowUserSwap = !allowUserSwap;
      try {
        localStorage.setItem("ft_allow_user_swap", allowUserSwap ? "true" : "false");
      } catch (e) {
        console.warn("localStorage write failed:", e);
      }
      updateSwapPermissionUI();
      renderMasterWeekdayTable();
      renderMasterHolidayTable();
      renderSwapHistoryTable();

      const actionText = allowUserSwap ? "เปิดรับการสลับเวร (น้องๆ สลับเวรได้)" : "ปิดรับการสลับเวร (ล็อกดูอย่างเดียว)";
      if (allowUserSwap) {
        showToast("🟢 เปิดให้น้องๆ สลับเวรได้แล้ว (บันทึกลงระบบแล้ว)");
      } else {
        showToast("🔒 ปิดรับการสลับเวรแล้ว (บันทึกลงระบบแล้ว)");
      }

      // Save directly to MongoDB Atlas so the state persists across refreshes and devices
      saveScheduleToCloud(`Admin เปลี่ยนสถานะ: ${actionText}`);
    }

    function updateSwapPermissionUI() {
      const pill = document.getElementById("swapStatusPill");
      const pillText = document.getElementById("swapStatusPillText");
      const toggleBtn = document.getElementById("swapLockToggleBtn");

      if (allowUserSwap) {
        if (pill) {
          pill.className = "swap-status-pill open no-print";
          pillText.innerHTML = "<strong>สถานะการสลับเวร:</strong> 🟢 เปิดให้น้องๆ สลับเวรกันเองได้ (คลิกชื่อเพื่อจับคู่สลับ)";
        }
        if (toggleBtn) {
          toggleBtn.innerHTML = "🔒 ปิดรับการสลับเวร (ล็อกดูอย่างเดียว)";
          toggleBtn.style.background = "#dc2626";
        }
      } else {
        if (pill) {
          pill.className = "swap-status-pill locked no-print";
          pillText.innerHTML = "<strong>สถานะการสลับเวร:</strong> 🔒 ปิดรับการสลับเวรแล้ว (โหมดดูได้อย่างเดียว หากต้องการเปลี่ยนเวรกรุณาติดต่อหัวหน้างาน)";
        }
        if (toggleBtn) {
          toggleBtn.innerHTML = "🔓 เปิดให้น้องๆ สลับเวรได้";
          toggleBtn.style.background = "#16a34a";
        }
      }
    }

    function setScheduleViewMode(isOriginal) {
      isViewingOriginal = !!isOriginal;
      
      const btnActive = document.getElementById("modeBtnActive");
      const btnMaster = document.getElementById("modeBtnMaster");
      if (btnActive) btnActive.classList.toggle("active", !isViewingOriginal);
      if (btnMaster) btnMaster.classList.toggle("active", isViewingOriginal);

      const notice = document.getElementById("baselineNoticeBar");
      if (notice) {
        if (isViewingOriginal) notice.classList.add("show");
        else notice.classList.remove("show");
      }

      const swapPill = document.getElementById("swapStatusPill");
      if (swapPill) {
        swapPill.style.display = isViewingOriginal ? "none" : "inline-flex";
      }

      const adminToggleViewBtn = document.getElementById("viewBaselineBtn");
      if (adminToggleViewBtn) {
        adminToggleViewBtn.innerHTML = isViewingOriginal ? "📋 สลับดูตารางปฏิบัติงานจริง" : "📜 สลับดูตารางต้นฉบับ";
      }

      if (pendingSwapSlot) cancelPendingSwap();
      renderAllViews();

      if (isViewingOriginal) {
        showToast("📜 กำลังดูตารางต้นฉบับ Master (Baseline)");
      } else {
        showToast("📋 กำลังดูตารางปฏิบัติงานจริง (Active)");
      }
    }

    function toggleViewOriginal() {
      setScheduleViewMode(!isViewingOriginal);
    }



    // =========================================================================
    // SAFETY CONFIRMATION MODAL LOGIC (กันการเผลอกดคืนค่าหรือคำนวณใหม่)
    // =========================================================================
    let pendingSafetyAction = null;

    function openSafetyModal({ title, icon, alertHTML, checkboxText, confirmBtnText, actionFn }) {
      document.getElementById("safetyModalTitle").innerText = title;
      document.getElementById("safetyModalIcon").innerText = icon || "⚠️";
      document.getElementById("safetyModalAlertBox").innerHTML = alertHTML;
      document.getElementById("safetyCheckboxLabel").innerText = checkboxText;
      
      const actionBtn = document.getElementById("safetyConfirmActionBtn");
      actionBtn.innerText = confirmBtnText || "💥 ยืนยันดำเนินการ";
      actionBtn.disabled = true;
      actionBtn.style.opacity = "0.5";
      actionBtn.style.cursor = "not-allowed";

      const cb = document.getElementById("safetyConfirmCheckbox");
      cb.checked = false;

      pendingSafetyAction = actionFn;
      document.getElementById("safetyConfirmModal").classList.add("show");
    }

    function closeSafetyModal() {
      document.getElementById("safetyConfirmModal").classList.remove("show");
      pendingSafetyAction = null;
    }

    function onSafetyCheckboxChange() {
      const cb = document.getElementById("safetyConfirmCheckbox");
      const actionBtn = document.getElementById("safetyConfirmActionBtn");
      if (cb.checked) {
        actionBtn.disabled = false;
        actionBtn.style.opacity = "1";
        actionBtn.style.cursor = "pointer";
      } else {
        actionBtn.disabled = true;
        actionBtn.style.opacity = "0.5";
        actionBtn.style.cursor = "not-allowed";
      }
    }

    function executeSafetyAction() {
      const cb = document.getElementById("safetyConfirmCheckbox");
      if (!cb.checked) return;
      if (typeof pendingSafetyAction === "function") {
        const fn = pendingSafetyAction;
        closeSafetyModal();
        fn();
      }
    }

    function requestRestoreOriginal() {
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      const monthName = THAI_MONTHS[month];
      const yearTH = parseInt(document.getElementById("yearSelect").value, 10) + 543;
      const swapCount = (swapHistory || []).length;

      const alertHTML = `
        <div style="background:#fef2f2; border:1px solid #fecaca; color:#991b1b; padding:12px; border-radius:8px;">
          <div style="font-size:14px; font-weight:700; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <span>🛑</span> คำเตือนสำคัญ: การคืนค่าจะลบประวัติการสลับเวรทั้งหมด
          </div>
          <ul style="margin:0; padding-left:18px; line-height:1.5;">
            <li>ระบบจะ <strong>ลบประวัติการสลับเวร (${swapCount} รายการ)</strong> ของเดือน ${monthName} ${yearTH} ทิ้งทั้งหมด</li>
            <li>รายชื่อเวรทั้งหมดจะถูกดึงย้อนกลับไปเป็น <strong>"ตารางต้นฉบับ Master"</strong> ทันที</li>
            <li>น้องๆ ที่เคยตกลงสลับเวรกันไว้จะต้องมาดำเนินการใหม่อีกครั้ง</li>
          </ul>
          <div style="margin-top:10px; padding:8px 10px; background:#fff; border:1px solid #fca5a5; border-radius:6px; font-size:12px; color:#b91c1c;">
            💡 <strong>ข้อแนะนำ:</strong> หากคุณต้องการเพียงแค่ <em>"ดูหรือตรวจสอบ"</em> ตารางเดิม ให้ปิดหน้านี้แล้วเลือกแท็บ <strong>"📜 ตารางต้นฉบับ Master"</strong> ด้านบนได้ทันทีโดยไม่สูญเสียข้อมูล
          </div>
        </div>
      `;

      openSafetyModal({
        title: "ยืนยันการคืนค่าสู่ตารางต้นฉบับ (Reset Schedule)",
        icon: "🔄",
        alertHTML: alertHTML,
        checkboxText: `ฉันเข้าใจว่าประวัติการสลับเวรของเดือน ${monthName} จะถูกลบทั้งหมด และยืนยันคืนค่าตารางต้นฉบับ`,
        confirmBtnText: "💥 ยืนยันคืนค่าสู่ตารางต้นฉบับ",
        actionFn: () => {
          currentSchedule = JSON.parse(JSON.stringify(originalSchedule));
          swapHistory = [];
          if (pendingSwapSlot) cancelPendingSwap();
          renderAllViews();
          showToast("🔄 คืนค่าสู่ตารางต้นฉบับเรียบร้อยแล้ว (การสลับเวรถูกรีเซ็ต)");
          triggerAutoSaveToCloud("คืนค่าสู่ตารางต้นฉบับ");
        }
      });
    }

    function restoreOriginalSchedule() {
      requestRestoreOriginal();
    }

    function requestCalculateNextMonth() {
      const yearAD = parseInt(document.getElementById("yearSelect").value, 10);
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      
      let nextYearAD = yearAD;
      let nextMonth = month + 1;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYearAD++;
      }
      const curMonthName = THAI_MONTHS[month];
      const nextMonthName = THAI_MONTHS[nextMonth];
      const nextYearTH = nextYearAD + 543;

      const nextKey = `${nextYearAD}-${nextMonth}`;
      const alreadyExists = !!monthSchedules[nextKey];

      const alertHTML = `
        <div style="background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; padding:12px; border-radius:8px;">
          <div style="font-size:14px; font-weight:700; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <span>✨</span> คำนวณตารางเวรเดือนถัดไป: <strong>${nextMonthName} ${nextYearTH}</strong>
          </div>
          <ul style="margin:0; padding-left:18px; line-height:1.5;">
            <li>ระบบจะใช้ <strong>"ตารางต้นฉบับ (Master Baseline)"</strong> ของเดือน ${curMonthName} เป็นฐานในการหมุนเวรต่อเนื่อง</li>
            <li><strong>ไม่นำการสลับเวรของน้องๆ มาคำนวณ</strong> เพื่อความยุติธรรมสูงสุดในการเกลี่ยโควตาวันหยุด</li>
            ${alreadyExists ? `<li style="color:#b91c1c; font-weight:700;">⚠️ หมายเหตุ: เดือน ${nextMonthName} มีข้อมูลอยู่แล้ว หากยืนยันระบบจะคำนวณใหม่และทับตารางเดิม</li>` : ''}
          </ul>
        </div>
      `;

      openSafetyModal({
        title: `ยืนยันการคำนวณตารางเวรเดือนถัดไป (${nextMonthName})`,
        icon: "✨",
        alertHTML: alertHTML,
        checkboxText: `ฉันยืนยันให้ระบบคำนวณและสร้างตารางเวรเดือน ${nextMonthName} ${nextYearTH}`,
        confirmBtnText: `✨ ยืนยันคำนวณเดือน ${nextMonthName}`,
        actionFn: () => {
          calculateNextMonthFromBaselineLogic(nextYearAD, nextMonth, nextMonthName, nextYearTH);
        }
      });
    }

    function calculateNextMonthFromBaseline() {
      requestCalculateNextMonth();
    }

    function requestShuffle() {
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      const monthName = THAI_MONTHS[month];
      const yearTH = parseInt(document.getElementById("yearSelect").value, 10) + 543;

      const alertHTML = `
        <div style="background:#fefce8; border:1px solid #fef08a; color:#854d0e; padding:12px; border-radius:8px;">
          <div style="font-size:14px; font-weight:700; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <span>🎲</span> คำเตือน: สุ่มจัดคิวตารางต้นฉบับใหม่
          </div>
          <ul style="margin:0; padding-left:18px; line-height:1.5;">
            <li>ระบบจะสุ่มสลับตำแหน่งเวรและสร้างเป็น <strong>"ตารางต้นฉบับชุดใหม่"</strong> ประจำเดือน ${monthName} ${yearTH}</li>
            <li>ประวัติการสลับเวรทั้งหมดในเดือนนี้จะถูกรีเซ็ตใหม่</li>
          </ul>
        </div>
      `;

      openSafetyModal({
        title: `ยืนยันการสุ่มจัดตารางใหม่ (${monthName} ${yearTH})`,
        icon: "🎲",
        alertHTML: alertHTML,
        checkboxText: `ฉันเข้าใจและยืนยันต้องการสุ่มสร้างตารางต้นฉบับใหม่`,
        confirmBtnText: "🎲 ยืนยันสุ่มจัดตารางใหม่",
        actionFn: () => {
          customSpinSeed += 3;
          generateScheduleForSelectedMonth(true);
          showToast("🎲 สร้างตารางเวรต้นฉบับใหม่เรียบร้อยแล้ว");
        }
      });
    }


    
    // =========================================================================
    // ADMIN MANUAL SHIFT ADJUSTMENT (DIRECT REASSIGN / SWAP AS BASELINE)
    // =========================================================================

    let currentEditingSlot = null;

    function openAdminSlotEditModal(slot) {
      if (!slot) return;
      currentEditingSlot = slot;

      const yearAD = slot.yearAD;
      const month = slot.month;
      const mData = getOrInitMonthSchedule(yearAD, month);
      const sched = mData.schedule;

      let currentAgent = slot.agName || slot.agent;
      let timeStr = "";
      let roleStr = "";
      let titleStr = "";

      if (slot.type === "WEEKDAY") {
        const w = sched.weeks && sched.weeks[slot.wIdx];
        const col = WEEKDAY_COLUMNS[slot.cIdx];
        currentAgent = (w && w.assignments && w.assignments[slot.cIdx] && w.assignments[slot.cIdx][slot.sIdx]) || currentAgent;
        timeStr = col ? col.time : "";
        roleStr = col ? col.role : "";
        titleStr = `สัปดาห์ที่ ${slot.wIdx + 1} (${w ? w.label : ''}) • ช่องที่ ${slot.cIdx + 1} (${col ? col.role : ''})`;
      } else if (slot.type === "HOLIDAY") {
        const h = sched.holidays && sched.holidays[slot.hIdx];
        const meta = (typeof HOLIDAY_SHIFT_META !== "undefined" && HOLIDAY_SHIFT_META[slot.sIdx]) ? HOLIDAY_SHIFT_META[slot.sIdx] : {};
        currentAgent = (h && h.shifts && h.shifts[slot.sIdx]) || currentAgent;
        timeStr = meta.time || "09.00-18.00 น.";
        roleStr = meta.role || `กะที่ ${slot.sIdx + 1}`;
        titleStr = `${h ? h.dayName : ''}ที่ ${h ? h.date : ''} (${h ? h.holidayName : 'วันหยุด'}) • กะที่ ${slot.sIdx + 1}`;
      }

      const thCurrent = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[currentAgent]) ? AGENT_NAME_MAP[currentAgent] : currentAgent;

      
      // Check if this slot was swapped from originalSchedule
      const origSched = mData.originalSchedule;
      let origAgent = "";
      if (slot.type === "WEEKDAY" && origSched && origSched.weeks && origSched.weeks[slot.wIdx]) {
        origAgent = (origSched.weeks[slot.wIdx].assignments && origSched.weeks[slot.wIdx].assignments[slot.cIdx]) ? origSched.weeks[slot.wIdx].assignments[slot.cIdx][slot.sIdx] : "";
      } else if (slot.type === "HOLIDAY" && origSched && Array.isArray(origSched.holidays)) {
        const curH = sched.holidays && sched.holidays[slot.hIdx];
        const origHol = (curH && origSched.holidays.find(oh => Number(oh.date) === Number(curH.date))) || origSched.holidays[slot.hIdx];
        origAgent = (origHol && origHol.shifts) ? origHol.shifts[slot.sIdx] : "";
      }

      const isSlotSwapped = origAgent && origAgent !== currentAgent;
      const thOrig = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[origAgent]) ? AGENT_NAME_MAP[origAgent] : origAgent;

      const guardEl = document.getElementById("adminSlotSwapGuardBadge");
      if (guardEl) {
        if (isSlotSwapped) {
          guardEl.innerHTML = `
            <div style="background:#fefce8; border:1.5px solid #fef08a; border-radius:8px; padding:10px 12px; font-size:12px; color:#854d0e; line-height:1.45;">
              ⚠️ <strong>กะนี้มีประวัติการสลับเวรของน้องๆ อยู่:</strong> เดิมคือคุณ${thOrig} ➔ สลับเป็นคุณ${thCurrent}
              <div style="font-size:11.5px; color:#a16207; margin-top:4px;">
                🛡️ <strong>ไม่ต้องกังวล:</strong> การปรับเปลี่ยนผู้เข้าเวรในกะนี้จะมีผลเฉพาะกะนี้เท่านั้น <strong>การสลับเวรของน้องๆ ในกะอื่นและวันอื่นทั้งหมดจะยังคงอยู่ครบ 100% ไม่สูญหาย และน้องๆ ไม่ต้องมาลงใหม่</strong>
              </div>
            </div>
          `;
        } else {
          guardEl.innerHTML = `
            <div style="background:#f0fdf4; border:1.5px solid #bbf7d0; border-radius:8px; padding:10px 12px; font-size:12px; color:#166534; line-height:1.45;">
              🛡️ <strong>ความปลอดภัยสูงสุด:</strong> การปรับเปลี่ยนผู้เข้าเวรในกะนี้จะมีผลเฉพาะตำแหน่งนี้เท่านั้น <strong>ไม่กระทบการสลับเวรของน้องๆ ในส่วนอื่น 100%</strong> (น้องๆ ไม่ต้องมาลงสลับเวรใหม่)
            </div>
          `;
        }
      }

      const titleEl = document.getElementById("adminSlotInfoTitle");
      const detailEl = document.getElementById("adminSlotInfoDetail");
      if (titleEl) titleEl.textContent = titleStr;
      if (detailEl) {
        detailEl.innerHTML = `
          🕒 เวลาทำงาน: <strong>${timeStr}</strong> | 📌 หน้าที่: <strong>${roleStr}</strong><br>
          👤 ผู้เข้าเวรปัจจุบัน: <strong style="color:#0369a1;">คุณ${thCurrent} (${currentAgent})</strong>
        `;
      }

      // Reset Mode to DIRECT
      const radios = document.getElementsByName("adminSlotMode");
      radios.forEach(r => { if (r.value === "DIRECT") r.checked = true; });
      onAdminSlotModeChange();

      // Populate New Agent Select with all agents
      const newAgentSelect = document.getElementById("adminSlotNewAgentSelect");
      if (newAgentSelect) {
        newAgentSelect.innerHTML = "";
        const allAgents = [...(typeof AGENTS !== "undefined" ? AGENTS : [])];
        allAgents.sort((a, b) => {
          const na = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[a]) ? AGENT_NAME_MAP[a] : a;
          const nb = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[b]) ? AGENT_NAME_MAP[b] : b;
          return na.localeCompare(nb, 'th');
        });

        allAgents.forEach(ag => {
          const th = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[ag]) ? AGENT_NAME_MAP[ag] : ag;
          const opt = document.createElement("option");
          opt.value = ag;
          opt.textContent = `คุณ${th} (${ag})${ag === currentAgent ? ' [คนปัจจุบัน]' : ''}`;
          newAgentSelect.appendChild(opt);
        });
        newAgentSelect.value = currentAgent;
      }

      // Populate Swap Target Select (other slots in same week or holiday)
      const swapTargetSelect = document.getElementById("adminSlotSwapTargetSelect");
      if (swapTargetSelect) {
        swapTargetSelect.innerHTML = "";
        if (slot.type === "WEEKDAY") {
          const w = sched.weeks && sched.weeks[slot.wIdx];
          if (w && w.assignments) {
            WEEKDAY_COLUMNS.forEach((col, cIdx) => {
              const names = w.assignments[cIdx] || [];
              names.forEach((n, sIdx) => {
                if (cIdx === slot.cIdx && sIdx === slot.sIdx) return; // skip self
                const th = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[n]) ? AGENT_NAME_MAP[n] : n;
                const opt = document.createElement("option");
                opt.value = JSON.stringify({ cIdx, sIdx, agent: n });
                opt.textContent = `คุณ${th} - ${col.role} [${col.time}] (ช่องที่ ${cIdx + 1})`;
                swapTargetSelect.appendChild(opt);
              });
            });
          }
        } else if (slot.type === "HOLIDAY") {
          const h = sched.holidays && sched.holidays[slot.hIdx];
          if (h && h.shifts) {
            h.shifts.forEach((n, sIdx) => {
              if (sIdx === slot.sIdx) return; // skip self
              const meta = (typeof HOLIDAY_SHIFT_META !== "undefined" && HOLIDAY_SHIFT_META[sIdx]) ? HOLIDAY_SHIFT_META[sIdx] : {};
              const th = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[n]) ? AGENT_NAME_MAP[n] : n;
              const opt = document.createElement("option");
              opt.value = JSON.stringify({ sIdx, agent: n });
              opt.textContent = `คุณ${th} - กะที่ ${sIdx + 1} (${meta.time || '09.00-18.00 น.'}) [${meta.role || ''}]`;
              swapTargetSelect.appendChild(opt);
            });
          }
        }
      }

      // Default checkbox state: true (as master baseline)
      const asMasterCheck = document.getElementById("adminSlotAsMasterCheck");
      if (asMasterCheck) asMasterCheck.checked = true;

      // Special Holiday Lucky Draw Off Checkbox
      const luckyBox = document.getElementById("adminSlotLuckyOffBox");
      const luckyCheck = document.getElementById("adminSlotLuckyOffCheck");
      if (luckyBox && luckyCheck) {
        if (slot.type === "HOLIDAY") {
          luckyBox.style.display = "block";
          const h = sched.holidays && sched.holidays[slot.hIdx];
          luckyCheck.checked = Boolean(h && h.luckyOffSlots && h.luckyOffSlots[slot.sIdx]);
        } else {
          luckyBox.style.display = "none";
          luckyCheck.checked = false;
        }
      }

      // Clear reason
      const reasonInput = document.getElementById("adminSlotEditReason");
      if (reasonInput) reasonInput.value = "";

      const modal = document.getElementById("adminSlotEditModal");
      if (modal) modal.classList.add("show");
    }

    function closeAdminSlotEditModal() {
      const modal = document.getElementById("adminSlotEditModal");
      if (modal) modal.classList.remove("show");
      currentEditingSlot = null;
    }

    function toggleHolidayLuckyOff(hIdx, sIdx) {
      if (!isAdminMode && (!currentUser || currentUser.role !== "ADMIN")) {
        showToast("🔒 เฉพาะหัวหน้างาน (Admin) จึงจะสามารถตั้งค่าไฮไลท์จับฉลากได้หยุดได้");
        return;
      }
      const yearAD = parseInt(document.getElementById("yearSelect").value, 10);
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      const mData = getOrInitMonthSchedule(yearAD, month);
      const sched = mData.schedule;
      const origSched = mData.originalSchedule;
      if (!sched || !Array.isArray(sched.holidays) || !sched.holidays[hIdx]) return;

      const h = sched.holidays[hIdx];
      if (!h.luckyOffSlots) h.luckyOffSlots = {};
      const nextState = !h.luckyOffSlots[sIdx];
      if (nextState) h.luckyOffSlots[sIdx] = true;
      else delete h.luckyOffSlots[sIdx];

      if (origSched && Array.isArray(origSched.holidays)) {
        const origHol = origSched.holidays.find(oh => Number(oh.date) === Number(h.date)) || origSched.holidays[hIdx];
        if (origHol) {
          if (!origHol.luckyOffSlots) origHol.luckyOffSlots = {};
          if (nextState) origHol.luckyOffSlots[sIdx] = true;
          else delete origHol.luckyOffSlots[sIdx];
        }
      }

      const ag = (h.shifts && h.shifts[sIdx]) || "";
      const th = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[ag]) ? AGENT_NAME_MAP[ag] : ag;
      renderAllViews();
      if (nextState) {
        showToast(`🎁 ไฮไลท์คุณ${th} (${h.dayName} ${h.date}) เป็น "หยุดพิเศษ" เรียบร้อยแล้ว`);
      } else {
        showToast(`🔄 ยกเลิกไฮไลท์หยุดพิเศษของคุณ${th} (${h.dayName} ${h.date}) แล้ว`);
      }
      saveScheduleToCloud(`ตั้งค่าไฮไลท์หยุดพิเศษ: คุณ${th} (${h.dayName} ${h.date})`);
    }

    function onAdminSlotModeChange() {
      const radios = document.getElementsByName("adminSlotMode");
      let selectedMode = "DIRECT";
      radios.forEach(r => { if (r.checked) selectedMode = r.value; });

      const directContainer = document.getElementById("adminSlotDirectContainer");
      const swapContainer = document.getElementById("adminSlotSwapContainer");
      const directLabel = document.getElementById("adminSlotModeDirectLabel");
      const swapLabel = document.getElementById("adminSlotModeSwapLabel");

      if (selectedMode === "DIRECT") {
        if (directContainer) directContainer.style.display = "block";
        if (swapContainer) swapContainer.style.display = "none";
        if (directLabel) {
          directLabel.style.border = "1.5px solid #0284c7";
          directLabel.style.color = "#0369a1";
          directLabel.style.background = "#ffffff";
        }
        if (swapLabel) {
          swapLabel.style.border = "1px solid #cbd5e1";
          swapLabel.style.color = "#475569";
          swapLabel.style.background = "#f8fafc";
        }
      } else {
        if (directContainer) directContainer.style.display = "none";
        if (swapContainer) swapContainer.style.display = "block";
        if (directLabel) {
          directLabel.style.border = "1px solid #cbd5e1";
          directLabel.style.color = "#475569";
          directLabel.style.background = "#f8fafc";
        }
        if (swapLabel) {
          swapLabel.style.border = "1.5px solid #7c3aed";
          swapLabel.style.color = "#6d28d9";
          swapLabel.style.background = "#ffffff";
        }
      }
    }

    function submitAdminSlotEdit() {
      if (!currentEditingSlot) return;
      const slot = currentEditingSlot;
      const yearAD = slot.yearAD;
      const month = slot.month;
      const mData = getOrInitMonthSchedule(yearAD, month);
      const sched = mData.schedule;
      const origSched = mData.originalSchedule || (mData.originalSchedule = JSON.parse(JSON.stringify(sched)));

      const radios = document.getElementsByName("adminSlotMode");
      let selectedMode = "DIRECT";
      radios.forEach(r => { if (r.checked) selectedMode = r.value; });

      const asMasterCheck = document.getElementById("adminSlotAsMasterCheck");
      const asMaster = asMasterCheck ? asMasterCheck.checked : true;
      const reasonInput = document.getElementById("adminSlotEditReason");
      const reason = (reasonInput ? reasonInput.value : "").trim();
      const performedBy = typeof getCurrentOperatorName === "function" ? getCurrentOperatorName() : "หัวหน้างาน (Admin)";
      const now = new Date();
      const dateStr = now.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
      const timeStr = now.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

      if (selectedMode === "DIRECT") {
        const newAgent = document.getElementById("adminSlotNewAgentSelect")?.value;
        if (!newAgent) {
          showToast("⚠️ กรุณาเลือกผู้เข้าเวรใหม่");
          return;
        }

        let oldAgent = slot.agName || slot.agent;
        let slotDesc = "";

        if (slot.type === "WEEKDAY") {
          const w = sched.weeks[slot.wIdx];
          const col = WEEKDAY_COLUMNS[slot.cIdx];
          oldAgent = w.assignments[slot.cIdx][slot.sIdx];
          w.assignments[slot.cIdx][slot.sIdx] = newAgent;
          slotDesc = `สัปดาห์ที่ ${slot.wIdx + 1} (${w.label}) ช่อง ${slot.cIdx + 1} (${col.role} [${col.time}])`;

          if (asMaster) {
            // Also update originalSchedule baseline so origName === newAgent (NO SWAP COLOR!)
            if (origSched && origSched.weeks && origSched.weeks[slot.wIdx] && origSched.weeks[slot.wIdx].assignments && origSched.weeks[slot.wIdx].assignments[slot.cIdx]) {
              origSched.weeks[slot.wIdx].assignments[slot.cIdx][slot.sIdx] = newAgent;
            }
          }
        } else if (slot.type === "HOLIDAY") {
          const h = sched.holidays[slot.hIdx];
          const meta = (typeof HOLIDAY_SHIFT_META !== "undefined" && HOLIDAY_SHIFT_META[slot.sIdx]) ? HOLIDAY_SHIFT_META[slot.sIdx] : {};
          oldAgent = h.shifts[slot.sIdx];
          h.shifts[slot.sIdx] = newAgent;
          slotDesc = `วันหยุด ${h.dayName} ${h.date} (${h.holidayName || ''}) กะที่ ${slot.sIdx + 1} [${meta.time || '09.00-18.00 น.'}]`;

          const luckyCheck = document.getElementById("adminSlotLuckyOffCheck");
          const isLuckyOff = Boolean(luckyCheck && luckyCheck.checked);
          if (!h.luckyOffSlots) h.luckyOffSlots = {};
          if (isLuckyOff) h.luckyOffSlots[slot.sIdx] = true;
          else delete h.luckyOffSlots[slot.sIdx];

          if (asMaster) {
            // Also update originalSchedule baseline so origName === newAgent (NO SWAP COLOR!)
            if (origSched && Array.isArray(origSched.holidays)) {
              const origHol = (h && origSched.holidays.find(oh => Number(oh.date) === Number(h.date))) || origSched.holidays[slot.hIdx];
              if (origHol && origHol.shifts) {
                origHol.shifts[slot.sIdx] = newAgent;
                if (!origHol.luckyOffSlots) origHol.luckyOffSlots = {};
                if (isLuckyOff) origHol.luckyOffSlots[slot.sIdx] = true;
                else delete origHol.luckyOffSlots[slot.sIdx];
              }
            }
          }
        }

        const thOld = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[oldAgent]) ? AGENT_NAME_MAP[oldAgent] : oldAgent;
        const thNew = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[newAgent]) ? AGENT_NAME_MAP[newAgent] : newAgent;

        if (!asMaster) {
          // Record as normal swap in swapHistory if not marked as master baseline
          const historyItem = {
            id: "ADMIN_DIR_" + Date.now(),
            tag: "[ปรับกะโดยหัวหน้า]",
            date: dateStr,
            time: timeStr,
            timestamp: now.toISOString(),
            performedBy: performedBy,
            yearAD: yearAD,
            month: month,
            personA: oldAgent,
            thA: thOld,
            descA: slotDesc,
            personB: newAgent,
            thB: thNew,
            descB: "เปลี่ยนเข้ากะนี้แทน",
            note: reason || "Admin ปรับเปลี่ยนผู้เข้ากะโดยตรง"
          };
          if (!swapHistory) swapHistory = [];
          swapHistory.unshift(historyItem);
          mData.swapHistory = swapHistory;
        }

        currentSchedule = sched;
        originalSchedule = origSched;

        triggerAutoSaveToCloud(`Admin ปรับเปลี่ยนผู้เข้ากะ: คุณ${thOld} ➔ คุณ${thNew} (${slotDesc}) โดย ${performedBy}`);
        closeAdminSlotEditModal();
        if (typeof renderAllViews === "function") renderAllViews();
        showToast(`✅ ปรับเปลี่ยนผู้เข้ากะเป็น คุณ${thNew} เรียบร้อยแล้ว${asMaster ? ' (ปรับตารางหลัก - ไม่แสดงสีสลับ)' : ''}`);

      } else if (selectedMode === "SWAP") {
        const targetJsonStr = document.getElementById("adminSlotSwapTargetSelect")?.value;
        if (!targetJsonStr) {
          showToast("⚠️ กรุณาเลือกกะเป้าหมายที่จะสลับด้วย");
          return;
        }
        const targetObj = JSON.parse(targetJsonStr);

        let agA = slot.agName || slot.agent;
        let agB = targetObj.agent;
        let descA = "";
        let descB = "";

        if (slot.type === "WEEKDAY") {
          const w = sched.weeks[slot.wIdx];
          const colA = WEEKDAY_COLUMNS[slot.cIdx];
          const colB = WEEKDAY_COLUMNS[targetObj.cIdx];
          agA = w.assignments[slot.cIdx][slot.sIdx];
          agB = w.assignments[targetObj.cIdx][targetObj.sIdx];

          // Swap in currentSchedule
          w.assignments[slot.cIdx][slot.sIdx] = agB;
          w.assignments[targetObj.cIdx][targetObj.sIdx] = agA;

          descA = `${colA.role} [${colA.time}]`;
          descB = `${colB.role} [${colB.time}]`;

          if (asMaster) {
            // Also swap in originalSchedule baseline so NO SWAP COLOR!
            if (origSched && origSched.weeks && origSched.weeks[slot.wIdx]) {
              origSched.weeks[slot.wIdx].assignments[slot.cIdx][slot.sIdx] = agB;
              origSched.weeks[slot.wIdx].assignments[targetObj.cIdx][targetObj.sIdx] = agA;
            }
          }
        } else if (slot.type === "HOLIDAY") {
          const h = sched.holidays[slot.hIdx];
          const metaA = (typeof HOLIDAY_SHIFT_META !== "undefined" && HOLIDAY_SHIFT_META[slot.sIdx]) ? HOLIDAY_SHIFT_META[slot.sIdx] : {};
          const metaB = (typeof HOLIDAY_SHIFT_META !== "undefined" && HOLIDAY_SHIFT_META[targetObj.sIdx]) ? HOLIDAY_SHIFT_META[targetObj.sIdx] : {};
          agA = h.shifts[slot.sIdx];
          agB = h.shifts[targetObj.sIdx];

          // Swap in currentSchedule
          h.shifts[slot.sIdx] = agB;
          h.shifts[targetObj.sIdx] = agA;

          descA = `กะที่ ${slot.sIdx + 1} [${metaA.time || '09.00-18.00 น.'}]`;
          descB = `กะที่ ${targetObj.sIdx + 1} [${metaB.time || '09.00-18.00 น.'}]`;

          if (asMaster) {
            // Also swap in originalSchedule baseline so NO SWAP COLOR!
            if (origSched && origSched.holidays && origSched.holidays[slot.hIdx]) {
              origSched.holidays[slot.hIdx].shifts[slot.sIdx] = agB;
              origSched.holidays[slot.hIdx].shifts[targetObj.sIdx] = agA;
            }
          }
        }

        const thA = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[agA]) ? AGENT_NAME_MAP[agA] : agA;
        const thB = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[agB]) ? AGENT_NAME_MAP[agB] : agB;

        if (!asMaster) {
          const historyItem = {
            id: "ADMIN_SWP_" + Date.now(),
            tag: "[สลับตำแหน่งโดยหัวหน้า]",
            date: dateStr,
            time: timeStr,
            timestamp: now.toISOString(),
            performedBy: performedBy,
            yearAD: yearAD,
            month: month,
            personA: agA,
            thA: thA,
            descA: descA,
            personB: agB,
            thB: thB,
            descB: descB,
            note: reason || "Admin สลับตำแหน่งเวร"
          };
          if (!swapHistory) swapHistory = [];
          swapHistory.unshift(historyItem);
          mData.swapHistory = swapHistory;
        }

        currentSchedule = sched;
        originalSchedule = origSched;

        triggerAutoSaveToCloud(`Admin สลับตำแหน่งเวร: คุณ${thA} 🔁 คุณ${thB} โดย ${performedBy}`);
        closeAdminSlotEditModal();
        if (typeof renderAllViews === "function") renderAllViews();
        showToast(`✅ สลับตำแหน่ง คุณ${thA} 🔁 คุณ${thB} เรียบร้อยแล้ว${asMaster ? ' (ปรับตารางหลัก - ไม่แสดงสีสลับ)' : ''}`);
      }
    }

    function trigger2StepSwapFromModal() {
      const slot = currentEditingSlot;
      closeAdminSlotEditModal();
      if (!slot) return;
      pendingSwapSlot = slot;
      const monthShort = THAI_MONTHS_SHORT[slot.month];
      const displayAgName = slot.agName || slot.agent;
      const thDisplay = (typeof AGENT_NAME_MAP !== "undefined" && AGENT_NAME_MAP[displayAgName]) ? AGENT_NAME_MAP[displayAgName] : displayAgName;
      const swapSelectedEl = document.getElementById("swapSelectedName");
      if (swapSelectedEl) {
        swapSelectedEl.innerHTML = `คุณ${thDisplay} <span style="font-weight:normal; color:#fde047;">(${monthShort} ${slot.label || ''})</span>`;
      }
      const floatingBar = document.getElementById("floating-swap-bar");
      if (floatingBar) floatingBar.classList.add("show");
      renderMasterWeekdayTable();
      renderMasterHolidayTable();
      showToast("👆 กรุณาคลิกเลือกช่องที่ 2 บนหน้าตารางที่ต้องการสลับตำแหน่งด้วย");
    }

    function requestPromoteCurrentToBaseline() {
      if (!currentUser || (!isAdminMode && currentUser.role !== "ADMIN")) {
        showToast("🔒 เฉพาะหัวหน้างาน (Admin) เท่านั้นที่สามารถตั้งค่าตารางหลักได้");
        return;
      }
      const yearAD = parseInt(document.getElementById("yearSelect").value, 10);
      const month = parseInt(document.getElementById("monthSelect").value, 10);
      const monthName = THAI_MONTHS[month];
      const yearTH = yearAD + 543;

      openSafetyModal({
        title: `บันทึกตารางปัจจุบันเป็น Master Baseline (${monthName} ${yearTH})`,
        icon: "📌",
        alertHTML: `
          <div style="background:#f0fdf4; border:1px solid #bbf7d0; color:#166534; padding:12px; border-radius:8px;">
            <div style="font-size:14px; font-weight:700; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
              <span>📌</span> บันทึกและล้างแถบสีสลับเวรทั้งหมด
            </div>
            <ul style="margin:0; padding-left:18px; line-height:1.5;">
              <li>ระบบจะนำ <strong>ตารางเวรปัจจุบันที่เห็นอยู่ทั้งหมด</strong> ไปตั้งเป็น <strong>"ตารางต้นฉบับ Master ชุดใหม่"</strong> ของเดือน ${monthName} ${yearTH}</li>
              <li><strong>แถบสีม่วง/เหลืองสลับเวรทั้งหมดจะถูกเคลียร์กลับเป็นสีปกติ</strong> (เสมือนเป็นตารางที่ถูกจัดคิวไว้ตั้งแต่แรก)</li>
              <li>ตารางนี้จะถูกใช้เป็นฐานข้อมูลในการคำนวณเดือนถัดไปต่อไป</li>
            </ul>
          </div>
        `,
        checkboxText: `ฉันยืนยันให้ตารางปัจจุบันเป็น Master Baseline ของเดือน ${monthName} และล้างสีสลับทั้งหมด`,
        confirmBtnText: "📌 ยืนยันบันทึกเป็นตารางหลัก",
        actionFn: () => {
          const key = `${yearAD}-${month}`;
          const mData = getOrInitMonthSchedule(yearAD, month);
          // Deep clone currentSchedule into originalSchedule
          mData.originalSchedule = JSON.parse(JSON.stringify(mData.schedule));
          originalSchedule = mData.originalSchedule;
          currentSchedule = mData.schedule;

          const performedBy = typeof getCurrentOperatorName === "function" ? getCurrentOperatorName() : "หัวหน้างาน (Admin)";
          triggerAutoSaveToCloud(`Admin บันทึกตารางปัจจุบันเป็น Master Baseline (ล้างสีสลับทั้งหมด) เดือน ${monthName} ${yearTH} โดย ${performedBy}`);

          if (typeof renderAllViews === "function") renderAllViews();
          showToast(`📌 บันทึกตารางเดือน ${monthName} เป็น Master Baseline เรียบร้อยแล้ว (ล้างสีสลับทั้งหมด)`);
        }
      });
    }


    function switchSettingsSubTab(subTabId, btn) {
      document.querySelectorAll(".settings-sub-panel").forEach(p => p.style.display = "none");
      document.querySelectorAll("#subTabBtnAgents, #subTabBtnWeekdayJD, #subTabBtnHolidayJD").forEach(b => {
        b.className = "btn btn-outline btn-sm";
      });
      document.getElementById(subTabId).style.display = "block";
      btn.className = "btn btn-primary btn-sm";
      if (subTabId === "weekdayJdSubTab") renderWeekdayJdEditor();
      if (subTabId === "holidayJdSubTab") renderHolidayJdEditor();
    }

    function renderWeekdayJdEditor() {
      const container = document.getElementById("weekdayJdGrid");
      if (!container) return;
      let html = "";
      WEEKDAY_COLUMNS.forEach((col, idx) => {
        const roles = getShiftRoles(col);
        const times = getShiftTimes(col);
        const breaks = getShiftBreakTimes(col);
        const jds = Array.isArray(col.jd) ? col.jd : [];

        html += `
          <div style="background:#f8fafc; border:1px solid var(--border-dark); border-radius:10px; padding:16px; margin-bottom:14px; box-shadow:0 1px 3px rgba(0,0,0,0.04);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid var(--border); padding-bottom:8px;">
              <div>
                <strong style="color:var(--primary); font-size:15px;">กะที่ ${idx + 1}</strong>
                <span style="font-size:12px; color:var(--secondary); margin-left:8px;">• ${col.role || roles.join(" / ")}</span>
              </div>
              <span style="font-size:12px; color:var(--muted); background:#f1f5f9; padding:2px 8px; border-radius:6px; font-weight:600;">👥 จำนวนคน: ${col.slots} คน</span>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap:12px; margin-bottom:14px;">

              <!-- 1. หน้าที่งาน (Role) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>🏷️</span> หน้าที่งาน (Role):
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('wk', 'role', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มหน้าที่</button>
                </div>
                <div id="wkRoleList_${idx}">
                  ${roles.map((r, rIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="wk-role-item-${idx}" value="${escapeHtml(r)}" placeholder="ระบุหน้าที่งาน เช่น Call, ECE, Mail" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบหน้าที่นี้">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 2. เวลาเข้า-ออกงาน (Working Hours) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>⏱️</span> เวลาเข้า-ออกงาน:
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('wk', 'time', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มเวลา</button>
                </div>
                <div id="wkTimeList_${idx}">
                  ${times.map((t, tIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="wk-time-item-${idx}" value="${escapeHtml(t)}" placeholder="เช่น 08.00-17.00" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบเวลานี้">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 3. เวลาพักเบรก (Break Times) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>☕</span> เวลาพักเบรก:
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('wk', 'break', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มเวลาพัก</button>
                </div>
                <div id="wkBreakList_${idx}">
                  ${breaks.map((b, bIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="wk-break-item-${idx}" value="${escapeHtml(b)}" placeholder="เช่น พัก 13.00 น." style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบเวลาพักนี้">✕</button>
                    </div>
                  `).join("")}
                </div>
                <div style="font-size:11px; color:var(--muted); margin-top:6px;">
                  💡 สามารถเพิ่มได้มากกว่า 1 เวลา หากมีหลายคนระบบจะจัดสรรกลุ่มเวลาพักให้ตามลำดับโดยอัตโนมัติ
                </div>
              </div>

            </div>

            <!-- 4. หัวข้อ Job Description (JD) -->
            <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                  <span>📋</span> หัวข้อ Job Description (JD):
                </label>
                <button class="btn btn-outline btn-sm" type="button" onclick="addJdLine('wk', ${idx})" style="padding:2px 8px; font-size:11px; color:var(--primary); border-color:var(--primary);">+ เพิ่มหัวข้อ JD</button>
              </div>
              <div id="wkJdList_${idx}">
                ${jds.map((line, lIdx) => `
                  <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                    <span style="color:var(--muted); font-size:12px;">•</span>
                    <input type="text" class="wk-jd-item-${idx}" value="${escapeHtml(line)}" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                    <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบหัวข้อนี้">✕</button>
                  </div>
                `).join("")}
              </div>
            </div>

          </div>
        `;
      });
      container.innerHTML = html;
    }

    function renderHolidayJdEditor() {
      const container = document.getElementById("holidayJdGrid");
      if (!container) return;
      let html = "";
      HOLIDAY_SHIFT_META.forEach((meta, idx) => {
        const roles = getShiftRoles(meta);
        const times = getShiftTimes(meta);
        const breaks = getShiftBreakTimes(meta);
        const jds = Array.isArray(meta.jd) ? meta.jd : [];

        html += `
          <div style="background:#f8fafc; border:1px solid var(--border-dark); border-radius:10px; padding:16px; margin-bottom:14px; box-shadow:0 1px 3px rgba(0,0,0,0.04);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid var(--border); padding-bottom:8px;">
              <strong style="color:var(--primary); font-size:15px;">กะวันหยุดที่ ${idx + 1} [${times.join(" / ")}]</strong>
              <span class="badge badge-hol">วันหยุดพิเศษ</span>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap:12px; margin-bottom:14px;">

              <!-- 1. หน้าที่งาน (Role) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>🏷️</span> ชื่อกะ / หน้าที่งาน (Role):
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('hol', 'role', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มหน้าที่</button>
                </div>
                <div id="holRoleList_${idx}">
                  ${roles.map((r, rIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="hol-role-item-${idx}" value="${escapeHtml(r)}" placeholder="ระบุหน้าที่งาน" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบหน้าที่นี้">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 2. เวลาเข้า-ออกงาน (Working Hours) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>⏱️</span> เวลาเข้า-ออกงาน:
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('hol', 'time', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มเวลา</button>
                </div>
                <div id="holTimeList_${idx}">
                  ${times.map((t, tIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="hol-time-item-${idx}" value="${escapeHtml(t)}" placeholder="เช่น 08.00-17.00 น." style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบเวลานี้">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>

              <!-- 3. เวลาพักเบรก (Break Times) -->
              <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                    <span>☕</span> เวลาพักเบรก:
                  </label>
                  <button class="btn btn-outline btn-sm" type="button" onclick="addShiftItem('hol', 'break', ${idx})" style="padding:2px 8px; font-size:11px; border-color:var(--primary); color:var(--primary);">+ เพิ่มเวลาพัก</button>
                </div>
                <div id="holBreakList_${idx}">
                  ${breaks.map((b, bIdx) => `
                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                      <span style="color:var(--muted); font-size:12px;">•</span>
                      <input type="text" class="hol-break-item-${idx}" value="${escapeHtml(b)}" placeholder="เช่น พัก 13.30-14.30 น." style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                      <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบเวลาพักนี้">✕</button>
                    </div>
                  `).join("")}
                </div>
              </div>

            </div>

            <!-- 4. หัวข้อ Job Description (JD) -->
            <div style="background:white; border:1px solid var(--border); border-radius:8px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <label style="font-size:12px; font-weight:700; color:var(--primary); display:flex; align-items:center; gap:5px;">
                  <span>📋</span> หัวข้อ Job Description (JD):
                </label>
                <button class="btn btn-outline btn-sm" type="button" onclick="addJdLine('hol', ${idx})" style="padding:2px 8px; font-size:11px; color:var(--primary); border-color:var(--primary);">+ เพิ่มหัวข้อ JD</button>
              </div>
              <div id="holJdList_${idx}">
                ${jds.map((line, lIdx) => `
                  <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                    <span style="color:var(--muted); font-size:12px;">•</span>
                    <input type="text" class="hol-jd-item-${idx}" value="${escapeHtml(line)}" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
                    <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบหัวข้อนี้">✕</button>
                  </div>
                `).join("")}
              </div>
            </div>

          </div>
        `;
      });
      container.innerHTML = html;
    }

    function addShiftItem(type, field, colIdx) {
      const capField = field.charAt(0).toUpperCase() + field.slice(1);
      const container = document.getElementById(`${type}${capField}List_${colIdx}`);
      if (!container) return;
      const placeholders = {
        role: "ระบุหน้าที่งาน เช่น Call, ECE, Mail",
        time: "ระบุเวลาเข้า-ออกงาน เช่น 08.00-17.00",
        break: "ระบุเวลาพัก เช่น พัก 12.00 น."
      };
      const div = document.createElement("div");
      div.style.cssText = "display:flex; gap:6px; align-items:center; margin-bottom:6px;";
      div.innerHTML = `
        <span style="color:var(--muted); font-size:12px;">•</span>
        <input type="text" class="${type}-${field}-item-${colIdx}" value="" placeholder="${placeholders[field] || ''}" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
        <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบรายการนี้">✕</button>
      `;
      container.appendChild(div);
      div.querySelector("input").focus();
    }

    function addJdLine(type, colIdx) {
      const container = document.getElementById(`${type}JdList_${colIdx}`);
      if (!container) return;
      const div = document.createElement("div");
      div.style.cssText = "display:flex; gap:6px; align-items:center; margin-bottom:6px;";
      div.innerHTML = `
        <span style="color:var(--muted); font-size:12px;">•</span>
        <input type="text" class="${type}-jd-item-${colIdx}" value="" placeholder="ระบุข้อความ JD ใหม่" style="flex:1; padding:5px 8px; border:1px solid var(--border); border-radius:5px; font-size:12px; font-family:inherit;">
        <button class="btn btn-outline btn-sm" type="button" onclick="this.parentElement.remove()" style="color:var(--danger); padding:2px 6px; font-size:11px;" title="ลบหัวข้อนี้">✕</button>
      `;
      container.appendChild(div);
      div.querySelector("input").focus();
    }

    function saveWeekdayJdConfig() {
      WEEKDAY_COLUMNS.forEach((col, idx) => {
        // 1. Roles
        const roleInputs = document.querySelectorAll(`.wk-role-item-${idx}`);
        const roles = Array.from(roleInputs).map(inp => inp.value.trim()).filter(Boolean);
        col.roles = roles.length > 0 ? roles : [col.role || "เจ้าหน้าที่"];
        col.role = col.roles.join(" / ");

        // 2. Times
        const timeInputs = document.querySelectorAll(`.wk-time-item-${idx}`);
        const times = Array.from(timeInputs).map(inp => inp.value.trim()).filter(Boolean);
        col.times = times.length > 0 ? times : [col.time || "08.00-17.00"];
        col.time = col.times.join(" / ");

        // 3. Break times
        const breakInputs = document.querySelectorAll(`.wk-break-item-${idx}`);
        const breaks = Array.from(breakInputs).map(inp => inp.value.trim()).filter(Boolean);
        col.breakTimes = breaks.length > 0 ? breaks : [col.breakTime || "พัก 12.00"];
        col.breakTime = col.breakTimes.join(" / ");

        // 4. JD
        const jdInputs = document.querySelectorAll(`.wk-jd-item-${idx}`);
        const newJd = Array.from(jdInputs).map(inp => inp.value.trim()).filter(Boolean);
        col.jd = newJd;
      });

      try {
        localStorage.setItem("ft_weekday_columns", JSON.stringify(WEEKDAY_COLUMNS));
      } catch (e) {}

      renderAllViews();
      showToast("💾 บันทึกเวลาเข้างาน, เวลาพัก และ JD วันทำการเรียบร้อยแล้ว");
      triggerAutoSaveToCloud("บันทึกการตั้งค่ากะและ JD วันทำการ");
    }

    function saveHolidayJdConfig() {
      HOLIDAY_SHIFT_META.forEach((meta, idx) => {
        // 1. Roles
        const roleInputs = document.querySelectorAll(`.hol-role-item-${idx}`);
        const roles = Array.from(roleInputs).map(inp => inp.value.trim()).filter(Boolean);
        meta.roles = roles.length > 0 ? roles : [meta.role || `กะวันหยุดที่ ${idx+1}`];
        meta.role = meta.roles.join(" / ");

        // 2. Times
        const timeInputs = document.querySelectorAll(`.hol-time-item-${idx}`);
        const times = Array.from(timeInputs).map(inp => inp.value.trim()).filter(Boolean);
        meta.times = times.length > 0 ? times : [meta.time || "08.00-17.00"];
        meta.time = meta.times.join(" / ");

        // 3. Break times
        const breakInputs = document.querySelectorAll(`.hol-break-item-${idx}`);
        const breaks = Array.from(breakInputs).map(inp => inp.value.trim()).filter(Boolean);
        meta.breakTimes = breaks.length > 0 ? breaks : [meta.breakTime || "พัก 13.00"];
        meta.breakTime = meta.breakTimes.join(" / ");

        // 4. JD
        const jdInputs = document.querySelectorAll(`.hol-jd-item-${idx}`);
        const newJd = Array.from(jdInputs).map(inp => inp.value.trim()).filter(Boolean);
        meta.jd = newJd;
      });

      try {
        localStorage.setItem("ft_holiday_shift_meta", JSON.stringify(HOLIDAY_SHIFT_META));
      } catch (e) {}

      renderAllViews();
      showToast("💾 บันทึกเวลาเข้างาน, เวลาพัก และ JD วันหยุดเรียบร้อยแล้ว");
      triggerAutoSaveToCloud("บันทึกการตั้งค่ากะและ JD วันหยุด");
    }

    function saveAgentNames() {
      const usernameInputs = document.querySelectorAll(".agent-username-input");
      const thNameInputs = document.querySelectorAll(".agent-thname-input");
      
      const renamePairs = [];

      usernameInputs.forEach((inp, idx) => {
        const oldUsername = AGENTS[idx];
        const newUsername = inp.value.trim() || oldUsername;
        const thInp = thNameInputs[idx];
        const oldThaiName = AGENT_NAME_MAP[oldUsername] || "";
        const newThaiName = thInp ? thInp.value.trim() : oldThaiName;

        if (oldUsername !== newUsername || oldThaiName !== newThaiName) {
          renamePairs.push({ oldUsername, newUsername, oldThaiName, newThaiName, idx });
        }
      });

      if (renamePairs.length === 0) {
        showToast("ℹ️ ไม่มีการเปลี่ยนแปลงรายชื่อ");
        return;
      }

      // 1. Update AGENTS, AGENT_NAME_MAP and systemUsers
      const uList = (typeof getSystemUsers === "function") ? getSystemUsers() : [];
      renamePairs.forEach(pair => {
        const { oldUsername, newUsername, newThaiName, idx } = pair;
        if (uList[idx]) {
          uList[idx].username = newUsername;
          if (newThaiName) uList[idx].nameTH = newThaiName;
        }
      });
      renamePairs.forEach(pair => {
        const { oldUsername, newUsername, newThaiName, idx } = pair;
        AGENTS[idx] = newUsername;

        if (newThaiName) {
          AGENT_NAME_MAP[newUsername] = newThaiName;
        } else if (AGENT_NAME_MAP[oldUsername]) {
          AGENT_NAME_MAP[newUsername] = AGENT_NAME_MAP[oldUsername];
        }
        if (oldUsername !== newUsername && AGENT_NAME_MAP[oldUsername]) {
          delete AGENT_NAME_MAP[oldUsername];
        }
      });

      // 2. Helper to replace name in a schedule object
      function replaceNameInSchedule(sched, oldName, newName) {
        if (!sched) return;
        if (Array.isArray(sched.weeks)) {
          sched.weeks.forEach(w => {
            if (Array.isArray(w.assignments)) {
              w.assignments.forEach(colList => {
                if (Array.isArray(colList)) {
                  for (let s = 0; s < colList.length; s++) {
                    if (colList[s] === oldName) {
                      colList[s] = newName;
                    }
                  }
                }
              });
            }
          });
        }
        if (Array.isArray(sched.holidays)) {
          sched.holidays.forEach(h => {
            if (Array.isArray(h.shifts)) {
              for (let s = 0; s < h.shifts.length; s++) {
                if (h.shifts[s] === oldName) {
                  h.shifts[s] = newName;
                }
              }
            }
          });
        }
      }

      // 3. Propagate replacement to currentSchedule, originalSchedule, and all monthSchedules
      renamePairs.forEach(pair => {
        const { oldUsername, newUsername, newThaiName } = pair;
        if (oldUsername === newUsername) return;

        replaceNameInSchedule(currentSchedule, oldUsername, newUsername);
        replaceNameInSchedule(originalSchedule, oldUsername, newUsername);

        Object.keys(monthSchedules).forEach(key => {
          const mData = monthSchedules[key];
          if (!mData) return;
          replaceNameInSchedule(mData.schedule, oldUsername, newUsername);
          replaceNameInSchedule(mData.originalSchedule, oldUsername, newUsername);

          // Update leaves
          if (mData.leaves && typeof mData.leaves === 'object') {
            Object.keys(mData.leaves).forEach(slotKey => {
              const l = mData.leaves[slotKey];
              if (l && l.agent === oldUsername) {
                l.agent = newUsername;
              }
            });
          }

          // Update swap history
          if (Array.isArray(mData.swapHistory)) {
            mData.swapHistory.forEach(item => {
              if (item.agentA && item.agentA.username === oldUsername) {
                item.agentA.username = newUsername;
                item.agentA.thName = newThaiName || AGENT_NAME_MAP[newUsername] || newUsername;
              }
              if (item.agentB && item.agentB.username === oldUsername) {
                item.agentB.username = newUsername;
                item.agentB.thName = newThaiName || AGENT_NAME_MAP[newUsername] || newUsername;
              }
              if (item.detail && item.detail.includes(oldUsername)) {
                item.detail = item.detail.split(oldUsername).join(newUsername);
              }
              if (item.summaryAtoB && item.summaryAtoB.includes(oldUsername)) {
                item.summaryAtoB = item.summaryAtoB.split(oldUsername).join(newUsername);
              }
              if (item.summaryBtoA && item.summaryBtoA.includes(oldUsername)) {
                item.summaryBtoA = item.summaryBtoA.split(oldUsername).join(newUsername);
              }
            });
          }
        });

        // HISTORICAL_SCHEDULES
        Object.keys(HISTORICAL_SCHEDULES).forEach(key => {
          replaceNameInSchedule(HISTORICAL_SCHEDULES[key], oldUsername, newUsername);
        });

        // WEEKDAY_ROTATION_MATRIX
        if (Array.isArray(WEEKDAY_ROTATION_MATRIX)) {
          WEEKDAY_ROTATION_MATRIX.forEach(week => {
            if (Array.isArray(week)) {
              week.forEach(col => {
                if (Array.isArray(col)) {
                  for (let s = 0; s < col.length; s++) {
                    if (col[s] === oldUsername) col[s] = newUsername;
                  }
                }
              });
            }
          });
        }

        // HOLIDAY_ROTATION_AGENTS
        if (Array.isArray(HOLIDAY_ROTATION_AGENTS)) {
          for (let h = 0; h < HOLIDAY_ROTATION_AGENTS.length; h++) {
            if (HOLIDAY_ROTATION_AGENTS[h] === oldUsername) {
              HOLIDAY_ROTATION_AGENTS[h] = newUsername;
            }
          }
        }
      });

      // 4. Update UI
      updateAdminModeUI();
      populateFilterDropdowns();
      renderAllViews();
      renderAgentsEditor();

      showToast(`💾 บันทึกและอัปเดตรายชื่อสำเร็จ (${renamePairs.length} คน) ข้อมูลกะเวรเชื่อมโยงอัตโนมัติเรียบร้อย`);
      triggerAutoSaveToCloud(`บันทึกรายชื่อเจ้าหน้าที่ (${renamePairs.length} คน)`);
    }



if (typeof window !== "undefined") {
  window.adminResetUserPin = adminResetUserPin;
  window.DAILY_LEAVE_QUOTA_LIMITS = DAILY_LEAVE_QUOTA_LIMITS;
  window.getDailyLeaveQuotaStatus = getDailyLeaveQuotaStatus;
  window.checkLeaveQuotaConflicts = checkLeaveQuotaConflicts;
}
