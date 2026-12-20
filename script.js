// =========================================================
// OIL PALM HARVESTING & FIELD ACTIVITY MANAGEMENT SYSTEM
// (CLEAN MERGED VERSION: OWNER-ID GROUPING + 1600 SUPPLIER + KATA LIVE LINK + AREA MANAGER + SURVEY NO)
// =========================================================

const AREA_MANAGER_OPTIONS = [
    "Ch Govind",
    "K Jagadeesh",
    "S K M Azad",
    "D Prasad",
    "V K Gogireddy",
    "S Vikas",
    "B H Deepak Roy",
    "P Chaitanya (KVR-TPD)",
    "P Chaitanya (Vacant-GPM)",
    "P Sravan",
    "Venkata reddy",
    "Fairoz",
    "Srikanth",
    "V Bhanu Chandra"
];

function getTodayStr() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getCurrentMonthStr() {
    return getTodayStr().slice(0, 7);
}

function getCurrentTimeStr() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
}

function getCurrentTime12Str() {
    return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function lockAutoFilledActivityFields() {
    const ids = [
        // New Farmer Activities (Plantation Extension / Grounding Followup) stay fully editable.
        "cmOwnerCode", "cmLandId", "cmExtentAcres", "hvOwnerCode", "hvLandId", "hvExtentAcres",
        "gvActFarmerName", "gvActSupplierCode", "gvActOwnerCode",
        "ofSupplierCode", "rfSupplierId", "scLandId", "scOwnerId", "fdCode",
        "ygLandId", "ygOwnerId", "ygOwnerName", "fdFarmerName", "mFarmerName", "mOwnerId", "mLandId", "mLandArea"
    ];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.readOnly = true;
            el.setAttribute("readonly", "readonly");
            el.style.backgroundColor = "#f1f5f9";
            el.style.color = "#475569";
            el.style.cursor = "not-allowed";
        }
    });
}

function validateVisibleRequiredActivityFields() {
    const body = document.getElementById("faModalBody");
    if (!body) return true;
    const visible = el => !!(el && el.offsetParent !== null);
    const labels = Array.from(body.querySelectorAll("label"));
    for (const label of labels) {
        if (!label.textContent.includes("*")) continue;
        const wrap = label.parentElement;
        if (!wrap || !visible(wrap)) continue;
        const controls = Array.from(wrap.querySelectorAll("input:not([type=radio]):not([type=checkbox]), select, textarea"));
        if (controls.some(c => visible(c) && !String(c.value || "").trim())) {
            alert(`${label.textContent.replace('*','').trim()} తప్పనిసరిగా నింపండి.`);
            return false;
        }
        const radios = Array.from(wrap.querySelectorAll('input[type="radio"]'));
        if (radios.length && !radios.some(r => r.checked)) {
            alert(`${label.textContent.replace('*','').trim()} ఎంచుకోండి.`);
            return false;
        }
        const checks = Array.from(wrap.querySelectorAll('input[type="checkbox"]'));
        if (checks.length && !checks.some(c => c.checked)) {
            alert(`${label.textContent.replace('*','').trim()} ఎంచుకోండి.`);
            return false;
        }
    }
    const ti = document.getElementById("faTimeIn")?.value.trim() || "";
    const to = document.getElementById("faTimeOut")?.value.trim() || "";
    // Accept both 12-hour (09:30 AM) and 24-hour (06:00 / 18:00) input.
    const time12 = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
    const time24 = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!(time12.test(ti) || time24.test(ti)) || !(time12.test(to) || time24.test(to))) {
        alert("సరైన సమయం నమోదు చేయండి. ఉదా: 09:30 AM లేదా 18:00");
        return false;
    }
    return true;
}

function parseLocalDate(dateStr) {
    if (!dateStr) return new Date();
    const str = String(dateStr).trim();
    const parts = str.split("-");
    if (parts.length === 3) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
            return new Date(y, m, d);
        }
    }
    const parsed = new Date(str);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function normalizeDateStr(dateInput) {
    if (dateInput === null || dateInput === undefined || dateInput === "") return getTodayStr();
    if (typeof dateInput === "number") {
        if (dateInput > 1000000000) {
            const dt = new Date(dateInput < 100000000000 ? dateInput * 1000 : dateInput);
            if (!isNaN(dt.getTime())) {
                return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
            }
        }
        if (dateInput > 30000 && dateInput < 60000) {
            const excelDate = new Date((dateInput - 25569) * 86400 * 1000);
            const y = excelDate.getUTCFullYear();
            const m = String(excelDate.getUTCMonth() + 1).padStart(2, "0");
            const d = String(excelDate.getUTCDate()).padStart(2, "0");
            return `${y}-${m}-${d}`;
        }
    }
    const str = String(dateInput).trim();
    if (!str) return getTodayStr();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    if (str.includes("T") && /^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);

    if (!isNaN(str) && Number(str) > 30000 && Number(str) < 60000) {
        const excelDate = new Date((Number(str) - 25569) * 86400 * 1000);
        const y = excelDate.getUTCFullYear();
        const m = String(excelDate.getUTCMonth() + 1).padStart(2, "0");
        const d = String(excelDate.getUTCDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    if (str.includes("/") || (str.includes("-") && str.split("-")[0].length !== 4)) {
        const parts = str.split(/[\/\-]/);
        if (parts.length === 3) {
            const d = parts[0].padStart(2, "0");
            const m = parts[1].padStart(2, "0");
            const y = parts[2].length === 2 ? "20" + parts[2] : parts[2];
            return `${y}-${m}-${d}`;
        }
    }
    return str;
}

function escapeHtml(val) {
    return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function throttle(fn, delayMs = 1500) {
    let lastRun = 0;
    let timer = null;
    return function (...args) {
        const now = Date.now();
        const remaining = delayMs - (now - lastRun);
        if (remaining <= 0) {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            lastRun = now;
            fn.apply(this, args);
        } else if (!timer) {
            timer = setTimeout(() => {
                lastRun = Date.now();
                timer = null;
                fn.apply(this, args);
            }, remaining);
        }
    };
}

function getLandOldId(land) {
    if (!land || typeof land !== "object") return "";
    return String(land.oldLandId || land.old_land_id || land["Old Land ID"] || "").trim();
}

function _isEmptyOrNa(val) {
  if (val === null || val === undefined) return true;
  const s = String(val).trim().toLowerCase();
  return !s || s === "n/a" || s === "na" || s === "-" || s === "null" || s === "undefined";
}

function getLandSurveyNumber(land, farmer) {
  const findSurvey = (obj) => {
    if (!obj || typeof obj !== "object") return "";
    for (const [k, v] of Object.entries(obj)) {
      const key = k.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
      if (
        key === "landsurveyno" ||
        key === "landsurveynumber" ||
        key === "surveyno" ||
        key === "surveynumber" ||
        key === "syno" ||
        key === "plotsurveyno"
      ) {
        const val = String(v ?? "").trim();
        if (!_isEmptyOrNa(val)) return val;
      }
    }
    return "";
  };

  const direct = findSurvey(land) || findSurvey(farmer);
  if (direct) return direct;

  try {
    const map = JSON.parse(localStorage.getItem("nbl_land_report_map_v1") || "{}");
    const lid = String((land && (land.landId || land.id)) || "").trim();
    if (lid && map.byLandId && map.byLandId[lid] && !_isEmptyOrNa(map.byLandId[lid].survey)) {
      return String(map.byLandId[lid].survey).trim();
    }
    const oid = String((farmer && (farmer.owner || farmer.ownerId)) || "").trim();
    const cid = String((land && land.cluster) || (farmer && farmer.cluster) || "").trim();
    if (oid && map.byOwnerCluster) {
      const rec = map.byOwnerCluster[`${cid}_${oid}`] || map.byOwnerCluster[`*_${oid}`];
      if (rec && !_isEmptyOrNa(rec.survey)) return String(rec.survey).trim();
    }
  } catch (_) {}

  return "";
}

function getLandRevenueVillage(land, farmer) {
  const findVillage = (obj) => {
    if (!obj || typeof obj !== "object") return "";
    for (const [k, v] of Object.entries(obj)) {
      const key = k.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
      if (
        key === "revenuevillage" ||
        key === "revvillage" ||
        key === "village" ||
        key === "villagename" ||
        key === "grama"
      ) {
        const val = String(v ?? "").trim();
        if (!_isEmptyOrNa(val)) return val;
      }
    }
    return "";
  };

  const direct = findVillage(land) || findVillage(farmer);
  if (direct) return direct;

  try {
    const map = JSON.parse(localStorage.getItem("nbl_land_report_map_v1") || "{}");
    const lid = String((land && (land.landId || land.id)) || "").trim();
    if (lid && map.byLandId && map.byLandId[lid] && !_isEmptyOrNa(map.byLandId[lid].village)) {
      return String(map.byLandId[lid].village).trim();
    }
    const oid = String((farmer && (farmer.owner || farmer.ownerId)) || "").trim();
    const cid = String((land && land.cluster) || (farmer && farmer.cluster) || "").trim();
    if (oid && map.byOwnerCluster) {
      const rec = map.byOwnerCluster[`${cid}_${oid}`] || map.byOwnerCluster[`*_${oid}`];
      if (rec && !_isEmptyOrNa(rec.village)) return String(rec.village).trim();
    }
  } catch (_) {}

  return "";
}



function getSelectedAreaManager() {
    const sel = document.getElementById("harvestAreaManager");
    if (sel && sel.value && sel.value.trim()) {
        return sel.value.trim();
    }
    return localStorage.getItem("nbl_selected_area_manager") || "V K Gogireddy";
}

function ensureHarvestAreaManagerDropdown() {
    const harvestFarmer = document.getElementById("harvestFarmer");
    if (!harvestFarmer) return;
    if (document.getElementById("harvestAreaManager")) return;

    const savedAm = localStorage.getItem("nbl_selected_area_manager") || "V K Gogireddy";
    const wrapper = document.createElement("div");
    wrapper.id = "harvestAreaManagerWrap";
    wrapper.style.cssText = "margin: 8px 0 10px 0;";

    const optsHtml = AREA_MANAGER_OPTIONS.map(am => {
        const selAttr = am === savedAm ? "selected" : "";
        return `<option value="${escapeHtml(am)}" ${selAttr}>${escapeHtml(am)}</option>`;
    }).join("");

    wrapper.innerHTML = `
        <label for="harvestAreaManager" style="display:block; font-size:12px; font-weight:700; color:#1e293b; margin-bottom:4px;">Area Manager (CSV Report కోసం)</label>
        <select id="harvestAreaManager" style="width:100%; box-sizing:border-box; padding:9px 10px; border:1px solid #94a3b8; border-radius:6px; font-size:13px; background:#ffffff; color:#0f172a;">
            ${optsHtml}
        </select>
    `;

    harvestFarmer.insertAdjacentElement("afterend", wrapper);

    const amSelect = document.getElementById("harvestAreaManager");
    amSelect.addEventListener("change", () => {
        localStorage.setItem("nbl_selected_area_manager", amSelect.value);
    });
}

function normalizeIdToken(val) {
    if (val === null || val === undefined) return "";
    let s = String(val).trim().toLowerCase();
    if (!s || s === "n/a" || s === "na" || s === "-" || s === "null" || s === "undefined") return "";
    if (/^\d+\.0+$/.test(s)) s = s.replace(/\.0+$/, "");
    s = s.replace(/\s+/g, "");
    return s;
}

function clean1600Token(val) {
    if (val === null || val === undefined || typeof val === "object") return "";
    const s = String(val).trim().replace(/\.0+$/, "");
    return /^1600\d+$/.test(s) ? s : "";
}

function extract1600SupplierId(obj) {
    if (!obj || typeof obj !== "object") return "";
    const directKeys = [
        "supplierId", "suppId", "supplier_id",
        "supp_id", "supplierCode", "suppCode"
    ];
    for (const k of directKeys) {
        const m = clean1600Token(obj[k]);
        if (m) return m;
    }
    for (const [k, v] of Object.entries(obj)) {
        if (/land|owner/i.test(k)) continue;
        const m = clean1600Token(v);
        if (m) return m;
    }
    return "";
}

function formatShortBunchMetrics(node) {
    const unripe = Number(node?.unripeBunches ?? node?.unripe ?? 0) || 0;
    const underipe = Number(node?.underRipeBunches ?? node?.underipe ?? node?.underRipe ?? 0) || 0;
    const waste = Number(node?.wasteBunches ?? node?.waste ?? 0) || 0;
    const longSticks = Number(node?.longSticks ?? node?.sticks ?? 0) || 0;
    return `Unripe: ${unripe} | Underipe: ${underipe} | Waste: ${waste} | Long sticks: ${longSticks}`;
}

function normalizeOwnerIdKey(val) {
    return normalizeIdToken(val);
}

function normalizeLandIdKey(val) {
    return normalizeIdToken(val);
}

function cloneShallow(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const copy = Object.assign({}, obj);
    Object.keys(copy).forEach(k => {
        if (Array.isArray(copy[k])) copy[k] = copy[k].slice();
    });
    return copy;
}

// =========================================================
// OWNER-ID GROUPING + UNIQUE LAND ID DEDUPLICATION
// =========================================================
function mergeUniqueEntries(existingArr, incomingArr, keyFn) {
    const map = new Map();
    const addItem = (item) => {
        if (!item || typeof item !== "object") return;
        const k = keyFn(item);
        const cloned = cloneShallow(item);
        if (!k) {
            map.set(Symbol("anon"), cloned);
            return;
        }
        if (!map.has(k)) {
            map.set(k, cloned);
        } else {
            const prev = map.get(k);
            const merged = Object.assign({}, prev, cloned);
            Object.keys(merged).forEach(prop => {
                if (Array.isArray(merged[prop])) merged[prop] = merged[prop].slice();
            });
            map.set(k, merged);
        }
    };
    if (Array.isArray(existingArr)) existingArr.forEach(addItem);
    if (Array.isArray(incomingArr)) incomingArr.forEach(addItem);
    return Array.from(map.values());
}

function getLandUniqueKey(land) {
    if (!land || typeof land !== "object") return "";
    const lidKey = normalizeLandIdKey(land.landId);
    const oldKey = normalizeLandIdKey(getLandOldId(land));
    if (lidKey) return `lid:${lidKey}`;
    if (oldKey) return `old:${oldKey}`;
    return "";
}

function mergeLandObjects(baseLand, incLand) {
    const b = baseLand && typeof baseLand === "object" ? baseLand : {};
    const i = incLand && typeof incLand === "object" ? incLand : {};
    const cur = Object.assign({}, b, {
        landId: String(b.landId || i.landId || "").trim(),
        oldLandId: getLandOldId(b) || getLandOldId(i),
        surveyNumber: getLandSurveyNumber(i) || getLandSurveyNumber(b),
        revenueVillage: getLandRevenueVillage(i) || getLandRevenueVillage(b),
        history: Array.isArray(b.history) ? b.history.map(cloneShallow) : []
    });
    if (i.cluster && !cur.cluster) cur.cluster = i.cluster;
    const incArea = parseFloat(i.area);
    if (!isNaN(incArea) && incArea > 0) cur.area = incArea;
    if (i.plantYear && i.plantYear !== "N/A") cur.plantYear = i.plantYear;

    cur.history = mergeUniqueEntries(
        cur.history,
        i.history,
        h => `${normalizeDateStr(h.date)}__${parseFloat(h.tons) || 0}__${parseFloat(h.acres) || 0}__${String(h.weightBridge || "").trim().toLowerCase()}`
    );
    return cur;
}

function deduplicateLandsArray(landsArr) {
    const landMap = new Map();
    (Array.isArray(landsArr) ? landsArr : []).forEach(l => {
        if (!l || typeof l !== "object") return;
        const key = getLandUniqueKey(l);
        if (!key) return;
        if (!landMap.has(key)) {
            landMap.set(key, mergeLandObjects({}, l));
        } else {
            landMap.set(key, mergeLandObjects(landMap.get(key), l));
        }
    });
    return Array.from(landMap.values());
}

function getOwnerGroupKey(f) {
    const ownerKey = normalizeOwnerIdKey(f && f.owner);
    if (ownerKey) return `owner:${ownerKey}`;
    const nameKey = String((f && f.name) || "").trim().toLowerCase().replace(/\s+/g, " ");
    const firstLand = Array.isArray(f && f.lands) && f.lands[0] ? normalizeLandIdKey(f.lands[0].landId) : "";
    if (nameKey && firstLand) return `noowner_name_land:${nameKey}__${firstLand}`;
    if (nameKey) return `noowner_name:${nameKey}`;
    if (firstLand) return `noowner_land:${firstLand}`;
    return "";
}

function deduplicateFarmersList(list) {
    const merged = [];
    const indexByOwnerKey = new Map();

    (Array.isArray(list) ? list : []).forEach(inc => {
        if (!inc || typeof inc !== "object") return;
        const incName = String(inc.name || "").trim();
        const incOwner = String(inc.owner || "").trim();
        const incSup1600 = extract1600SupplierId(inc);
        const cleanLands = deduplicateLandsArray(inc.lands);
        const hasLands = cleanLands.length > 0;

        if (!incName && !incOwner && !incSup1600 && !hasLands) return;

        const groupKey = getOwnerGroupKey(Object.assign({}, inc, { lands: cleanLands }));
        if (!groupKey) return;

        const foundIdx = indexByOwnerKey.has(groupKey) ? indexByOwnerKey.get(groupKey) : -1;

        if (foundIdx === -1) {
            const copy = Object.assign({}, inc, {
                name: incName || "Unknown Farmer",
                owner: incOwner,
                sap: incSup1600,
                supplierId: incSup1600,
                lands: cleanLands,
                fieldActivities: Array.isArray(inc.fieldActivities) ? inc.fieldActivities.map(cloneShallow) : [],
                generalVisits: Array.isArray(inc.generalVisits) ? inc.generalVisits.map(cloneShallow) : [],
                fertilizerHistory: Array.isArray(inc.fertilizerHistory) ? inc.fertilizerHistory.map(cloneShallow) : []
            });
            merged.push(copy);
            indexByOwnerKey.set(groupKey, merged.length - 1);
            return;
        }

        const target = merged[foundIdx];
        if (incName && (!target.name || target.name === "Unknown Farmer" || incName.length > (target.name || "").length)) {
            target.name = incName;
        }
        if (incOwner && !target.owner) target.owner = incOwner;
        if (incSup1600 && !target.supplierId) target.supplierId = incSup1600;
        if (incSup1600 && !target.sap) target.sap = incSup1600;
        if (inc.supplier && !target.supplier) target.supplier = inc.supplier;
        if (inc.phone && !target.phone) target.phone = inc.phone;
        if (inc.cluster && !target.cluster) target.cluster = inc.cluster;
        if (inc.surveyNumber && !target.surveyNumber) target.surveyNumber = inc.surveyNumber;
        if (inc.revenueVillage && !target.revenueVillage) target.revenueVillage = inc.revenueVillage;

        target.lands = deduplicateLandsArray([...(target.lands || []), ...cleanLands]);

        target.fieldActivities = mergeUniqueEntries(
            target.fieldActivities,
            inc.fieldActivities,
            a => `${normalizeDateStr(a.date)}__${String(a.activity || "").trim()}__${normalizeLandIdKey(a.landId)}__${String(a.timeIn || "").trim()}__${String(a.notes || "").trim()}__${String(a.faName || "").trim()}`
        );
        target.generalVisits = mergeUniqueEntries(
            target.generalVisits,
            inc.generalVisits,
            v => `${normalizeDateStr(v.date)}__${String(v.officer || "").trim()}__${String(v.notes || "").trim()}`
        );
        target.fertilizerHistory = mergeUniqueEntries(
            target.fertilizerHistory,
            inc.fertilizerHistory,
            f => `${normalizeDateStr(f.date)}__${String(f.type || "").trim().toLowerCase()}__${parseFloat(f.qty) || 0}`
        );
    });

    const seenLandKeys = new Map();
    merged.forEach((farmer, fIdx) => {
        const uniqueFarmerLands = [];
        (farmer.lands || []).forEach(land => {
            const lKey = getLandUniqueKey(land);
            if (!lKey) return;
            if (!seenLandKeys.has(lKey)) {
                uniqueFarmerLands.push(land);
                seenLandKeys.set(lKey, { fIdx, lIdx: uniqueFarmerLands.length - 1 });
            } else {
                const ownerPos = seenLandKeys.get(lKey);
                const primaryLand = merged[ownerPos.fIdx].lands[ownerPos.lIdx];
                merged[ownerPos.fIdx].lands[ownerPos.lIdx] = mergeLandObjects(primaryLand, land);
            }
        });
        farmer.lands = uniqueFarmerLands;
    });

    return merged;
}

function mergeFarmerRecords(baseList, incomingList) {
    return deduplicateFarmersList([
        ...(Array.isArray(baseList) ? baseList : []),
        ...(Array.isArray(incomingList) ? incomingList : [])
    ]);
}

// =========================================================
// 1600... SUPPLIER ID / OWNER ID -> OWNER GROUP & LAND CODES
// =========================================================
function getLandCodesBySapId(sapIdInput, farmerList) {
    const sourceList = Array.isArray(farmerList) ? farmerList : (Array.isArray(globalThis.farmers) ? globalThis.farmers : []);
    const clean = normalizeIdToken(clean1600Token(sapIdInput) || sapIdInput);
    if (!clean) return [];

    const results = [];
    sourceList.forEach((farmer, fIdx) => {
        if (!farmer || typeof farmer !== "object") return;
        const sup1600 = extract1600SupplierId(farmer);
        const isSupMatch = sup1600 && normalizeIdToken(sup1600) === clean;
        const isOwnerMatch = normalizeOwnerIdKey(farmer.owner) === clean;

        if (isSupMatch || isOwnerMatch) {
            const lands = Array.isArray(farmer.lands) ? farmer.lands : [];
            lands.forEach((land, lIdx) => {
                results.push({
                    fIdx,
                    lIdx,
                    ownerId: farmer.owner || "",
                    farmerName: farmer.name || "Unknown Farmer",
                    sapId: sup1600,
                    supplierId: sup1600,
                    landId: land.landId || "",
                    oldLandId: getLandOldId(land) || "",
                    surveyNumber: getLandSurveyNumber(land, farmer) || "",
                    area: parseFloat(land.area) || 0,
                    plantYear: land.plantYear || "N/A",
                    cluster: land.cluster || farmer.cluster || ""
                });
            });
        }
    });

    return results;
}

function findOwnerGroupByAnyId(idInput, farmerList) {
    const sourceList = Array.isArray(farmerList) ? farmerList : (Array.isArray(globalThis.farmers) ? globalThis.farmers : []);
    const clean = normalizeIdToken(clean1600Token(idInput) || idInput);
    if (!clean) return [];

    const matches = [];
    sourceList.forEach((farmer, fIdx) => {
        if (!farmer || typeof farmer !== "object") return;
        const sup1600 = extract1600SupplierId(farmer);
        const isOwnerMatch = normalizeOwnerIdKey(farmer.owner) === clean;
        const isSupMatch = sup1600 && normalizeIdToken(sup1600) === clean;
        const isLandMatch = Array.isArray(farmer.lands) && farmer.lands.some(
            l => normalizeLandIdKey(l.landId) === clean || normalizeLandIdKey(getLandOldId(l)) === clean
        );

        if (isOwnerMatch || isSupMatch || isLandMatch) {
            const lands = Array.isArray(farmer.lands) ? farmer.lands : [];
            matches.push({
                fIdx,
                ownerId: farmer.owner || "",
                farmerName: farmer.name || "Unknown Farmer",
                sapId: sup1600,
                supplierId: sup1600,
                cluster: farmer.cluster || "",
                landCodes: lands.map(l => ({
                    landId: l.landId || "",
                    oldLandId: getLandOldId(l) || "",
                    surveyNumber: getLandSurveyNumber(l, farmer) || "",
                    area: parseFloat(l.area) || 0,
                    plantYear: l.plantYear || "N/A"
                }))
            });
        }
    });

    return matches;
}

let farmers = [];
try {
    const rawSaved = localStorage.getItem("nbl_farmers_data") || localStorage.getItem("farmersData") || "[]";
    const parsedSaved = JSON.parse(rawSaved);
    farmers = deduplicateFarmersList(Array.isArray(parsedSaved) ? parsedSaved : []);
} catch (_) {
    farmers = [];
}

let currentFAName = localStorage.getItem("nbl_current_fa_name") || "";

function cleanupDuplicates() {
    const cleaned = deduplicateFarmersList(farmers);
    farmers.length = 0;
    cleaned.forEach(f => farmers.push(f));
}

let farmerSearchMap = new Map();

function buildSearchIndex() {
    farmerSearchMap.clear();
    farmers.forEach((farmer, idx) => {
        const sup1600 = extract1600SupplierId(farmer);
        const landIds = (farmer.lands || []).map(l => `${l.plantYear || ""} ${l.landId || ""} ${getLandOldId(l)} ${getLandSurveyNumber(l, farmer)} ${getLandRevenueVillage(l, farmer)}`).join(" ");
        const actStr = (farmer.fieldActivities || []).map(a => `${a.faName || ""} ${a.activity || ""} ${a.landId || ""} ${a.oldLandId || ""} ${a.supplierName || ""} ${a.notes || ""}`).join(" ");
        const key = `${farmer.name || ""} ${farmer.owner || ""} ${sup1600} ${farmer.phone || ""} ${farmer.supplier || ""} ${farmer.cluster || ""} ${farmer.surveyNumber || ""} ${farmer.revenueVillage || ""} ${landIds} ${actStr}`.toLowerCase();
        farmerSearchMap.set(idx, key);
    });
}

let saveCloudTimer = null;
const throttledCloudPush = throttle(() => {
    if (typeof window.__nblScheduleCloudPush === "function") {
        window.__nblScheduleCloudPush();
    }
}, 2000);

function saveData() {
    cleanupDuplicates();
    window.farmers = farmers;
    try {
        const dataStr = JSON.stringify(farmers);
        localStorage.setItem("nbl_farmers_data", dataStr);
        localStorage.setItem("farmersData", dataStr);
    } catch (e) {
        console.error("LocalStorage Save Error:", e);
    }
    buildSearchIndex();
    updateDashboard();
    populateFarmerDropdowns();
    renderHarvestedTable();
    renderTodayHarvestTable();
    renderFarmerCards(lastFilteredListRef, false);

    if (typeof window.__nblScheduleCloudPush === "function") {
        clearTimeout(saveCloudTimer);
        saveCloudTimer = setTimeout(() => throttledCloudPush(), 600);
    }
}

function updateDashboard() {
    let totalLands = 0, totalHarvests = 0, totalTonsSum = 0, todayHarvestCount = 0, todayTonsSum = 0;
    const todayStr = getTodayStr();
    farmers.forEach(farmer => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            totalLands += farmer.lands.length;
            farmer.lands.forEach(land => {
                if (land.history && Array.isArray(land.history)) {
                    totalHarvests += land.history.length;
                    land.history.forEach(h => {
                        const t = parseFloat(h.tons) || 0;
                        totalTonsSum += t;
                        if (normalizeDateStr(h.date) === todayStr) {
                            todayHarvestCount++;
                            todayTonsSum += t;
                        }
                    });
                }
            });
        }
    });
    const el = id => document.getElementById(id);
    if (el("farmerCount")) el("farmerCount").innerText = farmers.length;
    if (el("landCount")) el("landCount").innerText = totalLands;
    if (el("harvestCount")) el("harvestCount").innerText = totalHarvests;
    if (el("totalTons")) el("totalTons").innerText = totalTonsSum.toFixed(2);
    if (el("todayHarvestCount")) el("todayHarvestCount").innerText = `${todayHarvestCount} (${todayTonsSum.toFixed(2)} Tons)`;
}

function populateFarmerDropdowns() {
    ensureHarvestAreaManagerDropdown();
    const harvestFarmer = document.getElementById("harvestFarmer");
    if (!harvestFarmer) return;
    const currentHarvestVal = harvestFarmer.value;
    const parts = ['<option value="">-- రైతును ఎంచుకోండి (Owner ID / Name) --</option>'];
    farmers.forEach((farmer, idx) => {
        const displayId = escapeHtml(farmer.owner || "OwnerID:N/A");
        const landsCount = Array.isArray(farmer.lands) ? farmer.lands.length : 0;
        parts.push(`<option value="${idx}">${displayId} - ${escapeHtml(farmer.name)} (${landsCount} Lands)</option>`);
    });
    harvestFarmer.innerHTML = parts.join("");
    if (currentHarvestVal !== "" && Number(currentHarvestVal) >= 0 && Number(currentHarvestVal) < farmers.length) {
        harvestFarmer.value = currentHarvestVal;
    }
}

// =========================================================
// FAST PAGINATED CARD RENDERING (OWNER-ID GROUPED + SURVEY NO)
// =========================================================
let currentRenderedLimit = 35;
let lastFilteredListRef = null;
let cachedSortedIndexed = null;
let cachedListSourceRef = null;

function buildSingleFarmerCardHtml(farmer, fIdx) {
    const safePhone = escapeHtml(farmer.phone || "");
    const phoneDisplay = farmer.phone
        ? `<a href="tel:${safePhone}" style="color:#0d6efd; text-decoration:none; font-weight:600;">📞 ${safePhone}</a>`
        : '<span style="color:#adb5bd;">N/A</span>';
    const actCount = farmer.fieldActivities ? farmer.fieldActivities.length : 0;
    const sup1600 = extract1600SupplierId(farmer) || "N/A";
    const farmerSurveyNo = getLandSurveyNumber(null, farmer);
    const farmerVillage = getLandRevenueVillage(null, farmer) || "N/A";

    let landsHtml = "";
    if (farmer.lands && farmer.lands.length > 0) {
        landsHtml += `<div style="font-size:12px; font-weight:600; color:#334155; margin-bottom:6px;">తోటలు / Land Codes (${farmer.lands.length}):</div>`;
        farmer.lands.forEach((land, lIdx) => {
            const historyCount = (land.history && land.history.length) ? land.history.length : 0;
            const plantYearDisplay = (land.plantYear && land.plantYear !== "N/A")
                ? `<span style="color:#16a34a; font-weight:700; margin-right:4px;">🌱 [${escapeHtml(land.plantYear)}]</span>`
                : "";
            const oldLandVal = getLandOldId(land);
            const surveyVal = getLandSurveyNumber(land, farmer) || "N/A";
            const villageVal = getLandRevenueVillage(land, farmer) || farmerVillage;
            landsHtml += `
            <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #10b981; padding:10px 12px; margin-top:8px; border-radius:6px; font-size:12px;">
                <div>
                    <strong style="color:#0f172a;">${plantYearDisplay}Land ID: <span style="color:#2563eb;">${escapeHtml(land.landId)}</span></strong>
                    <span style="color:#64748b; margin-left:8px;">(${escapeHtml(land.area)} Acres)</span>
                    <div style="color:#475569; font-size:11.5px; margin-top:3px;"><strong>Survey No:</strong> <span style="color:#1d4ed8; font-weight:700;">${escapeHtml(surveyVal)}</span></div>
                    <div style="color:#475569; font-size:11.5px; margin-top:3px;"><strong>Revenue Village:</strong> <span style="color:#0f766e; font-weight:700;">${escapeHtml(villageVal)}</span></div>
                    <div style="color:#475569; font-size:11.5px; margin-top:3px;"><strong>Old Land ID:</strong> <span style="color:#0f766e; font-weight:600;">${escapeHtml(oldLandVal || "N/A")}</span></div>
                    <div style="color:#059669; font-size:11px; margin-top:3px;">Harvests: ${historyCount} records</div>
                </div>
                <div style="display:flex; gap:8px; align-items:center; margin-top:8px;">
                    <button onclick="selectFarmerForHarvest(${fIdx}, ${lIdx})" style="background:#f0fdf4; color:#15803d; border:1px solid #86efac; padding:5px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:600;">🌴<br>Harvest</button>
                    <button onclick="deleteLand(${fIdx}, ${lIdx})" style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; padding:8px 14px; border-radius:6px; cursor:pointer; font-size:13px;">🗑️</button>
                </div>
            </div>`;
        });
    } else {
        landsHtml = `<div style="font-size:12px; color:#94a3b8; font-style:italic; padding:4px 0 8px 0;">(ఈ Owner ID గ్రూప్‌కు భూమి వివరాలు లేవు)${farmerSurveyNo ? `<br><strong>Survey No:</strong> ${escapeHtml(farmerSurveyNo)}` : ""}</div>`;
    }

    return `
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; margin-bottom:16px; padding:16px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
            <div style="padding-bottom:10px; margin-bottom:10px;">
                <h3 style="margin:0 0 4px 0; color:#1e293b; font-size:17px; font-weight:700;">🌴 ${escapeHtml(farmer.name)}</h3>
                <div style="font-size:12px; color:#64748b; font-weight:500;">
                    <span>Owner ID: <strong style="color:#0f766e;">${escapeHtml(farmer.owner || "N/A")}</strong></span> |
                    <span>Cluster: <strong style="color:#334155;">${escapeHtml(farmer.cluster || "N/A")}</strong></span>
                </div>
            </div>
            <div style="background:#f8fafc; padding:10px 12px; border-radius:8px; font-size:12px; color:#475569; margin-bottom:12px;">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <div><strong>Phone:</strong> ${phoneDisplay}</div>
                    <div><strong>Supplier ID (1600):</strong> ${escapeHtml(sup1600)}</div>
                </div>
                <div><strong>Supplier Name:</strong> ${escapeHtml(farmer.supplier || "N/A")}</div>
            </div>
            ${landsHtml}
            <div style="display:flex; flex-direction:column; gap:7px; margin-top:14px; padding-top:12px; border-top:1px solid #f1f5f9;">
                <button onclick="viewFieldActivities(${fIdx})" style="width:100%; background:#0d9488; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">📋 Activities (${actCount})</button>
                <button onclick="openFarmerServiceRequest(${fIdx})" style="width:100%; background:#7c3aed; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">🧾 Farmer Services</button>
                <button onclick="viewFarmerFullHistory(${fIdx})" style="width:100%; background:#0ea5e9; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">📜 History</button>
                <button onclick="openFormModal('editFarmer', ${fIdx})" style="width:100%; background:#3b82f6; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">✏️ Edit</button>
                <button onclick="deleteFarmer(${fIdx})" style="width:100%; background:#ef4444; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">🗑️</button>
            </div>
        </div>`;
}

const FARMER_SERVICE_DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";

async function openFarmerServiceRequest(fIdx) {
    const farmer = farmers[fIdx];
    if (!farmer) return;
    const cluster = String(farmer.cluster || (farmer.lands?.[0]?.cluster) || "").trim();
    const faName = String(currentFAName || localStorage.getItem("nbl_current_fa_name") || "").trim();
    if (!cluster) { alert("ఈ రైతుకు Cluster వివరాలు లేవు. ముందుగా Farmer Dataలో Cluster సరిచేయండి."); return; }
    if (!farmer.name || !farmer.owner || !faName) { alert("Farmer Name, Owner ID, FA Name తప్పనిసరిగా ఉండాలి."); return; }

    const defaults = ["Statement", "Duplicate Card"];
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem("nbl_farmer_service_options") || "[]"); } catch (_) {}
    const services = [...new Set([...defaults, ...saved].map(x => String(x).trim()).filter(Boolean))];

    const overlay = document.createElement("div");
    overlay.id = "farmerServiceChooser";
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.58);z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;";
    overlay.innerHTML = `
      <div style="background:#fff;width:100%;max-width:420px;border-radius:16px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);">
        <h3 style="margin:0 0 14px;color:#172033;">🧾 Farmer Services</h3>
        <label style="display:block;font-weight:600;margin-bottom:7px;">Service ఎంచుకోండి</label>
        <select id="farmerServiceSelect" style="width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;">
          ${services.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("")}
          <option value="__add__">＋ కొత్త Service Add చేయండి</option>
        </select>
        <div id="farmerServiceNewWrap" style="display:none;margin-top:12px;">
          <label style="display:block;font-weight:600;margin-bottom:7px;">కొత్త Service పేరు</label>
          <input id="farmerServiceNew" type="text" placeholder="Service పేరు నమోదు చేయండి" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;">
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;">
          <button type="button" id="farmerServiceCancel" style="padding:10px 16px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;">Cancel</button>
          <button type="button" id="farmerServiceSend" style="padding:10px 18px;border:0;background:#7c3aed;color:white;border-radius:8px;font-weight:700;">Submit Request</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const select = overlay.querySelector("#farmerServiceSelect");
    const newWrap = overlay.querySelector("#farmerServiceNewWrap");
    select.addEventListener("change", () => { newWrap.style.display = select.value === "__add__" ? "block" : "none"; });
    overlay.querySelector("#farmerServiceCancel").onclick = () => overlay.remove();
    overlay.querySelector("#farmerServiceSend").onclick = async () => {
        let service = select.value === "__add__" ? overlay.querySelector("#farmerServiceNew").value.trim() : select.value;
        if (!service || service === "__add__") { alert("Service ఎంచుకోండి లేదా కొత్త పేరు నమోదు చేయండి."); return; }
        if (!services.includes(service)) {
            services.push(service);
            localStorage.setItem("nbl_farmer_service_options", JSON.stringify(services.filter(v => !defaults.includes(v))));
        }
        const request = {
            farmerName: String(farmer.name || "").trim(), ownerId: String(farmer.owner || "").trim(),
            supplierId: extract1600SupplierId(farmer) || String(farmer.supplierId || ""),
            cluster, faName, service, status: "Pending", createdAt: Date.now()
        };
        const sendBtn = overlay.querySelector("#farmerServiceSend");
        sendBtn.disabled = true; sendBtn.textContent = "Sending...";
        try {
            const response = await fetch(`${FARMER_SERVICE_DB_URL}/farmer_service_requests.json`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            overlay.remove();
            alert(`${service} Request విజయవంతంగా పంపబడింది. Admin Appలో కనిపిస్తుంది.`);
        } catch (error) {
            console.error("Farmer service request failed:", error);
            sendBtn.disabled = false; sendBtn.textContent = "Submit Request";
            alert("Request పంపలేకపోయాం. Internet/Firebase connection తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.");
        }
    };
}

function renderFarmerCards(filteredData = null, resetLimit = true) {
    const list = document.getElementById("farmerList");
    if (!list) return;
    if (resetLimit) currentRenderedLimit = 35;
    lastFilteredListRef = filteredData;

    const sourceArr = Array.isArray(filteredData) ? filteredData : farmers;
    if (!sourceArr || sourceArr.length === 0) {
        cachedSortedIndexed = [];
        cachedListSourceRef = sourceArr;
        list.innerHTML = `<div style="text-align:center; color:#888; padding:30px; background:#fff; border-radius:10px; border:1px dashed #ccc;">రైతు వివరాలు ఏమీ లేవు.</div>`;
        return;
    }

    if (resetLimit || cachedListSourceRef !== sourceArr || !cachedSortedIndexed) {
        const indexByGroupKey = new Map();
        farmers.forEach((item, idx) => {
            const gk = getOwnerGroupKey(item);
            if (gk && !indexByGroupKey.has(gk)) indexByGroupKey.set(gk, idx);
        });

        const indexed = sourceArr.map(f => {
            const gk = getOwnerGroupKey(f);
            const matchIdx = gk && indexByGroupKey.has(gk) ? indexByGroupKey.get(gk) : farmers.indexOf(f);
            return { farmer: f, fIdx: matchIdx };
        }).filter(entry => entry.fIdx >= 0);

        indexed.sort((a, b) => (a.farmer.name || "").trim().toLowerCase().localeCompare((b.farmer.name || "").trim().toLowerCase()));
        cachedSortedIndexed = indexed;
        cachedListSourceRef = sourceArr;
    }

    const visible = cachedSortedIndexed.slice(0, currentRenderedLimit);
    const htmlChunks = visible.map(item => buildSingleFarmerCardHtml(item.farmer, item.fIdx));

    if (cachedSortedIndexed.length > currentRenderedLimit) {
        const remaining = cachedSortedIndexed.length - currentRenderedLimit;
        htmlChunks.push(`
            <div style="text-align:center; margin:14px 0 24px;">
                <button type="button" onclick="loadMoreFarmerCards()" style="background:#0f766e; color:#fff; border:none; padding:11px 22px; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,0.15);">
                    ⬇️ ఇంకా చూపించు (${remaining} మంది మిగిలి ఉన్నారు)
                </button>
            </div>
        `);
    }

    list.innerHTML = htmlChunks.join("");
}

window.loadMoreFarmerCards = function () {
    currentRenderedLimit += 40;
    renderFarmerCards(lastFilteredListRef, false);
};

// =========================================================
// ACTIVITIES MODULE
// =========================================================
const FIELD_ACTIVITY_OPTIONS = [
    "Plantation Extension",
    "Grounding Followup",
    "Young Gardens Management",
    "Harvesting",
    "Rejected FFB Feedback",
    "Weighbrige visit",
    "Yielding Gardens Management",
    "Farmer general visit",
    "Farmer services (docs)",
    "VHA/HO/Other dept work",
    "Saplings Unloading",
    "Team Meeting",
    "Samples Collection",
    "Outgoing FFB Tracking",
    "Garden / Field Survey",
    "Office visit",
    "Nursery visit"
];

const VISIT_PURPOSES = ["Lead conversion", "Document Collection", "Cash Collection", "Saplings Lifting"];
const GROUNDING_PURPOSES = ["Marking", "Grounding Verification", "Saplings Verification", "Labour Engagement for Grounding", "Others"];
const YOUNG_GARDEN_OBSERVATIONS = ["Cultivation upto base of stem", "Tying of fronds", "Irrigation stress", "Poor management / Neglect", "Pruning", "Irregular fertizer application", "Rhinoceros beetle attack", "Bud rot", "Good practices followed"];
const HARVEST_QUALITIES = ["Ripe FFB with loose fruit", "Under ripe bunches observed", "Few unripe bunches observed"];
const LOOSE_FRUIT_COLLECTION_TYPES = ["Bags", "Truck along with FFB", "Separate loose fruit truck"];
const BORDER_COMPANIES = ["TG OIL FED", "GODREJ", "3F", "AP OIL FED"];
const SURVEY_TYPES = ["Existing gardens / fields", "General survey"];
const REJECTED_DISCUSSION_TYPES = ["Physical meeting", "Phone conversation"];
const REJECTED_DISCUSSED_WITH = ["Harvester", "Supplier", "Land owner (if different from supplier)", "Care Taker"];
const REJECTED_DISCUSSION_POINTS = ["Unripe bunches", "Under ripe bunches", "Disease / Waste bunches", "Ablation bunches", "Long stacks", "Loose fruit", "Other"];
const WEIGHBRIDGE_NAMES = ["NBL Weighbridge - 1", "NBL Weighbridge - 2", "Collection Centre - 1", "Collection Centre - 2", "Other"];
const WEIGHBRIDGE_PURPOSES = ["General", "Evening Closing visit", "Meeting", "Activity Book Update", "Issue Handling", "Documents Submission", "Cash Submission", "Other"];
const CROP_MANAGEMENT_OPTIONS = ["Irrigation Management", "Fertilizer Application", "Deficiency / Pest / Disease", "Treatment / Remedy Action", "Mulching", "Garden Activity -Pruning /Basin Making", "Herbicide Application", "Others"];
const IRRIGATION_TYPES = ["Drip", "Flood", "Channel", "Neglected"];
const IRRIGATION_STATUSES = ["Fully Irrigated", "Medium Irrigation", "Poor Irrigation"];
const NUTRIENT_APPLIED_OPTIONS = ["Micro nutrient", "FYM / Manure/ Bios", "Macro nutrient"];
const MICRO_NUTRIENT_OPTIONS = ["Boron", "Magnesium", "sulphur", "Calcium"];
const MACRO_NUTRIENT_OPTIONS = ["Urea - N", "Ammonium Sulphate", "Single super phosphate (SSP) - P", "DAP", "Potash - K", "Other Complex"];
const MACRO_SPLIT_OPTIONS = ["Split 1", "Split 2", "Split 3", "Split 4", "Full Dose / Single Application"];
const DPD_IDENTIFIED_OPTIONS = ["Disease", "Pest", "Deficiency"];
const TREATMENT_METHODS = ["Soil drenching", "Root feeding", "Spraying", "Stem injection", "Chemical Application", "Pocket Placement"];
const MULCHING_TYPES = ["Basin mulching", "Full garden mulching"];
const MULCHING_TOOLS = ["Manual", "Chaff cutter"];
const DOCS_COLLECTED_OPTIONS = ["Code Activation", "Lease / Family codes", "Land Adding", "Land Transfer", "Bank / Phone number change", "Duplicate supply card", "VHA / DHO docs", "Other"];
const DEPT_VISIT_PURPOSES = ["Identification documents", "claim documents", "New plantation verification / photos", "Krishimapper registration", "Maintenance bills", "Intercrop bills", "Name difference letter / IB Issues", "Death Affidavit", "Department meeting", "Field survey / inspection", "Other"];
const SAPLING_VARIETIES = ["Imported", "Indigenous"];
const SAMPLE_TYPES = ["Soil Sample", "Leaf Sample", "Both Soil & Leaf Sample"];

function toggleCropSubSections() {
    const sel = document.querySelector("input[name='cmOptionRadio']:checked");
    const val = sel ? sel.value : "";

    const subMap = {
        cmSubIrrigation: val === "Irrigation Management",
        cmSubFertilizer: val === "Fertilizer Application",
        cmSubDpd: val === "Deficiency / Pest / Disease",
        cmSubTreatment: val === "Treatment / Remedy Action",
        cmSubMulching: val === "Mulching",
        cmSubHerbicide: val === "Herbicide Application"
    };

    Object.keys(subMap).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = subMap[id] ? "flex" : "none";
    });

    if (val === "Fertilizer Application") {
        toggleFertSubSections();
    }
}

function toggleFertSubSections() {
    const sel = document.querySelector("input[name='cmNutrientRadio']:checked");
    const val = sel ? sel.value : "";

    const fertMap = {
        cmFertSubMicro: val === "Micro nutrient",
        cmFertSubFym: val === "FYM / Manure/ Bios",
        cmFertSubMacro: val === "Macro nutrient"
    };

    Object.keys(fertMap).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = fertMap[id] ? "flex" : "none";
    });
}

function toggleActivitySections() {
    const selectedRadio = document.querySelector("input[name='faActivityRadio']:checked");
    const actVal = selectedRadio ? selectedRadio.value : "";

    const sections = {
        plantationExtensionBox: actVal === "Plantation Extension",
        groundingFollowupBox: actVal === "Grounding Followup",
        youngGardensBox: actVal === "Young Gardens Management",
        harvestingActivityBox: actVal === "Harvesting",
        outgoingFfbBox: actVal === "Outgoing FFB Tracking",
        gardenSurveyBox: actVal === "Garden / Field Survey",
        rejectedFfbBox: actVal === "Rejected FFB Feedback",
        weighbridgeBox: actVal === "Weighbrige visit",
        cropMgmtBox: actVal === "Yielding Gardens Management",
        generalVisitBox: actVal === "Farmer general visit",
        farmerDocsBox: actVal === "Farmer services (docs)",
        deptWorkBox: actVal === "VHA/HO/Other dept work",
        saplingsUnloadBox: actVal === "Saplings Unloading",
        samplesCollectBox: actVal === "Samples Collection"
    };

    Object.keys(sections).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = sections[id] ? "flex" : "none";
    });

    if (actVal === "Yielding Gardens Management") {
        toggleCropSubSections();
    }
    lockAutoFilledActivityFields();
}

function viewFieldActivities(fIdx) {
    const farmer = farmers[fIdx];
    if (!farmer) return;
    if (!farmer.fieldActivities) farmer.fieldActivities = [];

    let modal = document.getElementById("fieldActivityModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "fieldActivityModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.45); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:#ffffff; width:95%; max-width:540px; padding:20px; border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,0.2); position:relative; max-height:92vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e5e7eb; padding-bottom:10px;">
                    <h3 id="faModalTitle" style="margin:0; font-size:17px; color:#111827; font-weight:700;">Activities</h3>
                    <button onclick="closeFAModal()" style="background:none; border:none; font-size:22px; cursor:pointer; color:#6b7280; line-height:1;">✕</button>
                </div>
                <div id="faModalBody" style="overflow-y:auto; margin-top:14px; font-size:14px; flex-grow:1; padding-right:4px;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById("faModalTitle").innerText = `${farmer.name} (Owner: ${farmer.owner || "N/A"}) - Activities`;
    const bodyDiv = document.getElementById("faModalBody");

    const firstLand = (farmer.lands && farmer.lands.length > 0) ? farmer.lands[0] : null;
    const totalAcresSum = (farmer.lands || []).reduce((sum, l) => sum + (parseFloat(l.area) || 0), 0);
    const defaultOwnerId = farmer.owner || "";
    const defaultLandId = firstLand ? firstLand.landId : "";
    const defaultOldLandId = firstLand ? getLandOldId(firstLand) : "";
    const defaultSupplierName = farmer.supplier || "";
    const defaultSupplierCode = extract1600SupplierId(farmer);

    const newFarmerActivityOptions = ["Plantation Extension", "Grounding Followup"];
    const regularFarmerActivityOptions = FIELD_ACTIVITY_OPTIONS.filter(opt => !newFarmerActivityOptions.includes(opt));
    const renderActivityRadio = (opt, idx, checkedFirst = false) => `
        <label style="display:flex; align-items:center; gap:14px; padding:11px 14px; cursor:pointer; font-size:15px; color:#1f2937; background:#ffffff; border-bottom:1px solid #f3f4f6;">
            <input type="radio" name="faActivityRadio" value="${escapeHtml(opt)}" ${checkedFirst ? "checked" : ""} onchange="toggleActivitySections()" style="width:20px; height:20px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${escapeHtml(opt)}</span>
        </label>`;
    const radioListHtml = `
        <div style="padding:10px 14px; background:#ecfdf5; color:#047857; font-weight:800; border-bottom:1px solid #a7f3d0;">🌱 New Farmer Activities</div>
        ${newFarmerActivityOptions.map((opt, idx) => renderActivityRadio(opt, idx, idx === 0)).join("")}
        <div style="padding:10px 14px; background:#eff6ff; color:#1d4ed8; font-weight:800; border-bottom:1px solid #bfdbfe;">🌴 Regular Farmer Activities</div>
        ${regularFarmerActivityOptions.map(opt => renderActivityRadio(opt, -1, false)).join("")}
    `;

    const makeRadios = (name, arr, onChangeFn = "") => arr.map(v => `
        <label style="display:flex; align-items:center; gap:10px; padding:7px 4px; cursor:pointer; font-size:14px; color:#1f2937;">
            <input type="radio" name="${escapeHtml(name)}" value="${escapeHtml(v)}" ${onChangeFn ? `onchange="${escapeHtml(onChangeFn)}"` : ""} style="width:18px; height:18px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${escapeHtml(v)}</span>
        </label>
    `).join("");

    const makeCheckboxes = (name, arr) => arr.map(v => `
        <label style="display:flex; align-items:center; gap:10px; padding:7px 4px; cursor:pointer; font-size:14px; color:#1f2937;">
            <input type="checkbox" name="${escapeHtml(name)}" value="${escapeHtml(v)}" style="width:18px; height:18px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${escapeHtml(v)}</span>
        </label>
    `).join("");

    const wbOptionsHtml = WEIGHBRIDGE_NAMES.map(w => `<option value="${escapeHtml(w)}">${escapeHtml(w)}</option>`).join("");

    bodyDiv.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <div style="flex:1; min-width:140px;">
                    <label style="display:block; font-size:12px; font-weight:600; color:#374151; margin-bottom:4px;">Date</label>
                    <input type="date" id="faDate" value="${getTodayStr()}" style="width:100%; box-sizing:border-box; padding:9px 10px; border:1px solid #d1d5db; border-radius:8px; font-size:14px;">
                </div>
                <div style="flex:1; min-width:160px;">
                    <label style="display:block; font-size:12px; font-weight:600; color:#374151; margin-bottom:4px;">FA Name (టీమ్ సభ్యుని పేరు)</label>
                    <input type="text" id="faStaffName" value="${escapeHtml(currentFAName)}" placeholder="FA పేరు నమోదు చేయండి" onchange="localStorage.setItem('nbl_current_fa_name', this.value.trim()); currentFAName = this.value.trim();" style="width:100%; box-sizing:border-box; padding:9px 10px; border:1px solid #d1d5db; border-radius:8px; font-size:14px;">
                </div>
            </div>

            <div style="background:#ffffff; border:1px solid #e5e7eb; border-radius:10px; overflow:hidden; max-height:230px; overflow-y:auto;">
                ${radioListHtml}
            </div>

            <div id="plantationExtensionBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">New Plantation extension</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Farmer Name *</label>
                    <input type="text" id="peFarmerName" value="${escapeHtml(farmer.name || "")}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Farmer Mobile Number *</label>
                    <input type="tel" id="peMobile" value="${escapeHtml(farmer.phone || "")}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Total land in acres *</label>
                    <input type="number" id="peTotalLand" value="${totalAcresSum > 0 ? totalAcresSum : ""}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Proposed land in acres *</label>
                    <input type="number" id="peProposedLand" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Purpose of visit *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">
                        ${makeCheckboxes("faPurposeCb", VISIT_PURPOSES)}
                    </div>
                </div>
            </div>

            <div id="groundingFollowupBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Grounding</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Owner/Tally ID *</label>
                    <input type="text" id="grOwnerId" value="${escapeHtml(defaultOwnerId)}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner Name *</label>
                    <input type="text" id="grOwnerName" value="${escapeHtml(farmer.name || "")}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent in Acres *</label>
                    <input type="number" id="grExtentAcres" value="${totalAcresSum > 0 ? totalAcresSum : ""}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Number of Saplings *</label>
                    <input type="number" id="grSaplingsCount" step="1" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Purpose *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">
                        ${makeRadios("grPurposeRadio", GROUNDING_PURPOSES)}
                    </div>
                </div>
            </div>

            <div id="youngGardensBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Young Gardens Management</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Owner ID *</label>
                    <input type="text" id="ygOwnerId" value="${escapeHtml(defaultOwnerId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner Name *</label>
                    <input type="text" id="ygOwnerName" value="${escapeHtml(farmer.name || "")}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Land ID *</label>
                    <input type="text" id="ygLandId" value="${escapeHtml(defaultLandId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="ygOldLandId" value="${escapeHtml(defaultOldLandId)}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Intercrop at the time of visit *</label>
                    <input type="text" id="ygIntercrop" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Gap Fillings Count Observed *</label>
                    <input type="number" id="ygGapFillings" step="1" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Proper Irrigation Facility *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ygIrrigationRadio", ["Yes", "No"])}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Fertilizer Application *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ygFertRadio", ["Yes", "No"])}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">15. Basin Making *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ygBasinRadio", ["Yes", "No"])}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">16. Ablation Followed *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ygAblationRadio", ["Yes", "No"])}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">17. Observations *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("ygObsCb", YOUNG_GARDEN_OBSERVATIONS)}</div>
                </div>
            </div>

            <div id="harvestingActivityBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Harvesting</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Farmer Owner code(Ex: 1300001122) *</label>
                    <input type="text" id="hvOwnerCode" value="${escapeHtml(defaultOwnerId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Land ID (Ex: 1400004455) *</label>
                    <input type="text" id="hvLandId" value="${escapeHtml(defaultLandId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="hvOldLandId" value="${escapeHtml(defaultOldLandId)}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent of land being harvested in acres *</label>
                    <input type="number" id="hvExtentAcres" value="${firstLand ? escapeHtml(firstLand.area) : ""}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Estimated FFB in tons *</label>
                    <input type="number" id="hvEstTons" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Quality of FFB harvested *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("hvQualityRadio", HARVEST_QUALITIES)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Loose Fruit Observed *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("hvLooseObsRadio", ["Yes", "No"])}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Loose Fruit Collection type *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("hvLooseTypeCb", LOOSE_FRUIT_COLLECTION_TYPES)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">15. Tentative next harvesting date: *</label>
                    <input type="date" id="hvNextDate" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
            </div>

            <div id="rejectedFfbBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Rejected Bunches Feedback</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Supplier ID (1600...) *</label>
                    <input type="text" id="rfSupplierId" value="${escapeHtml(defaultSupplierCode)}" placeholder="1600..." style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Supplier Name *</label>
                    <input type="text" id="rfSupplierName" value="${escapeHtml(defaultSupplierName)}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Rejected bunches Count *</label>
                    <input type="number" id="rfBunchesCount" step="1" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Discussion type *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("rfDiscTypeRadio", REJECTED_DISCUSSION_TYPES)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Discused with *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("rfDiscWithCb", REJECTED_DISCUSSED_WITH)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Discussion points *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("rfDiscPointsCb", REJECTED_DISCUSSION_POINTS)}</div>
                    <input type="text" id="rfDiscOther" placeholder="Other point (if selected)" style="width:100%; box-sizing:border-box; padding:8px 10px; margin-top:6px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Farmer response *</label>
                    <input type="text" id="rfFarmerResponse" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
            </div>

            <div id="weighbridgeBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Weigh bridge visit</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Weigh bridge Name *</label>
                    <select id="wbNameSelect" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        <option value="">Select your answer</option>
                        ${wbOptionsHtml}
                    </select>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Purpose of visit *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("wbPurposeCb", WEIGHBRIDGE_PURPOSES)}</div>
                </div>
            </div>

            <div id="cropMgmtBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Crop Management</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Farmer Owner Code: *</label>
                    <input type="text" id="cmOwnerCode" value="${escapeHtml(defaultOwnerId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Land ID: *</label>
                    <input type="text" id="cmLandId" value="${escapeHtml(defaultLandId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="cmOldLandId" value="${escapeHtml(defaultOldLandId)}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent of land in Acres *</label>
                    <input type="number" id="cmExtentAcres" value="${firstLand ? escapeHtml(firstLand.area) : ""}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Crop management</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("cmOptionRadio", CROP_MANAGEMENT_OPTIONS, "toggleCropSubSections()")}</div>
                </div>

                <div id="cmSubIrrigation" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Irrigation</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Irrigation Type: *</label>
                        ${makeRadios("cmIrrTypeRadio", IRRIGATION_TYPES)}
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Irrigation status *</label>
                        ${makeRadios("cmIrrStatusRadio", IRRIGATION_STATUSES)}
                    </div>
                </div>

                <div id="cmSubFertilizer" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Fertilizer Application</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Date of Application *</label>
                        <input type="date" id="cmFertDate" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Nutrient Applied *</label>
                        ${makeRadios("cmNutrientRadio", NUTRIENT_APPLIED_OPTIONS, "toggleFertSubSections()")}
                    </div>

                    <div id="cmFertSubMicro" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px; display:none; flex-direction:column; gap:8px;">
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Micro nutrient applied *</label>
                            <select id="cmFertMicroSelect" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                                <option value="">Select</option>
                                ${MICRO_NUTRIENT_OPTIONS.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">15. Quantity of fertilizer applied per plant in kgs</label>
                            <input type="number" id="cmFertMicroQty" step="any" placeholder="Enter qty in kgs" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        </div>
                    </div>

                    <div id="cmFertSubFym" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px; display:none; flex-direction:column; gap:8px;">
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Name of manure applied *</label>
                            <input type="text" id="cmFertManureName" placeholder="Enter manure / bio name" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        </div>
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">15. Quantity of fertilizer applied per plant in kgs *</label>
                            <input type="number" id="cmFertFymQty" step="any" placeholder="Enter qty in kgs" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        </div>
                    </div>

                    <div id="cmFertSubMacro" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px; display:none; flex-direction:column; gap:8px;">
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Macro nutrient applied (select one or more) *</label>
                            <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">
                                ${makeCheckboxes("cmFertMacroCb", MACRO_NUTRIENT_OPTIONS)}
                            </div>
                        </div>
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">15. Macro Nutrient Application split *</label>
                            <select id="cmFertMacroSplit" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                                <option value="">Select</option>
                                ${MACRO_SPLIT_OPTIONS.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">16. Quantity of fertilizer applied per plant in kgs *</label>
                            <input type="number" id="cmFertMacroQty" step="any" placeholder="Enter qty in kgs" style="width:100%; box-sizing:border-box; padding:8px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        </div>
                    </div>
                </div>

                <div id="cmSubDpd" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Disease / Pest / Deficiency</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Disease / Pest / Deficiency Identified *</label>
                        ${makeRadios("cmDpdRadio", DPD_IDENTIFIED_OPTIONS)}
                    </div>
                </div>

                <div id="cmSubTreatment" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Treatment</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Pesticide / Fungicide/ Insecticide/Bios used:</label>
                        <input type="text" id="cmTreatChemical" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Dosage of fungicide / pesticide / insecticide in ml/gm/lit applied per tree *</label>
                        <input type="text" id="cmTreatDosage" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Method of Application *</label>
                        ${makeRadios("cmTreatMethodRadio", TREATMENT_METHODS)}
                    </div>
                </div>

                <div id="cmSubMulching" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Mulching</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Date of activity *</label>
                        <input type="date" id="cmMulchDate" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Mulching type *</label>
                        ${makeRadios("cmMulchTypeRadio", MULCHING_TYPES)}
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">14. Tool used *</label>
                        ${makeRadios("cmMulchToolRadio", MULCHING_TOOLS)}
                    </div>
                </div>

                <div id="cmSubHerbicide" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:12px; display:none; flex-direction:column; gap:10px;">
                    <div style="font-size:14px; font-weight:700; color:#0f766e;">Herbicide Application</div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">12. Name of Herbicide Applied *</label>
                        <input type="text" id="cmHerbName" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">13. Dosage in ml/gm per acre *</label>
                        <input type="text" id="cmHerbDosage" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                    </div>
                </div>
            </div>

            <div id="generalVisitBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">General Visit</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Farmer Name *</label>
                    <input type="text" id="gvActFarmerName" value="${escapeHtml(farmer.name || "")}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Farmer Supplier code (1600...) *</label>
                    <input type="text" id="gvActSupplierCode" value="${escapeHtml(defaultSupplierCode)}" placeholder="1600..." style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Farmer owner code (Ex: 1300001122) *</label>
                    <input type="text" id="gvActOwnerCode" value="${escapeHtml(defaultOwnerId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. Purpose of Visit *</label>
                    <input type="text" id="gvActPurpose" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
            </div>

            <div id="farmerDocsBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Farmer services (docs)</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Farmer code (owner/supplier)</label>
                    <input type="text" id="fdCode" value="${escapeHtml(defaultOwnerId || defaultSupplierCode)}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Farmer Name *</label>
                    <input type="text" id="fdFarmerName" value="${escapeHtml(farmer.name || "")}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Documents collected *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("fdDocRadio", DOCS_COLLECTED_OPTIONS)}</div>
                    <input type="text" id="fdDocOther" placeholder="Other document (if selected)" style="width:100%; box-sizing:border-box; padding:8px 10px; margin-top:6px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                </div>
            </div>

            <div id="deptWorkBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">VHA /HO/ DHO/ VRO/Other dept works</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Purpose of visit *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("dwPurposeRadio", DEPT_VISIT_PURPOSES)}</div>
                    <input type="text" id="dwPurposeOther" placeholder="Other purpose (if selected)" style="width:100%; box-sizing:border-box; padding:8px 10px; margin-top:6px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                </div>
            </div>

            <div id="saplingsUnloadBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Saplings Unloading</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Variety *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeCheckboxes("suVarietyCb", SAPLING_VARIETIES)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Place of Unloading *</label>
                    <input type="text" id="suPlace" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Saplings Unloaded *</label>
                    <input type="number" id="suCount" step="1" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. No of farmers *</label>
                    <input type="number" id="suFarmersCount" step="1" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
            </div>

            <div id="samplesCollectBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Samples Collection</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Land ID *</label>
                    <input type="text" id="scLandId" value="${escapeHtml(defaultLandId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="scOldLandId" value="${escapeHtml(defaultOldLandId)}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner ID *</label>
                    <input type="text" id="scOwnerId" value="${escapeHtml(defaultOwnerId)}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Type of Sample</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("scTypeRadio", SAMPLE_TYPES)}</div>
                </div>
            </div>

            <div id="outgoingFfbBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Outgoing FFB</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Supplier Name *</label>
                    <input type="text" id="ofSupplierName" value="${escapeHtml(defaultSupplierName)}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Supplier Code (1600...) *</label>
                    <input type="text" id="ofSupplierCode" value="${escapeHtml(defaultSupplierCode)}" placeholder="1600..." style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Border company *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ofBorderCompanyRadio", BORDER_COMPANIES)}</div>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">11. FFB Returned / Supplied *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("ofFfbStatusRadio", ["Yes", "No"])}</div>
                </div>
            </div>

            <div id="gardenSurveyBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">Garden / Field Survey</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Type of survey *</label>
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px;">${makeRadios("svTypeRadio", SURVEY_TYPES)}</div>
                </div>
            </div>

            <div style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#111827;">Remarks</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Remarks *</label>
                    <input type="text" id="faNotes" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Time -in *</label>
                    <input type="text" id="faTimeIn" value="${getCurrentTime12Str()}" placeholder="hh:mm AM/PM" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Time-out *</label>
                    <input type="text" id="faTimeOut" placeholder="hh:mm AM/PM" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Running Kms *</label>
                    <input type="number" id="faRunningKms" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
                </div>
            </div>

            <button onclick="saveFieldActivity(${fIdx})" style="background:#0f766e; color:#ffffff; border:none; padding:12px; border-radius:8px; font-weight:600; cursor:pointer; font-size:15px;">Submit</button>
        </div>
        <div id="faList" style="margin-top:16px;"></div>
    `;

    toggleActivitySections();
    lockAutoFilledActivityFields();
    renderFAList(fIdx);
    modal.style.display = "flex";
}

function renderFAList(fIdx) {
    const listDiv = document.getElementById("faList");
    if (!listDiv || !farmers[fIdx]) return;
    const activities = farmers[fIdx].fieldActivities || [];
    if (activities.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#9ca3af; padding:10px; font-size:13px;">ఇంకా యాక్టివిటీ రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:8px 0 8px 0; color:#374151; font-size:14px;">సేవ్ చేసిన యాక్టివిటీలు (${activities.length})</h4>`;
    activities.forEach((act, aIdx) => {
        let extraDetails = "";
        const oldIdTag = act.oldLandId ? ` | <strong>Old Land ID:</strong> ${escapeHtml(act.oldLandId)}` : "";

        if (act.activity === "Plantation Extension") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Total Land:</strong> ${escapeHtml(act.totalLand || "-")} Ac | <strong>Proposed:</strong> ${escapeHtml(act.proposedLand || "-")} Ac${act.purposes && act.purposes.length ? `<br><strong>Purpose:</strong> ${escapeHtml(act.purposes.join(", "))}` : ""}</div>`;
        } else if (act.activity === "Grounding Followup") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner/Tally ID:</strong> ${escapeHtml(act.ownerId || "-")} | <strong>Extent:</strong> ${escapeHtml(act.extentAcres || "-")} Ac | <strong>Saplings:</strong> ${escapeHtml(act.saplingsCount || "-")}${act.groundingPurpose ? `<br><strong>Purpose:</strong> ${escapeHtml(act.groundingPurpose)}` : ""}</div>`;
        } else if (act.activity === "Young Gardens Management") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner ID:</strong> ${escapeHtml(act.ownerId || "-")} | <strong>Land ID:</strong> ${escapeHtml(act.landId || "-")}${oldIdTag}<br><strong>Intercrop:</strong> ${escapeHtml(act.intercrop || "-")} | <strong>Gap Fillings:</strong> ${escapeHtml(act.gapFillings || "-")}<br><strong>Irrigation:</strong> ${escapeHtml(act.irrigation || "-")} | <strong>Fertilizer:</strong> ${escapeHtml(act.fertilizer || "-")} | <strong>Basin:</strong> ${escapeHtml(act.basin || "-")} | <strong>Ablation:</strong> ${escapeHtml(act.ablation || "-")}${act.observations && act.observations.length ? `<br><strong>Observations:</strong> ${escapeHtml(act.observations.join(", "))}` : ""}</div>`;
        } else if (act.activity === "Harvesting") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner Code:</strong> ${escapeHtml(act.ownerId || "-")} | <strong>Land ID:</strong> ${escapeHtml(act.landId || "-")}${oldIdTag}<br><strong>Harvest Acres:</strong> ${escapeHtml(act.extentAcres || "-")} | <strong>Est. FFB Tons:</strong> ${escapeHtml(act.estTons || "-")} T<br><strong>Quality:</strong> ${escapeHtml(act.quality || "-")} | <strong>Loose Fruit:</strong> ${escapeHtml(act.looseObserved || "-")}${act.looseTypes && act.looseTypes.length ? `<br><strong>Collection Type:</strong> ${escapeHtml(act.looseTypes.join(", "))}` : ""}${act.nextHarvestDate ? `<br><strong>Next Harvest Date:</strong> ${escapeHtml(act.nextHarvestDate)}` : ""}</div>`;
        } else if (act.activity === "Rejected FFB Feedback") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier ID (1600):</strong> ${escapeHtml(act.supplierCode || "-")} | <strong>Supplier Name:</strong> ${escapeHtml(act.supplierName || "-")} | <strong>Rejected Bunches:</strong> ${escapeHtml(act.rejectedCount || "-")}<br><strong>Discussion Type:</strong> ${escapeHtml(act.discussionType || "-")}${act.discussedWith && act.discussedWith.length ? `<br><strong>Discussed With:</strong> ${escapeHtml(act.discussedWith.join(", "))}` : ""}${act.discussionPoints && act.discussionPoints.length ? `<br><strong>Points:</strong> ${escapeHtml(act.discussionPoints.join(", "))}` : ""}${act.farmerResponse ? `<br><strong>Farmer Response:</strong> ${escapeHtml(act.farmerResponse)}` : ""}</div>`;
        } else if (act.activity === "Weighbrige visit") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Weigh bridge:</strong> ${escapeHtml(act.weighBridge || "-")}${act.wbPurposes && act.wbPurposes.length ? `<br><strong>Purpose:</strong> ${escapeHtml(act.wbPurposes.join(", "))}` : ""}</div>`;
        } else if (act.activity === "Yielding Gardens Management") {
            let subInfo = "";
            if (act.cropMgmt === "Irrigation Management") {
                subInfo = `<br><strong>Irrigation Type:</strong> ${escapeHtml(act.irrigationType || "-")} | <strong>Status:</strong> ${escapeHtml(act.irrigationStatus || "-")}`;
            } else if (act.cropMgmt === "Fertilizer Application") {
                const fParts = [];
                if (act.fertMicroNutrient) fParts.push(`<strong>Micro:</strong> ${escapeHtml(act.fertMicroNutrient)}`);
                if (act.fertManureName) fParts.push(`<strong>Manure:</strong> ${escapeHtml(act.fertManureName)}`);
                if (act.fertMacroNutrients && act.fertMacroNutrients.length) fParts.push(`<strong>Macro:</strong> ${escapeHtml(act.fertMacroNutrients.join(", "))}`);
                if (act.fertMacroSplit) fParts.push(`<strong>Split:</strong> ${escapeHtml(act.fertMacroSplit)}`);
                if (act.fertQtyPerPlantKg) fParts.push(`<strong>Qty/Plant:</strong> ${escapeHtml(act.fertQtyPerPlantKg)} kgs`);
                subInfo = `<br><strong>App. Date:</strong> ${escapeHtml(act.fertAppDate || "-")} | <strong>Nutrient:</strong> ${escapeHtml(act.nutrientApplied || "-")}${fParts.length ? `<br>${fParts.join(" | ")}` : ""}`;
            } else if (act.cropMgmt === "Deficiency / Pest / Disease") {
                subInfo = `<br><strong>Identified:</strong> ${escapeHtml(act.dpdIdentified || "-")}`;
            } else if (act.cropMgmt === "Treatment / Remedy Action") {
                subInfo = `<br><strong>Chemical:</strong> ${escapeHtml(act.treatmentChemical || "-")} | <strong>Dosage:</strong> ${escapeHtml(act.treatmentDosage || "-")} | <strong>Method:</strong> ${escapeHtml(act.treatmentMethod || "-")}`;
            } else if (act.cropMgmt === "Mulching") {
                subInfo = `<br><strong>Mulch Date:</strong> ${escapeHtml(act.mulchingDate || "-")} | <strong>Type:</strong> ${escapeHtml(act.mulchingType || "-")} | <strong>Tool:</strong> ${escapeHtml(act.mulchingTool || "-")}`;
            } else if (act.cropMgmt === "Herbicide Application") {
                subInfo = `<br><strong>Herbicide:</strong> ${escapeHtml(act.herbicideName || "-")} | <strong>Dosage/Acre:</strong> ${escapeHtml(act.herbicideDosage || "-")}`;
            }
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner Code:</strong> ${escapeHtml(act.ownerId || "-")} | <strong>Land ID:</strong> ${escapeHtml(act.landId || "-")}${oldIdTag} | <strong>Extent:</strong> ${escapeHtml(act.extentAcres || "-")} Ac<br><strong>Crop Management:</strong> ${escapeHtml(act.cropMgmt || "-")}${subInfo}</div>`;
        } else if (act.activity === "Farmer general visit") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier Code (1600):</strong> ${escapeHtml(act.supplierCode || "-")} | <strong>Owner Code:</strong> ${escapeHtml(act.ownerId || "-")}<br><strong>Purpose of Visit:</strong> ${escapeHtml(act.visitPurposeText || "-")}</div>`;
        } else if (act.activity === "Farmer services (docs)") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Farmer Code:</strong> ${escapeHtml(act.ownerId || act.supplierCode || "-")} | <strong>Document Collected:</strong> ${escapeHtml(act.docCollected || "-")}</div>`;
        } else if (act.activity === "VHA/HO/Other dept work") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Purpose of Visit:</strong> ${escapeHtml(act.deptPurpose || "-")}</div>`;
        } else if (act.activity === "Saplings Unloading") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;">${act.saplingVarieties && act.saplingVarieties.length ? `<strong>Variety:</strong> ${escapeHtml(act.saplingVarieties.join(", "))} | ` : ""}<strong>Place:</strong> ${escapeHtml(act.unloadPlace || "-")}<br><strong>Saplings Unloaded:</strong> ${escapeHtml(act.saplingsUnloaded || "-")} | <strong>No. of Farmers:</strong> ${escapeHtml(act.unloadFarmersCount || "-")}</div>`;
        } else if (act.activity === "Samples Collection") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Land ID:</strong> ${escapeHtml(act.landId || "-")}${oldIdTag} | <strong>Owner ID:</strong> ${escapeHtml(act.ownerId || "-")} | <strong>Sample Type:</strong> ${escapeHtml(act.sampleType || "-")}</div>`;
        } else if (act.activity === "Outgoing FFB Tracking") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier Name:</strong> ${escapeHtml(act.supplierName || "-")} | <strong>Supplier Code (1600):</strong> ${escapeHtml(act.supplierCode || "-")}<br><strong>Border Company:</strong> ${escapeHtml(act.borderCompany || "-")} | <strong>FFB Returned / Supplied:</strong> ${escapeHtml(act.ffbReturnedSupplied || "-")}</div>`;
        } else if (act.activity === "Garden / Field Survey") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Type of Survey:</strong> ${escapeHtml(act.surveyType || "-")}</div>`;
        }

        const metaDetails = `<div style="font-size:12px; color:#4b5563; margin-top:4px;">${act.faName ? `<strong>FA:</strong> ${escapeHtml(act.faName)} | ` : ""}${act.timeIn ? `<strong>Time-in:</strong> ${escapeHtml(act.timeIn)}` : ""}${act.timeOut ? ` | <strong>Time-out:</strong> ${escapeHtml(act.timeOut)}` : ""}${act.runningKms ? ` | <strong>Running Kms:</strong> ${escapeHtml(act.runningKms)}` : ""}</div>`;

        html += `
            <div style="background:#f9fafb; border:1px solid #e5e7eb; border-left:4px solid #0f766e; padding:10px 12px; margin-bottom:8px; border-radius:8px; display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                    <div style="font-size:12px; color:#6b7280;">📅 <strong>${escapeHtml(act.date)}</strong></div>
                    <div style="color:#111827; font-weight:700; font-size:14px; margin:3px 0;">${escapeHtml(act.activity)}</div>
                    ${extraDetails}
                    ${act.notes ? `<div style="color:#1f2937; font-size:13px; margin-top:3px;"><strong>Remarks:</strong> ${escapeHtml(act.notes)}</div>` : ""}
                    ${metaDetails}
                </div>
                <button onclick="deleteFieldActivity(${fIdx}, ${aIdx})" style="background:#fee2e2; color:#dc2626; border:none; padding:6px 8px; border-radius:6px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveFieldActivity(fIdx) {
    if (!farmers[fIdx]) return;
    if (!validateVisibleRequiredActivityFields()) return;
    const date = normalizeDateStr(document.getElementById("faDate").value);
    const faStaffEl = document.getElementById("faStaffName");
    const faName = faStaffEl ? faStaffEl.value.trim() : currentFAName;
    if (faName) {
        currentFAName = faName;
        localStorage.setItem("nbl_current_fa_name", faName);
    }

    const selectedRadio = document.querySelector("input[name='faActivityRadio']:checked");
    const activity = selectedRadio ? selectedRadio.value : "";

    const notes = document.getElementById("faNotes").value.trim();
    const timeIn = document.getElementById("faTimeIn").value.trim();
    const timeOut = document.getElementById("faTimeOut").value.trim();
    const runningKms = document.getElementById("faRunningKms").value.trim();

    if (!date || !activity) {
        alert("తేదీ మరియు యాక్టివిటీ ఎంచుకోండి!");
        return;
    }

    const firstLand = (farmers[fIdx].lands && farmers[fIdx].lands.length > 0) ? farmers[fIdx].lands[0] : null;
    const fallbackOldLandId = firstLand ? getLandOldId(firstLand) : "";

    const record = {
        date,
        faName: faName || "",
        activity,
        notes,
        timeIn,
        timeOut,
        runningKms,
        totalLand: "",
        proposedLand: "",
        purposes: [],
        ownerId: "",
        landId: "",
        oldLandId: fallbackOldLandId,
        extentAcres: "",
        saplingsCount: "",
        groundingPurpose: "",
        intercrop: "",
        gapFillings: "",
        irrigation: "",
        fertilizer: "",
        basin: "",
        ablation: "",
        observations: [],
        estTons: "",
        quality: "",
        looseObserved: "",
        looseTypes: [],
        nextHarvestDate: "",
        supplierName: "",
        supplierCode: "",
        rejectedCount: "",
        discussionType: "",
        discussedWith: [],
        discussionPoints: [],
        farmerResponse: "",
        weighBridge: "",
        wbPurposes: [],
        cropMgmt: "",
        irrigationType: "",
        irrigationStatus: "",
        fertAppDate: "",
        nutrientApplied: "",
        fertMicroNutrient: "",
        fertManureName: "",
        fertMacroNutrients: [],
        fertMacroSplit: "",
        fertQtyPerPlantKg: "",
        dpdIdentified: "",
        treatmentChemical: "",
        treatmentDosage: "",
        treatmentMethod: "",
        mulchingDate: "",
        mulchingType: "",
        mulchingTool: "",
        herbicideName: "",
        herbicideDosage: "",
        visitPurposeText: "",
        docCollected: "",
        deptPurpose: "",
        saplingVarieties: [],
        unloadPlace: "",
        saplingsUnloaded: "",
        unloadFarmersCount: "",
        sampleType: "",
        borderCompany: "",
        ffbReturnedSupplied: "",
        surveyType: ""
    };

    if (activity === "Plantation Extension") {
        const peName = document.getElementById("peFarmerName").value.trim();
        const peMobile = document.getElementById("peMobile").value.trim();
        record.totalLand = document.getElementById("peTotalLand").value.trim();
        record.proposedLand = document.getElementById("peProposedLand").value.trim();
        record.purposes = Array.from(document.querySelectorAll("input[name='faPurposeCb']:checked")).map(cb => cb.value);
        if (peName && (!farmers[fIdx].name || farmers[fIdx].name === "Unknown Farmer")) farmers[fIdx].name = peName;
        if (peMobile && !farmers[fIdx].phone) farmers[fIdx].phone = peMobile;
    } else if (activity === "Grounding Followup") {
        const grName = document.getElementById("grOwnerName").value.trim();
        record.ownerId = document.getElementById("grOwnerId").value.trim();
        record.extentAcres = document.getElementById("grExtentAcres").value.trim();
        record.saplingsCount = document.getElementById("grSaplingsCount").value.trim();
        const gpSel = document.querySelector("input[name='grPurposeRadio']:checked");
        record.groundingPurpose = gpSel ? gpSel.value : "";
        if (grName && (!farmers[fIdx].name || farmers[fIdx].name === "Unknown Farmer")) farmers[fIdx].name = grName;
    } else if (activity === "Young Gardens Management") {
        const ygName = document.getElementById("ygOwnerName").value.trim();
        record.ownerId = document.getElementById("ygOwnerId").value.trim();
        record.landId = document.getElementById("ygLandId").value.trim();
        record.oldLandId = (document.getElementById("ygOldLandId") ? document.getElementById("ygOldLandId").value.trim() : "") || fallbackOldLandId;
        record.intercrop = document.getElementById("ygIntercrop").value.trim();
        record.gapFillings = document.getElementById("ygGapFillings").value.trim();
        record.irrigation = (document.querySelector("input[name='ygIrrigationRadio']:checked") || {}).value || "";
        record.fertilizer = (document.querySelector("input[name='ygFertRadio']:checked") || {}).value || "";
        record.basin = (document.querySelector("input[name='ygBasinRadio']:checked") || {}).value || "";
        record.ablation = (document.querySelector("input[name='ygAblationRadio']:checked") || {}).value || "";
        record.observations = Array.from(document.querySelectorAll("input[name='ygObsCb']:checked")).map(cb => cb.value);
        if (ygName && (!farmers[fIdx].name || farmers[fIdx].name === "Unknown Farmer")) farmers[fIdx].name = ygName;
    } else if (activity === "Harvesting") {
        record.ownerId = document.getElementById("hvOwnerCode").value.trim();
        record.landId = document.getElementById("hvLandId").value.trim();
        record.oldLandId = (document.getElementById("hvOldLandId") ? document.getElementById("hvOldLandId").value.trim() : "") || fallbackOldLandId;
        record.extentAcres = document.getElementById("hvExtentAcres").value.trim();
        record.estTons = document.getElementById("hvEstTons").value.trim();
        record.quality = (document.querySelector("input[name='hvQualityRadio']:checked") || {}).value || "";
        record.looseObserved = (document.querySelector("input[name='hvLooseObsRadio']:checked") || {}).value || "";
        record.looseTypes = Array.from(document.querySelectorAll("input[name='hvLooseTypeCb']:checked")).map(cb => cb.value);
        record.nextHarvestDate = document.getElementById("hvNextDate").value;
    } else if (activity === "Rejected FFB Feedback") {
        record.supplierCode = clean1600Token(document.getElementById("rfSupplierId").value.trim());
        record.supplierName = document.getElementById("rfSupplierName").value.trim();
        record.rejectedCount = document.getElementById("rfBunchesCount").value.trim();
        record.discussionType = (document.querySelector("input[name='rfDiscTypeRadio']:checked") || {}).value || "";
        record.discussedWith = Array.from(document.querySelectorAll("input[name='rfDiscWithCb']:checked")).map(cb => cb.value);
        let pts = Array.from(document.querySelectorAll("input[name='rfDiscPointsCb']:checked")).map(cb => cb.value);
        const rfOther = document.getElementById("rfDiscOther").value.trim();
        if (pts.includes("Other") && rfOther) {
            pts = pts.filter(p => p !== "Other");
            pts.push(`Other: ${rfOther}`);
        }
        record.discussionPoints = pts;
        record.farmerResponse = document.getElementById("rfFarmerResponse").value.trim();
        if (record.supplierName && !farmers[fIdx].supplier) farmers[fIdx].supplier = record.supplierName;
        if (record.supplierCode && !farmers[fIdx].supplierId) farmers[fIdx].supplierId = record.supplierCode;
    } else if (activity === "Weighbrige visit") {
        record.weighBridge = document.getElementById("wbNameSelect").value;
        record.wbPurposes = Array.from(document.querySelectorAll("input[name='wbPurposeCb']:checked")).map(cb => cb.value);
    } else if (activity === "Yielding Gardens Management") {
        record.ownerId = document.getElementById("cmOwnerCode").value.trim();
        record.landId = document.getElementById("cmLandId").value.trim();
        record.oldLandId = (document.getElementById("cmOldLandId") ? document.getElementById("cmOldLandId").value.trim() : "") || fallbackOldLandId;
        record.extentAcres = document.getElementById("cmExtentAcres").value.trim();
        record.cropMgmt = (document.querySelector("input[name='cmOptionRadio']:checked") || {}).value || "";

        if (record.cropMgmt === "Irrigation Management") {
            record.irrigationType = (document.querySelector("input[name='cmIrrTypeRadio']:checked") || {}).value || "";
            record.irrigationStatus = (document.querySelector("input[name='cmIrrStatusRadio']:checked") || {}).value || "";
        } else if (record.cropMgmt === "Fertilizer Application") {
            record.fertAppDate = document.getElementById("cmFertDate").value;
            record.nutrientApplied = (document.querySelector("input[name='cmNutrientRadio']:checked") || {}).value || "";
            if (record.nutrientApplied === "Micro nutrient") {
                record.fertMicroNutrient = (document.getElementById("cmFertMicroSelect") || {}).value || "";
                record.fertQtyPerPlantKg = (document.getElementById("cmFertMicroQty") || {}).value?.trim() || "";
            } else if (record.nutrientApplied === "FYM / Manure/ Bios") {
                record.fertManureName = (document.getElementById("cmFertManureName") || {}).value?.trim() || "";
                record.fertQtyPerPlantKg = (document.getElementById("cmFertFymQty") || {}).value?.trim() || "";
            } else if (record.nutrientApplied === "Macro nutrient") {
                record.fertMacroNutrients = Array.from(document.querySelectorAll("input[name='cmFertMacroCb']:checked")).map(cb => cb.value);
                record.fertMacroSplit = (document.getElementById("cmFertMacroSplit") || {}).value || "";
                record.fertQtyPerPlantKg = (document.getElementById("cmFertMacroQty") || {}).value?.trim() || "";
            }
        } else if (record.cropMgmt === "Deficiency / Pest / Disease") {
            record.dpdIdentified = (document.querySelector("input[name='cmDpdRadio']:checked") || {}).value || "";
        } else if (record.cropMgmt === "Treatment / Remedy Action") {
            record.treatmentChemical = document.getElementById("cmTreatChemical").value.trim();
            record.treatmentDosage = document.getElementById("cmTreatDosage").value.trim();
            record.treatmentMethod = (document.querySelector("input[name='cmTreatMethodRadio']:checked") || {}).value || "";
        } else if (record.cropMgmt === "Mulching") {
            record.mulchingDate = document.getElementById("cmMulchDate").value;
            record.mulchingType = (document.querySelector("input[name='cmMulchTypeRadio']:checked") || {}).value || "";
            record.mulchingTool = (document.querySelector("input[name='cmMulchToolRadio']:checked") || {}).value || "";
        } else if (record.cropMgmt === "Herbicide Application") {
            record.herbicideName = document.getElementById("cmHerbName").value.trim();
            record.herbicideDosage = document.getElementById("cmHerbDosage").value.trim();
        }
    } else if (activity === "Farmer general visit") {
        const gvName = document.getElementById("gvActFarmerName").value.trim();
        record.supplierCode = clean1600Token(document.getElementById("gvActSupplierCode").value.trim());
        record.ownerId = document.getElementById("gvActOwnerCode").value.trim();
        record.visitPurposeText = document.getElementById("gvActPurpose").value.trim();
        if (gvName && (!farmers[fIdx].name || farmers[fIdx].name === "Unknown Farmer")) farmers[fIdx].name = gvName;
        if (record.supplierCode && !farmers[fIdx].supplierId) farmers[fIdx].supplierId = record.supplierCode;
        if (record.ownerId && !farmers[fIdx].owner) farmers[fIdx].owner = record.ownerId;
    } else if (activity === "Farmer services (docs)") {
        const fdRaw = document.getElementById("fdCode").value.trim();
        const fdName = document.getElementById("fdFarmerName").value.trim();
        record.ownerId = fdRaw;
        const docSel = (document.querySelector("input[name='fdDocRadio']:checked") || {}).value || "";
        const fdOther = document.getElementById("fdDocOther").value.trim();
        record.docCollected = (docSel === "Other" && fdOther) ? `Other: ${fdOther}` : docSel;
        if (fdName && (!farmers[fIdx].name || farmers[fIdx].name === "Unknown Farmer")) farmers[fIdx].name = fdName;
    } else if (activity === "VHA/HO/Other dept work") {
        const dwSel = (document.querySelector("input[name='dwPurposeRadio']:checked") || {}).value || "";
        const dwOther = document.getElementById("dwPurposeOther").value.trim();
        record.deptPurpose = (dwSel === "Other" && dwOther) ? `Other: ${dwOther}` : dwSel;
    } else if (activity === "Saplings Unloading") {
        record.saplingVarieties = Array.from(document.querySelectorAll("input[name='suVarietyCb']:checked")).map(cb => cb.value);
        record.unloadPlace = document.getElementById("suPlace").value.trim();
        record.saplingsUnloaded = document.getElementById("suCount").value.trim();
        record.unloadFarmersCount = document.getElementById("suFarmersCount").value.trim();
    } else if (activity === "Samples Collection") {
        record.landId = document.getElementById("scLandId").value.trim();
        record.oldLandId = (document.getElementById("scOldLandId") ? document.getElementById("scOldLandId").value.trim() : "") || fallbackOldLandId;
        record.ownerId = document.getElementById("scOwnerId").value.trim();
        record.sampleType = (document.querySelector("input[name='scTypeRadio']:checked") || {}).value || "";
    } else if (activity === "Outgoing FFB Tracking") {
        record.supplierName = document.getElementById("ofSupplierName").value.trim();
        record.supplierCode = clean1600Token(document.getElementById("ofSupplierCode").value.trim());
        record.borderCompany = (document.querySelector("input[name='ofBorderCompanyRadio']:checked") || {}).value || "";
        record.ffbReturnedSupplied = (document.querySelector("input[name='ofFfbStatusRadio']:checked") || {}).value || "";
        if (record.supplierName && !farmers[fIdx].supplier) farmers[fIdx].supplier = record.supplierName;
        if (record.supplierCode && !farmers[fIdx].supplierId) farmers[fIdx].supplierId = record.supplierCode;
    } else if (activity === "Garden / Field Survey") {
        record.surveyType = (document.querySelector("input[name='svTypeRadio']:checked") || {}).value || "";
    }

    if (record.landId && record.oldLandId && farmers[fIdx].lands) {
        const matchedLand = farmers[fIdx].lands.find(l => normalizeLandIdKey(l.landId) === normalizeLandIdKey(record.landId));
        if (matchedLand && !matchedLand.oldLandId) {
            matchedLand.oldLandId = record.oldLandId;
        }
    }

    if (!farmers[fIdx].fieldActivities) farmers[fIdx].fieldActivities = [];
    farmers[fIdx].fieldActivities.unshift(record);
    saveData();
    renderFAList(fIdx);
    document.getElementById("faNotes").value = "";
    document.getElementById("faTimeOut").value = "";
    document.getElementById("faRunningKms").value = "";
    alert("యాక్టివిటీ సేవ్ అయ్యింది!");
}

function deleteFieldActivity(fIdx, aIdx) {
    if (!farmers[fIdx] || !Array.isArray(farmers[fIdx].fieldActivities)) return;
    if (confirm("ఈ యాక్టివిటీ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].fieldActivities.splice(aIdx, 1);
        saveData();
        renderFAList(fIdx);
    }
}

function closeFAModal() {
    const modal = document.getElementById("fieldActivityModal");
    if (modal) modal.style.display = "none";
}

// =========================================================
// DAY-WISE ACTIVITY CSV DOWNLOAD (EXCLUDING HARVESTING)
// =========================================================
function buildActivityReportRows(startDate = "", endDate = "", includeHarvesting = false) {
    const rows = [];
    farmers.forEach(farmer => {
        const acts = farmer.fieldActivities || [];
        const firstLand = (farmer.lands && farmer.lands.length > 0) ? farmer.lands[0] : null;
        acts.forEach(act => {
            if (!includeHarvesting && act.activity === "Harvesting") return;
            const aDate = normalizeDateStr(act.date);
            if (startDate && aDate < startDate) return;
            if (endDate && aDate > endDate) return;

            const resolvedLandId = act.landId || (firstLand ? firstLand.landId : "");
            const matchedLand = (farmer.lands || []).find(l => normalizeLandIdKey(l.landId) === normalizeLandIdKey(resolvedLandId)) || firstLand;
            const resolvedOldLandId = act.oldLandId || (matchedLand ? getLandOldId(matchedLand) : "");

            const detailsArr = [];
            if (resolvedOldLandId) detailsArr.push(`OldLandID:${resolvedOldLandId}`);
            if (act.totalLand || act.proposedLand) detailsArr.push(`Total:${act.totalLand || 0}Ac, Proposed:${act.proposedLand || 0}Ac`);
            if (act.purposes && act.purposes.length) detailsArr.push(`Purpose:${act.purposes.join(" / ")}`);
            if (act.groundingPurpose) detailsArr.push(`Purpose:${act.groundingPurpose}`);
            if (act.saplingsCount) detailsArr.push(`Saplings:${act.saplingsCount}`);
            if (act.intercrop) detailsArr.push(`Intercrop:${act.intercrop}`);
            if (act.gapFillings) detailsArr.push(`GapFillings:${act.gapFillings}`);
            if (act.irrigation) detailsArr.push(`Irrigation:${act.irrigation}`);
            if (act.fertilizer) detailsArr.push(`Fert:${act.fertilizer}`);
            if (act.basin) detailsArr.push(`Basin:${act.basin}`);
            if (act.ablation) detailsArr.push(`Ablation:${act.ablation}`);
            if (act.observations && act.observations.length) detailsArr.push(`Obs:${act.observations.join(" / ")}`);
            if (act.rejectedCount) detailsArr.push(`Rejected:${act.rejectedCount}`);
            if (act.discussionType) detailsArr.push(`DiscType:${act.discussionType}`);
            if (act.discussedWith && act.discussedWith.length) detailsArr.push(`DiscWith:${act.discussedWith.join(" / ")}`);
            if (act.discussionPoints && act.discussionPoints.length) detailsArr.push(`Points:${act.discussionPoints.join(" / ")}`);
            if (act.farmerResponse) detailsArr.push(`Response:${act.farmerResponse}`);
            if (act.weighBridge) detailsArr.push(`WB:${act.weighBridge}`);
            if (act.wbPurposes && act.wbPurposes.length) detailsArr.push(`WBPurpose:${act.wbPurposes.join(" / ")}`);
            if (act.cropMgmt) detailsArr.push(`CropMgmt:${act.cropMgmt}`);
            if (act.irrigationType) detailsArr.push(`IrrType:${act.irrigationType}`);
            if (act.irrigationStatus) detailsArr.push(`IrrStatus:${act.irrigationStatus}`);
            if (act.fertAppDate) detailsArr.push(`FertDate:${act.fertAppDate}`);
            if (act.nutrientApplied) detailsArr.push(`Nutrient:${act.nutrientApplied}`);
            if (act.fertMicroNutrient) detailsArr.push(`MicroNutrient:${act.fertMicroNutrient}`);
            if (act.fertManureName) detailsArr.push(`Manure:${act.fertManureName}`);
            if (act.fertMacroNutrients && act.fertMacroNutrients.length) detailsArr.push(`Macro:${act.fertMacroNutrients.join(" / ")}`);
            if (act.fertMacroSplit) detailsArr.push(`MacroSplit:${act.fertMacroSplit}`);
            if (act.fertQtyPerPlantKg) detailsArr.push(`QtyPerPlantKg:${act.fertQtyPerPlantKg}`);
            if (act.dpdIdentified) detailsArr.push(`DPD:${act.dpdIdentified}`);
            if (act.treatmentChemical) detailsArr.push(`Chemical:${act.treatmentChemical}`);
            if (act.treatmentDosage) detailsArr.push(`Dosage:${act.treatmentDosage}`);
            if (act.treatmentMethod) detailsArr.push(`Method:${act.treatmentMethod}`);
            if (act.mulchingDate) detailsArr.push(`MulchDate:${act.mulchingDate}`);
            if (act.mulchingType) detailsArr.push(`MulchType:${act.mulchingType}`);
            if (act.mulchingTool) detailsArr.push(`MulchTool:${act.mulchingTool}`);
            if (act.herbicideName) detailsArr.push(`Herbicide:${act.herbicideName}`);
            if (act.herbicideDosage) detailsArr.push(`HerbDosage:${act.herbicideDosage}`);
            if (act.visitPurposeText) detailsArr.push(`VisitPurpose:${act.visitPurposeText}`);
            if (act.docCollected) detailsArr.push(`Doc:${act.docCollected}`);
            if (act.deptPurpose) detailsArr.push(`DeptPurpose:${act.deptPurpose}`);
            if (act.saplingVarieties && act.saplingVarieties.length) detailsArr.push(`Variety:${act.saplingVarieties.join(" / ")}`);
            if (act.unloadPlace) detailsArr.push(`Place:${act.unloadPlace}`);
            if (act.saplingsUnloaded) detailsArr.push(`Unloaded:${act.saplingsUnloaded}`);
            if (act.unloadFarmersCount) detailsArr.push(`Farmers:${act.unloadFarmersCount}`);
            if (act.sampleType) detailsArr.push(`Sample:${act.sampleType}`);
            if (act.borderCompany) detailsArr.push(`Border:${act.borderCompany}`);
            if (act.ffbReturnedSupplied) detailsArr.push(`FFB_Returned_Supplied:${act.ffbReturnedSupplied}`);
            if (act.surveyType) detailsArr.push(`Survey:${act.surveyType}`);

            const resolvedSurveyNo = act.surveyNumber || (matchedLand ? getLandSurveyNumber(matchedLand, farmer) : getLandSurveyNumber(null, farmer)) || "";
            rows.push({
                date: aDate,
                cluster: farmer.cluster || "",
                faName: act.faName || currentFAName || "",
                ownerId: act.ownerId || farmer.owner || "",
                farmerName: farmer.name || "",
                landId: resolvedLandId,
                oldLandId: resolvedOldLandId,
                surveyNo: resolvedSurveyNo,
                acres: act.extentAcres || act.totalLand || (firstLand ? firstLand.area : ""),
                activity: act.activity || "",
                details: detailsArr.join(" | "),
                remarks: act.notes || "",
                timeIn: act.timeIn || "",
                timeOut: act.timeOut || "",
                runningKms: act.runningKms || ""
            });
        });
    });

    rows.sort((a, b) => a.date.localeCompare(b.date));
    return rows;
}

function downloadActivityCSV(customStart = null, customEnd = null) {
    const startDate = customStart !== null ? customStart : (document.getElementById("actStartDate") ? document.getElementById("actStartDate").value : "");
    const endDate = customEnd !== null ? customEnd : (document.getElementById("actEndDate") ? document.getElementById("actEndDate").value : "");

    const rows = buildActivityReportRows(startDate, endDate, false);
    if (rows.length === 0) {
        alert("ఎంచుకున్న తేదీలలో (హార్వెస్టింగ్ కాకుండా) యాక్టివిటీ రికార్డులు లేవు!");
        return;
    }

    const headers = [
        "S.No", "Date", "Cluster No.", "FA Name", "Owner ID", "Farmer Name",
        "Land ID", "Old Land ID", "Survey No.", "Acres", "Activity", "Activity Details", "Remarks",
        "Time-in", "Time-out", "Running Kms"
    ];
    const csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];

    rows.forEach((r, idx) => {
        const row = [
            idx + 1, r.date, r.cluster, r.faName, r.ownerId, r.farmerName,
            r.landId, r.oldLandId, r.surveyNo || "", r.acres, r.activity, r.details, r.remarks,
            r.timeIn, r.timeOut, r.runningKms
        ];
        csvRows.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });

    const fileName = (startDate && endDate)
        ? `Activities_DayWise_${startDate}_to_${endDate}.csv`
        : `Activities_DayWise_${getTodayStr()}.csv`;
    downloadCSVFile(csvRows.join("\r\n"), fileName);
}

// =========================================================
// MONTH END GARDEN COVERAGE (ENTERED VS PENDING)
// =========================================================
function getMonthGardenStatusList(monthStr = null) {
    const targetMonth = monthStr || getCurrentMonthStr();
    const statusList = [];

    farmers.forEach(farmer => {
        const farmerActsInMonth = (farmer.fieldActivities || []).filter(a => normalizeDateStr(a.date).startsWith(targetMonth));
        const farmerVisitsInMonth = (farmer.generalVisits || []).filter(v => normalizeDateStr(v.date).startsWith(targetMonth));
        const farmerFertInMonth = (farmer.fertilizerHistory || []).filter(f => normalizeDateStr(f.date).startsWith(targetMonth));

        if (farmer.lands && farmer.lands.length > 0) {
            farmer.lands.forEach(land => {
                const cleanLandId = normalizeLandIdKey(land.landId);
                const cleanOwnerId = normalizeOwnerIdKey(farmer.owner);

                let matchedActs = farmerActsInMonth.filter(a => {
                    const aLand = normalizeLandIdKey(a.landId);
                    const aOwner = normalizeOwnerIdKey(a.ownerId);
                    if (aLand && cleanLandId) return aLand === cleanLandId;
                    if (aOwner && cleanOwnerId) return aOwner === cleanOwnerId;
                    return false;
                });

                if (matchedActs.length === 0 && farmer.lands.length === 1 && (farmerActsInMonth.length > 0 || farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0)) {
                    matchedActs = farmerActsInMonth;
                }

                const isEntered = matchedActs.length > 0 || (farmer.lands.length === 1 && (farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0));
                const actNames = [...new Set(matchedActs.map(a => a.activity))].join(", ");
                const faNames = [...new Set(matchedActs.map(a => a.faName).filter(Boolean))].join(", ");
                const lastDate = matchedActs.length > 0 ? normalizeDateStr(matchedActs[0].date) : "-";

                statusList.push({
                    month: targetMonth,
                    cluster: land.cluster || farmer.cluster || "-",
                    ownerId: farmer.owner || "-",
                    farmerName: farmer.name || "-",
                    landId: land.landId || "-",
                    oldLandId: getLandOldId(land) || "-",
                    plantYear: land.plantYear || "N/A",
                    acres: land.area || 0,
                    status: isEntered ? "Entered" : "Pending",
                    activitiesCount: matchedActs.length,
                    activitiesList: actNames || "-",
                    faName: faNames || currentFAName || "-",
                    lastDate
                });
            });
        } else {
            const isEntered = farmerActsInMonth.length > 0 || farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0;
            statusList.push({
                month: targetMonth,
                cluster: farmer.cluster || "-",
                ownerId: farmer.owner || "-",
                farmerName: farmer.name || "-",
                landId: "No Land",
                oldLandId: "-",
                plantYear: "-",
                acres: 0,
                status: isEntered ? "Entered" : "Pending",
                activitiesCount: farmerActsInMonth.length,
                activitiesList: [...new Set(farmerActsInMonth.map(a => a.activity))].join(", ") || "-",
                faName: [...new Set(farmerActsInMonth.map(a => a.faName).filter(Boolean))].join(", ") || currentFAName || "-",
                lastDate: farmerActsInMonth.length > 0 ? normalizeDateStr(farmerActsInMonth[0].date) : "-"
            });
        }
    });

    return statusList;
}

function openMonthGardenStatusModal() {
    let modal = document.getElementById("monthGardenModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "monthGardenModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:#ffffff; width:95%; max-width:650px; padding:20px; border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,0.2); max-height:90vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e5e7eb; padding-bottom:10px;">
                    <h3 style="margin:0; font-size:17px; color:#111827; font-weight:700;">📊 నెలవారీ తోటల స్థితి (Entered vs Pending)</h3>
                    <button onclick="document.getElementById('monthGardenModal').style.display='none'" style="background:none; border:none; font-size:22px; cursor:pointer; color:#6b7280;">✕</button>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; align-items:center;">
                    <input type="month" id="mgStatusMonth" value="${getCurrentMonthStr()}" onchange="renderMonthGardenStatusBody()" style="padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                    <select id="mgStatusFilter" onchange="renderMonthGardenStatusBody()" style="padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                        <option value="ALL">అన్నీ (All)</option>
                        <option value="Pending">పెండింగ్ మాత్రమే (Pending)</option>
                        <option value="Entered">ఎంటర్ అయినవి మాత్రమే (Entered)</option>
                    </select>
                    <input type="text" id="mgClusterFilter" placeholder="Cluster Filter" oninput="renderMonthGardenStatusBody()" style="padding:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px; width:130px;">
                    <button onclick="downloadMonthGardenStatusCSV()" style="background:#0f766e; color:white; border:none; padding:8px 12px; border-radius:6px; font-size:13px; font-weight:600; cursor:pointer;">📥 CSV</button>
                </div>
                <div id="mgStatusBody" style="overflow-y:auto; margin-top:12px; flex-grow:1; font-size:12px;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    renderMonthGardenStatusBody();
    modal.style.display = "flex";
}

function renderMonthGardenStatusBody() {
    const body = document.getElementById("mgStatusBody");
    if (!body) return;
    const monthVal = document.getElementById("mgStatusMonth") ? document.getElementById("mgStatusMonth").value : getCurrentMonthStr();
    const statusFilter = document.getElementById("mgStatusFilter") ? document.getElementById("mgStatusFilter").value : "ALL";
    const clusterFilter = document.getElementById("mgClusterFilter") ? document.getElementById("mgClusterFilter").value.trim().toLowerCase() : "";

    const list = getMonthGardenStatusList(monthVal);
    const totalCount = list.length;
    const enteredCount = list.filter(x => x.status === "Entered").length;
    const pendingCount = list.filter(x => x.status === "Pending").length;

    const filtered = list.filter(item => {
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        if (clusterFilter && !String(item.cluster).toLowerCase().includes(clusterFilter)) return false;
        return true;
    });

    const summaryHtml = `
        <div style="display:flex; gap:10px; margin-bottom:10px; flex-wrap:wrap;">
            <div style="background:#f1f5f9; padding:8px 12px; border-radius:8px; font-weight:700;">మొత్తం తోటలు: ${totalCount}</div>
            <div style="background:#dcfce7; color:#166534; padding:8px 12px; border-radius:8px; font-weight:700;">ఎంటర్ అయినవి: ${enteredCount}</div>
            <div style="background:#fee2e2; color:#991b1b; padding:8px 12px; border-radius:8px; font-weight:700;">పెండింగ్ ఉన్నవి: ${pendingCount}</div>
        </div>
    `;

    if (filtered.length === 0) {
        body.innerHTML = summaryHtml + `<div style="text-align:center; color:#888; padding:20px;">రికార్డులు లేవు.</div>`;
        return;
    }

    const rowsHtml = filtered.slice(0, 150).map((item, idx) => {
        const badgeStyle = item.status === "Entered"
            ? "background:#dcfce7; color:#166534;"
            : "background:#fee2e2; color:#991b1b;";
        const statusLabel = item.status === "Entered" ? "ఎంటర్ అయ్యింది" : "పెండింగ్";
        return `
            <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:6px;">${idx + 1}</td>
                <td style="padding:6px;">${escapeHtml(item.cluster)}</td>
                <td style="padding:6px;"><strong>${escapeHtml(item.farmerName)}</strong><br><span style="color:#64748b;">Owner ID: ${escapeHtml(item.ownerId)}</span></td>
                <td style="padding:6px;"><strong>${escapeHtml(item.landId)}</strong> (${escapeHtml(item.acres)} Ac)<br><span style="color:#0f766e;">Old: ${escapeHtml(item.oldLandId)}</span></td>
                <td style="padding:6px;"><span style="${badgeStyle} padding:3px 7px; border-radius:999px; font-weight:700;">${statusLabel}</span></td>
                <td style="padding:6px;">${escapeHtml(item.activitiesList)}<br><span style="color:#64748b;">FA: ${escapeHtml(item.faName)} | ${escapeHtml(item.lastDate)}</span></td>
            </tr>
        `;
    }).join("");

    body.innerHTML = summaryHtml + `
        <table style="width:100%; border-collapse:collapse; text-align:left;">
            <thead>
                <tr style="background:#f8fafc; border-bottom:2px solid #cbd5e1;">
                    <th style="padding:6px;">#</th>
                    <th style="padding:6px;">Cluster</th>
                    <th style="padding:6px;">Farmer</th>
                    <th style="padding:6px;">Garden / Land</th>
                    <th style="padding:6px;">Status</th>
                    <th style="padding:6px;">Activities / FA</th>
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>
    `;
}

function downloadMonthGardenStatusCSV() {
    const monthVal = document.getElementById("mgStatusMonth") ? document.getElementById("mgStatusMonth").value : getCurrentMonthStr();
    const list = getMonthGardenStatusList(monthVal);
    if (list.length === 0) {
        alert("డేటా లేదు!");
        return;
    }

    const headers = [
        "S.No", "Month", "Cluster No.", "Owner ID", "Farmer Name",
        "Land ID", "Old Land ID", "Plantation Year", "Acres", "Status (Entered/Pending)",
        "Activities Count", "Activities", "FA Name", "Last Activity Date"
    ];
    const csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];

    list.forEach((item, idx) => {
        const row = [
            idx + 1, item.month, item.cluster, item.ownerId, item.farmerName,
            item.landId, item.oldLandId, item.plantYear, item.acres, item.status,
            item.activitiesCount, item.activitiesList, item.faName, item.lastDate
        ];
        csvRows.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });

    downloadCSVFile(csvRows.join("\r\n"), `Month_Garden_Status_${monthVal}.csv`);
}

// =========================================================
// TEAM & SUPERVISOR VIEW
// =========================================================
function getSupervisorSummary() {
    const map = new Map();

    farmers.forEach(farmer => {
        const cluster = farmer.cluster || "Unassigned";
        (farmer.fieldActivities || []).forEach(act => {
            const fa = (act.faName || "Unspecified FA").trim();
            const key = `${fa}__${cluster}`;
            if (!map.has(key)) {
                map.set(key, {
                    faName: fa,
                    cluster: cluster,
                    activitiesCount: 0,
                    harvestCount: 0,
                    harvestTons: 0,
                    lastDate: ""
                });
            }
            const entry = map.get(key);
            if (act.activity === "Harvesting") {
                entry.harvestCount++;
                entry.harvestTons += parseFloat(act.estTons) || 0;
            } else {
                entry.activitiesCount++;
            }
            const d = normalizeDateStr(act.date);
            if (!entry.lastDate || d > entry.lastDate) entry.lastDate = d;
        });

        (farmer.lands || []).forEach(land => {
            const lCluster = land.cluster || cluster;
            (land.history || []).forEach(h => {
                const fa = currentFAName || "Logged Harvest";
                const key = `${fa}__${lCluster}`;
                if (!map.has(key)) {
                    map.set(key, {
                        faName: fa,
                        cluster: lCluster,
                        activitiesCount: 0,
                        harvestCount: 0,
                        harvestTons: 0,
                        lastDate: ""
                    });
                }
                const entry = map.get(key);
                const d = normalizeDateStr(h.date);
                if (!entry.lastDate || d > entry.lastDate) entry.lastDate = d;
            });
        });
    });

    return Array.from(map.values());
}

function openSupervisorViewModal() {
    let modal = document.getElementById("supervisorModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "supervisorModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:#ffffff; width:95%; max-width:650px; padding:20px; border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,0.2); max-height:90vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e5e7eb; padding-bottom:10px;">
                    <h3 style="margin:0; font-size:17px; color:#111827; font-weight:700;">👔 సూపర్‌వైజర్ వ్యూ - టీమ్ ఎంట్రీ వివరాలు</h3>
                    <button onclick="document.getElementById('supervisorModal').style.display='none'" style="background:none; border:none; font-size:22px; cursor:pointer; color:#6b7280;">✕</button>
                </div>
                <div style="margin-top:10px; background:#eff6ff; border:1px solid #bfdbfe; padding:10px; border-radius:8px; font-size:12px; color:#1e40af; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div>
                        <strong>ప్రస్తుత FA పేరు:</strong> <span id="supActiveFA">${escapeHtml(currentFAName || "సెట్ చేయలేదు")}</span>
                    </div>
                    <button onclick="setActiveFANamePrompt()" style="background:#2563eb; color:white; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:600;">✏️ నా FA పేరు సెట్ చేయండి</button>
                </div>
                <div id="supervisorBody" style="overflow-y:auto; margin-top:12px; flex-grow:1; font-size:12px;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    const summary = getSupervisorSummary();
    const body = document.getElementById("supervisorBody");
    if (!summary || summary.length === 0) {
        body.innerHTML = `<div style="text-align:center; color:#888; padding:20px;">ఇంకా టీమ్ యాక్టివిటీ ఎంట్రీలు లేవు.</div>`;
    } else {
        const rowsHtml = summary.map((s, idx) => `
            <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:7px;">${idx + 1}</td>
                <td style="padding:7px;"><strong>${escapeHtml(s.faName)}</strong></td>
                <td style="padding:7px;">${escapeHtml(s.cluster)}</td>
                <td style="padding:7px; color:#0f766e; font-weight:700;">${s.activitiesCount}</td>
                <td style="padding:7px; color:#2563eb; font-weight:700;">${s.harvestCount} (${s.harvestTons.toFixed(2)} T)</td>
                <td style="padding:7px;">${escapeHtml(s.lastDate || "-")}</td>
            </tr>
        `).join("");

        body.innerHTML = `
            <table style="width:100%; border-collapse:collapse; text-align:left;">
                <thead>
                    <tr style="background:#f8fafc; border-bottom:2px solid #cbd5e1;">
                        <th style="padding:7px;">#</th>
                        <th style="padding:7px;">FA Name</th>
                        <th style="padding:7px;">Cluster</th>
                        <th style="padding:7px;">Activities</th>
                        <th style="padding:7px;">Harvest Entries</th>
                        <th style="padding:7px;">Last Entry Date</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        `;
    }

    modal.style.display = "flex";
}

function setActiveFANamePrompt() {
    const name = prompt("మీ FA పేరు నమోదు చేయండి:", currentFAName || "");
    if (name !== null) {
        currentFAName = name.trim();
        localStorage.setItem("nbl_current_fa_name", currentFAName);
        const span = document.getElementById("supActiveFA");
        if (span) span.innerText = currentFAName || "సెట్ చేయలేదు";
        const input = document.getElementById("faStaffName");
        if (input) input.value = currentFAName;
    }
}

function viewGeneralVisits(fIdx) {
    const farmer = farmers[fIdx];
    if (!farmer) return;
    if (!farmer.generalVisits) farmer.generalVisits = [];

    let modal = document.getElementById("generalVisitModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "generalVisitModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:white; width:92%; max-width:500px; padding:18px; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.2); position:relative; max-height:85vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:8px;">
                    <h3 id="gvModalTitle" style="margin:0; font-size:16px; color:#333;">General Visits</h3>
                    <button onclick="closeGVModal()" style="background:none; border:none; font-size:20px; cursor:pointer; color:#888;">✕</button>
                </div>
                <div id="gvModalBody" style="overflow-y:auto; margin-top:12px; font-size:13px; flex-grow:1;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById("gvModalTitle").innerText = `${farmer.name} - General Visits`;
    document.getElementById("gvModalBody").innerHTML = `
        <div style="background:#f3f4f6; padding:12px; border-radius:8px; margin-bottom:12px;">
            <h4 style="margin:0 0 8px 0; color:#374151;">+ కొత్త విజిట్ జోడించండి</h4>
            <div style="display:flex; flex-direction:column; gap:8px;">
                <input type="date" id="gvDate" value="${getTodayStr()}" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
                <input type="text" id="gvOfficer" value="${escapeHtml(currentFAName)}" placeholder="Officer / Field Staff Name" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
                <textarea id="gvNotes" placeholder="Remarks / Observations" rows="2" style="padding:6px; border:1px solid #ccc; border-radius:4px;"></textarea>
                <button onclick="saveGeneralVisit(${fIdx})" style="background:#8b5cf6; color:white; border:none; padding:8px; border-radius:4px; font-weight:bold; cursor:pointer;">Save Visit</button>
            </div>
        </div>
        <div id="gvList"></div>
    `;
    renderGVList(fIdx);
    modal.style.display = "flex";
}

function renderGVList(fIdx) {
    const listDiv = document.getElementById("gvList");
    if (!listDiv || !farmers[fIdx]) return;
    const visits = farmers[fIdx].generalVisits || [];
    if (visits.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#888; padding:10px;">విజిట్ రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:10px 0 6px 0;">Visit History:</h4>`;
    visits.forEach((v, vIdx) => {
        html += `
            <div style="background:#fff; border:1px solid #e5e7eb; border-left:4px solid #8b5cf6; padding:8px 10px; margin-bottom:6px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>Date:</strong> ${escapeHtml(v.date)} | <strong>Staff:</strong> ${escapeHtml(v.officer || "N/A")}<br>
                    <span style="color:#4b5563;">Notes: ${escapeHtml(v.notes || "None")}</span>
                </div>
                <button onclick="deleteGV(${fIdx}, ${vIdx})" style="background:#fee2e2; color:#ef4444; border:none; padding:4px 6px; border-radius:4px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveGeneralVisit(fIdx) {
    if (!farmers[fIdx]) return;
    const date = document.getElementById("gvDate").value;
    const officer = document.getElementById("gvOfficer").value.trim();
    const notes = document.getElementById("gvNotes").value.trim();
    if (!date) {
        alert("తేదీ ఎంచుకోండి!");
        return;
    }
    if (!farmers[fIdx].generalVisits) farmers[fIdx].generalVisits = [];
    farmers[fIdx].generalVisits.unshift({ date: normalizeDateStr(date), officer, notes });
    saveData();
    renderGVList(fIdx);
    document.getElementById("gvNotes").value = "";
    alert("విజిట్ వివరాలు సేవ్ అయ్యాయి!");
}

function deleteGV(fIdx, vIdx) {
    if (!farmers[fIdx] || !Array.isArray(farmers[fIdx].generalVisits)) return;
    if (confirm("ఈ విజిట్ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].generalVisits.splice(vIdx, 1);
        saveData();
        renderGVList(fIdx);
    }
}

function closeGVModal() {
    const modal = document.getElementById("generalVisitModal");
    if (modal) modal.style.display = "none";
}

function viewFertilizers(fIdx) {
    const farmer = farmers[fIdx];
    if (!farmer) return;
    if (!farmer.fertilizerHistory) farmer.fertilizerHistory = [];

    let modal = document.getElementById("fertModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "fertModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:white; width:92%; max-width:500px; padding:18px; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.2); position:relative; max-height:85vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:8px;">
                    <h3 id="fertModalTitle" style="margin:0; font-size:16px; color:#333;">Fertilizer History</h3>
                    <button onclick="closeFertModal()" style="background:none; border:none; font-size:20px; cursor:pointer; color:#888;">✕</button>
                </div>
                <div id="fertModalBody" style="overflow-y:auto; margin-top:12px; font-size:13px; flex-grow:1;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById("fertModalTitle").innerText = `${farmer.name} - Fertilizer Distribution`;
    document.getElementById("fertModalBody").innerHTML = `
        <div style="background:#fef3c7; padding:12px; border-radius:8px; margin-bottom:12px;">
            <h4 style="margin:0 0 8px 0; color:#92400e;">+ ఎరువుల వివరాలు జోడించండి</h4>
            <div style="display:flex; flex-direction:column; gap:8px;">
                <input type="date" id="ftDate" value="${getTodayStr()}" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
                <input type="text" id="ftType" placeholder="Fertilizer Type (e.g. Urea, DAP, MOP)" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
                <input type="number" id="ftQty" placeholder="Quantity (Bags / Kg)" step="any" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
                <button onclick="saveFertilizer(${fIdx})" style="background:#f59e0b; color:white; border:none; padding:8px; border-radius:4px; font-weight:bold; cursor:pointer;">Save Fertilizer</button>
            </div>
        </div>
        <div id="fertList"></div>
    `;
    renderFertList(fIdx);
    modal.style.display = "flex";
}

function renderFertList(fIdx) {
    const listDiv = document.getElementById("fertList");
    if (!listDiv || !farmers[fIdx]) return;
    const ferts = farmers[fIdx].fertilizerHistory || [];
    if (ferts.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#888; padding:10px;">ఎరువుల రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:10px 0 6px 0;">Distribution History:</h4>`;
    ferts.forEach((ft, ftIdx) => {
        html += `
            <div style="background:#fff; border:1px solid #e5e7eb; border-left:4px solid #f59e0b; padding:8px 10px; margin-bottom:6px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>Date:</strong> ${escapeHtml(ft.date)}<br>
                    <strong>Type:</strong> <span style="color:#d97706; font-weight:bold;">${escapeHtml(ft.type)}</span> | <strong>Qty:</strong> ${escapeHtml(ft.qty)} Bags/Kg
                </div>
                <button onclick="deleteFertilizer(${fIdx}, ${ftIdx})" style="background:#fee2e2; color:#ef4444; border:none; padding:4px 6px; border-radius:4px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveFertilizer(fIdx) {
    if (!farmers[fIdx]) return;
    const date = document.getElementById("ftDate").value;
    const type = document.getElementById("ftType").value.trim();
    const qty = parseFloat(document.getElementById("ftQty").value) || 0;
    if (!date || !type || qty <= 0) {
        alert("తేదీ, ఎరువు రకం మరియు సరైన పరిమాణం నమోదు చేయండి!");
        return;
    }
    if (!farmers[fIdx].fertilizerHistory) farmers[fIdx].fertilizerHistory = [];
    farmers[fIdx].fertilizerHistory.unshift({ date: normalizeDateStr(date), type, qty });
    saveData();
    renderFertList(fIdx);
    document.getElementById("ftType").value = "";
    document.getElementById("ftQty").value = "";
    alert("ఎరువుల వివరాలు సేవ్ అయ్యాయి!");
}

function deleteFertilizer(fIdx, ftIdx) {
    if (!farmers[fIdx] || !Array.isArray(farmers[fIdx].fertilizerHistory)) return;
    if (confirm("ఈ ఎరువు రికార్డును తొలగించాలా?")) {
        farmers[fIdx].fertilizerHistory.splice(ftIdx, 1);
        saveData();
        renderFertList(fIdx);
    }
}

function closeFertModal() {
    const modal = document.getElementById("fertModal");
    if (modal) modal.style.display = "none";
}

function renderHarvestedTable() {
    const popupContent = document.getElementById("harvestPopupContent");
    const badgeCount = document.getElementById("harvestBadgeCount");
    if (!popupContent || !badgeCount) return;

    const harvestItems = [];
    const today = parseLocalDate(getTodayStr());
    today.setHours(0, 0, 0, 0);

    farmers.forEach((farmer, fIdx) => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach((land, lIdx) => {
                if (land.history && land.history.length > 0) {
                    const latestHarvest = land.history.reduce((best, cur) =>
                        (!best || parseLocalDate(cur.date) > parseLocalDate(best.date)) ? cur : best
                    , null);
                    if (latestHarvest && latestHarvest.date && !latestHarvest.isHarvestDone) {
                        const harvestDate = parseLocalDate(latestHarvest.date);
                        harvestDate.setHours(0, 0, 0, 0);
                        const diffDays = Math.floor((today - harvestDate) / (1000 * 60 * 60 * 24));
                        if (diffDays >= 10) {
                            const originalHIdx = land.history.indexOf(latestHarvest);
                            harvestItems.push({
                                fIdx, lIdx, hIdx: originalHIdx,
                                farmerName: farmer.name,
                                ownerId: farmer.owner || "-",
                                landId: land.landId,
                                oldLandId: getLandOldId(land) || "-",
                                date: latestHarvest.date,
                                tons: latestHarvest.tons || 0,
                                days: diffDays
                            });
                        }
                    }
                }
            });
        }
    });

    badgeCount.innerText = harvestItems.length;
    if (harvestItems.length === 0) {
        popupContent.innerHTML = `<div style="text-align:center; color:#888; padding:20px; font-size:13px;">10 రోజులు దాటిన తోటల అలర్ట్‌లు ఏమీ లేవు. 👍</div>`;
        return;
    }

    harvestItems.sort((a, b) => b.days - a.days);
    popupContent.innerHTML = harvestItems.map((item, index) => {
        const normD = normalizeDateStr(item.date);
        const parts = normD.split("-");
        const displayDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : item.date;
        return `
            <div style="padding: 10px 12px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
                <div>
                    <strong style="color: #333; font-size:13px;">${index + 1}. ${escapeHtml(item.farmerName)}</strong><br>
                    <span style="color: #555;">Owner ID: ${escapeHtml(item.ownerId)} | Land ID: <b>${escapeHtml(item.landId)}</b> | Old: <b>${escapeHtml(item.oldLandId)}</b></span><br>
                    <span style="color: #d32f2f; font-weight:bold;">చివరి హార్వెస్ట్: ${escapeHtml(displayDate)} (${item.days} రోజులు పూర్తి అయ్యాయి )</span>
                </div>
                <button onclick="markHarvestDone(${item.fIdx}, ${item.lIdx}, ${item.hIdx})" style="background:#28a745; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer; font-size:11px; font-weight:bold;">Done</button>
            </div>
        `;
    }).join("");
}

function toggleHarvestPopup() {
    const modal = document.getElementById("harvestPopupModal");
    if (modal) {
        const isVisible = modal.style.display === "block" || modal.style.display === "flex";
        modal.style.display = isVisible ? "none" : "flex";
        if (!isVisible) renderHarvestedTable();
    }
}

function markHarvestDone(fIdx, lIdx, hIdx) {
    if (farmers[fIdx] && farmers[fIdx].lands && farmers[fIdx].lands[lIdx] && farmers[fIdx].lands[lIdx].history && farmers[fIdx].lands[lIdx].history[hIdx]) {
        farmers[fIdx].lands[lIdx].history[hIdx].isHarvestDone = true;
        saveData();
        renderHarvestedTable();
    }
}

function toggleTodayHarvestPopup() {
    const modal = document.getElementById("todayHarvestPopupModal");
    if (modal) {
        const isVisible = modal.style.display === "block" || modal.style.display === "flex";
        modal.style.display = isVisible ? "none" : "flex";
        if (!isVisible) renderTodayHarvestTable();
    }
}

function renderTodayHarvestTable() {
    const popupContent = document.getElementById("todayHarvestPopupContent");
    const badgeCount = document.getElementById("todayHarvestBadgeCount");
    if (!popupContent || !badgeCount) return;

    const harvestItems = [];
    const todayStr = getTodayStr();

    farmers.forEach(farmer => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach(land => {
                if (land.history && Array.isArray(land.history)) {
                    land.history.forEach(h => {
                        if (normalizeDateStr(h.date) === todayStr) {
                            harvestItems.push({
                                farmerName: farmer.name,
                                ownerId: farmer.owner || "-",
                                landId: land.landId,
                                oldLandId: getLandOldId(land) || "-",
                                date: h.date,
                                tons: h.tons || 0,
                                acres: h.acres || 0,
                                weightBridge: h.weightBridge || "-"
                            });
                        }
                    });
                }
            });
        }
    });

    if (badgeCount) badgeCount.innerText = harvestItems.length;
    if (harvestItems.length === 0) {
        popupContent.innerHTML = `<div style="text-align:center; color:#888; padding:15px; font-size:13px;">ఈరోజు హార్వెస్ట్ రికార్డులు ఏమీ లేవు.</div>`;
        return;
    }

    popupContent.innerHTML = harvestItems.map((item, idx) => `
        <div style="padding: 8px 10px; border-bottom: 1px solid #f1f1f1; display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
            <div>
                <strong style="color: #333; font-size:13px;">${idx + 1}. ${escapeHtml(item.farmerName)}</strong><br>
                <span style="color: #666;">Owner ID: ${escapeHtml(item.ownerId)} | Land: ${escapeHtml(item.landId)} | Old: ${escapeHtml(item.oldLandId)} | CC: ${escapeHtml(item.weightBridge)}</span><br>
                <span style="color: #28a745; font-weight:bold;">Acres: ${escapeHtml(item.acres)} | Tons: ${escapeHtml(item.tons)} T</span>
            </div>
            <span style="background:#e8f5e9; color:#2e7d32; padding:3px 6px; border-radius:4px; font-size:11px; font-weight:bold;">ఈరోజే</span>
        </div>
    `).join("");
}

function downloadCSVFile(csvContent, fileName) {
    const fullContent = "\uFEFF" + csvContent;
    const blob = new Blob([fullContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        if (document.body.contains(link)) document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 1500);
}

function downloadHarvestCSV() {
    const startDate = document.getElementById("startDate") ? document.getElementById("startDate").value : "";
    const endDate = document.getElementById("endDate") ? document.getElementById("endDate").value : "";
    const selectedAreaManager = getSelectedAreaManager();
    const headers = ["S.No", "Cluster No.", "Area Manager", "Land ID", "Old Land ID", "Survey No.", "Owner ID", "Owner Name", "No. of Acres Harvesting", "Estimated Tons", "Supplier ID", "Expected CC"];
    const csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];
    let recordCount = 0, serialNo = 1;

    farmers.forEach(farmer => {
        const sup1600 = extract1600SupplierId(farmer);
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach(land => {
                if (land.history && Array.isArray(land.history)) {
                    land.history.forEach(h => {
                        const hDate = normalizeDateStr(h.date);
                        let matches = true;
                        if (startDate && hDate < startDate) matches = false;
                        if (endDate && hDate > endDate) matches = false;
                        if (matches) {
                            const row = [
                                serialNo++,
                                farmer.cluster || land.cluster || "",
                                (h.areaManager && String(h.areaManager).trim()) ? String(h.areaManager).trim() : selectedAreaManager,
                                land.landId || "",
                                getLandOldId(land) || "",
                                getLandSurveyNumber(land, farmer) || "",
                                farmer.owner || "",
                                farmer.name || "",
                                h.acres || land.area || "",
                                h.tons || "",
                                sup1600,
                                h.weightBridge || ""
                            ];
                            csvRows.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
                            recordCount++;
                        }
                    });
                }
            });
        }
    });

    if (recordCount === 0) {
        alert("ఎంచుకున్న తేదీలలో హార్వెస్ట్ రికార్డులు లేవు!");
        return;
    }

    const fileName = (startDate && endDate)
        ? `Harvest_Report_${startDate}_to_${endDate}.csv`
        : `Harvest_Report_${getTodayStr()}.csv`;
    downloadCSVFile(csvRows.join("\r\n"), fileName);
}

function exportDataToExcel() {
    if (!farmers || farmers.length === 0) {
        alert("ఎక్స్‌పోర్ట్ చేయడానికి డేటా లేదు!");
        return;
    }
    if (typeof XLSX === "undefined") {
        alert("XLSX library లేదు!");
        return;
    }

    const exportRows = [];
    farmers.forEach(farmer => {
        const sup1600 = extract1600SupplierId(farmer);
        const vNotes = (farmer.generalVisits || []).map(v => `[${v.date}] ${v.officer}: ${v.notes}`).join(" | ");
        const fNotes = (farmer.fertilizerHistory || []).map(f => `[${f.date}] ${f.type}: ${f.qty}`).join(" | ");
        const faNotes = (farmer.fieldActivities || []).map(a => {
            const faTag = a.faName ? ` (FA:${a.faName})` : "";
            const oldTag = a.oldLandId ? ` OldLandID:${a.oldLandId}` : "";
            return `[${a.date}] ${a.activity}${faTag}${oldTag}${a.notes ? ` Remarks:${a.notes}` : ""}`;
        }).join(" | ");

        if (farmer.lands && farmer.lands.length > 0) {
            farmer.lands.forEach(land => {
                const oldLandVal = getLandOldId(land);
                const surveyVal = getLandSurveyNumber(land, farmer);
                if (land.history && land.history.length > 0) {
                    land.history.forEach(h => {
                        exportRows.push({
                            "Cluster No.": farmer.cluster || "",
                            "Area Manager": h.areaManager || getSelectedAreaManager(),
                            "FA Name": currentFAName || "",
                            "Owner ID": farmer.owner || "",
                            "Farm Owner Name": farmer.name || "",
                            "Supplier ID": sup1600,
                            "Supplier Name": farmer.supplier || "",
                            "Phone Number": farmer.phone || "",
                            "Plantation Year": land.plantYear || "",
                            "Land ID": land.landId || "",
                            "Old Land ID": oldLandVal,
                            "Survey No.": surveyVal,
                            "Area Proposed": land.area || "",
                            "Harvest Date": h.date || "",
                            "No. of Acres Harvesting": h.acres || "",
                            "Estimated Tons": h.tons || "",
                            "Expected CC": h.weightBridge || "",
                            "Field Activities": faNotes,
                            "General Visits": vNotes,
                            "Fertilizer History": fNotes
                        });
                    });
                } else {
                    exportRows.push({
                        "Cluster No.": farmer.cluster || "",
                        "Area Manager": getSelectedAreaManager(),
                        "FA Name": currentFAName || "",
                        "Owner ID": farmer.owner || "",
                        "Farm Owner Name": farmer.name || "",
                        "Supplier ID": sup1600,
                        "Supplier Name": farmer.supplier || "",
                        "Phone Number": farmer.phone || "",
                        "Plantation Year": land.plantYear || "",
                        "Land ID": land.landId || "",
                        "Old Land ID": oldLandVal,
                        "Survey No.": surveyVal,
                        "Area Proposed": land.area || "",
                        "Harvest Date": "",
                        "No. of Acres Harvesting": "",
                        "Estimated Tons": "",
                        "Expected CC": "",
                        "Field Activities": faNotes,
                        "General Visits": vNotes,
                        "Fertilizer History": fNotes
                    });
                }
            });
        } else {
            exportRows.push({
                "Cluster No.": farmer.cluster || "",
                "Area Manager": getSelectedAreaManager(),
                "FA Name": currentFAName || "",
                "Owner ID": farmer.owner || "",
                "Farm Owner Name": farmer.name || "",
                "Supplier ID": sup1600,
                "Supplier Name": farmer.supplier || "",
                "Phone Number": farmer.phone || "",
                "Plantation Year": "",
                "Land ID": "",
                "Old Land ID": "",
                "Survey No.": getLandSurveyNumber(null, farmer),
                "Area Proposed": "",
                "Harvest Date": "",
                "No. of Acres Harvesting": "",
                "Estimated Tons": "",
                "Expected CC": "",
                "Field Activities": faNotes,
                "General Visits": vNotes,
                "Fertilizer History": fNotes
            });
        }
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Backup_Data");
    XLSX.writeFile(wb, `oil_palm_backup_${getTodayStr()}.xlsx`);
}

function exportData() {
    exportDataToExcel();
}

function openFormModal(formType, paramIndex = null) {
    let modal = document.getElementById("formModal");
    let body = document.getElementById("formModalBody");
    let title = document.getElementById("formModalTitle");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "formModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:white; width:90%; max-width:400px; padding:20px; border-radius:10px; box-shadow:0 4px 10px rgba(0,0,0,0.2);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; border-bottom:1px solid #eee; padding-bottom:8px;">
                    <h3 id="formModalTitle" style="margin:0; font-size:16px; color:#1e293b;">Modal</h3>
                    <span style="font-size:20px; font-weight:bold; color:#888; cursor:pointer;" onclick="closeFormModal()">&times;</span>
                </div>
                <div id="formModalBody"></div>
            </div>
        `;
        document.body.appendChild(modal);
        body = document.getElementById("formModalBody");
        title = document.getElementById("formModalTitle");
    }

    if (formType === "addFarmer") {
        title.innerText = "➕ కొత్త రైతు / తోట జోడించండి (Owner ID Group)";
        body.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <div style="font-weight:800; color:#0f766e; padding:2px 0;">కొత్త రైతు వివరాలు</div>
                <input type="text" id="mFarmerName" placeholder="Owner Name / రైతు పేరు *" required style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="text" id="mOwnerId" placeholder="Owner ID *" required style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="text" id="mLandId" placeholder="Land ID *" required style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="text" id="mSapId" placeholder="Supplier ID *" required style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="tel" id="mPhone" placeholder="Phone Number *" required inputmode="numeric" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="number" id="mLandArea" placeholder="Land Area / Acres *" required min="0.01" step="any" style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="text" id="mCluster" placeholder="Cluster No." style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mPlantYear" placeholder="Plantation Year (e.g. 2020)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mOldLandId" placeholder="Old Land ID (Optional)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSurveyNo" placeholder="Survey Number (Optional)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <button onclick="saveModalFarmer()" style="background:#10b981; color:white; border:none; padding:10px; border-radius:5px; font-weight:bold; cursor:pointer; font-size:14px; margin-top:5px;">Save Farmer / Land</button>
            </div>
        `;
    } else if (formType === "editFarmer") {
        const farmer = farmers[paramIndex];
        if (!farmer) return;
        const sup1600 = extract1600SupplierId(farmer);
        title.innerText = "✏️ రైతు వివరాలు మార్చండి";
        body.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <input type="text" id="mOwnerId" value="${escapeHtml(farmer.owner || "")}" placeholder="Owner ID / Code" style="padding:10px; border:1px solid #0f766e; border-radius:5px; font-size:14px;">
                <input type="text" id="mFarmerName" value="${escapeHtml(farmer.name || "")}" placeholder="రైతు పేరు" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSapId" value="${escapeHtml(sup1600)}" placeholder="Supplier ID (1600...)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSupplierName" value="${escapeHtml(farmer.supplier || "")}" placeholder="Supplier Name" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mCluster" value="${escapeHtml(farmer.cluster || "")}" placeholder="Cluster No." style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mPhone" value="${escapeHtml(farmer.phone || "")}" placeholder="Phone Number" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <button onclick="saveEditedFarmer(${paramIndex})" style="background:#3b82f6; color:white; border:none; padding:10px; border-radius:5px; font-weight:bold; cursor:pointer; font-size:14px; margin-top:5px;">Update Details</button>
            </div>
        `;
    }
    modal.style.display = "flex";
}

function closeFormModal() {
    const modal = document.getElementById("formModal");
    if (modal) modal.style.display = "none";
}

function saveModalFarmer() {
    const name = document.getElementById("mFarmerName").value.trim();
    const owner = document.getElementById("mOwnerId").value.trim();
    const sup1600 = clean1600Token(document.getElementById("mSapId").value.trim());
    const cluster = document.getElementById("mCluster").value.trim();
    const phone = document.getElementById("mPhone").value.trim();
    const plantYear = document.getElementById("mPlantYear") ? document.getElementById("mPlantYear").value.trim() : "";
    const landId = document.getElementById("mLandId") ? document.getElementById("mLandId").value.trim() : "";
    const oldLandId = document.getElementById("mOldLandId") ? document.getElementById("mOldLandId").value.trim() : "";
    const surveyNumber = document.getElementById("mSurveyNo") ? document.getElementById("mSurveyNo").value.trim() : "";
    const area = document.getElementById("mLandArea") ? parseFloat(document.getElementById("mLandArea").value) || 0 : 0;

    if (!name || !owner || !landId || !sup1600 || !phone || !(area > 0)) {
        alert("Owner Name, Owner ID, Land ID, Supplier ID, Phone Number, Acres వివరాలన్నీ నమోదు చేయండి!");
        return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
        alert("సరైన 10 అంకెల Phone Number నమోదు చేయండి!");
        return;
    }

    const candidateObj = {
        name: name,
        owner: owner,
        farmerType: "new",
        sap: sup1600,
        supplierId: sup1600,
        phone: phone,
        cluster: cluster,
        surveyNumber: surveyNumber,
        lands: landId ? [{
            landId: landId,
            oldLandId: oldLandId,
            surveyNumber: surveyNumber,
            cluster: cluster,
            area: area,
            plantYear: plantYear || "N/A",
            history: []
        }] : [],
        generalVisits: [],
        fertilizerHistory: [],
        fieldActivities: []
    };

    const ownerKey = normalizeOwnerIdKey(owner);
    let existingFarmer = ownerKey
        ? farmers.find(f => normalizeOwnerIdKey(f.owner) === ownerKey)
        : null;

    if (!existingFarmer && !ownerKey && name) {
        existingFarmer = farmers.find(f => !normalizeOwnerIdKey(f.owner) && String(f.name || "").trim().toLowerCase() === name.toLowerCase());
    }

    if (!existingFarmer) {
        existingFarmer = candidateObj;
        farmers.push(existingFarmer);
    } else {
        if (name && (!existingFarmer.name || existingFarmer.name === "Unknown Farmer")) existingFarmer.name = name;
        if (phone && !existingFarmer.phone) existingFarmer.phone = phone;
        if (cluster && !existingFarmer.cluster) existingFarmer.cluster = cluster;
        if (surveyNumber && !existingFarmer.surveyNumber) existingFarmer.surveyNumber = surveyNumber;
        if (sup1600 && !existingFarmer.sap) existingFarmer.sap = sup1600;
        if (sup1600 && !existingFarmer.supplierId) existingFarmer.supplierId = sup1600;
        if (landId) {
            existingFarmer.lands = deduplicateLandsArray([
                ...(existingFarmer.lands || []),
                ...candidateObj.lands
            ]);
        }
    }

    saveData();
    closeFormModal();
    alert("Owner ID గ్రూప్‌లో రైతు / తోట వివరాలు సేవ్ అయ్యాయి!");
}

function saveEditedFarmer(fIdx) {
    if (!farmers[fIdx]) return;
    const sup1600 = clean1600Token(document.getElementById("mSapId").value.trim());
    farmers[fIdx].owner = document.getElementById("mOwnerId").value.trim();
    farmers[fIdx].name = document.getElementById("mFarmerName").value.trim() || farmers[fIdx].name;
    farmers[fIdx].sap = sup1600;
    farmers[fIdx].supplierId = sup1600;
    farmers[fIdx].supplier = document.getElementById("mSupplierName").value.trim();
    farmers[fIdx].cluster = document.getElementById("mCluster").value.trim();
    farmers[fIdx].phone = document.getElementById("mPhone").value.trim();
    saveData();
    closeFormModal();
}

function deleteFarmer(fIdx) {
    const target = farmers[fIdx];
    if (!target) return;
    if (confirm(`'${target.name || "Unknown Farmer"}' (Owner ID: ${target.owner || "N/A"}) రైతు వివరాలను తొలగించాలా?`)) {
        farmers.splice(fIdx, 1);
        saveData();
    }
}

function deleteLand(fIdx, lIdx) {
    if (!farmers[fIdx] || !farmers[fIdx].lands || !farmers[fIdx].lands[lIdx]) return;
    if (confirm("ఈ భూమి మరియు దాని హిస్టరీని తొలగించాలా?")) {
        farmers[fIdx].lands.splice(lIdx, 1);
        saveData();
    }
}

function viewFarmerFullHistory(farmerIndex) {
    const farmer = farmers[farmerIndex];
    if (!farmer) return;

    let modal = document.getElementById("historyPopupModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "historyPopupModal";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:2000; justify-content:center; align-items:center;";
        modal.innerHTML = `
            <div style="background:white; width:92%; max-width:500px; padding:18px; border-radius:8px; box-shadow:0 4px 12px rgba(0,0,0,0.2); position:relative; max-height:85vh; display:flex; flex-direction:column;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:8px;">
                    <h3 id="historyModalTitle" style="margin:0; font-size:16px; color:#333;">History</h3>
                    <button onclick="closeHistoryPopup()" style="background:none; border:none; font-size:20px; cursor:pointer; color:#888;">✕</button>
                </div>
                <div id="historyModalBody" style="overflow-y:auto; margin-top:12px; font-size:13px; flex-grow:1;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById("historyModalTitle").innerText = `${farmer.name} (Owner: ${farmer.owner || "N/A"}) - Harvest History`;
    const bodyDiv = document.getElementById("historyModalBody");
    bodyDiv.innerHTML = "";

    let hasHistory = false;
    if (farmer.lands && farmer.lands.length > 0) {
        let htmlContent = "";
        farmer.lands.forEach((land, lIdx) => {
            if (land.history && land.history.length > 0) {
                hasHistory = true;
                const plantYearTag = land.plantYear ? `🌱 [${escapeHtml(land.plantYear)}] ` : "";
                const oldLandTag = getLandOldId(land) ? ` | Old Land ID: ${escapeHtml(getLandOldId(land))}` : "";
                const surveyTag = getLandSurveyNumber(land, farmer) ? ` | Survey No: ${escapeHtml(getLandSurveyNumber(land, farmer))}` : "";
                htmlContent += `
                    <div style="font-weight:bold; color:#007bff; margin-top:10px; background:#eef7ff; padding:4px 8px; border-radius:4px;">${plantYearTag}Land ID: ${escapeHtml(land.landId)}${oldLandTag}${surveyTag} (${escapeHtml(land.area)} Acres)</div>
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:10px; margin-top:5px;">
                        <thead><tr style="background:#f1f1f1;"><th style="border:1px solid #ddd; padding:4px;">Date</th><th style="border:1px solid #ddd; padding:4px;">Acres</th><th style="border:1px solid #ddd; padding:4px;">Tons</th><th style="border:1px solid #ddd; padding:4px;">CC</th><th style="border:1px solid #ddd; padding:4px;">Actions</th></tr></thead>
                        <tbody>`;
                land.history.forEach((h, hIdx) => {
                    htmlContent += `
                        <tr>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${escapeHtml(h.date || "-")}</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${escapeHtml(h.acres || "-")}</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center; font-weight:bold; color:#28a745;">${escapeHtml(h.tons || "0")} T</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${escapeHtml(h.weightBridge || "-")}</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">
                                <button onclick="editHarvest(${farmerIndex}, ${lIdx}, ${hIdx})" style="background:#e3f2fd; color:#0d6efd; border:none; padding:2px 5px; border-radius:3px; cursor:pointer;">✏️</button>
                                <button onclick="deleteHarvest(${farmerIndex}, ${lIdx}, ${hIdx})" style="background:#ffebee; color:#d32f2f; border:none; padding:2px 5px; border-radius:3px; cursor:pointer;">🗑️</button>
                            </td>
                        </tr>`;
                });
                htmlContent += `</tbody></table>`;
            }
        });
        bodyDiv.innerHTML = htmlContent;
    }

    if (!hasHistory) {
        bodyDiv.innerHTML = `<div style="text-align:center; color:#888; padding:20px;">హార్వెస్ట్ రికార్డులు ఏమీ లేవు.</div>`;
    }
    modal.style.display = "flex";
}

function editHarvest(fIdx, lIdx, hIdx) {
    const record = farmers[fIdx] && farmers[fIdx].lands && farmers[fIdx].lands[lIdx] && farmers[fIdx].lands[lIdx].history && farmers[fIdx].lands[lIdx].history[hIdx];
    if (!record) return;
    const newTons = prompt("Tons నమోదు చేయండి:", record.tons);
    if (newTons === null) return;
    const newAcres = prompt("Acres నమోదు చేయండి:", record.acres);
    if (newAcres === null) return;
    const newDate = prompt("Date (YYYY-MM-DD):", record.date);
    if (newDate === null) return;

    record.tons = parseFloat(newTons) || 0;
    record.acres = parseFloat(newAcres) || 0;
    record.date = normalizeDateStr(newDate);
    saveData();
    viewFarmerFullHistory(fIdx);
}

function deleteHarvest(fIdx, lIdx, hIdx) {
    if (!farmers[fIdx] || !farmers[fIdx].lands || !farmers[fIdx].lands[lIdx] || !Array.isArray(farmers[fIdx].lands[lIdx].history)) return;
    if (confirm("ఈ హార్వెస్ట్ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].lands[lIdx].history.splice(hIdx, 1);
        saveData();
        viewFarmerFullHistory(fIdx);
    }
}

function closeHistoryPopup() {
    const modal = document.getElementById("historyPopupModal");
    if (modal) modal.style.display = "none";
}

function selectFarmerForHarvest(fIdx, lIdx) {
    const harvestFarmer = document.getElementById("harvestFarmer");
    if (harvestFarmer) {
        harvestFarmer.value = fIdx;
        harvestFarmer.dispatchEvent(new Event("change"));
        setTimeout(() => {
            const checkbox = document.querySelector(`input[name='landCheckbox'][value='${lIdx}']`);
            if (checkbox) {
                checkbox.checked = true;
                checkbox.dispatchEvent(new Event("change"));
            }
        }, 80);
        harvestFarmer.scrollIntoView({ behavior: "smooth" });
    }
}

function getFieldValue(rowObj, possibleNames) {
    const keys = Object.keys(rowObj || {});
    for (const p of possibleNames) {
        const cleanP = p.toLowerCase().replace(/[^a-z0-9]/g, "");
        const matchedKey = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, "") === cleanP);
        if (matchedKey && rowObj[matchedKey] !== null && rowObj[matchedKey] !== undefined && String(rowObj[matchedKey]).trim() !== "") {
            return String(rowObj[matchedKey]).trim();
        }
    }
    return "";
}

function processImportFile(file) {
    if (!file) {
        alert("ఫైల్ ఎంచుకోండి!");
        return;
    }
    if (typeof XLSX === "undefined") {
        alert("XLSX library లేదు!");
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: "array" });
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
            if (jsonData.length === 0) {
                alert("ఫైల్‌లో డేటా లేదు!");
                return;
            }

            let addedFarmers = 0, updatedFarmers = 0, importedHarvests = 0;

            jsonData.forEach(row => {
                const clusterNo = getFieldValue(row, ["Cluster Name", "Cluster No.", "Cluster No", "Cluster", "CLUSTER"]);
                const rowFaName = getFieldValue(row, ["FA Name", "Field Assistant", "FA"]);
                if (rowFaName && !currentFAName) {
                    currentFAName = rowFaName;
                    localStorage.setItem("nbl_current_fa_name", currentFAName);
                }
                const fLastName = getFieldValue(row, ["Owner Last Name", "Surname", "Last Name"]);
                const fFirstName = getFieldValue(row, ["Farm Owner Name", "First Name", "Farmer Name", "Name", "Owner Name"]);
                const farmerName = (fLastName && fFirstName) ? `${fLastName} ${fFirstName}` : (fFirstName || fLastName || "");
                const sLastName = getFieldValue(row, ["Supplier Last Name"]);
                const sFirstName = getFieldValue(row, ["Supplier Name"]);
                const supplierName = (sLastName && sFirstName) ? `${sLastName} ${sFirstName}` : (sFirstName || sLastName || farmerName);
                const ownerId = getFieldValue(row, ["Farmowner ID", "Owner ID", "Owner Code", "FarmownerID", "OwnerID", "OwnerCode"]);
                const rawSup = getFieldValue(row, ["Supplier ID", "SupplierID", "SAP ID", "SAP", "SAPID"]);
                const sup1600 = clean1600Token(rawSup);
                const landId = getFieldValue(row, ["Farmer/Land ID", "Land ID", "LandID", "Plot ID", "PlotID"]);
                const oldLandId = getFieldValue(row, ["Old Land ID", "OldLandID", "Old_Land_ID", "Old ID"]);
                const surveyNumber = getFieldValue(row, ["Survey Number", "Survey No.", "Survey No", "SurveyNo", "Survey_No", "Survey_Number", "Sy No", "Sy.No", "Sy No/Sub Division No", "Survey No/Sub Division No", "Land Survey No", "Land Survey Number", "Plot Survey No", "Surv No"]);
                const revenueVillage = getFieldValue(row, ["Revenue Village", "Revenue Village Name", "Revenue_Village", "RevenueVillage", "Rev Village", "Rev. Village", "Rev Village Name", "Village Name", "Village", "Grama", "Gramam"]);
                const area = parseFloat(getFieldValue(row, ["Area Proposed", "Acres", "Area", "No. of Acres Harvesting"])) || 0;
                const phoneNum = getFieldValue(row, ["Phone Number", "Phone", "Mobile", "Cell"]);
                const plantYear = getFieldValue(row, ["Year of plantation", "Plantation Year", "Planting Year", "Plant Year", "Year"]);
                const rawHDate = getFieldValue(row, ["Harvest Date", "Date"]);
                const hDate = rawHDate ? normalizeDateStr(rawHDate) : "";
                const hTons = parseFloat(getFieldValue(row, ["Estimated Tons", "Tons"])) || 0;
                const hAcres = parseFloat(getFieldValue(row, ["No. of Acres Harvesting", "Harvest Acres"])) || area;
                const hWeightBridge = getFieldValue(row, ["Expected CC", "CC", "WeightBridge"]);
                const rowAreaManager = getFieldValue(row, ["Area Manager", "AreaManager", "AM"]);

                if (!farmerName && !ownerId && !landId) return;

                const ownerKey = normalizeOwnerIdKey(ownerId);
                let targetFarmer = null;

                if (ownerKey) {
                    targetFarmer = farmers.find(f => normalizeOwnerIdKey(f.owner) === ownerKey);
                } else if (farmerName) {
                    targetFarmer = farmers.find(f => !normalizeOwnerIdKey(f.owner) && String(f.name || "").trim().toLowerCase() === farmerName.toLowerCase());
                }

                if (targetFarmer) {
                    if (clusterNo && !targetFarmer.cluster) targetFarmer.cluster = clusterNo;
                    if (phoneNum && !targetFarmer.phone) targetFarmer.phone = phoneNum;
                    if (surveyNumber && _isEmptyOrNa(targetFarmer.surveyNumber)) targetFarmer.surveyNumber = surveyNumber;
                    if (revenueVillage && _isEmptyOrNa(targetFarmer.revenueVillage)) targetFarmer.revenueVillage = revenueVillage;
                    if (sup1600 && !targetFarmer.supplierId) targetFarmer.supplierId = sup1600;
                    if (sup1600 && !targetFarmer.sap) targetFarmer.sap = sup1600;
                    if (supplierName && !targetFarmer.supplier) targetFarmer.supplier = supplierName;
                    if (ownerId && !targetFarmer.owner) targetFarmer.owner = ownerId;
                    updatedFarmers++;
                } else {
                    targetFarmer = {
                        name: farmerName || "Unknown Farmer",
                        owner: ownerId,
                        sap: sup1600,
                        supplierId: sup1600,
                        supplier: supplierName,
                        phone: phoneNum,
                        cluster: clusterNo,
                        surveyNumber: surveyNumber,
                        revenueVillage: revenueVillage,
                        lands: [],
                        generalVisits: [],
                        fertilizerHistory: [],
                        fieldActivities: []
                    };
                    farmers.push(targetFarmer);
                    addedFarmers++;
                }

                if (landId) {
                    if (!targetFarmer.lands) targetFarmer.lands = [];
                    let existingLand = targetFarmer.lands.find(
                        l => normalizeLandIdKey(l.landId) === normalizeLandIdKey(landId)
                    );
                    if (!existingLand) {
                        existingLand = {
                            landId: landId,
                            oldLandId: oldLandId,
                            surveyNumber: surveyNumber,
                            revenueVillage: revenueVillage,
                            cluster: clusterNo,
                            area: area,
                            plantYear: plantYear || "N/A",
                            history: []
                        };
                        targetFarmer.lands.push(existingLand);
                    } else {
                        if (oldLandId && !existingLand.oldLandId) existingLand.oldLandId = oldLandId;
                        if (surveyNumber && _isEmptyOrNa(existingLand.surveyNumber)) existingLand.surveyNumber = surveyNumber;
                        if (revenueVillage && _isEmptyOrNa(existingLand.revenueVillage)) existingLand.revenueVillage = revenueVillage;
                        if (area > 0) existingLand.area = area;
                        if (plantYear) existingLand.plantYear = plantYear;
                    }
                    if (hDate || hTons > 0) {
                        if (!existingLand.history) existingLand.history = [];
                        const dateToUse = hDate || getTodayStr();
                        const isDup = existingLand.history.some(h => normalizeDateStr(h.date) === dateToUse && parseFloat(h.tons) === hTons);
                        if (!isDup) {
                            existingLand.history.push({
                                date: dateToUse,
                                acres: hAcres,
                                tons: hTons,
                                weightBridge: hWeightBridge,
                                areaManager: rowAreaManager || getSelectedAreaManager(),
                                isHarvestDone: false
                            });
                            importedHarvests++;
                        }
                    }
                }
            });

            saveData();
            alert(`డేటా విజయవంతంగా ఇంపోర్ట్ అయ్యింది!\n- కొత్త Owner ID గ్రూపులు: ${addedFarmers}\n- అప్‌డేట్ అయినవి: ${updatedFarmers}\n- హార్వెస్ట్ రికార్డులు: ${importedHarvests}`);
        } catch (error) {
            console.error(error);
            alert("ఫైల్ ప్రాసెస్ చేయడంలో లోపం వచ్చింది.");
        }
    };
    reader.readAsArrayBuffer(file);
}

function initApp() {
    if (window.__NBL_APP_INITIALIZED__) return;
    window.__NBL_APP_INITIALIZED__ = true;

    cleanupDuplicates();
    buildSearchIndex();
    updateDashboard();
    populateFarmerDropdowns();
    renderHarvestedTable();
    renderTodayHarvestTable();
    renderFarmerCards(null, true);

    const importBtn = document.getElementById("importBtn");
    const excelFileInput = document.getElementById("excelFileInput");
    if (importBtn && excelFileInput && !importBtn.dataset.bound) {
        importBtn.dataset.bound = "1";
        importBtn.addEventListener("click", () => {
            if (excelFileInput.files.length > 0) processImportFile(excelFileInput.files[0]);
            else alert("Excel లేదా CSV ఫైల్ ఎంచుకోండి!");
        });
    }

    const downloadActBtn = document.getElementById("downloadActivityCSV");
    if (downloadActBtn && !downloadActBtn.dataset.bound) {
        downloadActBtn.dataset.bound = "1";
        downloadActBtn.addEventListener("click", () => downloadActivityCSV());
    }

    const harvestFarmer = document.getElementById("harvestFarmer");
    if (harvestFarmer && !harvestFarmer.dataset.bound) {
        harvestFarmer.dataset.bound = "1";
        harvestFarmer.addEventListener("change", e => {
            const fIdx = e.target.value;
            const container = document.getElementById("harvestLandContainer");
            if (!container) return;
            container.innerHTML = "";

            if (fIdx !== "" && farmers[fIdx] && farmers[fIdx].lands && farmers[fIdx].lands.length > 0) {
                const selectAllDiv = document.createElement("div");
                selectAllDiv.style.cssText = "padding: 6px 0; border-bottom: 2px solid #007bff; font-weight: bold; font-size: 13px; color: #007bff; margin-bottom: 8px;";
                selectAllDiv.innerHTML = `<label style="cursor:pointer;"><input type="checkbox" id="selectAllLands" style="margin-right: 8px;"> Select All Lands (Owner ID: ${escapeHtml(farmers[fIdx].owner || "N/A")})</label>`;
                container.appendChild(selectAllDiv);

                farmers[fIdx].lands.forEach((land, lIdx) => {
                    const div = document.createElement("div");
                    div.style.cssText = "padding: 8px 10px; font-size: 13px; background: #f8f9fa; border: 1px solid #ddd; border-radius: 6px; margin-bottom: 8px;";
                    const plantYearTag = land.plantYear ? `🌱 [${escapeHtml(land.plantYear)}] ` : "";
                    const oldLandTag = getLandOldId(land) ? ` | Old: <span style="color:#0f766e;">${escapeHtml(getLandOldId(land))}</span>` : "";
                    const surveyTag = getLandSurveyNumber(land, farmers[fIdx]) ? ` | Survey: <span style="color:#1d4ed8;">${escapeHtml(getLandSurveyNumber(land, farmers[fIdx]))}</span>` : "";
                    div.innerHTML = `
                        <label style="cursor:pointer; font-weight:bold; display:block; margin-bottom: 4px;">
                            <input type="checkbox" name="landCheckbox" value="${lIdx}" class="land-select-cb" style="margin-right: 8px;">
                            ${plantYearTag}Land ID: <span style="color:#007bff;">${escapeHtml(land.landId)}</span>${oldLandTag}${surveyTag} (${escapeHtml(land.area)} Acres)
                        </label>
                        <div id="landInputs_${lIdx}" style="display:none; margin-top: 6px; padding-top: 6px; border-top: 1px dashed #ccc;">
                            <div style="display:flex; gap:10px;">
                                <div style="flex:1;">
                                    <label style="font-size:11px; color:#555;">Acres:</label>
                                    <input type="number" id="acres_${lIdx}" value="${escapeHtml(land.area || "")}" step="any" style="width:100%; padding:5px; font-size:12px; border:1px solid #ccc; border-radius:4px;">
                                </div>
                                <div style="flex:1;">
                                    <label style="font-size:11px; color:#555;">Tons:</label>
                                    <input type="number" id="tons_${lIdx}" placeholder="Tons" step="any" style="width:100%; padding:5px; font-size:12px; border:1px solid #ccc; border-radius:4px;">
                                </div>
                            </div>
                        </div>`;
                    container.appendChild(div);
                });

                document.querySelectorAll(".land-select-cb").forEach(cb => {
                    cb.addEventListener("change", function() {
                        const inputDiv = document.getElementById(`landInputs_${this.value}`);
                        if (inputDiv) inputDiv.style.display = this.checked ? "block" : "none";
                    });
                });

                const selectAllCb = document.getElementById("selectAllLands");
                if (selectAllCb) {
                    selectAllCb.addEventListener("change", function() {
                        document.querySelectorAll(".land-select-cb").forEach(cb => {
                            cb.checked = this.checked;
                            const inputDiv = document.getElementById(`landInputs_${cb.value}`);
                            if (inputDiv) inputDiv.style.display = this.checked ? "block" : "none";
                        });
                    });
                }
            } else {
                container.innerHTML = `<span style="color: #888; font-size: 13px;">తోటల వివరాలు లేవు.</span>`;
            }
        });
    }

    const saveHarvestBtn = document.getElementById("saveHarvest");
    if (saveHarvestBtn && !saveHarvestBtn.dataset.bound) {
        saveHarvestBtn.dataset.bound = "1";
        saveHarvestBtn.addEventListener("click", () => {
            const fIdx = document.getElementById("harvestFarmer") ? document.getElementById("harvestFarmer").value : "";
            const selectedCheckboxes = document.querySelectorAll("input[name='landCheckbox']:checked");
            const harvestDateEl = document.getElementById("harvestDate");
            const hDate = harvestDateEl && harvestDateEl.value ? normalizeDateStr(harvestDateEl.value) : getTodayStr();
            const ccSelect = document.getElementById("harvestCC");
            const weightBridge = ccSelect ? ccSelect.value : "";
            const areaManager = getSelectedAreaManager();

            if (fIdx === "" || selectedCheckboxes.length === 0) {
                alert("రైతు మరియు ల్యాండ్ ఎంచుకోండి!");
                return;
            }
            if (!farmers[fIdx] || !Array.isArray(farmers[fIdx].lands)) return;

            let savedCount = 0;
            selectedCheckboxes.forEach(cb => {
                const lIdx = Number(cb.value);
                const targetLand = farmers[fIdx].lands[lIdx];
                if (!targetLand) return;
                const hAcres = document.getElementById(`acres_${lIdx}`) ? document.getElementById(`acres_${lIdx}`).value : "0";
                const hTons = document.getElementById(`tons_${lIdx}`) ? document.getElementById(`tons_${lIdx}`).value : "0";
                if (parseFloat(hTons) > 0) {
                    if (!targetLand.history) targetLand.history = [];
                    targetLand.history.push({
                        date: hDate,
                        acres: parseFloat(hAcres) || parseFloat(targetLand.area) || 0,
                        tons: parseFloat(hTons) || 0,
                        weightBridge: weightBridge,
                        areaManager: areaManager,
                        isHarvestDone: false
                    });
                    savedCount++;
                }
            });

            if (savedCount === 0) {
                alert("Tons నమోదు చేయండి!");
                return;
            }

            saveData();
            if (harvestFarmer) {
                harvestFarmer.value = "";
                harvestFarmer.dispatchEvent(new Event("change"));
            }
            alert("హార్వెస్ట్ వివరాలు సేవ్ అయ్యాయి!");
        });
    }

    const downloadCSVBtn = document.getElementById("downloadCSV");
    if (downloadCSVBtn && !downloadCSVBtn.dataset.bound) {
        downloadCSVBtn.dataset.bound = "1";
        downloadCSVBtn.addEventListener("click", downloadHarvestCSV);
    }

    const searchInput = document.getElementById("search");
    let searchDebounceTimer = null;
    if (searchInput && !searchInput.dataset.bound) {
        searchInput.dataset.bound = "1";
        searchInput.addEventListener("input", e => {
            clearTimeout(searchDebounceTimer);
            const term = e.target.value.toLowerCase().trim();
            searchDebounceTimer = setTimeout(() => {
                if (!term) {
                    renderFarmerCards(null, true);
                    return;
                }
                const filtered = [];
                farmerSearchMap.forEach((searchKey, idx) => {
                    if (searchKey.includes(term) && farmers[idx]) filtered.push(farmers[idx]);
                });
                renderFarmerCards(filtered, true);
            }, 150);
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}

function importData(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;
    const fileInput = document.getElementById("excelFileInput");
    if (fileInput && typeof DataTransfer !== "undefined") {
        const container = new DataTransfer();
        container.items.add(file);
        fileInput.files = container.files;
    }
    const importBtn = document.getElementById("importBtn");
    if (importBtn) importBtn.click();
    else processImportFile(file);
}

function toggleAddForm() {
    openFormModal("addFarmer");
}

function saveNewFarmerLand() {
    saveModalFarmer();
}

// =========================================================
// ALL CLUSTERS FIREBASE UPLOAD (OWNER-ID GROUPING)
// =========================================================
(function () {
  if (window.__NBL_ALL_CLUSTER_FIREBASE_LOADED__) return;
  window.__NBL_ALL_CLUSTER_FIREBASE_LOADED__ = true;

  const DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";
  const SESSION_KEY = "nbl_active_cluster_session_v1";
  const DEFAULT_PIN = "1234";
  const ADMIN_PIN = "9999";

  function cleanClusterKey(raw) {
    if (typeof raw === "number") {
      if (isNaN(raw)) return "";
      return String(Math.trunc(raw));
    }
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    const floatMatch = s.match(/^c?(\d+)\.0+$/i);
    if (floatMatch) return floatMatch[1];
    const m = s.match(/\b(c?\d{1,6})\b/i);
    if (m) return m[1].replace(/^c/, "");
    return s.replace(/[^a-z0-9_-]/g, "_");
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.clusterKey) return parsed;
    } catch (_) {}
    return null;
  }

  function setSession(sess) {
    try {
      const str = JSON.stringify(sess);
      const remember = !!document.getElementById("cLoginRememberMe")?.checked;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, str);
    } catch (_) {}
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function parseExcelRowsToClusterMap(jsonData) {
    const clusterBuckets = new Map();

    (jsonData || []).forEach(row => {
      const rawCluster = getFieldValue(row, ["Cluster Name", "Cluster No.", "Cluster No", "Cluster", "CLUSTER"]);
      const cKey = cleanClusterKey(rawCluster);
      if (!cKey) return;

      const clusterDisplay = /^\d+\.0+$/.test(rawCluster) ? String(parseInt(rawCluster, 10)) : rawCluster.trim();

      if (!clusterBuckets.has(cKey)) clusterBuckets.set(cKey, []);
      const list = clusterBuckets.get(cKey);

      const fLast = getFieldValue(row, ["Owner Last Name", "Surname", "Last Name"]);
      const fFirst = getFieldValue(row, ["Farm Owner Name", "First Name", "Farmer Name", "Name", "Owner Name"]);
      const farmerName = (fLast && fFirst) ? `${fLast} ${fFirst}` : (fFirst || fLast || "");

      const sLast = getFieldValue(row, ["Supplier Last Name"]);
      const sFirst = getFieldValue(row, ["Supplier Name"]);
      const supplierName = (sLast && sFirst) ? `${sLast} ${sFirst}` : (sFirst || sLast || farmerName);

      const ownerId = getFieldValue(row, ["Farmowner ID", "Owner ID", "Owner Code", "FarmownerID", "OwnerID", "OwnerCode"]);
      const rawSup = getFieldValue(row, ["Supplier ID", "SupplierID", "SAP ID", "SAP", "SAPID"]);
      const sup1600 = clean1600Token(rawSup);
      const landId = getFieldValue(row, ["Farmer/Land ID", "Land ID", "LandID", "Plot ID", "PlotID"]);
      const oldLandId = getFieldValue(row, ["Old Land ID", "OldLandID", "Old_Land_ID", "Old ID"]);
      const surveyNumber = getFieldValue(row, ["Survey Number", "Survey No.", "Survey No", "SurveyNo", "Survey_No", "Survey_Number", "Sy No", "Sy.No", "Sy No/Sub Division No", "Survey No/Sub Division No", "Land Survey No", "Land Survey Number", "Plot Survey No", "Surv No"]);
                const revenueVillage = getFieldValue(row, ["Revenue Village", "Revenue Village Name", "Revenue_Village", "RevenueVillage", "Rev Village", "Rev. Village", "Rev Village Name", "Village Name", "Village", "Grama", "Gramam"]);
      const area = parseFloat(getFieldValue(row, ["Area Proposed", "Acres", "Area", "No. of Acres Harvesting"])) || 0;
      const phoneNum = getFieldValue(row, ["Phone Number", "Phone", "Mobile", "Cell"]);
      const plantYear = getFieldValue(row, ["Year of plantation", "Plantation Year", "Planting Year", "Plant Year", "Year"]);
      const rawHDate = getFieldValue(row, ["Harvest Date", "Date"]);
      const hDate = rawHDate ? normalizeDateStr(rawHDate) : "";
      const hTons = parseFloat(getFieldValue(row, ["Estimated Tons", "Tons"])) || 0;
      const hAcres = parseFloat(getFieldValue(row, ["No. of Acres Harvesting", "Harvest Acres"])) || area;
      const hWeightBridge = getFieldValue(row, ["Expected CC", "CC", "WeightBridge"]);
      const rowAreaManager = getFieldValue(row, ["Area Manager", "AreaManager", "AM"]);

      if (!farmerName && !ownerId && !landId) return;

      const ownerKey = normalizeOwnerIdKey(ownerId);
      let targetFarmer = null;

      if (ownerKey) {
        targetFarmer = list.find(f => normalizeOwnerIdKey(f.owner) === ownerKey);
      } else if (farmerName) {
        targetFarmer = list.find(f => !normalizeOwnerIdKey(f.owner) && String(f.name || "").trim().toLowerCase() === farmerName.toLowerCase());
      }

      if (!targetFarmer) {
        targetFarmer = {
          name: farmerName || "Unknown Farmer",
          owner: ownerId,
          sap: sup1600,
          supplierId: sup1600,
          supplier: supplierName,
          phone: phoneNum,
          cluster: clusterDisplay,
          surveyNumber: surveyNumber,
          revenueVillage: revenueVillage,
          lands: [],
          generalVisits: [],
          fertilizerHistory: [],
          fieldActivities: []
        };
        list.push(targetFarmer);
      } else {
        if (farmerName && (!targetFarmer.name || targetFarmer.name === "Unknown Farmer")) targetFarmer.name = farmerName;
        if (phoneNum && !targetFarmer.phone) targetFarmer.phone = phoneNum;
        if (surveyNumber && _isEmptyOrNa(targetFarmer.surveyNumber)) targetFarmer.surveyNumber = surveyNumber;
                    if (revenueVillage && _isEmptyOrNa(targetFarmer.revenueVillage)) targetFarmer.revenueVillage = revenueVillage;
        if (sup1600 && !targetFarmer.supplierId) targetFarmer.supplierId = sup1600;
        if (sup1600 && !targetFarmer.sap) targetFarmer.sap = sup1600;
        if (supplierName && !targetFarmer.supplier) targetFarmer.supplier = supplierName;
        if (ownerId && !targetFarmer.owner) targetFarmer.owner = ownerId;
        if (clusterDisplay && !targetFarmer.cluster) targetFarmer.cluster = clusterDisplay;
      }

      if (landId) {
        let existingLand = targetFarmer.lands.find(
          l => normalizeLandIdKey(l.landId) === normalizeLandIdKey(landId)
        );
        if (!existingLand) {
          existingLand = {
            landId: landId,
            oldLandId: oldLandId,
            surveyNumber: surveyNumber,
            revenueVillage: revenueVillage,
            cluster: clusterDisplay,
            area: area,
            plantYear: plantYear || "N/A",
            history: []
          };
          targetFarmer.lands.push(existingLand);
        } else {
          if (oldLandId && !existingLand.oldLandId) existingLand.oldLandId = oldLandId;
          if (surveyNumber && _isEmptyOrNa(existingLand.surveyNumber)) existingLand.surveyNumber = surveyNumber;
                        if (revenueVillage && _isEmptyOrNa(existingLand.revenueVillage)) existingLand.revenueVillage = revenueVillage;
          if (area > 0) existingLand.area = area;
          if (plantYear) existingLand.plantYear = plantYear;
        }

        if (hDate || hTons > 0) {
          const dUse = hDate || getTodayStr();
          const isDup = existingLand.history.some(
            h => normalizeDateStr(h.date) === dUse && parseFloat(h.tons) === hTons
          );
          if (!isDup) {
            existingLand.history.push({
              date: dUse,
              acres: hAcres,
              tons: hTons,
              weightBridge: hWeightBridge,
              areaManager: rowAreaManager || getSelectedAreaManager(),
              isHarvestDone: false
            });
          }
        }
      }
    });

    clusterBuckets.forEach((rawList, ck) => {
      clusterBuckets.set(ck, deduplicateFarmersList(rawList));
    });

    return clusterBuckets;
  }

  function buildMasterFarmerSummary(farmerObj, cKey) {
    const lands = Array.isArray(farmerObj.lands) ? farmerObj.lands : [];
    const firstLand = lands[0] ? lands[0] : null;
    const totalAcres = lands.reduce((s, l) => s + (parseFloat(l.area) || 0), 0);
    const sup1600 = extract1600SupplierId(farmerObj);
    const surveyNos = lands.map(l => getLandSurveyNumber(l, farmerObj)).filter(Boolean);
    return {
      name: farmerObj.name || "Unknown Farmer",
      owner: farmerObj.owner || "",
      sap: sup1600,
      supplierId: sup1600,
      supplier: farmerObj.supplier || farmerObj.name || "",
      phone: farmerObj.phone || "",
      cluster: farmerObj.cluster || cKey,
      clusterKey: cKey,
      landId: firstLand ? (firstLand.landId || "") : "",
      oldLandId: firstLand ? (firstLand.oldLandId || "") : "",
      surveyNumber: surveyNos[0] || getLandSurveyNumber(null, farmerObj) || "",
      surveyNumbers: surveyNos,
      landIds: lands.map(l => l.landId).filter(Boolean),
      area: Number(totalAcres.toFixed(2)),
      landsCount: lands.length
    };
  }

  async function uploadAllClustersToFirebase(file, defaultPin, onProgress) {
    if (!file) throw new Error("ఫైల్ ఎంచుకోండి.");
    if (typeof XLSX === "undefined") throw new Error("XLSX library లోడ్ కాలేదు.");

    const buf = await file.arrayBuffer();
    const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(ws, { defval: "" });
    const clusterMap = parseExcelRowsToClusterMap(jsonData);

    const entries = Array.from(clusterMap.entries());
    if (entries.length === 0) {
      throw new Error("Excel లో valid Cluster Name ఉన్న రోస్ ఏమీ కనిపించలేదు.");
    }

    const pinToSet = String(defaultPin || DEFAULT_PIN).trim() || DEFAULT_PIN;
    let done = 0;
    const total = entries.length;
    const batchSize = 5;

    const adminClustersPatch = {};
    const kataFarmersPatch = {};

    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(batch.map(async ([cKey, cFarmers]) => {
        const cleanExcelFarmers = deduplicateFarmersList(cFarmers);
        const clusterLabel = (cleanExcelFarmers[0] && cleanExcelFarmers[0].cluster) || cKey;

        const authUrl = `${DB_URL}/cluster_auth/${encodeURIComponent(cKey)}.json`;
        const authCheck = await fetch(authUrl);
        const existingAuth = authCheck.ok ? await authCheck.json() : null;
        if (!existingAuth || !existingAuth.pin) {
          await fetch(authUrl, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              clusterKey: cKey,
              clusterLabel: clusterLabel,
              pin: pinToSet,
              updatedAt: new Date().toISOString()
            })
          });
        }

        const dataUrl = `${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json`;
        const existingRes = await fetch(`${dataUrl}?t=${Date.now()}`);
        const existingRaw = existingRes.ok ? await existingRes.json() : null;
        const existingFarmers = Array.isArray(existingRaw)
          ? existingRaw
          : existingRaw && typeof existingRaw === "object"
            ? Object.values(existingRaw)
            : [];

        const mergedFarmers = mergeFarmerRecords(existingFarmers, cleanExcelFarmers);

        const res = await fetch(dataUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mergedFarmers)
        });
        if (!res.ok) {
          throw new Error(`Cluster ${cKey} upload failed (HTTP ${res.status})`);
        }

        const totalAcres = mergedFarmers.reduce((sum, f) => {
          return sum + (f.lands || []).reduce((ls, l) => ls + (parseFloat(l.area) || 0), 0);
        }, 0);

        adminClustersPatch[cKey] = {
          clusterKey: cKey,
          cluster: clusterLabel,
          name: clusterLabel,
          farmersCount: mergedFarmers.length,
          totalAcres: Number(totalAcres.toFixed(2)),
          farmers: mergedFarmers,
          updatedAt: new Date().toISOString()
        };

        mergedFarmers.forEach((f, idx) => {
          const summary = buildMasterFarmerSummary(f, cKey);
          const ownerKey = normalizeOwnerIdKey(f.owner);
          const fallbackKey = `${cKey}_${idx}`;
          const rawKey = ownerKey ? `owner_${ownerKey.replace(/[.#$\[\]\/]/g, "_")}` : fallbackKey;
          if (rawKey) kataFarmersPatch[rawKey] = summary;
        });

        done++;
        if (typeof onProgress === "function") onProgress(done, total, `${cKey} (${mergedFarmers.length})`);
      }));
    }

    if (typeof onProgress === "function") onProgress(total, total, "Admin & Kata Apps Syncing...");

    await Promise.all([
      fetch(`${DB_URL}/clusters.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminClustersPatch)
      }),
      fetch(`${DB_URL}/farmers.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kataFarmersPatch)
      })
    ]);

    return total;
  }

  async function loginClusterFromFirebase(rawClusterInput, pinInput) {
    const cKey = cleanClusterKey(rawClusterInput);
    const pin = String(pinInput || "").trim();
    if (!cKey) throw new Error("Cluster ID నమోదు చేయండి (ఉదా: 104).");
    if (!pin) throw new Error("PIN / Password నమోదు చేయండి.");

    const authUrl = `${DB_URL}/cluster_auth/${encodeURIComponent(cKey)}.json`;
    const authRes = await fetch(authUrl);
    if (!authRes.ok) throw new Error("Firebase నుండి Login వివరాలు తీసుకోలేకపోయాం.");

    const authObj = await authRes.json();
    if (!authObj || !authObj.pin) {
      throw new Error(`Cluster "${cKey}" లాగిన్ ఇంకా సెట్ కాలేదు.`);
    }
    if (String(authObj.pin).trim() !== pin) {
      throw new Error("తప్పు PIN / Password ఎంటర్ చేశారు.");
    }

    const dataUrl = `${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json`;
    const dataRes = await fetch(`${dataUrl}?t=${Date.now()}`);
    if (!dataRes.ok) throw new Error(`Cluster ${cKey} డేటా లోడ్ అవ్వలేదు.`);

    const rawFarmers = await dataRes.json();
    const remoteList = Array.isArray(rawFarmers)
      ? rawFarmers
      : rawFarmers && typeof rawFarmers === "object"
        ? Object.values(rawFarmers)
        : [];

    const cleanRemote = deduplicateFarmersList(remoteList);
    const prevSess = getSession();
    const sameClusterLocal = (prevSess && prevSess.clusterKey === cKey && Array.isArray(farmers)) ? farmers : [];
    const finalList = mergeFarmerRecords(cleanRemote, sameClusterLocal);

    setSession({
      clusterKey: cKey,
      clusterLabel: authObj.clusterLabel || rawClusterInput.trim(),
      loggedInAt: Date.now()
    });

    farmers.length = 0;
    finalList.forEach(item => {
      if (item && typeof item === "object") farmers.push(item);
    });

    try {
      const str = JSON.stringify(farmers);
      localStorage.setItem("nbl_farmers_data", str);
      localStorage.setItem("farmersData", str);
    } catch (_) {}

    buildSearchIndex();
    updateDashboard();
    populateFarmerDropdowns();
    renderHarvestedTable();
    renderTodayHarvestTable();
    renderFarmerCards(null, true);

    return { clusterKey: cKey, count: finalList.length };
  }

  async function pushCurrentClusterToFirebase() {
    const sess = getSession();
    if (!sess || !sess.clusterKey) return;
    const cKey = sess.clusterKey;
    const url = `${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json`;
    try {
      const existingRes = await fetch(`${url}?t=${Date.now()}`);
      const existingRaw = existingRes.ok ? await existingRes.json() : null;
      const existingList = Array.isArray(existingRaw)
        ? existingRaw
        : existingRaw && typeof existingRaw === "object"
          ? Object.values(existingRaw)
          : [];

      const mergedToPush = mergeFarmerRecords(existingList, farmers);

      const putRes = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mergedToPush)
      });
      if (!putRes.ok) throw new Error(`Cluster data write failed: HTTP ${putRes.status}`);

      const totalAcres = mergedToPush.reduce((sum, f) => {
        return sum + (f.lands || []).reduce((ls, l) => ls + (parseFloat(l.area) || 0), 0);
      }, 0);

      const kataPatch = {};
      mergedToPush.forEach((f, idx) => {
        const summary = buildMasterFarmerSummary(f, cKey);
        const ownerKey = normalizeOwnerIdKey(f.owner);
        const fallbackKey = `${cKey}_${idx}`;
        const rawKey = ownerKey ? `owner_${ownerKey.replace(/[.#$\[\]\/]/g, "_")}` : fallbackKey;
        if (rawKey) kataPatch[rawKey] = summary;
      });

      const patchResults = await Promise.all([
        fetch(`${DB_URL}/clusters/${encodeURIComponent(cKey)}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clusterKey: cKey,
            cluster: sess.clusterLabel || cKey,
            name: sess.clusterLabel || cKey,
            farmersCount: mergedToPush.length,
            totalAcres: Number(totalAcres.toFixed(2)),
            farmers: mergedToPush,
            updatedAt: new Date().toISOString()
          })
        }),
        fetch(`${DB_URL}/farmers.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(kataPatch)
        })
      ]);
      const failedPatch = patchResults.find(r => !r.ok);
      if (failedPatch) throw new Error(`Cluster summary write failed: HTTP ${failedPatch.status}`);
      console.info(`Firebase sync successful: cluster ${cKey}, ${mergedToPush.length} farmers`);
      return { ok: true, cluster: cKey, count: mergedToPush.length };
    } catch (e) {
      console.error("Cluster Firebase sync failed:", e);
      throw e;
    }
  }

  window.__nblScheduleCloudPush = pushCurrentClusterToFirebase;

  function showLoginOverlay() {
    if (document.getElementById("nblClusterLoginScreen")) return;
    const overlay = document.createElement("div");
    overlay.id = "nblClusterLoginScreen";
    overlay.style.cssText = `
      position:fixed; inset:0; background:rgba(15,23,42,0.85);
      z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;
    `;
    overlay.innerHTML = `
      <div style="background:#fff; width:100%; max-width:390px; border-radius:14px; padding:22px; box-shadow:0 20px 40px rgba(0,0,0,0.35); font-family:inherit;">
        <h3 style="margin:0 0 6px; color:#0f172a; font-size:18px;">🔐 Cluster Login</h3>
        <p style="margin:0 0 14px; color:#475569; font-size:12.5px;">మీ Cluster ID మరియు PIN ఎంటర్ చేయండి. ఏ ఫోన్ నుండి లాగిన్ అయినా మీ క్లస్టర్ డేటా వస్తుంది.</p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <input id="cLoginClusterId" type="text" placeholder="Cluster ID (ఉదా: 104)" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">
          <input id="cLoginPin" type="password" placeholder="PIN / Password" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#334155;"><input id="cLoginRememberMe" type="checkbox"> Remember Me</label>
          <button id="cLoginSubmitBtn" type="button" style="background:#0f766e; color:#fff; border:none; padding:11px; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer;">Login & Load Cluster Data</button>
          <div id="cLoginStatusMsg" style="font-size:12px; color:#dc2626; min-height:18px;"></div>
        </div>

        <div style="margin-top:10px; text-align:right;">
          <button id="cAdminUnlockBtn" type="button" style="background:none; border:none; color:#64748b; font-size:11.5px; text-decoration:underline; cursor:pointer;">🔒 Admin Upload</button>
        </div>

        <div id="cAdminBulkSection" style="display:none; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-top:10px;">
          <div style="font-size:12.5px; font-weight:700; color:#1e293b; margin-bottom:6px;">📤 Admin: All Clusters Bulk Upload (Excel)</div>
          <input id="cBulkExcelInput" type="file" accept=".xlsx,.xls,.csv" style="width:100%; font-size:12px; margin-bottom:8px;">
          <button id="cBulkUploadBtn" type="button" style="width:100%; background:#2563eb; color:#fff; border:none; padding:9px; border-radius:8px; font-size:12.5px; font-weight:700; cursor:pointer;">Upload All Clusters (FA + Admin + Kata)</button>
          <div id="cBulkProgressMsg" style="font-size:11.5px; color:#0f766e; margin-top:6px;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const loginBtn = document.getElementById("cLoginSubmitBtn");
    const statusEl = document.getElementById("cLoginStatusMsg");
    loginBtn.addEventListener("click", async () => {
      const cVal = document.getElementById("cLoginClusterId").value;
      const pVal = document.getElementById("cLoginPin").value;
      loginBtn.disabled = true;
      loginBtn.textContent = "Loading...";
      statusEl.style.color = "#475569";
      statusEl.textContent = "Firebase నుండి డేటా లోడ్ అవుతోంది...";
      try {
        const res = await loginClusterFromFirebase(cVal, pVal);
        overlay.remove();
        addClusterTopBadge(res.clusterKey);
      } catch (err) {
        statusEl.style.color = "#dc2626";
        statusEl.textContent = err.message || "Login విఫలమైంది.";
      } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login & Load Cluster Data";
      }
    });

    const unlockBtn = document.getElementById("cAdminUnlockBtn");
    const adminSection = document.getElementById("cAdminBulkSection");
    unlockBtn.addEventListener("click", () => {
      if (adminSection.style.display === "block") {
        adminSection.style.display = "none";
        return;
      }
      const enteredAdminPin = window.prompt("Admin PIN ఎంటర్ చేయండి:");
      if (enteredAdminPin === null) return;
      if (String(enteredAdminPin).trim() === ADMIN_PIN) {
        adminSection.style.display = "block";
      } else {
        alert("తప్పు Admin PIN!");
      }
    });

    const bulkBtn = document.getElementById("cBulkUploadBtn");
    const bulkFile = document.getElementById("cBulkExcelInput");
    const bulkMsg = document.getElementById("cBulkProgressMsg");
    bulkBtn.addEventListener("click", async () => {
      if (!bulkFile.files || !bulkFile.files[0]) {
        bulkMsg.style.color = "#dc2626";
        bulkMsg.textContent = "ముందుగా Excel ఫైల్ ఎంచుకోండి.";
        return;
      }
      bulkBtn.disabled = true;
      bulkBtn.textContent = "Uploading...";
      bulkMsg.style.color = "#0f766e";
      bulkMsg.textContent = "Clusters విభజించి FA + Admin + Kata Apps కి అప్‌లోడ్ చేస్తోంది...";
      try {
        const total = await uploadAllClustersToFirebase(bulkFile.files[0], DEFAULT_PIN, (done, tot, ck) => {
          bulkMsg.textContent = `Uploaded ${done}/${tot} clusters (${ck})...`;
        });
        bulkMsg.textContent = `పూర్తయింది! మొత్తం ${total} clusters FA App, Admin App & Kata App లలోకి అప్‌డేట్ అయ్యాయి (PIN: ${DEFAULT_PIN}).`;
      } catch (err) {
        bulkMsg.style.color = "#dc2626";
        bulkMsg.textContent = err.message || "Upload లోపం వచ్చింది.";
      } finally {
        bulkBtn.disabled = false;
        bulkBtn.textContent = "Upload All Clusters (FA + Admin + Kata)";
      }
    });
  }

  function addClusterTopBadge(clusterKey) {
    if (!clusterKey || document.getElementById("nblActiveClusterBar")) return;
    const bar = document.createElement("div");
    bar.id = "nblActiveClusterBar";
    bar.style.cssText = `
      background:#0f172a; color:#fff; padding:6px 12px; font-size:12px;
      display:flex; justify-content:space-between; align-items:center; gap:8px;
    `;
    bar.innerHTML = `
      <span>🟢 Active Cluster: <strong>${escapeHtml(clusterKey)}</strong></span>
      <button id="nblSwitchClusterBtn" type="button" style="background:#f59e0b; color:#0f172a; border:none; border-radius:6px; padding:3px 9px; font-weight:700; cursor:pointer; font-size:11.5px;">Switch Cluster / Logout</button>
    `;
    document.body.prepend(bar);
    document.getElementById("nblSwitchClusterBtn").addEventListener("click", () => {
      clearSession();
      bar.remove();
      showLoginOverlay();
    });
  }

  async function boot() {
    if (window.__NBL_CLUSTER_BOOTED__) return;
    window.__NBL_CLUSTER_BOOTED__ = true;

    const sess = getSession();
    if (sess && sess.clusterKey) {
      addClusterTopBadge(sess.clusterKey);
      try {
        const res = await fetch(`${DB_URL}/cluster_data/${encodeURIComponent(sess.clusterKey)}/farmers.json?t=${Date.now()}`);
        const data = res.ok ? await res.json() : null;
        if (!data) return;
        const remoteList = Array.isArray(data) ? data : (typeof data === "object" ? Object.values(data) : []);
        if (remoteList.length === 0) return;
        const cleanRemote = deduplicateFarmersList(remoteList);
        const mergedList = mergeFarmerRecords(cleanRemote, farmers);
        farmers.length = 0;
        mergedList.forEach(x => farmers.push(x));

        try {
          const str = JSON.stringify(farmers);
          localStorage.setItem("nbl_farmers_data", str);
          localStorage.setItem("farmersData", str);
        } catch (_) {}

        buildSearchIndex();
        updateDashboard();
        populateFarmerDropdowns();
        renderHarvestedTable();
        renderTodayHarvestTable();
        renderFarmerCards(null, true);
      } catch (_) {}
    } else {
      showLoginOverlay();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

// =========================================================
// TODAY RECEIVED & KATA WEIGHT LIVE SYNC + MORNING HARVEST LINK
// (ONLY 1600... SUPPLIER ID + SHORT CUT NAMES: Unripe, Underipe, Waste, Long sticks)
// =========================================================
(function () {
  if (window.__NBL_KATA_SAFE_PATCH_LOADED__) return;
  window.__NBL_KATA_SAFE_PATCH_LOADED__ = true;

  const DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";
  const LINK_KEY = "nbl_harv_status_colors_v1";
  const LINKED_IDS_KEY = "nbl_harv_linked_slips_v1";

  let itemsList = [];
  let statusMap = {};
  let linkedIds = new Set();
  let showAllClustersFlag = false;

  try {
    statusMap = JSON.parse(localStorage.getItem(LINK_KEY) || "{}");
    if (!statusMap || typeof statusMap !== "object") statusMap = {};
  } catch (_) {
    statusMap = {};
  }

  try {
    const arr = JSON.parse(localStorage.getItem(LINKED_IDS_KEY) || "[]");
    linkedIds = new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    linkedIds = new Set();
  }

  function normId(v) {
    return normalizeIdToken(v);
  }

  function normText(v) {
    return String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function extractClusterCode(v) {
    const s = String(v || "").trim().toLowerCase();
    const m = s.match(/\b(c?\d{1,6})\b/i);
    if (m) return m[1].replace(/^c/, "");
    return normText(s);
  }

  function fmtDateSafe(d) {
    return normalizeDateStr(d);
  }

  function isoDateOffset(offsetDays) {
    const dt = new Date();
    dt.setDate(dt.getDate() + (offsetDays || 0));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function getLocalLookup() {
    const bySup1600 = new Map();
    const byName = new Map();
    const myClusters = new Set();
    try {
      const activeSessRaw = sessionStorage.getItem("nbl_active_cluster_session_v1") || localStorage.getItem("nbl_active_cluster_session_v1");
      if (activeSessRaw) {
        const s = JSON.parse(activeSessRaw);
        if (s && s.clusterKey) {
          myClusters.add(normText(s.clusterKey));
          myClusters.add(extractClusterCode(s.clusterKey));
        }
      }
    } catch (_) {}

    (Array.isArray(farmers) ? farmers : []).forEach(f => {
      if (!f) return;
      const fCluster = String(f.cluster || "").trim();
      if (fCluster) {
        myClusters.add(normText(fCluster));
        myClusters.add(extractClusterCode(fCluster));
      }
      const sup1600 = extract1600SupplierId(f);
      const supName = String(f.supplier || f.name || "").trim();
      const infoObj = {
        cluster: fCluster,
        supplierId1600: sup1600,
        supplierName: supName,
        farmerName: f.name || ""
      };
      if (sup1600) {
        bySup1600.set(normId(sup1600), infoObj);
      }
      const nKey = normText(supName || f.name);
      if (nKey && !byName.has(nKey)) {
        byName.set(nKey, infoObj);
      }
    });

    return { bySup1600, byName, myClusters };
  }

  function isGreenLinked(item) {
    const sid = normId(item.id);
    if (sid && linkedIds.has(sid)) return true;
    const st = sid ? statusMap[sid] : null;
    return Boolean(st && st.linked === true && st.color === "green");
  }

  function saveLink(entryId, supVal, stObj) {
    const eid = normId(entryId);
    const sp = normId(supVal);
    const green = stObj.color === "green";
    if (eid) {
      if (green) linkedIds.add(eid);
      else linkedIds.delete(eid);
      statusMap[eid] = Object.assign({}, stObj, { linked: green });
    }
    if (sp) statusMap[sp] = Object.assign({}, stObj, { linked: green });
    try {
      localStorage.setItem(LINKED_IDS_KEY, JSON.stringify(Array.from(linkedIds)));
      localStorage.setItem(LINK_KEY, JSON.stringify(statusMap));
    } catch (_) {}
  }

  function mountButton() {
    if (!document.body || document.getElementById("todayReceivedActionBtn")) return;
    const bar = document.createElement("div");
    bar.className = "harv-rec-toolbar";
    bar.style.cssText = "display:flex; justify-content:flex-end; align-items:center; gap:8px; margin:6px 10px;";

    const btn = document.createElement("button");
    btn.id = "todayReceivedActionBtn";
    btn.type = "button";
    btn.style.cssText = "background:#d97706; color:#fff; border:none; border-radius:999px; padding:6px 12px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px;";
    btn.innerHTML = `<span>📥 Today Received (Kata)</span><span id="todayRecBadgeCount" style="background:#fff; color:#b45309; border-radius:999px; padding:1px 6px; font-size:11px; font-weight:800;">0</span>`;

    const box = document.createElement("div");
    box.id = "todayReceivedDrawerBox";
    box.style.cssText = "display:none; background:#fffbeb; border:1px solid #f59e0b; border-left:4px solid #b45309; border-radius:10px; padding:10px; margin:6px 10px 10px;";

    btn.addEventListener("click", () => {
      const open = box.style.display !== "block";
      box.style.display = open ? "block" : "none";
      if (open) fetchSlips();
    });

    bar.appendChild(btn);
    const activeBar = document.getElementById("nblActiveClusterBar");
    if (activeBar) {
      activeBar.insertAdjacentElement("afterend", bar);
      bar.insertAdjacentElement("afterend", box);
    } else {
      document.body.prepend(box);
      document.body.prepend(bar);
    }
  }

  function renderList() {
    const badge = document.getElementById("todayRecBadgeCount");
    const box = document.getElementById("todayReceivedDrawerBox");

    const { bySup1600, byName, myClusters } = getLocalLookup();
    const hasClusterFilter = myClusters.size > 0 && !showAllClustersFlag;

    const visibleItems = itemsList.filter(item => {
      if (isGreenLinked(item)) return false;
      if (!hasClusterFilter) return true;

      const sup1600 = clean1600Token(item.supplierId1600 || item.supplierId || item.sap);
      const localMatch = (sup1600 && bySup1600.get(normId(sup1600))) || byName.get(normText(item.supplierName));
      const itemCluster = String((localMatch && localMatch.cluster) || item.cluster || "").trim();
      if (!itemCluster) return true;

      const cNorm = normText(itemCluster);
      const cCode = extractClusterCode(itemCluster);
      return myClusters.has(cNorm) || (cCode && myClusters.has(cCode));
    });

    if (badge) badge.textContent = String(visibleItems.length);
    if (!box || box.style.display !== "block") return;

    const filterBarHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
        <span style="font-size:11.5px; font-weight:700; color:#92400e;">${showAllClustersFlag ? "🌐 అన్ని Clusters (Kata)" : "🟢 నా Cluster Kata Slips"}</span>
        <button id="toggleAllClustersKataBtn" type="button" style="background:#fff; color:#92400e; border:1px solid #f59e0b; border-radius:6px; padding:3px 8px; font-size:11px; font-weight:700; cursor:pointer;">
          ${showAllClustersFlag ? "నా Cluster మాత్రమే" : "అన్ని Clusters చూపించు"}
        </button>
      </div>
    `;

    if (visibleItems.length === 0) {
      box.innerHTML = filterBarHtml + `<div style="font-size:12px; color:#78350f;">ఈరోజు కొత్త Kata slips ఏమీ లేవు.</div>`;
      const tBtn = document.getElementById("toggleAllClustersKataBtn");
      if (tBtn) tBtn.addEventListener("click", () => { showAllClustersFlag = !showAllClustersFlag; renderList(); });
      return;
    }

    box.innerHTML = filterBarHtml + visibleItems.map(item => {
      const sup1600 = clean1600Token(item.supplierId1600 || item.supplierId || item.sap);
      const localMatch = (sup1600 && bySup1600.get(normId(sup1600))) || byName.get(normText(item.supplierName));
      const displaySupId = sup1600 || (localMatch ? localMatch.supplierId1600 : "") || "1600-N/A";
      const displaySupName = (localMatch && localMatch.supplierName) || item.supplierName || "Supplier";
      const displayCluster = (localMatch && localMatch.cluster) || item.cluster || "";
      const st = statusMap[normId(item.id)] || statusMap[normId(sup1600)] || {};
      const statusHtml = st.text ? `<div style="font-size:11px; color:#0f766e; font-weight:700; margin-top:4px;">${escapeHtml(st.text)}</div>` : "";
      const metricsLine = `<div style="font-size:11px; color:#b45309; font-weight:700; margin-top:3px;">${escapeHtml(formatShortBunchMetrics(item))}</div>`;

      return `
        <div style="background:#fff; border:1px solid #fde68a; border-radius:8px; padding:8px 10px; margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div>
              <div style="font-size:13px; font-weight:700; color:#0f172a;">${escapeHtml(displaySupName)} <span style="color:#64748b; font-size:11px;">(Sup ID: ${escapeHtml(displaySupId)}${displayCluster ? ` • Cl:${escapeHtml(displayCluster)}` : ""})</span></div>
              <div style="font-size:11.5px; color:#334155;">Kata Wt: <strong>${escapeHtml(item.weight)} T</strong> • Date: ${escapeHtml(item.date)}${item.cc ? ` • CC: ${escapeHtml(item.cc)}` : ""}</div>
              ${metricsLine}
              ${statusHtml}
            </div>
            <button type="button" data-link-id="${escapeHtml(item.id)}" style="background:#15803d; color:#fff; border:none; border-radius:6px; padding:6px 10px; font-size:11.5px; font-weight:700; cursor:pointer;">🔗 Link to Harvest</button>
          </div>
        </div>
      `;
    }).join("");

    const tBtn = document.getElementById("toggleAllClustersKataBtn");
    if (tBtn) tBtn.addEventListener("click", () => { showAllClustersFlag = !showAllClustersFlag; renderList(); });

    box.querySelectorAll("button[data-link-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const found = itemsList.find(x => String(x.id) === String(btn.getAttribute("data-link-id")));
        if (found) openLinkPrompt(found);
      });
    });
  }

  function openLinkPrompt(item) {
    const sup1600 = clean1600Token(item.supplierId1600 || item.supplierId || item.sap);
    const { bySup1600, byName } = getLocalLookup();
    const localMatch = (sup1600 && bySup1600.get(normId(sup1600))) || byName.get(normText(item.supplierName));
    const displaySupName = (localMatch && localMatch.supplierName) || item.supplierName || "";

    const list = (Array.isArray(farmers) ? farmers : []).filter(f => {
      if (!f) return false;
      const fSup = extract1600SupplierId(f);
      if (sup1600 && fSup && normId(fSup) === normId(sup1600)) return true;
      return displaySupName && normText(f.supplier || f.name) === normText(displaySupName);
    });

    if (list.length === 0) {
      const m = `${displaySupName || sup1600 || item.id} కోసం Farmer/Land దొరకలేదు. Supplier ID (1600...) లేదా పేరు ఎంటర్ చేయండి:`;
      const ans = window.prompt(m, sup1600 || displaySupName || "");
      if (!ans || !ans.trim()) return;
      saveLink(item.id, sup1600, { color: "yellow", text: `🟡 Pending Link (${ans.trim()}) • ${formatShortBunchMetrics(item)}` });
      renderList();
      return;
    }

    const msg = list.map((f, i) => {
      const lands = (f.lands || []).map(l => `${l.landId}(${l.area}Ac)`).join(", ");
      const fSup = extract1600SupplierId(f) || "N/A";
      return `${i + 1}. ${f.name} [Owner:${f.owner || "-"} | Sup1600:${fSup}] -> ${lands || "No Land"}`;
    }).join("\n");

    const choice = window.prompt(`దీనిని ఏ Farmer / Land తో Link చేయాలి? (1..${list.length}):\n${msg}`, "1");
    if (!choice) return;
    const idx = parseInt(choice.trim(), 10) - 1;
    const chosenFarmer = list[idx >= 0 && idx < list.length ? idx : 0];
    if (!chosenFarmer) return;

    const chosenLand = (chosenFarmer.lands && chosenFarmer.lands[0]) ? chosenFarmer.lands[0] : null;
    const acresVal = chosenLand ? (parseFloat(chosenLand.area) || 0) : 0;
    const tonsVal = parseFloat(item.weight) || 0;
    const dateVal = item.date || getTodayStr();
    const areaManagerVal = getSelectedAreaManager();

    if (chosenLand && tonsVal > 0) {
      if (!Array.isArray(chosenLand.history)) chosenLand.history = [];
      const exists = chosenLand.history.some(
        h => fmtDateSafe(h.date) === fmtDateSafe(dateVal) && Math.abs((parseFloat(h.tons) || 0) - tonsVal) < 0.0001
      );
      if (!exists) {
        chosenLand.history.push({
          date: dateVal,
          acres: acresVal,
          tons: tonsVal,
          weightBridge: item.cc || "",
          areaManager: areaManagerVal,
          isHarvestDone: false,
          fromKataSlipId: item.id,
          unripeBunches: Number(item.unripeBunches ?? item.unripe ?? 0) || 0,
          underRipeBunches: Number(item.underRipeBunches ?? item.underipe ?? item.underRipe ?? 0) || 0,
          wasteBunches: Number(item.wasteBunches ?? item.waste ?? 0) || 0,
          longSticks: Number(item.longSticks ?? item.sticks ?? 0) || 0
        });
      }
      if (typeof saveData === "function") saveData();
    }

    const stObj = {
      color: "green",
      text: `🟢 Linked: ${chosenFarmer.name}${chosenLand ? " • " + chosenLand.landId : ""} (${tonsVal} T) • ${formatShortBunchMetrics(item)}`
    };
    saveLink(item.id, sup1600, stObj);

    const payload = {
      id: item.id,
      kataSlipId: item.id,
      supplierId: sup1600,
      supplierId1600: sup1600,
      supplierName: displaySupName,
      farmerName: chosenFarmer.name,
      ownerId: chosenFarmer.owner || "",
      landId: chosenLand ? chosenLand.landId : "",
      surveyNumber: (typeof getLandSurveyNumber === "function") ? getLandSurveyNumber(chosenLand, chosenFarmer) : "",
      acres: acresVal,
      tons: tonsVal,
      weight: tonsVal,
      date: dateVal,
      areaManager: areaManagerVal,
      cc: item.cc || "",
      unripeBunches: Number(item.unripeBunches ?? item.unripe ?? 0) || 0,
      underRipeBunches: Number(item.underRipeBunches ?? item.underipe ?? item.underRipe ?? 0) || 0,
      wasteBunches: Number(item.wasteBunches ?? item.waste ?? 0) || 0,
      longSticks: Number(item.longSticks ?? item.sticks ?? 0) || 0,
      status: "green",
      statusColor: "green",
      statusText: stObj.text,
      linkedAt: new Date().toISOString()
    };

    const safeKey = encodeURIComponent(String(item.id).replace(/[.#$\[\]\/]/g, "_"));
    fetch(`${DB_URL}/harvest_kata_links/${safeKey}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {});

    renderList();
  }

  async function fetchSlips() {
    try {
      const res = await fetch(`${DB_URL}/kata_slips.json?t=${Date.now()}`);
      if (!res.ok) return;
      const raw = await res.json();
      const arr = !raw ? [] : (Array.isArray(raw) ? raw : Object.values(raw));
      const validDates = new Set([isoDateOffset(-1), isoDateOffset(0), isoDateOffset(1)]);

      const parsed = [];
      for (const r of arr) {
        if (!r || typeof r !== "object") continue;
        const d = fmtDateSafe(r.date || r.createdAt || r.timestamp || getTodayStr());
        if (!validDates.has(d)) continue;

        const w = parseFloat(r.weight ?? r.netWeight ?? r.tons ?? r.qty ?? 0) || 0;
        const sup1600 = clean1600Token(
          r.supplierId1600 || r.supplierId || r.sapId || r.sap || r.supplierCode || r.suppCode || ""
        );
        const sName = String(r.supplierName || r.farmerName || r.name || "").trim();
        const sid = String(r.id || r.slipId || r.key || `${sup1600 || sName}_${d}_${w}`);

        if (!sup1600 && !sName && w <= 0) continue;

        parsed.push({
          id: sid,
          supplierId1600: sup1600,
          supplierId: sup1600,
          supplierName: sName,
          cluster: String(r.cluster || r.clusterName || r.clusterNo || "").trim(),
          weight: Number(w.toFixed(3)),
          date: d,
          cc: String(r.cc || r.weightBridge || r.weighbridge || r.center || "").trim(),
          unripeBunches: Number(r.unripeBunches ?? r.unripe ?? 0) || 0,
          underRipeBunches: Number(r.underRipeBunches ?? r.underipe ?? r.underRipe ?? 0) || 0,
          wasteBunches: Number(r.wasteBunches ?? r.waste ?? 0) || 0,
          longSticks: Number(r.longSticks ?? r.sticks ?? 0) || 0
        });
      }

      itemsList = parsed;
      renderList();
    } catch (_) {}
  }

  function start() {
    mountButton();
    renderList();
    fetchSlips();
    setInterval(fetchSlips, 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
(function () {
  function getSlideContainers() {
    const farmerListEl = document.getElementById("farmerList");
    const farmerSlide =
      document.querySelector("#farmerCardsSlide, #farmerSlide, #farmerCardsSection, #farmersSlide, #farmerCardsView, [data-slide='farmer-cards']") ||
      (farmerListEl ? (farmerListEl.closest("section, .slide, .page, .view, .panel, .tab-pane") || farmerListEl.parentElement) : null);

    let firstInterface = document.querySelector("#firstInterface, #dashboardSlide, #homeSlide, #mainDashboard, [data-slide='first-interface']");
    if (!firstInterface && farmerSlide && farmerSlide.parentElement) {
      const siblings = Array.from(farmerSlide.parentElement.children).filter(el => el !== farmerSlide && el.tagName !== "SCRIPT" && el.tagName !== "STYLE");
      firstInterface = siblings.find(el => el.querySelector("#farmerCount") || /Oil Palm Harvester Tracker/i.test(el.textContent || "")) || siblings[0] || null;
    }

    return { firstInterface, farmerSlide };
  }

  function showFarmerCardsSlide() {
    if (typeof renderFarmerCards === "function") {
      renderFarmerCards(null, true);
    }
    const { firstInterface, farmerSlide } = getSlideContainers();
    if (firstInterface && firstInterface !== farmerSlide) {
      firstInterface.classList.remove("active", "open", "show");
      firstInterface.style.display = "none";
    }
    if (farmerSlide) {
      farmerSlide.classList.add("active", "open", "show");
      farmerSlide.style.display = "block";
      farmerSlide.style.transform = "translateX(0)";
      farmerSlide.style.opacity = "1";
      farmerSlide.style.visibility = "visible";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function showFirstInterfaceSlide(scrollToHarvest) {
    const { firstInterface, farmerSlide } = getSlideContainers();
    if (farmerSlide) {
      farmerSlide.classList.remove("active", "open", "show");
      farmerSlide.style.display = "none";
    }
    if (firstInterface && firstInterface !== farmerSlide) {
      firstInterface.classList.add("active", "open", "show");
      firstInterface.style.display = "block";
      firstInterface.style.transform = "translateX(0)";
      firstInterface.style.opacity = "1";
      firstInterface.style.visibility = "visible";
    }

    if (scrollToHarvest) {
      setTimeout(() => {
        const harvestTarget =
          document.querySelector("#harvestEntrySection, #harvestEntry, #harvestingEntry, #harvestForm, #addHarvestSection, [data-section='harvest']") ||
          Array.from(document.querySelectorAll("h1, h2, h3, h4, .card, section, div")).find(el =>
            /harvesting entry|harvest entry|add harvest/i.test((el.textContent || "").trim()) && el.offsetHeight > 0 && el.offsetHeight < 900
          );

        if (harvestTarget) {
          harvestTarget.scrollIntoView({ behavior: "smooth", block: "start" });
          const firstInput = harvestTarget.querySelector("input, select, textarea");
          if (firstInput) firstInput.focus({ preventScroll: true });
        }
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  window.openFarmerCardsSlide = showFarmerCardsSlide;
  window.backToFirstInterface = showFirstInterfaceSlide;

  // Capture phase: open/close slides cleanly
  document.addEventListener(
    "click",
    function (e) {
      const btn = e.target.closest("button, a, [role='button']");
      if (!btn) return;
      const txt = (btn.textContent || "").trim().toLowerCase();

      if (txt.includes("farmer cards")) {
        e.preventDefault();
        e.stopPropagation();
        showFarmerCardsSlide();
      } else if (txt.includes("first interface") || txt === "← back" || txt === "back") {
        e.preventDefault();
        e.stopPropagation();
        showFirstInterfaceSlide(false);
      }
    },
    true
  );

  // Bubble phase: let Harvest button's own onclick fill farmer/land data first, then switch & scroll
  document.addEventListener(
    "click",
    function (e) {
      const btn = e.target.closest("button, a, [role='button']");
      if (!btn) return;
      const txt = (btn.textContent || "").trim().toLowerCase();

      if (txt === "harvest" || txt.endsWith("harvest")) {
        const insideFarmerList = btn.closest("#farmerList, #farmerCardsSlide, #farmerSlide, #farmerCardsSection");
        if (insideFarmerList) {
          setTimeout(() => showFirstInterfaceSlide(true), 50);
        }
      }
    },
    false
  );
})();
(function () {
    const DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";

    function cleanCKey(raw) {
        if (typeof raw === "number") return isNaN(raw) ? "" : String(Math.trunc(raw));
        const s = String(raw || "").trim().toLowerCase();
        if (!s) return "";
        const fm = s.match(/^c?(\d+)\.0+$/i);
        if (fm) return fm[1];
        const m = s.match(/\b(c?\d{1,6})\b/i);
        if (m) return m[1].replace(/^c/, "");
        return s.replace(/[^a-z0-9_-]/g, "_");
    }

    function getVal(row, names) {
        const keys = Object.keys(row || {});
        for (const n of names) {
            const p = n.toLowerCase().replace(/[^a-z0-9]/g, "");
            const k = keys.find(x => x.toLowerCase().replace(/[^a-z0-9]/g, "") === p);
            if (k && row[k] !== null && row[k] !== undefined && String(row[k]).trim() !== "") {
                return String(row[k]).trim();
            }
        }
        return "";
    }

    function parseExcelByCluster(jsonData) {
        const map = new Map();
        (jsonData || []).forEach(row => {
            const rawC = getVal(row, ["Cluster Name", "Cluster No.", "Cluster No", "Cluster", "CLUSTER"]);
            const cKey = cleanCKey(rawC);
            if (!cKey) return;
            const cLabel = /^\d+\.0+$/.test(rawC) ? String(parseInt(rawC, 10)) : rawC.trim();
            if (!map.has(cKey)) map.set(cKey, []);
            const list = map.get(cKey);

            const fLast = getVal(row, ["Owner Last Name", "Surname", "Last Name"]);
            const fFirst = getVal(row, ["Farm Owner Name", "First Name", "Farmer Name", "Name", "Owner Name"]);
            const farmerName = (fLast && fFirst) ? `${fLast} ${fFirst}` : (fFirst || fLast || "");

            const sLast = getVal(row, ["Supplier Last Name"]);
            const sFirst = getVal(row, ["Supplier Name"]);
            const supplierName = (sLast && sFirst) ? `${sLast} ${sFirst}` : (sFirst || sLast || farmerName);

            const ownerId = getVal(row, ["Farmowner ID", "Owner ID", "Owner Code", "FarmownerID", "OwnerID", "OwnerCode"]);
            const rawSup = getVal(row, ["Supplier ID", "SupplierID", "SAP ID", "SAP", "SAPID"]);
            const sup1600 = typeof clean1600Token === "function" ? clean1600Token(rawSup) : rawSup;
            const landId = getVal(row, ["Farmer/Land ID", "Land ID", "LandID", "Plot ID", "PlotID"]);
            const oldLandId = getVal(row, ["Old Land ID", "OldLandID", "Old_Land_ID", "Old ID"]);
            const surveyNumber = getVal(row, ["Survey Number", "Survey No.", "Survey No", "SurveyNo", "Survey_No", "Survey_Number", "Sy No", "Sy.No", "Sy No/Sub Division No", "Survey No/Sub Division No", "Land Survey No", "Land Survey Number", "Plot Survey No", "Surv No"]);
            const revenueVillage = getVal(row, ["Revenue Village", "Revenue Village Name", "Revenue_Village", "RevenueVillage", "Rev Village", "Rev. Village", "Rev Village Name", "Village Name", "Village", "Grama", "Gramam"]);
            const area = parseFloat(getVal(row, ["Area Proposed", "Acres", "Area", "No. of Acres Harvesting"])) || 0;
            const phoneNum = getVal(row, ["Phone Number", "Phone", "Mobile", "Cell"]);
            const plantYear = getVal(row, ["Year of plantation", "Plantation Year", "Planting Year", "Plant Year", "Year"]);
            const rawHDate = getVal(row, ["Harvest Date", "Date"]);
            const hDate = rawHDate && typeof normalizeDateStr === "function" ? normalizeDateStr(rawHDate) : rawHDate;
            const hTons = parseFloat(getVal(row, ["Estimated Tons", "Tons"])) || 0;
            const hAcres = parseFloat(getVal(row, ["No. of Acres Harvesting", "Harvest Acres"])) || area;
            const hWB = getVal(row, ["Expected CC", "CC", "WeightBridge"]);
            const hAM = getVal(row, ["Area Manager", "AreaManager", "AM"]);

            if (!farmerName && !ownerId && !landId) return;

            const oKey = typeof normalizeOwnerIdKey === "function" ? normalizeOwnerIdKey(ownerId) : ownerId.toLowerCase();
            let target = null;
            if (oKey) {
                target = list.find(f => (typeof normalizeOwnerIdKey === "function" ? normalizeOwnerIdKey(f.owner) : String(f.owner || "").toLowerCase()) === oKey);
            } else if (farmerName) {
                target = list.find(f => !f.owner && String(f.name || "").trim().toLowerCase() === farmerName.toLowerCase());
            }

            if (!target) {
                target = {
                    name: farmerName || "Unknown Farmer",
                    owner: ownerId,
                    sap: sup1600,
                    supplierId: sup1600,
                    supplier: supplierName,
                    phone: phoneNum,
                    cluster: cLabel,
                    surveyNumber: surveyNumber,
                    revenueVillage: revenueVillage,
                    lands: [],
                    generalVisits: [],
                    fertilizerHistory: [],
                    fieldActivities: []
                };
                list.push(target);
            } else {
                if (farmerName) target.name = farmerName;
                if (phoneNum) target.phone = phoneNum;
                if (surveyNumber && _isEmptyOrNa(target.surveyNumber)) target.surveyNumber = surveyNumber;
                if (revenueVillage && _isEmptyOrNa(target.revenueVillage)) target.revenueVillage = revenueVillage;
                if (sup1600) { target.supplierId = sup1600; target.sap = sup1600; }
                if (supplierName) target.supplier = supplierName;
                if (cLabel) target.cluster = cLabel;
            }

            if (landId) {
                const lKey = typeof normalizeLandIdKey === "function" ? normalizeLandIdKey(landId) : landId.toLowerCase();
                let land = target.lands.find(l => (typeof normalizeLandIdKey === "function" ? normalizeLandIdKey(l.landId) : String(l.landId || "").toLowerCase()) === lKey);
                if (!land) {
                    land = {
                        landId: landId,
                        oldLandId: oldLandId,
                        surveyNumber: surveyNumber,
                        revenueVillage: revenueVillage,
                        cluster: cLabel,
                        area: area,
                        plantYear: plantYear || "N/A",
                        history: []
                    };
                    target.lands.push(land);
                } else {
                    if (oldLandId) land.oldLandId = oldLandId;
                    if (surveyNumber) land.surveyNumber = surveyNumber;
                    if (revenueVillage) land.revenueVillage = revenueVillage;
                    if (area > 0) land.area = area;
                    if (plantYear) land.plantYear = plantYear;
                }

                if (hDate || hTons > 0) {
                    const dUse = hDate || (typeof getTodayStr === "function" ? getTodayStr() : "");
                    const exists = land.history.some(h => h.date === dUse && parseFloat(h.tons) === hTons);
                    if (!exists) {
                        land.history.push({
                            date: dUse,
                            acres: hAcres,
                            tons: hTons,
                            weightBridge: hWB,
                            areaManager: hAM || "",
                            isHarvestDone: false
                        });
                    }
                }
            }
        });

        map.forEach((arr, k) => {
            if (typeof deduplicateFarmersList === "function") {
                map.set(k, deduplicateFarmersList(arr));
            }
        });
        return map;
    }

    function applyFarmersToPage(newFarmers) {
        if (!Array.isArray(newFarmers)) return;
        // Never replace locally saved farmer/harvest/activity records with an uploaded or cloud list.
        // Merge incoming records into the current local list so missing rows in a new Excel file
        // do not delete previously saved data.
        let mergedForPage = newFarmers;
        if (typeof farmers !== "undefined" && Array.isArray(farmers)) {
            try {
                const oldData = JSON.stringify(farmers);
                if (oldData && oldData !== "[]") {
                    // Keep one recoverable snapshot before merging/replacing data.
                    localStorage.setItem("nbl_farmers_data_backup", oldData);
                }
            } catch (_) {}
            mergedForPage = (typeof mergeFarmerRecords === "function")
                ? mergeFarmerRecords(farmers, newFarmers)
                : [...farmers, ...newFarmers];
            farmers.length = 0;
            mergedForPage.forEach(f => {
                if (f && typeof f === "object") farmers.push(f);
            });
            mergedForPage = farmers;
        }
        try {
            const raw = JSON.stringify(mergedForPage);
            localStorage.setItem("nbl_farmers_data", raw);
            localStorage.setItem("farmersData", raw);
        } catch (_) {}

        if (typeof cachedSortedIndexed !== "undefined") cachedSortedIndexed = null;
        if (typeof cachedListSourceRef !== "undefined") cachedListSourceRef = null;
        if (typeof lastFilteredListRef !== "undefined") lastFilteredListRef = null;
        if (typeof currentRenderedLimit !== "undefined") currentRenderedLimit = 35;

        if (typeof buildSearchIndex === "function") buildSearchIndex();
        if (typeof updateDashboard === "function") updateDashboard();
        if (typeof populateFarmerDropdowns === "function") populateFarmerDropdowns();
        if (typeof renderHarvestedTable === "function") renderHarvestedTable();
        if (typeof renderTodayHarvestTable === "function") renderTodayHarvestTable();
        if (typeof renderFarmerCards === "function") renderFarmerCards(null, true);

        // "Farmer Cards (342) ->" button text kuda update cheyadaniki
        let totalLands = 0;
        mergedForPage.forEach(f => {
            totalLands += Array.isArray(f.lands) ? f.lands.length : 0;
        });
        const fcEl = document.getElementById("farmerCount");
        const lcEl = document.getElementById("landCount");
        if (fcEl) fcEl.innerText = String(mergedForPage.length);
        if (lcEl) lcEl.innerText = String(totalLands);

        document.querySelectorAll("button, a").forEach(el => {
            const t = (el.textContent || "").trim();
            if (/^farmer cards\s*\(\d+\)\s*→?$/i.test(t)) {
                el.textContent = `Farmer Cards (${mergedForPage.length}) →`;
            }
        });
    }

    async function replaceClusterInFirebaseAndUI(file, onProg) {
        if (!file) throw new Error("Excel file select cheyandi.");
        if (typeof XLSX === "undefined") throw new Error("XLSX library load avaledhu.");

        const buf = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
        const cMap = parseExcelByCluster(rows);
        const entries = Array.from(cMap.entries());
        if (entries.length === 0) throw new Error("Excel lo valid Cluster Name data ledhu.");

        let activeCKey = "";
        try {
            const sRaw = sessionStorage.getItem("nbl_active_cluster_session_v1") || localStorage.getItem("nbl_active_cluster_session_v1");
            if (sRaw) {
                const sObj = JSON.parse(sRaw);
                activeCKey = cleanCKey(sObj && sObj.clusterKey);
            }
        } catch (_) {}

        let done = 0;
        for (const [cKey, list] of entries) {
            const label = (list[0] && list[0].cluster) || cKey;
            const totalAcres = list.reduce((sum, f) => sum + (f.lands || []).reduce((ls, l) => ls + (parseFloat(l.area) || 0), 0), 0);

            const existingRes = await fetch(`${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json?t=${Date.now()}`);
            const existingRaw = existingRes.ok ? await existingRes.json() : null;
            const existingList = Array.isArray(existingRaw)
                ? existingRaw
                : existingRaw && typeof existingRaw === "object"
                    ? Object.values(existingRaw)
                    : [];
            const mergedList = (typeof mergeFarmerRecords === "function")
                ? mergeFarmerRecords(existingList, list)
                : list;
            const mergedTotalAcres = mergedList.reduce((sum, f) => sum + (f.lands || []).reduce((ls, l) => ls + (parseFloat(l.area) || 0), 0), 0);

            await fetch(`${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(mergedList)
            });

            await fetch(`${DB_URL}/clusters/${encodeURIComponent(cKey)}.json`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clusterKey: cKey,
                    cluster: label,
                    name: label,
                    farmersCount: mergedList.length,
                    totalAcres: Number(mergedTotalAcres.toFixed(2)),
                    farmers: mergedList,
                    updatedAt: new Date().toISOString()
                })
            });

            if (activeCKey && activeCKey === cKey) {
                applyFarmersToPage(mergedList);
            }

            done++;
            if (typeof onProg === "function") onProg(done, entries.length, `${cKey} (${list.length} farmers)`);
        }

        // Active cluster excel lo lekapothe kani first cluster unte dani nundi kuda refresh cheyyadam
        if (!activeCKey && entries[0]) {
            applyFarmersToPage(entries[0][1]);
        }

        return entries.length;
    }

    document.addEventListener("click", function (e) {
        const btn = e.target && e.target.closest ? e.target.closest("#cBulkUploadBtn") : null;
        if (!btn) return;

        // Existing listener tho conflict rakunda capture lo intercept chesi fresh upload run chestham
        e.preventDefault();
        e.stopImmediatePropagation();

        const fileInput = document.getElementById("cBulkExcelInput");
        const msgEl = document.getElementById("cBulkProgressMsg");
        if (!fileInput || !fileInput.files || !fileInput.files[0]) {
            if (msgEl) {
                msgEl.style.color = "#dc2626";
                msgEl.textContent = "Munduga Excel file select cheyandi.";
            }
            return;
        }

        btn.disabled = true;
        btn.textContent = "Uploading...";
        if (msgEl) {
            msgEl.style.color = "#0f766e";
            msgEl.textContent = "Kotha Excel data update chesthondi...";
        }

        replaceClusterInFirebaseAndUI(fileInput.files[0], (done, tot, info) => {
            if (msgEl) msgEl.textContent = `Updated ${done}/${tot} clusters (${info})...`;
        }).then((tot) => {
            if (msgEl) {
                msgEl.style.color = "#15803d";
                msgEl.textContent = `Poorthayindi! ${tot} clusters update ayyayi. Login screen close chesi chudandi.`;
            }
            const loginOverlay = document.getElementById("nblClusterLoginScreen");
            if (loginOverlay) loginOverlay.style.display = "none";
        }).catch((err) => {
            if (msgEl) {
                msgEl.style.color = "#dc2626";
                msgEl.textContent = err.message || "Upload fail ayyindi.";
            }
        }).finally(() => {
            btn.disabled = false;
            btn.textContent = "Upload All Clusters (FA + Admin + Kata)";
        });
    }, true);
})()
function bindHarvestButtons() {
  document.querySelectorAll("button[data-ps-map='1']").forEach((b) => {
    const box = b.closest("#kataSlipsList, #clusterKataSection, .kata-card, .kata-slip");
    const boxText = ((box && (box.innerText || box.textContent)) || "").toLowerCase();
    if (box || boxText.includes("link to harvest") || boxText.includes("kata wt")) {
      b.remove();
    }
  });

  document.querySelectorAll("button").forEach((btn) => {
    if (!btn || !btn.parentNode) return;
    if (btn.closest("#psPlotModal, #nblTurfModal, #kataSlipsList, #clusterKataSection, .kata-card, .kata-slip")) return;
    if (btn.dataset.psMap === "1" || btn.dataset.psBound === "1") return;

    const container = btn.closest(".kata-card, .kata-slip") || btn.parentElement;
    const containerText = ((container && (container.innerText || container.textContent)) || "").toLowerCase();
    if (containerText.includes("link to harvest") || containerText.includes("kata wt")) return;

    const txt = (btn.innerText || btn.textContent || "").trim().toLowerCase();
    if (txt !== "harvest" && !txt.endsWith("harvest")) return;

    if (btn.parentNode.querySelector("button[data-ps-map='1']")) {
      btn.dataset.psBound = "1";
      return;
    }

    const oc = btn.getAttribute("onclick") || "";
    const idxMatch = oc.match(/(\d+)\s*,\s*(\d+)/);
    const fIdx = idxMatch ? Number(idxMatch[1]) : Number(btn.dataset.fidx || 0);
    const lIdx = idxMatch ? Number(idxMatch[2]) : Number(btn.dataset.lidx || 0);

    btn.dataset.psBound = "1";

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.dataset.psMap = "1";
    mapBtn.innerHTML = "🗺️<br>Map";
    mapBtn.style.cssText =
      "display:inline-flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;" +
      "background:#eff6ff!important;color:#1d4ed8!important;border:1px solid #93c5fd!important;" +
      "padding:6px 10px!important;border-radius:6px!important;cursor:pointer!important;" +
      "font-size:11px!important;font-weight:700!important;line-height:1.15!important;margin-left:6px!important;width:auto!important;min-width:52px!important;";

    mapBtn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof window.openPlotMap === "function") {
        window.openPlotMap(fIdx, lIdx);
      }
    };

    btn.parentNode.insertBefore(mapBtn, btn.nextSibling);
  });
}

(function () {
  if (window.__NBL_MAP_FIXED_V15__) return;
  window.__NBL_MAP_FIXED_V15__ = true;

  const PLOT_COLOR_KEY = "nbl_oilpalm_plot_color";
  const BOUND_COLOR_KEY = "nbl_main_bound_color";
  const LAYER_KEY = "nbl_gmap_layer_mode";

  const st = {
    fIdx: 0,
    lIdx: 0,
    plotKey: "default_plot",
    map: null,
    activeMode: null,
    layerMode: localStorage.getItem(LAYER_KEY) || "hybrid",
    tempPoints: [],
    tempMarkers: [],
    tempPolygon: null,
    savedLayers: [],
    userMarker: null,
    mainBoundary: null,
    plots: [],
    editingTarget: null,
    editHandles: [],
    editMidHandles: [],
    editPreviewPolygon: null,
    selectedVertexIdx: null,
    plotColor: localStorage.getItem(PLOT_COLOR_KEY) || "#1b5e20",
    boundColor: localStorage.getItem(BOUND_COLOR_KEY) || "#00f5d4"
  };

  function hideDuplicateModals() {
    const oldModal = document.getElementById("psPlotModal");
    if (oldModal) oldModal.style.display = "none";
  }

  function normalizeLatLngs(pts) {
    if (!Array.isArray(pts)) return [];
    return pts
      .map((p) => {
        if (Array.isArray(p) && p.length >= 2) {
          const a = Number(p[0]);
          const b = Number(p[1]);
          if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
          if (a > 60 && a < 100 && b > 5 && b < 40) return [b, a];
          return [a, b];
        }
        if (p && typeof p === "object") {
          const lat = Number(p.lat ?? p.latitude);
          const lng = Number(p.lng ?? p.lon ?? p.longitude);
          if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
        }
        return null;
      })
      .filter(Boolean);
  }

  function ensureCssAndLibs(done) {
    if (!document.getElementById("tmCssV15")) {
      const s = document.createElement("style");
      s.id = "tmCssV15";
      s.textContent = `
        #nblTurfModal * { box-sizing: border-box; font-family: "Google Sans", Roboto, system-ui, -apple-system, sans-serif; }
        #nblTurfModal .tm-tabs {
          display:flex; align-items:center; background:#0f291e; padding:6px 8px; gap:6px; flex-shrink:0;
        }
        #nblTurfModal .tm-tab {
          flex:1 1 0; min-width:0; height:38px; padding:0 10px; border-radius:8px; border:none;
          font-size:12.5px; font-weight:700; background:#1e4635; color:#ecfdf5; cursor:pointer;
          display:inline-flex; align-items:center; justify-content:center; gap:5px; white-space:nowrap;
        }
        #nblTurfModal .tm-tab.active { background:#ffb703; color:#111827; }
        #nblTurfModal .tm-close {
          flex:0 0 42px !important; width:42px !important; height:38px !important; padding:0 !important;
          border-radius:8px; border:none; background:#ef4444; color:#fff; font-size:16px; font-weight:700;
          cursor:pointer; display:inline-flex; align-items:center; justify-content:center;
        }
        #nblTurfModal .tm-slide { display:none; flex:1; min-height:0; flex-direction:column; overflow-y:auto; width:100%; }
        #nblTurfModal .tm-slide.active { display:flex; }
        #nblTurfModal .tm-top-bar {
          background:#16382b; color:#fff; padding:6px 8px; display:flex; flex-wrap:nowrap;
          gap:5px; align-items:center; overflow-x:auto; scrollbar-width:none; flex-shrink:0;
        }
        #nblTurfModal .tm-top-bar::-webkit-scrollbar { display:none; }
        #nblTurfModal .tm-top-bar button {
          padding:6px 8px; font-size:11px; border-radius:6px; border:none;
          font-weight:700; cursor:pointer; width:auto!important; white-space:nowrap; flex-shrink:0;
        }
        #nblTurfModal .tm-active-mode { outline:2px solid #fff; box-shadow:0 0 0 2px #ffb703; }
        #nblTurfModal .tm-colors {
          display:inline-flex; align-items:center; gap:4px; margin-left:auto; flex-shrink:0;
          background:rgba(255,255,255,0.12); padding:3px 5px; border-radius:6px;
        }
        #nblTurfModal .tm-colors input[type="color"] {
          width:22px; height:22px; padding:0; border:1px solid #fff; border-radius:4px; cursor:pointer; background:none;
        }
        #nblTurfModal .tm-edit-bar {
          background:#fef3c7; color:#78350f; padding:6px 10px; display:none; gap:8px;
          align-items:center; justify-content:space-between; flex-wrap:wrap;
          border-bottom:1px solid #fde68a; font-size:12px; font-weight:700; flex-shrink:0;
        }
        #nblTurfModal .tm-bottom-bar {
          background:#ffffff; padding:7px 10px; border-top:1px solid #e5e7eb;
          display:flex; gap:8px; align-items:center; justify-content:space-between; font-size:12px; flex-shrink:0;
        }
        #nblTurfModal .tm-layer-pill {
          position:absolute; top:10px; right:10px; z-index:500;
          display:flex; gap:4px; background:rgba(15,23,42,0.86); padding:4px; border-radius:8px;
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
        }
        #nblTurfModal .tm-layer-pill button {
          border:none; border-radius:6px; padding:5px 8px; font-size:11px; font-weight:700;
          background:transparent; color:#e2e8f0; cursor:pointer; width:auto!important;
        }
        #nblTurfModal .tm-layer-pill button.active { background:#ffffff; color:#0f172a; }
        #nblTurfModal .tm-card {
          background:#fff; margin:10px; padding:12px; border-radius:10px;
          box-shadow:0 2px 6px rgba(0,0,0,0.08); overflow:hidden;
        }
        #nblTurfModal .tm-bound-row {
          display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
        }
        #nblTurfModal table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:12.5px; }
        #nblTurfModal th:nth-child(1), #nblTurfModal td:nth-child(1) { width:42%; }
        #nblTurfModal th:nth-child(2), #nblTurfModal td:nth-child(2) { width:22%; white-space:nowrap; }
        #nblTurfModal th:nth-child(3), #nblTurfModal td:nth-child(3) { width:36%; text-align:right; }
        #nblTurfModal th, #nblTurfModal td { border-bottom:1px solid #eee; padding:8px 4px; vertical-align:middle; }
        #nblTurfModal .tm-act-group {
          display:inline-flex; align-items:center; justify-content:flex-end; gap:4px; max-width:100%;
        }
        #nblTurfModal .tm-act-btn {
          width:32px !important; min-width:32px !important; max-width:32px !important;
          height:30px !important; padding:0 !important; border-radius:6px !important;
          font-size:13px !important; line-height:1 !important;
          display:inline-flex !important; align-items:center !important; justify-content:center !important;
          flex:0 0 32px !important; cursor:pointer;
        }
        .tm-color-dot { display:inline-block; width:13px; height:13px; border-radius:50%; margin-right:6px; vertical-align:middle; border:1px solid #444; }
        .tm-badge-bound { background:#e0f2fe; color:#075985; padding:4px 8px; border-radius:6px; font-weight:700; font-size:12px; }
        .tm-edit-handle {
          background:#ffffff; border:3px solid #dc2626; border-radius:50%;
          width:24px; height:24px; box-shadow:0 2px 6px rgba(0,0,0,0.6); touch-action:none; cursor:grab;
        }
        .tm-edit-handle.selected { background:#ffb703; border-color:#0f172a; transform:scale(1.16); }
        .tm-mid-handle {
          background:rgba(255,255,255,0.96); border:2px solid #0284c7; border-radius:50%;
          width:16px; height:16px; box-shadow:0 1px 4px rgba(0,0,0,0.45); touch-action:none; cursor:pointer;
        }
        .tm-area-label {
          background:rgba(15,23,42,0.78); color:#fff; border:1px solid rgba(255,255,255,0.65);
          border-radius:6px; padding:2px 6px; font-size:11px; font-weight:700; white-space:nowrap;
          box-shadow:0 1px 4px rgba(0,0,0,0.4);
        }
      `;
      document.head.appendChild(s);
    }

    if (!document.getElementById("tmLeafletCssV15")) {
      const l = document.createElement("link");
      l.id = "tmLeafletCssV15";
      l.rel = "stylesheet";
      l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(l);
    }

    function loadJs(id, url, okFn, next) {
      if (okFn()) return next(true);
      let sc = document.getElementById(id);
      if (!sc) {
        sc = document.createElement("script");
        sc.id = id;
        sc.src = url;
        sc.onload = () => setTimeout(() => next(okFn()), 50);
        sc.onerror = () => next(false);
        document.head.appendChild(sc);
      } else {
        const timer = setInterval(() => {
          if (okFn()) { clearInterval(timer); next(true); }
        }, 100);
        setTimeout(() => { clearInterval(timer); next(okFn()); }, 5000);
      }
    }

    loadJs("tmLeafletJsV15", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", () => Boolean(window.L && window.L.map), (r1) => {
      if (!r1) return done(false);
      loadJs("tmTurfJsV15", "https://cdn.jsdelivr.net/npm/@turf/turf@6/turf.min.js", () => Boolean(window.turf && window.turf.polygon), (r2) => {
        done(r1 && r2);
      });
    });
  }

  function calcMetrics(latlngs) {
    const pts = normalizeLatLngs(latlngs);
    if (pts.length < 3 || !window.turf) {
      return { sqMeters: 0, acres: 0, centerLat: 0, centerLng: 0 };
    }
    const coords = pts.map((p) => [p[1], p[0]]);
    coords.push(coords[0]);
    const poly = window.turf.polygon([coords]);
    const sqMeters = window.turf.area(poly);
    const acres = +(sqMeters / 4046.8564224).toFixed(3);
    const center = window.turf.center(poly).geometry.coordinates;
    return { sqMeters: +sqMeters.toFixed(2), acres, centerLat: +center[1].toFixed(6), centerLng: +center[0].toFixed(6) };
  }

  function getTargetCenter(targetPlotId = null) {
    if (targetPlotId) {
      const p = st.plots.find((item) => item.id === targetPlotId);
      if (p) {
        if (p.centerLat && p.centerLng) return { lat: p.centerLat, lng: p.centerLng };
        const m = calcMetrics(p.points);
        if (m.centerLat && m.centerLng) return { lat: m.centerLat, lng: m.centerLng };
      }
    }
    if (st.mainBoundary) {
      if (st.mainBoundary.centerLat && st.mainBoundary.centerLng) return { lat: st.mainBoundary.centerLat, lng: st.mainBoundary.centerLng };
      const m = calcMetrics(st.mainBoundary.points);
      if (m.centerLat && m.centerLng) return { lat: m.centerLat, lng: m.centerLng };
    }
    if (st.plots.length) {
      const p0 = st.plots[0];
      if (p0.centerLat && p0.centerLng) return { lat: p0.centerLat, lng: p0.centerLng };
      const m = calcMetrics(p0.points);
      if (m.centerLat && m.centerLng) return { lat: m.centerLat, lng: m.centerLng };
    }
    return null;
  }

  function openInGoogleMaps(targetPlotId = null) {
    const dest = getTargetCenter(targetPlotId);
    if (!dest) {
      const status = document.getElementById("tmStatusText");
      if (status) status.textContent = "ముందు Plot లేదా Boundary సేవ్ చేయండి";
      return;
    }
    const queryUrl = `https://www.google.com/maps/search/?api=1&query=${dest.lat},${dest.lng}`;
    if (!navigator.geolocation) {
      window.open(queryUrl, "_blank", "noopener");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${pos.coords.latitude},${pos.coords.longitude}&destination=${dest.lat},${dest.lng}&travelmode=driving`;
        window.open(dirUrl, "_blank", "noopener");
      },
      () => window.open(queryUrl, "_blank", "noopener"),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 15000 }
    );
  }

  function applyGoogleMapLayer(mode) {
    if (!st.map || !window.L) return;
    st.layerMode = mode || "hybrid";
    localStorage.setItem(LAYER_KEY, st.layerMode);

    if (st._baseLayer) st.map.removeLayer(st._baseLayer);
    if (st._labelLayer) st.map.removeLayer(st._labelLayer);

    const gSat = L.tileLayer("https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", { maxZoom: 20, maxNativeZoom: 20 });
    const gHybrid = L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", { maxZoom: 20, maxNativeZoom: 20 });
    const gRoad = L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", { maxZoom: 20, maxNativeZoom: 20 });
    const esriSat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 20, maxNativeZoom: 18 });
    const gLabels = L.tileLayer("https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}", { maxZoom: 20, maxNativeZoom: 20 });

    const base = st.layerMode === "road" ? gRoad : st.layerMode === "satellite" ? gSat : gHybrid;
    base.on("tileerror", () => {
      if (st.map && !st.map.hasLayer(esriSat)) {
        st.map.removeLayer(base);
        esriSat.addTo(st.map);
        if (st.layerMode === "hybrid") gLabels.addTo(st.map);
      }
    });
    base.addTo(st.map);
    st._baseLayer = base;
    st._labelLayer = null;

    document.querySelectorAll("#nblTurfModal .tm-layer-pill button").forEach((b) => {
      b.classList.toggle("active", b.dataset.layer === st.layerMode);
    });
  }

  function saveToStorage() {
    const payload = { mainBoundary: st.mainBoundary, plots: st.plots, plotColor: st.plotColor, boundColor: st.boundColor };
    try { localStorage.setItem("nbl_turf_plot_" + st.plotKey, JSON.stringify(payload)); } catch (_) {}
    if (typeof farmers !== "undefined" && Array.isArray(farmers)) {
      const f = farmers[st.fIdx];
      const l = f && Array.isArray(f.lands) ? f.lands[st.lIdx] : null;
      if (l) {
        l.mapData = Object.assign({}, payload, { updatedAt: new Date().toISOString() });
        if (typeof saveData === "function") saveData();
      }
    }
  }

  function loadFromStorage() {
    st.mainBoundary = null;
    st.plots = [];
    const f = typeof farmers !== "undefined" && Array.isArray(farmers) ? farmers[st.fIdx] : null;
    const l = f && Array.isArray(f.lands) ? f.lands[st.lIdx] : null;
    let data = l && l.mapData && typeof l.mapData === "object" ? l.mapData : null;
    if (!data || (!data.mainBoundary && !Array.isArray(data.plots))) {
      try { data = JSON.parse(localStorage.getItem("nbl_turf_plot_" + st.plotKey) || "null"); } catch (_) {}
    }
    if (data) {
      if (data.mainBoundary && Array.isArray(data.mainBoundary.points)) {
        st.mainBoundary = Object.assign({}, data.mainBoundary, { points: normalizeLatLngs(data.mainBoundary.points) });
      }
      if (Array.isArray(data.plots)) {
        st.plots = data.plots.map((p) => Object.assign({}, p, { points: normalizeLatLngs(p.points) }));
      }
      if (data.plotColor) st.plotColor = data.plotColor;
      if (data.boundColor) st.boundColor = data.boundColor;
    }
  }

  function goToSlide(num) {
    [1, 2].forEach((n) => {
      const sl = document.getElementById("tmSlide" + n);
      const tb = document.getElementById("tmTab" + n);
      if (sl) sl.classList.toggle("active", n === num);
      if (tb) tb.classList.toggle("active", n === num);
    });
    if (num === 1 && st.map) {
      setTimeout(() => { st.map.invalidateSize(); updateBadge(); renderAll(); }, 120);
    } else if (num === 2) {
      renderAll();
    }
  }

  function clearTemp() {
    st.tempPoints = [];
    st.tempMarkers.forEach((m) => st.map && st.map.removeLayer(m));
    st.tempMarkers = [];
    if (st.tempPolygon && st.map) { st.map.removeLayer(st.tempPolygon); st.tempPolygon = null; }
  }

  function updateBadge() {
    const badge = document.getElementById("tmModeBadge");
    const bBtn = document.getElementById("tmBtnBound");
    const cBtn = document.getElementById("tmBtnPlot");
    if (bBtn) bBtn.classList.toggle("tm-active-mode", st.activeMode === "boundary");
    if (cBtn) cBtn.classList.toggle("tm-active-mode", st.activeMode === "crop");
    if (!badge) return;
    if (st.editingTarget) badge.textContent = "Mode: Edges Edit";
    else if (st.activeMode === "boundary") badge.textContent = "Drawing: Boundary";
    else if (st.activeMode === "crop") badge.textContent = "Drawing: Oil Palm";
    else badge.textContent = "Mode: Off";
  }

  function drawTempShape() {
    if (!st.map || !window.L) return;
    if (st.tempPolygon) { st.map.removeLayer(st.tempPolygon); st.tempPolygon = null; }
    if (st.tempPoints.length >= 2) {
      st.tempPolygon = L.polygon(st.tempPoints, {
        color: st.activeMode === "boundary" ? st.boundColor : "#ffffff",
        weight: st.activeMode === "boundary" ? 3.5 : 2.5,
        dashArray: st.activeMode === "boundary" ? "8, 6" : undefined,
        fill: st.activeMode === "crop",
        fillColor: st.plotColor,
        fillOpacity: 0.42
      }).addTo(st.map);
    }
  }

  function toggleMode(mode) {
    cancelEdgeEdit(false);
    clearTemp();
    st.activeMode = st.activeMode === mode ? null : mode;
    const status = document.getElementById("tmStatusText");
    if (status) {
      status.textContent =
        st.activeMode === "boundary" ? "Main Boundary పాయింట్లు నొక్కండి" :
        st.activeMode === "crop" ? "Oil Palm ప్లాట్ పాయింట్లు నొక్కండి" :
        "గీయడం ఆగింది";
    }
    updateBadge();
    renderAll();
  }

  function undoPoint() {
    if (!st.tempPoints.length) return;
    st.tempPoints.pop();
    const m = st.tempMarkers.pop();
    if (m && st.map) st.map.removeLayer(m);
    drawTempShape();
  }

  function saveCurrentShape() {
    if (st.activeMode !== "boundary" && st.activeMode !== "crop") return;
    if (st.tempPoints.length < 3) {
      document.getElementById("tmStatusText").textContent = "కనీసం 3 పాయింట్లు నొక్కి Save చేయండి";
      return;
    }
    const metrics = calcMetrics(st.tempPoints);
    if (st.activeMode === "boundary") {
      st.mainBoundary = Object.assign({ name: "Main Field Boundary", points: st.tempPoints.slice(), color: st.boundColor }, metrics);
    } else {
      st.plots.push(Object.assign({ id: Date.now(), crop: "Oil Palm", color: st.plotColor, points: st.tempPoints.slice() }, metrics));
    }
    saveToStorage();
    clearTemp();
    st.activeMode = null;
    updateBadge();
    renderAll();
    document.getElementById("tmStatusText").textContent = `సేవ్ అయింది! (${metrics.acres.toFixed(2)} Acres)`;
  }

  function updateEditStatus() {
    const el = document.getElementById("tmEditStatus");
    const delBtn = document.getElementById("tmEditDeletePtBtn");
    if (!st.editingTarget || !el) return;
    const live = calcMetrics(st.editingTarget.points);
    const selTxt = st.selectedVertexIdx !== null ? ` • Pt #${st.selectedVertexIdx + 1}` : "";
    el.textContent = `Edges Edit: ${live.acres.toFixed(2)} Ac (${st.editingTarget.points.length} pts${selTxt})`;
    if (delBtn) delBtn.disabled = st.editingTarget.points.length <= 3;
  }

  function redrawEditHandles() {
    st.editHandles.forEach((h) => st.map && st.map.removeLayer(h));
    st.editHandles = [];
    st.editMidHandles.forEach((h) => st.map && st.map.removeLayer(h));
    st.editMidHandles = [];
    if (st.editPreviewPolygon && st.map) { st.map.removeLayer(st.editPreviewPolygon); st.editPreviewPolygon = null; }
    if (!st.editingTarget || !st.map) return;

    const pts = st.editingTarget.points;
    if (st.selectedVertexIdx === null || st.selectedVertexIdx >= pts.length) st.selectedVertexIdx = pts.length ? 0 : null;

    st.editPreviewPolygon = L.polygon(pts, {
      color: "#ffbe0b", weight: 3.5, dashArray: "6, 4",
      fill: !st.editingTarget.isBoundary, fillColor: st.editingTarget.color, fillOpacity: st.editingTarget.isBoundary ? 0 : 0.35
    }).addTo(st.map);

    pts.forEach((pt, idx) => {
      const icon = L.divIcon({
        className: "",
        html: `<div class="tm-edit-handle ${st.selectedVertexIdx === idx ? "selected" : ""}"></div>`,
        iconSize: [24, 24], iconAnchor: [12, 12]
      });
      const handle = L.marker(pt, { icon, draggable: true, zIndexOffset: 1000 }).addTo(st.map);
      handle.on("dragstart", () => {
        st.selectedVertexIdx = idx;
        if (st.map && st.map.dragging) st.map.dragging.disable();
        updateEditStatus();
      });
      handle.on("drag", (e) => {
        const pos = e.target.getLatLng();
        st.editingTarget.points[idx] = [pos.lat, pos.lng];
        if (st.editPreviewPolygon) st.editPreviewPolygon.setLatLngs(st.editingTarget.points);
        updateEditStatus();
      });
      handle.on("dragend", () => {
        if (st.map && st.map.dragging) st.map.dragging.enable();
        redrawEditHandles();
      });
      handle.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        st.selectedVertexIdx = idx;
        redrawEditHandles();
      });
      st.editHandles.push(handle);

      const nextPt = pts[(idx + 1) % pts.length];
      const midPt = [(pt[0] + nextPt[0]) / 2, (pt[1] + nextPt[1]) / 2];
      const midIcon = L.divIcon({ className: "", html: '<div class="tm-mid-handle" title="Add point"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });
      const midMarker = L.marker(midPt, { icon: midIcon, draggable: false, zIndexOffset: 900 }).addTo(st.map);
      midMarker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        st.editingTarget.points.splice(idx + 1, 0, midPt);
        st.selectedVertexIdx = idx + 1;
        redrawEditHandles();
      });
      st.editMidHandles.push(midMarker);
    });
    updateEditStatus();
  }

  function deleteSelectedVertex() {
    if (!st.editingTarget || st.editingTarget.points.length <= 3) return;
    const idx = st.selectedVertexIdx !== null ? st.selectedVertexIdx : st.editingTarget.points.length - 1;
    st.editingTarget.points.splice(idx, 1);
    st.selectedVertexIdx = Math.max(0, idx - 1);
    redrawEditHandles();
  }

  function startEdgeEdit(type, plotId = null) {
    goToSlide(1);
    cancelEdgeEdit(false);
    clearTemp();
    st.activeMode = null;

    if (type === "boundary" && st.mainBoundary) {
      st.editingTarget = { type: "boundary", id: null, points: st.mainBoundary.points.map((p) => p.slice()), color: st.boundColor, isBoundary: true };
    } else if (type === "crop") {
      const found = st.plots.find((p) => p.id === plotId);
      if (!found) return;
      st.editingTarget = { type: "crop", id: plotId, points: found.points.map((p) => p.slice()), color: st.plotColor, isBoundary: false };
    } else return;

    st.selectedVertexIdx = 0;
    st.map.closePopup();
    document.getElementById("tmEditBar").style.display = "flex";
    updateBadge();
    setTimeout(() => {
      st.map.invalidateSize();
      const b = L.polygon(st.editingTarget.points).getBounds();
      if (b.isValid()) st.map.fitBounds(b, { padding: [45, 45] });
      redrawEditHandles();
    }, 100);
  }

  function saveEdgeEdit() {
    if (!st.editingTarget) return;
    const metrics = calcMetrics(st.editingTarget.points);
    if (st.editingTarget.type === "boundary" && st.mainBoundary) {
      st.mainBoundary.points = st.editingTarget.points.map((p) => p.slice());
      Object.assign(st.mainBoundary, metrics);
    } else if (st.editingTarget.type === "crop") {
      const idx = st.plots.findIndex((p) => p.id === st.editingTarget.id);
      if (idx !== -1) {
        st.plots[idx].points = st.editingTarget.points.map((p) => p.slice());
        Object.assign(st.plots[idx], metrics);
      }
    }
    saveToStorage();
    cancelEdgeEdit(false);
    renderAll();
    document.getElementById("tmStatusText").textContent = `Edges సేవ్ అయ్యాయి! (${metrics.acres.toFixed(2)} Acres)`;
  }

  function cancelEdgeEdit(shouldRender = true) {
    st.editHandles.forEach((h) => st.map && st.map.removeLayer(h));
    st.editHandles = [];
    st.editMidHandles.forEach((h) => st.map && st.map.removeLayer(h));
    st.editMidHandles = [];
    if (st.editPreviewPolygon && st.map) { st.map.removeLayer(st.editPreviewPolygon); st.editPreviewPolygon = null; }
    if (st.map && st.map.dragging) st.map.dragging.enable();
    st.editingTarget = null;
    st.selectedVertexIdx = null;
    const eb = document.getElementById("tmEditBar");
    if (eb) eb.style.display = "none";
    updateBadge();
    if (shouldRender) renderAll();
  }

  function deleteBoundary() {
    if (!confirm("Main Boundary తొలగించాలా?")) return;
    st.mainBoundary = null;
    saveToStorage();
    renderAll();
  }

  function deletePlot(plotId) {
    if (!confirm("ఈ Oil Palm ప్లాట్ తొలగించాలా?")) return;
    st.plots = st.plots.filter((p) => p.id !== plotId);
    saveToStorage();
    if (st.map) st.map.closePopup();
    renderAll();
  }

  function focusPlot(plotId) {
    const plot = st.plots.find((p) => p.id === plotId);
    if (!plot || !st.map) return;
    goToSlide(1);
    setTimeout(() => { st.map.invalidateSize(); st.map.fitBounds(L.polygon(plot.points).getBounds(), { padding: [30, 30] }); }, 120);
  }

  function renderAll() {
    if (st.map) { st.savedLayers.forEach((l) => st.map.removeLayer(l)); st.savedLayers = []; }
    const bInfo = document.getElementById("tmBoundaryInfo");
    if (st.mainBoundary && st.map) {
      const bLayer = L.polygon(st.mainBoundary.points, { color: st.boundColor, weight: 3.5, fill: false, interactive: st.activeMode === null && !st.editingTarget }).addTo(st.map);
      bLayer.bindPopup(
        `<b>Main Boundary</b><br>${st.mainBoundary.acres.toFixed(2)} Acres<br><br>` +
        `<button onclick="window.__tmGmaps()" style="background:#16a34a;color:#fff;padding:5px 8px;border-radius:4px;border:none;font-weight:700;cursor:pointer;margin-right:4px;">🧭 Google Maps</button>` +
        `<button onclick="window.__tmEditBound()" style="background:#ffb703;color:#000;padding:5px 8px;border-radius:4px;border:none;font-weight:700;cursor:pointer;">🔧 Edges</button>`
      );
      st.savedLayers.push(bLayer);
      if (bInfo) {
        bInfo.innerHTML =
          `<div class="tm-bound-row">` +
            `<span class="tm-badge-bound"><span class="tm-color-dot" style="background:${st.boundColor}"></span>Main Boundary: ${st.mainBoundary.acres.toFixed(2)} Acres</span>` +
            `<div class="tm-act-group">` +
              `<button type="button" class="tm-act-btn" onclick="window.__tmGmaps()" style="background:#dcfce7;color:#166534;border:1px solid #86efac;" title="Google Maps">🧭</button>` +
              `<button type="button" class="tm-act-btn" onclick="window.__tmEditBound()" style="background:#fff3cd;color:#000;border:1px solid #ffca2c;" title="Edges Edit">🔧</button>` +
              `<button type="button" class="tm-act-btn" onclick="window.__tmDelBound()" style="background:#ffe5ec;color:#d90429;border:none;" title="Delete">🗑️</button>` +
            `</div>` +
          `</div>`;
      }
    } else if (bInfo) {
      bInfo.innerHTML = `<span style="color:#666;">Main Boundary ఇంకా గీయలేదు.</span>`;
    }

    const tbody = document.getElementById("tmSummaryBody");
    if (tbody) tbody.innerHTML = "";
    let totalAcres = 0;

    st.plots.forEach((plot, idx) => {
      totalAcres += plot.acres;
      if (st.map) {
        const layer = L.polygon(plot.points, { color: "#ffffff", weight: 2, fillColor: st.plotColor, fillOpacity: 0.48, interactive: st.activeMode === null && !st.editingTarget }).addTo(st.map);
        layer.bindPopup(
          `<b>Oil Palm Plot #${idx + 1}</b><br>${plot.acres.toFixed(2)} Acres<br><br>` +
          `<button onclick="window.__tmGmaps(${plot.id})" style="background:#16a34a;color:#fff;padding:5px 8px;border-radius:4px;border:none;font-weight:700;cursor:pointer;margin-right:4px;">🧭 Google Maps</button>` +
          `<button onclick="window.__tmEditPlot(${plot.id})" style="background:#ffb703;color:#000;padding:5px 8px;border-radius:4px;border:none;font-weight:700;cursor:pointer;">🔧 Edges</button>`
        );
        st.savedLayers.push(layer);

        const m = calcMetrics(plot.points);
        if (m.centerLat && m.centerLng) {
          const tag = L.marker([m.centerLat, m.centerLng], {
            interactive: false,
            icon: L.divIcon({ className: "", html: `<div class="tm-area-label">${plot.acres.toFixed(2)} ac</div>`, iconAnchor: [24, 10] })
          }).addTo(st.map);
          st.savedLayers.push(tag);
        }
      }
      if (tbody) {
        tbody.innerHTML +=
          `<tr>` +
            `<td><span class="tm-color-dot" style="background:${st.plotColor}"></span><a href="javascript:void(0)" onclick="window.__tmFocusPlot(${plot.id})" style="color:#1b4332;font-weight:700;text-decoration:none;">Oil Palm Plot #${idx + 1}</a></td>` +
            `<td><b>${plot.acres.toFixed(2)} ac</b></td>` +
            `<td style="text-align:right;">` +
              `<div class="tm-act-group">` +
                `<button type="button" class="tm-act-btn" onclick="window.__tmGmaps(${plot.id})" style="background:#dcfce7;color:#166534;border:1px solid #86efac;" title="Google Maps">🧭</button>` +
                `<button type="button" class="tm-act-btn" onclick="window.__tmEditPlot(${plot.id})" style="background:#fff3cd;color:#000;border:1px solid #ffca2c;" title="Edges Edit">🔧</button>` +
                `<button type="button" class="tm-act-btn" onclick="window.__tmDelPlot(${plot.id})" style="background:#ffe5ec;color:#d90429;border:none;" title="Delete">🗑️</button>` +
              `</div>` +
            `</td>` +
          `</tr>`;
      }
    });
    if (tbody && totalAcres > 0) {
      tbody.innerHTML += `<tr style="background:#e8f5e9;"><td><b>Total Oil Palm</b></td><td><b>${totalAcres.toFixed(2)} ac</b></td><td><b>${st.plots.length} plots</b></td></tr>`;
    }
  }

  window.__tmEditBound = () => startEdgeEdit("boundary");
  window.__tmDelBound = deleteBoundary;
  window.__tmEditPlot = (id) => startEdgeEdit("crop", id);
  window.__tmDelPlot = deletePlot;
  window.__tmFocusPlot = focusPlot;
  window.__tmGmaps = (id = null) => openInGoogleMaps(id);

  function ensureModal() {
    let modal = document.getElementById("nblTurfModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "nblTurfModal";
    modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(15,23,42,0.85);z-index:999999;flex-direction:column;";
    modal.innerHTML = `
      <div class="tm-tabs">
        <button class="tm-tab active" id="tmTab1" type="button">🗺️ Map</button>
        <button class="tm-tab" id="tmTab2" type="button">📊 Report &amp; Edit</button>
        <button class="tm-close" id="tmBtnClose" type="button" title="Close">✕</button>
      </div>
      <div class="tm-slide active" id="tmSlide1">
        <div class="tm-top-bar">
          <button id="tmBtnGps" type="button" style="background:#2d6a4f;color:#fff;">📍 GPS</button>
          <button id="tmBtnGmaps" type="button" style="background:#16a34a;color:#fff;">🧭 Google Maps</button>
          <button id="tmBtnBound" type="button" style="background:#00b4d8;color:#06283d;">🚧 Bound</button>
          <button id="tmBtnPlot" type="button" style="background:#ffb703;color:#111827;">🌴 Plot</button>
          <button id="tmBtnUndo" type="button" style="background:#e63946;color:#fff;">↩️ Undo</button>
          <button id="tmBtnSave" type="button" style="background:#0f766e;color:#fff;border:1px solid #fff;">✅ Save</button>
          <div class="tm-colors">
            <input type="color" id="tmPlotColor" value="${st.plotColor}" title="Plot Color">
            <input type="color" id="tmBoundColor" value="${st.boundColor}" title="Boundary Color">
          </div>
        </div>
        <div class="tm-edit-bar" id="tmEditBar">
          <span id="tmEditStatus">Edges drag చేసి సరిచేయండి...</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="tmEditDeletePtBtn" type="button" style="background:#dc2626;color:#fff;padding:4px 8px;border:none;border-radius:5px;font-weight:700;cursor:pointer;">🗑 Pt</button>
            <button id="tmEditSaveBtn" type="button" style="background:#16a34a;color:#fff;padding:4px 8px;border:none;border-radius:5px;font-weight:700;cursor:pointer;">💾 Save</button>
            <button id="tmEditCancelBtn" type="button" style="background:#6b7280;color:#fff;padding:4px 8px;border:none;border-radius:5px;font-weight:700;cursor:pointer;">✖ Cancel</button>
          </div>
        </div>
        <div id="tmMapBox" style="flex:1;min-height:240px;width:100%;position:relative;background:#1e293b;"></div>
        <div class="tm-bottom-bar">
          <span id="tmStatusText" style="font-weight:700;color:#14532d;">Bound లేదా Plot నొక్కి గీయండి</span>
          <span id="tmModeBadge" style="background:#dcfce7;color:#14532d;padding:3px 8px;border-radius:5px;font-weight:700;">Mode: Off</span>
        </div>
      </div>
      <div class="tm-slide" id="tmSlide2" style="background:#f1f5f9;">
        <div class="tm-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <b id="tmPlotHeading" style="color:#14532d;font-size:14px;">Oil Palm Report</b>
        </div>
        <div class="tm-card">
          <div id="tmBoundaryInfo" style="margin-bottom:10px;"></div>
          <table><thead><tr><th>Plot</th><th>Acres</th><th>Action</th></tr></thead><tbody id="tmSummaryBody"></tbody></table>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("tmTab1").onclick = () => goToSlide(1);
    document.getElementById("tmTab2").onclick = () => goToSlide(2);
    document.getElementById("tmBtnClose").onclick = () => { modal.style.display = "none"; };
    document.getElementById("tmBtnGps").onclick = () => st.map && st.map.locate({ setView: true, maxZoom: 18 });
    document.getElementById("tmBtnGmaps").onclick = () => openInGoogleMaps();
    document.getElementById("tmBtnBound").onclick = () => toggleMode("boundary");
    document.getElementById("tmBtnPlot").onclick = () => toggleMode("crop");
    document.getElementById("tmBtnUndo").onclick = undoPoint;
    document.getElementById("tmBtnSave").onclick = saveCurrentShape;
    document.getElementById("tmEditDeletePtBtn").onclick = deleteSelectedVertex;
    document.getElementById("tmEditSaveBtn").onclick = saveEdgeEdit;
    document.getElementById("tmEditCancelBtn").onclick = () => cancelEdgeEdit(true);
    document.getElementById("tmPlotColor").onchange = (e) => { st.plotColor = e.target.value; localStorage.setItem(PLOT_COLOR_KEY, st.plotColor); saveToStorage(); renderAll(); };
    document.getElementById("tmBoundColor").onchange = (e) => { st.boundColor = e.target.value; localStorage.setItem(BOUND_COLOR_KEY, st.boundColor); saveToStorage(); renderAll(); };
    return modal;
  }

  function mountMap() {
    const box = document.getElementById("tmMapBox");
    if (!box) return;
    box.innerHTML = `<div style="color:#fff;padding:20px;text-align:center;">Map load avuthondi...</div>`;
    ensureCssAndLibs((ok) => {
      if (!ok) {
        box.innerHTML = `<div style="color:#fca5a5;padding:20px;text-align:center;">Leaflet / Turf CDN load avaledhu.</div>`;
        return;
      }
      if (st.map && typeof st.map.remove === "function") { st.map.remove(); st.map = null; }
      st.userMarker = null;
      st._baseLayer = null;
      st._labelLayer = null;
      box.innerHTML = `
        <div id="tmLeafletMap" style="width:100%;height:100%;min-height:240px;"></div>
        <div class="tm-layer-pill" role="group" aria-label="Google Map Layers">
          <button type="button" data-layer="hybrid">Hybrid</button>
          <button type="button" data-layer="satellite">Satellite</button>
          <button type="button" data-layer="road">Map</button>
        </div>
      `;
      const map = L.map("tmLeafletMap", { maxZoom: 20, preferCanvas: true }).setView([16.9, 81.25], 15);
      st.map = map;

      box.querySelectorAll(".tm-layer-pill button").forEach((b) => {
        b.onclick = () => applyGoogleMapLayer(b.dataset.layer);
      });
      applyGoogleMapLayer(st.layerMode);

      map.on("locationfound", (e) => {
        if (st.userMarker) map.removeLayer(st.userMarker);
        st.userMarker = L.circleMarker(e.latlng, { radius: 7, color: "#fff", weight: 2, fillColor: "#2563eb", fillOpacity: 1 })
          .addTo(map).bindPopup("మీరు ఇక్కడ ఉన్నారు");
      });

      map.on("click", (e) => {
        if (st.editingTarget || (st.activeMode !== "boundary" && st.activeMode !== "crop")) return;
        const pt = [e.latlng.lat, e.latlng.lng];
        st.tempPoints.push(pt);
        st.tempMarkers.push(L.circleMarker(pt, { radius: 6, color: "#fff", weight: 2, fillColor: "#ff0000", fillOpacity: 1 }).addTo(map));
        drawTempShape();
        document.getElementById("tmStatusText").textContent = `Points: ${st.tempPoints.length}`;
      });

      [120, 350, 800].forEach((ms) => {
        setTimeout(() => {
          if (!st.map) return;
          st.map.invalidateSize();
          if (ms === 120) {
            renderAll();
            const boundsPts = st.mainBoundary ? st.mainBoundary.points : (st.plots[0] ? st.plots[0].points : null);
            if (boundsPts && boundsPts.length >= 2) st.map.fitBounds(L.polygon(boundsPts).getBounds(), { padding: [30, 30] });
            else st.map.locate({ setView: true, maxZoom: 17 });
          }
        }, ms);
      });
    });
  }

  window.openPlotMap = function (fIdx, lIdx) {
    hideDuplicateModals();
    const modal = ensureModal();
    const safeF = Number.isFinite(Number(fIdx)) ? Number(fIdx) : 0;
    const safeL = Number.isFinite(Number(lIdx)) ? Number(lIdx) : 0;
    const farmer = typeof farmers !== "undefined" && Array.isArray(farmers) ? farmers[safeF] : null;
    const land = farmer && Array.isArray(farmer.lands) ? farmer.lands[safeL] : null;
    st.fIdx = safeF; st.lIdx = safeL;
    st.plotKey = `${(farmer && farmer.owner) || "farmer_" + safeF}_${(land && land.landId) || "land_" + safeL}`.replace(/[^A-Za-z0-9_-]/g, "_");
    st.activeMode = null; st.editingTarget = null; st.selectedVertexIdx = null;
    clearTemp(); loadFromStorage();
    const heading = document.getElementById("tmPlotHeading");
    if (heading) heading.textContent = `Land ID: ${(land && land.landId) || "Plot"} | ${(farmer && farmer.name) || ""}`;
    goToSlide(1); updateBadge(); modal.style.display = "flex"; mountMap();
  };

  hideDuplicateModals();
  bindHarvestButtons();
  setInterval(() => {
    hideDuplicateModals();
    bindHarvestButtons();
  }, 1200);
})();
(function () {
  const DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";
  const SESSION_KEY = "nbl_active_cluster_session_v1";

  function getActiveClusterKey() {
    try {
      const raw =
        sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.clusterKey ? String(parsed.clusterKey).trim() : "";
    } catch (_) {
      return "";
    }
  }

  function clearClusterSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function renderTopBar(stateText, isCloud) {
    const cKey = getActiveClusterKey();
    if (!cKey) {
      // Login avvakunda unnapudu "Local • N/A (Offline)" bar kanipinchakunda hide chestham
      const oldBar = document.getElementById("nblActiveClusterBar");
      if (oldBar) oldBar.style.display = "none";
      return;
    }

    let bar = document.getElementById("nblActiveClusterBar");
    if (!bar && document.body) {
      bar = document.createElement("div");
      bar.id = "nblActiveClusterBar";
      document.body.prepend(bar);
    }
    if (!bar) return;

    bar.style.cssText =
      "display:flex!important;justify-content:space-between!important;align-items:center!important;" +
      "gap:8px!important;background:#0f172a!important;color:#fff!important;padding:6px 10px!important;" +
      "font-size:12px!important;flex-wrap:nowrap!important;";

    const badge = isCloud ? "🟢 Firebase" : "🟡 Local";
    let statusEl = document.getElementById("nblSyncStatusText");
    if (!statusEl) {
      statusEl = document.createElement("span");
      statusEl.id = "nblSyncStatusText";
      statusEl.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0;";
      bar.prepend(statusEl);
    }
    statusEl.innerHTML = `${badge} • Cl: <strong>${cKey}</strong> (${stateText})`;

    let btn = document.getElementById("nblSwitchClusterBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "nblSwitchClusterBtn";
      btn.type = "button";
      btn.textContent = "Logout";
      bar.appendChild(btn);
    } else {
      btn.textContent = "Logout";
    }

    // Compact size (global button width:100% ni override chesthundhi)
    btn.style.cssText =
      "width:auto!important;min-width:0!important;max-width:none!important;flex:0 0 auto!important;" +
      "background:#f59e0b!important;color:#0f172a!important;border:none!important;border-radius:6px!important;" +
      "padding:4px 10px!important;font-size:11.5px!important;font-weight:700!important;line-height:1.2!important;" +
      "cursor:pointer!important;white-space:nowrap!important;margin:0!important;";

    if (!btn.dataset.logoutBound) {
      btn.dataset.logoutBound = "1";
      btn.addEventListener("click", () => {
        clearClusterSession();
        bar.style.display = "none";
        const overlay = document.getElementById("nblClusterLoginScreen");
        if (overlay) {
          overlay.style.display = "flex";
        } else {
          location.reload();
        }
      });
    }
  }

  const origPush = window.__nblScheduleCloudPush;
  window.__nblScheduleCloudPush = async function () {
    const cKey = getActiveClusterKey();
    if (!cKey) return;
    renderTopBar("Syncing...", true);
    try {
      if (typeof origPush === "function") await origPush();
      const res = await fetch(
        `${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json?t=${Date.now()}`
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      renderTopBar("Synced", true);
    } catch (_) {
      renderTopBar("Offline", false);
    }
  };

  // saveData() already calls __nblScheduleCloudPush() internally — no duplicate wrapper needed.

  document.addEventListener("DOMContentLoaded", () => renderTopBar("Ready", true));
  setInterval(() => {
    const cKey = getActiveClusterKey();
    if (cKey) {
      const btn = document.getElementById("nblSwitchClusterBtn");
      if (!btn || btn.textContent !== "Logout") renderTopBar("Ready", true);
    }
  }, 1500);
})();
