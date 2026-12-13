// =========================================================
// OIL PALM HARVESTING & FIELD ACTIVITY MANAGEMENT SYSTEM
// =========================================================

function getTodayStr() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentMonthStr() {
    return getTodayStr().slice(0, 7); // YYYY-MM
}

function getCurrentTimeStr() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

function parseLocalDate(dateStr) {
    if (!dateStr) return new Date();
    let str = String(dateStr).trim();
    let parts = str.split('-');
    if (parts.length === 3) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return new Date(str);
}

function normalizeDateStr(dateInput) {
    if (!dateInput) return getTodayStr();
    let str = String(dateInput).trim();
    if (!isNaN(str) && Number(str) > 30000 && Number(str) < 60000) {
        let excelDate = new Date((Number(str) - 25569) * 86400 * 1000);
        let y = excelDate.getUTCFullYear();
        let m = String(excelDate.getUTCMonth() + 1).padStart(2, '0');
        let d = String(excelDate.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    if (str.includes('/') || (str.includes('-') && str.split('-')[0].length !== 4)) {
        let parts = str.split(/[\/\-]/);
        if (parts.length === 3) {
            let d = parts[0].padStart(2, '0');
            let m = parts[1].padStart(2, '0');
            let y = parts[2].length === 2 ? '20' + parts[2] : parts[2];
            return `${y}-${m}-${d}`;
        }
    }
    return str;
}

let farmers = JSON.parse(localStorage.getItem("nbl_farmers_data")) || JSON.parse(localStorage.getItem("farmersData")) || [];
let currentFAName = localStorage.getItem("nbl_current_fa_name") || "";

function getLandOldId(land) {
    if (!land) return '';
    return String(land.oldLandId || land.old_land_id || land['Old Land ID'] || '').trim();
}

function cleanupDuplicates() {
    if (!farmers || !Array.isArray(farmers) || farmers.length === 0) {
        farmers = [];
        return;
    }
    let cleanFarmersList = [];
    farmers.forEach(farmer => {
        let cleanOwner = String(farmer.owner || '').trim();
        let cleanName = String(farmer.name || '').trim().toLowerCase();
        let existing = cleanFarmersList.find(f => {
            let fOwner = String(f.owner || '').trim();
            if (cleanOwner && fOwner) return fOwner === cleanOwner;
            return cleanName && String(f.name || '').trim().toLowerCase() === cleanName;
        });
        if (!existing) {
            existing = {
                name: farmer.name || 'Unknown Farmer',
                owner: farmer.owner || '',
                sap: farmer.sap || '',
                supplierId: farmer.supplierId || farmer.sap || '',
                supplier: farmer.supplier || '',
                phone: farmer.phone || '',
                cluster: farmer.cluster || '',
                lands: [],
                generalVisits: farmer.generalVisits || [],
                fertilizerHistory: farmer.fertilizerHistory || [],
                fieldActivities: farmer.fieldActivities || []
            };
            cleanFarmersList.push(existing);
        } else {
            if (!existing.phone && farmer.phone) existing.phone = farmer.phone;
            if (!existing.cluster && farmer.cluster) existing.cluster = farmer.cluster;
            if (!existing.supplier && farmer.supplier) existing.supplier = farmer.supplier;
            if (!existing.supplierId && (farmer.supplierId || farmer.sap)) existing.supplierId = farmer.supplierId || farmer.sap;
            if (!existing.generalVisits) existing.generalVisits = farmer.generalVisits || [];
            if (!existing.fertilizerHistory) existing.fertilizerHistory = farmer.fertilizerHistory || [];
            if (!existing.fieldActivities) existing.fieldActivities = farmer.fieldActivities || [];
        }
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach(land => {
                let cleanLandId = String(land.landId || '').trim();
                if (!cleanLandId) return;
                let incomingOldId = getLandOldId(land);
                let existingLand = existing.lands.find(l => String(l.landId || '').trim().toLowerCase() === cleanLandId.toLowerCase());
                if (!existingLand) {
                    existingLand = {
                        landId: land.landId,
                        oldLandId: incomingOldId,
                        cluster: land.cluster || farmer.cluster || '',
                        area: parseFloat(land.area) || 0,
                        plantYear: land.plantYear || land.plantationYear || 'N/A',
                        history: []
                    };
                    existing.lands.push(existingLand);
                } else {
                    if (incomingOldId && !existingLand.oldLandId) existingLand.oldLandId = incomingOldId;
                    if (land.area > 0) existingLand.area = parseFloat(land.area);
                    if (land.plantYear || land.plantationYear) existingLand.plantYear = land.plantYear || land.plantationYear;
                }
                if (land.history && Array.isArray(land.history)) {
                    land.history.forEach(h => {
                        let isDupH = existingLand.history.some(exH => exH.date === h.date && parseFloat(exH.tons) === parseFloat(h.tons));
                        if (!isDupH) {
                            existingLand.history.push({
                                date: h.date,
                                acres: parseFloat(h.acres) || 0,
                                tons: parseFloat(h.tons) || 0,
                                weightBridge: h.weightBridge || '',
                                isHarvestDone: Boolean(h.isHarvestDone)
                            });
                        }
                    });
                }
            });
        }
    });
    farmers = cleanFarmersList;
}

let farmerSearchMap = new Map();

function buildSearchIndex() {
    farmerSearchMap.clear();
    farmers.forEach((farmer, idx) => {
        let landIds = (farmer.lands || []).map(l => `${l.plantYear || ''} ${l.landId || ''} ${getLandOldId(l)}`).join(' ');
        let actStr = (farmer.fieldActivities || []).map(a => `${a.faName || ''} ${a.activity || ''} ${a.landId || ''} ${a.oldLandId || ''} ${a.supplierName || ''} ${a.surveyType || ''} ${a.weighBridge || ''} ${a.cropMgmt || ''} ${a.irrigationType || ''} ${a.irrigationStatus || ''} ${a.nutrientApplied || ''} ${a.dpdIdentified || ''} ${a.treatmentChemical || ''} ${a.mulchingType || ''} ${a.herbicideName || ''} ${a.docCollected || ''} ${a.deptPurpose || ''} ${a.sampleType || ''} ${a.notes || ''} ${(a.purposes || []).join(' ')} ${(a.observations || []).join(' ')}`).join(' ');
        let key = `${farmer.name || ''} ${farmer.owner || ''} ${farmer.sap || ''} ${farmer.phone || ''} ${farmer.supplierId || ''} ${farmer.supplier || ''} ${farmer.cluster || ''} ${landIds} ${actStr}`.toLowerCase();
        farmerSearchMap.set(idx, key);
    });
}

function saveData() {
    try {
        let dataStr = JSON.stringify(farmers);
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
    renderFarmerCards();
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
                        let t = parseFloat(h.tons) || 0;
                        totalTonsSum += t;
                        if (h.date === todayStr) {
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
    const harvestFarmer = document.getElementById("harvestFarmer");
    if (!harvestFarmer) return;
    let currentHarvestVal = harvestFarmer.value;
    let optionsHtml = '<option value="">-- రైతును ఎంచుకోండి (Select Farmer) --</option>';
    farmers.forEach((farmer, idx) => {
        let displayId = farmer.owner || farmer.sap || farmer.supplierId || 'ID:N/A';
        optionsHtml += `<option value="${idx}">${displayId} - ${farmer.name}</option>`;
    });
    harvestFarmer.innerHTML = optionsHtml;
    if (currentHarvestVal !== "" && Number(currentHarvestVal) < farmers.length) {
        harvestFarmer.value = currentHarvestVal;
    }
}

function renderFarmerCards(filteredData = null) {
    const list = document.getElementById("farmerList");
    if (!list) return;
    let dataToRender = filteredData ? [...filteredData] : [...farmers];
    if (dataToRender.length === 0) {
        list.innerHTML = `<div style="text-align:center; color:#888; padding:30px; background:#fff; border-radius:10px; border:1px dashed #ccc;">రైతు వివరాలు ఏమీ లేవు.</div>`;
        return;
    }
    dataToRender.sort((a, b) => (a.name || "").trim().toLowerCase().localeCompare((b.name || "").trim().toLowerCase()));
    let fragment = document.createDocumentFragment();

    dataToRender.forEach(farmer => {
        let fIdx = farmers.indexOf(farmer);
        let phoneDisplay = farmer.phone
            ? `<a href="tel:${farmer.phone}" style="color:#0d6efd; text-decoration:none; font-weight:600;">📞 ${farmer.phone}</a>`
            : '<span style="color:#adb5bd;">N/A</span>';
        let cardContainer = document.createElement("div");
        cardContainer.style.cssText = "background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; margin-bottom:16px; padding:16px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);";

        let actCount = farmer.fieldActivities ? farmer.fieldActivities.length : 0;

        let cardHeaderHtml = `
            <div style="padding-bottom:10px; margin-bottom:10px;">
                <h3 style="margin:0 0 4px 0; color:#1e293b; font-size:17px; font-weight:700;">🌴 ${farmer.name}</h3>
                <div style="font-size:12px; color:#64748b; font-weight:500;">
                    <span>Owner ID: <strong style="color:#334155;">${farmer.owner || 'N/A'}</strong></span> |
                    <span>Cluster: <strong style="color:#334155;">${farmer.cluster || 'N/A'}</strong></span>
                </div>
            </div>
            <div style="background:#f8fafc; padding:10px 12px; border-radius:8px; font-size:12px; color:#475569; margin-bottom:12px;">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <div><strong>Phone:</strong> ${phoneDisplay}</div>
                    <div><strong>Supplier ID:</strong> ${farmer.supplierId || farmer.sap || 'N/A'}</div>
                </div>
                <div><strong>Supplier Name:</strong> ${farmer.supplier || 'N/A'}</div>
            </div>`;

        if (farmer.lands && farmer.lands.length > 0) {
            cardHeaderHtml += `<div style="font-size:12px; font-weight:600; color:#334155; margin-bottom:6px;">తోటలు (Lands):</div>`;
            farmer.lands.forEach((land, lIdx) => {
                let historyCount = (land.history && land.history.length) ? land.history.length : 0;
                let plantYearDisplay = (land.plantYear && land.plantYear !== 'N/A')
                    ? `<span style="color:#16a34a; font-weight:700; margin-right:4px;">🌱 [${land.plantYear}]</span>`
                    : '';
                let oldLandVal = getLandOldId(land);
                cardHeaderHtml += `
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #10b981; padding:10px 12px; margin-top:8px; border-radius:6px; font-size:12px;">
                    <div>
                        <strong style="color:#0f172a;">${plantYearDisplay}Land ID: <span style="color:#2563eb;">${land.landId}</span></strong>
                        <span style="color:#64748b; margin-left:8px;">(${land.area} Acres)</span>
                        <div style="color:#475569; font-size:11.5px; margin-top:3px;"><strong>Old Land ID:</strong> <span style="color:#0f766e; font-weight:600;">${oldLandVal || 'N/A'}</span></div>
                        <div style="color:#059669; font-size:11px; margin-top:3px;">Harvests: ${historyCount} records</div>
                    </div>
                    <div style="display:flex; gap:8px; align-items:center; margin-top:8px;">
                        <button onclick="selectFarmerForHarvest(${fIdx}, ${lIdx})" style="background:#f0fdf4; color:#15803d; border:1px solid #86efac; padding:5px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:600;">🌴<br>Harvest</button>
                        <button onclick="deleteLand(${fIdx}, ${lIdx})" style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; padding:8px 14px; border-radius:6px; cursor:pointer; font-size:13px;">🗑️</button>
                    </div>
                </div>`;
            });
        } else {
            cardHeaderHtml += `<div style="font-size:12px; color:#94a3b8; font-style:italic; padding:4px 0 8px 0;">(ఈ రైతుకు భూమి వివరాలు లేవు)</div>`;
        }

        cardHeaderHtml += `
            <div style="display:flex; flex-direction:column; gap:7px; margin-top:14px; padding-top:12px; border-top:1px solid #f1f5f9;">
                <button onclick="viewFieldActivities(${fIdx})" style="width:100%; background:#0d9488; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">📋 Activities (${actCount})</button>
                <button onclick="viewFarmerFullHistory(${fIdx})" style="width:100%; background:#0ea5e9; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">📜 History</button>
                <button onclick="openFormModal('editFarmer', ${fIdx})" style="width:100%; background:#3b82f6; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">✏️ Edit</button>
                <button onclick="deleteFarmer(${fIdx})" style="width:100%; background:#ef4444; color:white; border:none; padding:9px 12px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:600;">🗑️</button>
            </div>`;

        cardContainer.innerHTML = cardHeaderHtml;
        fragment.appendChild(cardContainer);
    });

    list.innerHTML = "";
    list.appendChild(fragment);
}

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
}

function viewFieldActivities(fIdx) {
    let farmer = farmers[fIdx];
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

    document.getElementById("faModalTitle").innerText = `${farmer.name} - Activities`;
    let bodyDiv = document.getElementById("faModalBody");

    let firstLand = (farmer.lands && farmer.lands.length > 0) ? farmer.lands[0] : null;
    let totalAcresSum = (farmer.lands || []).reduce((sum, l) => sum + (parseFloat(l.area) || 0), 0);
    let defaultOwnerId = farmer.owner || farmer.sap || farmer.supplierId || "";
    let defaultLandId = firstLand ? firstLand.landId : "";
    let defaultOldLandId = firstLand ? getLandOldId(firstLand) : "";
    let defaultSupplierName = farmer.supplier || "";
    let defaultSupplierCode = farmer.supplierId || farmer.sap || "";

    let radioListHtml = FIELD_ACTIVITY_OPTIONS.map((opt, idx) => `
        <label style="display:flex; align-items:center; gap:14px; padding:11px 14px; cursor:pointer; font-size:15px; color:#1f2937; background:#ffffff; border-bottom:1px solid #f3f4f6;" onmouseover="this.style.background='#f9fafb'" onmouseout="this.style.background='#ffffff'">
            <input type="radio" name="faActivityRadio" value="${opt}" ${idx === 0 ? 'checked' : ''} onchange="toggleActivitySections()" style="width:20px; height:20px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${opt}</span>
        </label>
    `).join("");

    const makeRadios = (name, arr, onChangeFn = "") => arr.map(v => `
        <label style="display:flex; align-items:center; gap:10px; padding:7px 4px; cursor:pointer; font-size:14px; color:#1f2937;">
            <input type="radio" name="${name}" value="${v}" ${onChangeFn ? `onchange="${onChangeFn}"` : ""} style="width:18px; height:18px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${v}</span>
        </label>
    `).join("");

    const makeCheckboxes = (name, arr) => arr.map(v => `
        <label style="display:flex; align-items:center; gap:10px; padding:7px 4px; cursor:pointer; font-size:14px; color:#1f2937;">
            <input type="checkbox" name="${name}" value="${v}" style="width:18px; height:18px; accent-color:#0f766e; cursor:pointer; margin:0;">
            <span>${v}</span>
        </label>
    `).join("");

    let wbOptionsHtml = WEIGHBRIDGE_NAMES.map(w => `<option value="${w}">${w}</option>`).join("");

    bodyDiv.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <div style="flex:1; min-width:140px;">
                    <label style="display:block; font-size:12px; font-weight:600; color:#374151; margin-bottom:4px;">Date</label>
                    <input type="date" id="faDate" value="${getTodayStr()}" style="width:100%; box-sizing:border-box; padding:9px 10px; border:1px solid #d1d5db; border-radius:8px; font-size:14px;">
                </div>
                <div style="flex:1; min-width:160px;">
                    <label style="display:block; font-size:12px; font-weight:600; color:#374151; margin-bottom:4px;">FA Name (టీమ్ సభ్యుని పేరు)</label>
                    <input type="text" id="faStaffName" value="${currentFAName}" placeholder="FA పేరు నమోదు చేయండి" onchange="localStorage.setItem('nbl_current_fa_name', this.value.trim()); currentFAName = this.value.trim();" style="width:100%; box-sizing:border-box; padding:9px 10px; border:1px solid #d1d5db; border-radius:8px; font-size:14px;">
                </div>
            </div>

            <div style="background:#ffffff; border:1px solid #e5e7eb; border-radius:10px; overflow:hidden; max-height:230px; overflow-y:auto;">
                ${radioListHtml}
            </div>

            <div id="plantationExtensionBox" style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:14px; display:none; flex-direction:column; gap:10px;">
                <div style="font-size:15px; font-weight:700; color:#0f766e;">New Plantation extension</div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Farmer Name *</label>
                    <input type="text" id="peFarmerName" value="${farmer.name || ''}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Farmer Mobile Number *</label>
                    <input type="tel" id="peMobile" value="${farmer.phone || ''}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Total land in acres *</label>
                    <input type="number" id="peTotalLand" value="${totalAcresSum > 0 ? totalAcresSum : ''}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="grOwnerId" value="${defaultOwnerId}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner Name *</label>
                    <input type="text" id="grOwnerName" value="${farmer.name || ''}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent in Acres *</label>
                    <input type="number" id="grExtentAcres" value="${totalAcresSum > 0 ? totalAcresSum : ''}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="ygOwnerId" value="${defaultOwnerId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner Name *</label>
                    <input type="text" id="ygOwnerName" value="${farmer.name || ''}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Land ID *</label>
                    <input type="text" id="ygLandId" value="${defaultLandId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="ygOldLandId" value="${defaultOldLandId}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="hvOwnerCode" value="${defaultOwnerId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Land ID (Ex: 1400004455) *</label>
                    <input type="text" id="hvLandId" value="${defaultLandId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="hvOldLandId" value="${defaultOldLandId}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent of land being harvested in acres *</label>
                    <input type="number" id="hvExtentAcres" value="${firstLand ? firstLand.area : ''}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">8. Supplier ID *</label>
                    <input type="text" id="rfSupplierId" value="${defaultSupplierCode}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Supplier Name *</label>
                    <input type="text" id="rfSupplierName" value="${defaultSupplierName}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="cmOwnerCode" value="${defaultOwnerId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Land ID: *</label>
                    <input type="text" id="cmLandId" value="${defaultLandId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="cmOldLandId" value="${defaultOldLandId}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Extent of land in Acres *</label>
                    <input type="number" id="cmExtentAcres" value="${firstLand ? firstLand.area : ''}" step="any" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                        ${makeRadios("cmNutrientRadio", NUTRIENT_APPLIED_OPTIONS)}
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
                    <input type="text" id="gvActFarmerName" value="${farmer.name || ''}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Farmer Supplier code (Ex: 1600002233) *</label>
                    <input type="text" id="gvActSupplierCode" value="${defaultSupplierCode}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">10. Farmer owner code (Ex: 1300001122) *</label>
                    <input type="text" id="gvActOwnerCode" value="${defaultOwnerId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="fdCode" value="${defaultOwnerId || defaultSupplierCode}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Farmer Name *</label>
                    <input type="text" id="fdFarmerName" value="${farmer.name || ''}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="scLandId" value="${defaultLandId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Old Land ID</label>
                    <input type="text" id="scOldLandId" value="${defaultOldLandId}" placeholder="Enter Old Land ID" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Owner ID *</label>
                    <input type="text" id="scOwnerId" value="${defaultOwnerId}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="ofSupplierName" value="${defaultSupplierName}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">9. Supplier Code *</label>
                    <input type="text" id="ofSupplierCode" value="${defaultSupplierCode}" placeholder="Please enter at least 10 characters" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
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
                    <input type="text" id="faTimeIn" value="${getCurrentTimeStr()}" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:600; color:#1f2937; margin-bottom:4px;">Time-out *</label>
                    <input type="text" id="faTimeOut" placeholder="Enter your answer" style="width:100%; box-sizing:border-box; padding:9px 10px; background:#ffffff; border:1px solid #d1d5db; border-radius:6px; font-size:14px;">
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
    renderFAList(fIdx);
    modal.style.display = "flex";
}

function renderFAList(fIdx) {
    let listDiv = document.getElementById("faList");
    if (!listDiv) return;
    let activities = farmers[fIdx].fieldActivities || [];
    if (activities.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#9ca3af; padding:10px; font-size:13px;">ఇంకా యాక్టివిటీ రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:8px 0 8px 0; color:#374151; font-size:14px;">సేవ్ చేసిన యాక్టివిటీలు (${activities.length})</h4>`;
    activities.forEach((act, aIdx) => {
        let extraDetails = "";
        let oldIdTag = act.oldLandId ? ` | <strong>Old Land ID:</strong> ${act.oldLandId}` : "";

        if (act.activity === "Plantation Extension") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Total Land:</strong> ${act.totalLand || '-'} Ac | <strong>Proposed:</strong> ${act.proposedLand || '-'} Ac${act.purposes && act.purposes.length ? `<br><strong>Purpose:</strong> ${act.purposes.join(", ")}` : ''}</div>`;
        } else if (act.activity === "Grounding Followup") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner/Tally ID:</strong> ${act.ownerId || '-'} | <strong>Extent:</strong> ${act.extentAcres || '-'} Ac | <strong>Saplings:</strong> ${act.saplingsCount || '-'}${act.groundingPurpose ? `<br><strong>Purpose:</strong> ${act.groundingPurpose}` : ''}</div>`;
        } else if (act.activity === "Young Gardens Management") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner ID:</strong> ${act.ownerId || '-'} | <strong>Land ID:</strong> ${act.landId || '-'}${oldIdTag}<br><strong>Intercrop:</strong> ${act.intercrop || '-'} | <strong>Gap Fillings:</strong> ${act.gapFillings || '-'}<br><strong>Irrigation:</strong> ${act.irrigation || '-'} | <strong>Fertilizer:</strong> ${act.fertilizer || '-'} | <strong>Basin:</strong> ${act.basin || '-'} | <strong>Ablation:</strong> ${act.ablation || '-'}${act.observations && act.observations.length ? `<br><strong>Observations:</strong> ${act.observations.join(", ")}` : ''}</div>`;
        } else if (act.activity === "Harvesting") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner Code:</strong> ${act.ownerId || '-'} | <strong>Land ID:</strong> ${act.landId || '-'}${oldIdTag}<br><strong>Harvest Acres:</strong> ${act.extentAcres || '-'} | <strong>Est. FFB Tons:</strong> ${act.estTons || '-'} T<br><strong>Quality:</strong> ${act.quality || '-'} | <strong>Loose Fruit:</strong> ${act.looseObserved || '-'}${act.looseTypes && act.looseTypes.length ? `<br><strong>Collection Type:</strong> ${act.looseTypes.join(", ")}` : ''}${act.nextHarvestDate ? `<br><strong>Next Harvest Date:</strong> ${act.nextHarvestDate}` : ''}</div>`;
        } else if (act.activity === "Rejected FFB Feedback") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier ID:</strong> ${act.supplierCode || '-'} | <strong>Supplier Name:</strong> ${act.supplierName || '-'} | <strong>Rejected Bunches:</strong> ${act.rejectedCount || '-'}<br><strong>Discussion Type:</strong> ${act.discussionType || '-'}${act.discussedWith && act.discussedWith.length ? `<br><strong>Discussed With:</strong> ${act.discussedWith.join(", ")}` : ''}${act.discussionPoints && act.discussionPoints.length ? `<br><strong>Points:</strong> ${act.discussionPoints.join(", ")}` : ''}${act.farmerResponse ? `<br><strong>Farmer Response:</strong> ${act.farmerResponse}` : ''}</div>`;
        } else if (act.activity === "Weighbrige visit") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Weigh bridge:</strong> ${act.weighBridge || '-'}${act.wbPurposes && act.wbPurposes.length ? `<br><strong>Purpose:</strong> ${act.wbPurposes.join(", ")}` : ''}</div>`;
        } else if (act.activity === "Yielding Gardens Management") {
            let subInfo = "";
            if (act.cropMgmt === "Irrigation Management") {
                subInfo = `<br><strong>Irrigation Type:</strong> ${act.irrigationType || '-'} | <strong>Status:</strong> ${act.irrigationStatus || '-'}`;
            } else if (act.cropMgmt === "Fertilizer Application") {
                subInfo = `<br><strong>App. Date:</strong> ${act.fertAppDate || '-'} | <strong>Nutrient:</strong> ${act.nutrientApplied || '-'}`;
            } else if (act.cropMgmt === "Deficiency / Pest / Disease") {
                subInfo = `<br><strong>Identified:</strong> ${act.dpdIdentified || '-'}`;
            } else if (act.cropMgmt === "Treatment / Remedy Action") {
                subInfo = `<br><strong>Chemical:</strong> ${act.treatmentChemical || '-'} | <strong>Dosage:</strong> ${act.treatmentDosage || '-'} | <strong>Method:</strong> ${act.treatmentMethod || '-'}`;
            } else if (act.cropMgmt === "Mulching") {
                subInfo = `<br><strong>Mulch Date:</strong> ${act.mulchingDate || '-'} | <strong>Type:</strong> ${act.mulchingType || '-'} | <strong>Tool:</strong> ${act.mulchingTool || '-'}`;
            } else if (act.cropMgmt === "Herbicide Application") {
                subInfo = `<br><strong>Herbicide:</strong> ${act.herbicideName || '-'} | <strong>Dosage/Acre:</strong> ${act.herbicideDosage || '-'}`;
            }
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Owner Code:</strong> ${act.ownerId || '-'} | <strong>Land ID:</strong> ${act.landId || '-'}${oldIdTag} | <strong>Extent:</strong> ${act.extentAcres || '-'} Ac<br><strong>Crop Management:</strong> ${act.cropMgmt || '-'}${subInfo}</div>`;
        } else if (act.activity === "Farmer general visit") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier Code:</strong> ${act.supplierCode || '-'} | <strong>Owner Code:</strong> ${act.ownerId || '-'}<br><strong>Purpose of Visit:</strong> ${act.visitPurposeText || '-'}</div>`;
        } else if (act.activity === "Farmer services (docs)") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Farmer Code:</strong> ${act.ownerId || act.supplierCode || '-'}<br><strong>Document Collected:</strong> ${act.docCollected || '-'}</div>`;
        } else if (act.activity === "VHA/HO/Other dept work") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Purpose of Visit:</strong> ${act.deptPurpose || '-'}</div>`;
        } else if (act.activity === "Saplings Unloading") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;">${act.saplingVarieties && act.saplingVarieties.length ? `<strong>Variety:</strong> ${act.saplingVarieties.join(", ")} | ` : ''}<strong>Place:</strong> ${act.unloadPlace || '-'}<br><strong>Saplings Unloaded:</strong> ${act.saplingsUnloaded || '-'} | <strong>No. of Farmers:</strong> ${act.unloadFarmersCount || '-'}</div>`;
        } else if (act.activity === "Samples Collection") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Land ID:</strong> ${act.landId || '-'}${oldIdTag} | <strong>Owner ID:</strong> ${act.ownerId || '-'} | <strong>Sample Type:</strong> ${act.sampleType || '-'}</div>`;
        } else if (act.activity === "Outgoing FFB Tracking") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Supplier Name:</strong> ${act.supplierName || '-'} | <strong>Supplier Code:</strong> ${act.supplierCode || '-'}<br><strong>Border Company:</strong> ${act.borderCompany || '-'} | <strong>FFB Returned / Supplied:</strong> ${act.ffbReturnedSupplied || '-'}</div>`;
        } else if (act.activity === "Garden / Field Survey") {
            extraDetails = `<div style="font-size:12px; color:#0f766e; margin-top:4px;"><strong>Type of Survey:</strong> ${act.surveyType || '-'}</div>`;
        }

        let metaDetails = `<div style="font-size:12px; color:#4b5563; margin-top:4px;">${act.faName ? `<strong>FA:</strong> ${act.faName} | ` : ''}${act.timeIn ? `<strong>Time-in:</strong> ${act.timeIn}` : ''}${act.timeOut ? ` | <strong>Time-out:</strong> ${act.timeOut}` : ''}${act.runningKms ? ` | <strong>Running Kms:</strong> ${act.runningKms}` : ''}</div>`;

        html += `
            <div style="background:#f9fafb; border:1px solid #e5e7eb; border-left:4px solid #0f766e; padding:10px 12px; margin-bottom:8px; border-radius:8px; display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                    <div style="font-size:12px; color:#6b7280;">📅 <strong>${act.date}</strong></div>
                    <div style="color:#111827; font-weight:700; font-size:14px; margin:3px 0;">${act.activity}</div>
                    ${extraDetails}
                    ${act.notes ? `<div style="color:#1f2937; font-size:13px; margin-top:3px;"><strong>Remarks:</strong> ${act.notes}</div>` : ''}
                    ${metaDetails}
                </div>
                <button onclick="deleteFieldActivity(${fIdx}, ${aIdx})" style="background:#fee2e2; color:#dc2626; border:none; padding:6px 8px; border-radius:6px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveFieldActivity(fIdx) {
    let date = normalizeDateStr(document.getElementById("faDate").value);
    let faStaffEl = document.getElementById("faStaffName");
    let faName = faStaffEl ? faStaffEl.value.trim() : currentFAName;
    if (faName) {
        currentFAName = faName;
        localStorage.setItem("nbl_current_fa_name", faName);
    }

    let selectedRadio = document.querySelector("input[name='faActivityRadio']:checked");
    let activity = selectedRadio ? selectedRadio.value : "";

    let notes = document.getElementById("faNotes").value.trim();
    let timeIn = document.getElementById("faTimeIn").value.trim();
    let timeOut = document.getElementById("faTimeOut").value.trim();
    let runningKms = document.getElementById("faRunningKms").value.trim();

    let firstLand = (farmers[fIdx] && farmers[fIdx].lands && farmers[fIdx].lands.length > 0) ? farmers[fIdx].lands[0] : null;
    let fallbackOldLandId = firstLand ? getLandOldId(firstLand) : "";

    let record = {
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
        let peName = document.getElementById("peFarmerName").value.trim();
        let peMobile = document.getElementById("peMobile").value.trim();
        record.totalLand = document.getElementById("peTotalLand").value.trim();
        record.proposedLand = document.getElementById("peProposedLand").value.trim();
        record.purposes = Array.from(document.querySelectorAll("input[name='faPurposeCb']:checked")).map(cb => cb.value);
        if (peName) farmers[fIdx].name = peName;
        if (peMobile) farmers[fIdx].phone = peMobile;
    } else if (activity === "Grounding Followup") {
        let grName = document.getElementById("grOwnerName").value.trim();
        record.ownerId = document.getElementById("grOwnerId").value.trim();
        record.extentAcres = document.getElementById("grExtentAcres").value.trim();
        record.saplingsCount = document.getElementById("grSaplingsCount").value.trim();
        let gpSel = document.querySelector("input[name='grPurposeRadio']:checked");
        record.groundingPurpose = gpSel ? gpSel.value : "";
        if (grName) farmers[fIdx].name = grName;
    } else if (activity === "Young Gardens Management") {
        let ygName = document.getElementById("ygOwnerName").value.trim();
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
        if (ygName) farmers[fIdx].name = ygName;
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
        record.supplierCode = document.getElementById("rfSupplierId").value.trim();
        record.supplierName = document.getElementById("rfSupplierName").value.trim();
        record.rejectedCount = document.getElementById("rfBunchesCount").value.trim();
        record.discussionType = (document.querySelector("input[name='rfDiscTypeRadio']:checked") || {}).value || "";
        record.discussedWith = Array.from(document.querySelectorAll("input[name='rfDiscWithCb']:checked")).map(cb => cb.value);
        let pts = Array.from(document.querySelectorAll("input[name='rfDiscPointsCb']:checked")).map(cb => cb.value);
        let rfOther = document.getElementById("rfDiscOther").value.trim();
        if (pts.includes("Other") && rfOther) {
            pts = pts.filter(p => p !== "Other");
            pts.push(`Other: ${rfOther}`);
        }
        record.discussionPoints = pts;
        record.farmerResponse = document.getElementById("rfFarmerResponse").value.trim();
        if (record.supplierName) farmers[fIdx].supplier = record.supplierName;
        if (record.supplierCode) farmers[fIdx].supplierId = record.supplierCode;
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
        let gvName = document.getElementById("gvActFarmerName").value.trim();
        record.supplierCode = document.getElementById("gvActSupplierCode").value.trim();
        record.ownerId = document.getElementById("gvActOwnerCode").value.trim();
        record.visitPurposeText = document.getElementById("gvActPurpose").value.trim();
        if (gvName) farmers[fIdx].name = gvName;
        if (record.supplierCode) farmers[fIdx].supplierId = record.supplierCode;
        if (record.ownerId) farmers[fIdx].owner = record.ownerId;
    } else if (activity === "Farmer services (docs)") {
        let fdCode = document.getElementById("fdCode").value.trim();
        let fdName = document.getElementById("fdFarmerName").value.trim();
        record.ownerId = fdCode;
        let docSel = (document.querySelector("input[name='fdDocRadio']:checked") || {}).value || "";
        let fdOther = document.getElementById("fdDocOther").value.trim();
        record.docCollected = (docSel === "Other" && fdOther) ? `Other: ${fdOther}` : docSel;
        if (fdName) farmers[fIdx].name = fdName;
    } else if (activity === "VHA/HO/Other dept work") {
        let dwSel = (document.querySelector("input[name='dwPurposeRadio']:checked") || {}).value || "";
        let dwOther = document.getElementById("dwPurposeOther").value.trim();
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
        record.supplierCode = document.getElementById("ofSupplierCode").value.trim();
        record.borderCompany = (document.querySelector("input[name='ofBorderCompanyRadio']:checked") || {}).value || "";
        record.ffbReturnedSupplied = (document.querySelector("input[name='ofFfbStatusRadio']:checked") || {}).value || "";
        if (record.supplierName) farmers[fIdx].supplier = record.supplierName;
        if (record.supplierCode) farmers[fIdx].supplierId = record.supplierCode;
    } else if (activity === "Garden / Field Survey") {
        record.surveyType = (document.querySelector("input[name='svTypeRadio']:checked") || {}).value || "";
    }

    if (record.landId && record.oldLandId && farmers[fIdx].lands) {
        let matchedLand = farmers[fIdx].lands.find(l => String(l.landId || '').trim().toLowerCase() === record.landId.toLowerCase());
        if (matchedLand && !matchedLand.oldLandId) {
            matchedLand.oldLandId = record.oldLandId;
        }
    }

    if (!date || !activity) {
        alert("తేదీ మరియు యాక్టివిటీ ఎంచుకోండి!");
        return;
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
    if (confirm("ఈ యాక్టివిటీ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].fieldActivities.splice(aIdx, 1);
        saveData();
        renderFAList(fIdx);
    }
}

function closeFAModal() {
    let modal = document.getElementById("fieldActivityModal");
    if (modal) modal.style.display = "none";
}

// =========================================================
// DAY-WISE ACTIVITY CSV DOWNLOAD (EXCLUDING HARVESTING)
// =========================================================
function buildActivityReportRows(startDate = "", endDate = "", includeHarvesting = false) {
    let rows = [];
    farmers.forEach(farmer => {
        let acts = farmer.fieldActivities || [];
        let firstLand = (farmer.lands && farmer.lands.length > 0) ? farmer.lands[0] : null;
        acts.forEach(act => {
            if (!includeHarvesting && act.activity === "Harvesting") return;
            let aDate = normalizeDateStr(act.date);
            if (startDate && aDate < startDate) return;
            if (endDate && aDate > endDate) return;

            let resolvedLandId = act.landId || (firstLand ? firstLand.landId : '');
            let matchedLand = (farmer.lands || []).find(l => String(l.landId || '').trim().toLowerCase() === String(resolvedLandId).trim().toLowerCase()) || firstLand;
            let resolvedOldLandId = act.oldLandId || (matchedLand ? getLandOldId(matchedLand) : '');

            let detailsArr = [];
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

            rows.push({
                date: aDate,
                cluster: farmer.cluster || '',
                faName: act.faName || currentFAName || '',
                ownerId: act.ownerId || farmer.owner || '',
                farmerName: farmer.name || '',
                landId: resolvedLandId,
                oldLandId: resolvedOldLandId,
                acres: act.extentAcres || act.totalLand || (firstLand ? firstLand.area : ''),
                activity: act.activity || '',
                details: detailsArr.join(" | "),
                remarks: act.notes || '',
                timeIn: act.timeIn || '',
                timeOut: act.timeOut || '',
                runningKms: act.runningKms || ''
            });
        });
    });

    rows.sort((a, b) => a.date.localeCompare(b.date));
    return rows;
}

function downloadActivityCSV(customStart = null, customEnd = null) {
    let startDate = customStart !== null ? customStart : (document.getElementById("actStartDate") ? document.getElementById("actStartDate").value : "");
    let endDate = customEnd !== null ? customEnd : (document.getElementById("actEndDate") ? document.getElementById("actEndDate").value : "");

    let rows = buildActivityReportRows(startDate, endDate, false);
    if (rows.length === 0) {
        alert("ఎంచుకున్న తేదీలలో (హార్వెస్టింగ్ కాకుండా) యాక్టివిటీ రికార్డులు లేవు!");
        return;
    }

    let headers = [
        "S.No", "Date", "Cluster No.", "FA Name", "Owner ID", "Farmer Name",
        "Land ID", "Old Land ID", "Acres", "Activity", "Activity Details", "Remarks",
        "Time-in", "Time-out", "Running Kms"
    ];
    let csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];

    rows.forEach((r, idx) => {
        let row = [
            idx + 1, r.date, r.cluster, r.faName, r.ownerId, r.farmerName,
            r.landId, r.oldLandId, r.acres, r.activity, r.details, r.remarks,
            r.timeIn, r.timeOut, r.runningKms
        ];
        csvRows.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });

    let fileName = (startDate && endDate)
        ? `Activities_DayWise_${startDate}_to_${endDate}.csv`
        : `Activities_DayWise_${getTodayStr()}.csv`;
    downloadCSVFile(csvRows.join("\r\n"), fileName);
}

// =========================================================
// MONTH END GARDEN COVERAGE (ENTERED VS PENDING)
// =========================================================
function getMonthGardenStatusList(monthStr = null) {
    let targetMonth = monthStr || getCurrentMonthStr(); // YYYY-MM
    let statusList = [];

    farmers.forEach(farmer => {
        let farmerActsInMonth = (farmer.fieldActivities || []).filter(a => normalizeDateStr(a.date).startsWith(targetMonth));
        let farmerVisitsInMonth = (farmer.generalVisits || []).filter(v => normalizeDateStr(v.date).startsWith(targetMonth));
        let farmerFertInMonth = (farmer.fertilizerHistory || []).filter(f => normalizeDateStr(f.date).startsWith(targetMonth));

        if (farmer.lands && farmer.lands.length > 0) {
            farmer.lands.forEach(land => {
                let cleanLandId = String(land.landId || "").trim().toLowerCase();
                let cleanOwnerId = String(farmer.owner || "").trim().toLowerCase();

                let matchedActs = farmerActsInMonth.filter(a => {
                    let aLand = String(a.landId || "").trim().toLowerCase();
                    let aOwner = String(a.ownerId || "").trim().toLowerCase();
                    if (aLand && cleanLandId) return aLand === cleanLandId;
                    if (aOwner && cleanOwnerId) return aOwner === cleanOwnerId;
                    return false;
                });

                if (matchedActs.length === 0 && farmer.lands.length === 1 && (farmerActsInMonth.length > 0 || farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0)) {
                    matchedActs = farmerActsInMonth;
                }

                let isEntered = matchedActs.length > 0 || (farmer.lands.length === 1 && (farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0));
                let actNames = [...new Set(matchedActs.map(a => a.activity))].join(", ");
                let faNames = [...new Set(matchedActs.map(a => a.faName).filter(Boolean))].join(", ");
                let lastDate = matchedActs.length > 0 ? matchedActs[0].date : "-";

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
            let isEntered = farmerActsInMonth.length > 0 || farmerVisitsInMonth.length > 0 || farmerFertInMonth.length > 0;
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
                lastDate: farmerActsInMonth.length > 0 ? farmerActsInMonth[0].date : "-"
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
    let body = document.getElementById("mgStatusBody");
    if (!body) return;
    let monthVal = document.getElementById("mgStatusMonth") ? document.getElementById("mgStatusMonth").value : getCurrentMonthStr();
    let statusFilter = document.getElementById("mgStatusFilter") ? document.getElementById("mgStatusFilter").value : "ALL";
    let clusterFilter = document.getElementById("mgClusterFilter") ? document.getElementById("mgClusterFilter").value.trim().toLowerCase() : "";

    let list = getMonthGardenStatusList(monthVal);
    let totalCount = list.length;
    let enteredCount = list.filter(x => x.status === "Entered").length;
    let pendingCount = list.filter(x => x.status === "Pending").length;

    let filtered = list.filter(item => {
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        if (clusterFilter && !String(item.cluster).toLowerCase().includes(clusterFilter)) return false;
        return true;
    });

    let summaryHtml = `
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

    let rowsHtml = filtered.map((item, idx) => {
        let badgeStyle = item.status === "Entered"
            ? "background:#dcfce7; color:#166534;"
            : "background:#fee2e2; color:#991b1b;";
        let statusLabel = item.status === "Entered" ? "ఎంటర్ అయ్యింది" : "పెండింగ్";
        return `
            <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:6px;">${idx + 1}</td>
                <td style="padding:6px;">${item.cluster}</td>
                <td style="padding:6px;"><strong>${item.farmerName}</strong><br><span style="color:#64748b;">ID: ${item.ownerId}</span></td>
                <td style="padding:6px;"><strong>${item.landId}</strong> (${item.acres} Ac)<br><span style="color:#0f766e;">Old: ${item.oldLandId}</span></td>
                <td style="padding:6px;"><span style="${badgeStyle} padding:3px 7px; border-radius:999px; font-weight:700;">${statusLabel}</span></td>
                <td style="padding:6px;">${item.activitiesList}<br><span style="color:#64748b;">FA: ${item.faName} | ${item.lastDate}</span></td>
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
    let monthVal = document.getElementById("mgStatusMonth") ? document.getElementById("mgStatusMonth").value : getCurrentMonthStr();
    let list = getMonthGardenStatusList(monthVal);
    if (list.length === 0) {
        alert("డేటా లేదు!");
        return;
    }

    let headers = [
        "S.No", "Month", "Cluster No.", "Owner ID", "Farmer Name",
        "Land ID", "Old Land ID", "Plantation Year", "Acres", "Status (Entered/Pending)",
        "Activities Count", "Activities", "FA Name", "Last Activity Date"
    ];
    let csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];

    list.forEach((item, idx) => {
        let row = [
            idx + 1, item.month, item.cluster, item.ownerId, item.farmerName,
            item.landId, item.oldLandId, item.plantYear, item.acres, item.status,
            item.activitiesCount, item.activitiesList, item.faName, item.lastDate
        ];
        csvRows.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });

    downloadCSVFile(csvRows.join("\r\n"), `Month_Garden_Status_${monthVal}.csv`);
}

// =========================================================
// TEAM & SUPERVISOR VIEW (WHO ENTERED WHAT)
// =========================================================
function getSupervisorSummary() {
    let map = new Map();

    farmers.forEach(farmer => {
        let cluster = farmer.cluster || "Unassigned";
        (farmer.fieldActivities || []).forEach(act => {
            let fa = (act.faName || "Unspecified FA").trim();
            let key = `${fa}__${cluster}`;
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
            let entry = map.get(key);
            if (act.activity === "Harvesting") {
                entry.harvestCount++;
                entry.harvestTons += parseFloat(act.estTons) || 0;
            } else {
                entry.activitiesCount++;
            }
            let d = normalizeDateStr(act.date);
            if (!entry.lastDate || d > entry.lastDate) entry.lastDate = d;
        });

        (farmer.lands || []).forEach(land => {
            let lCluster = land.cluster || cluster;
            (land.history || []).forEach(h => {
                let fa = currentFAName || "Logged Harvest";
                let key = `${fa}__${lCluster}`;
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
                let entry = map.get(key);
                let d = normalizeDateStr(h.date);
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
                        <strong>ప్రస్తుత FA పేరు:</strong> <span id="supActiveFA">${currentFAName || 'సెట్ చేయలేదు'}</span>
                    </div>
                    <button onclick="setActiveFANamePrompt()" style="background:#2563eb; color:white; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:600;">✏️ నా FA పేరు సెట్ చేయండి</button>
                </div>
                <div id="supervisorBody" style="overflow-y:auto; margin-top:12px; flex-grow:1; font-size:12px;"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    let summary = getSupervisorSummary();
    let body = document.getElementById("supervisorBody");
    if (!summary || summary.length === 0) {
        body.innerHTML = `<div style="text-align:center; color:#888; padding:20px;">ఇంకా టీమ్ యాక్టివిటీ ఎంట్రీలు లేవు.</div>`;
    } else {
        let rowsHtml = summary.map((s, idx) => `
            <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:7px;">${idx + 1}</td>
                <td style="padding:7px;"><strong>${s.faName}</strong></td>
                <td style="padding:7px;">${s.cluster}</td>
                <td style="padding:7px; color:#0f766e; font-weight:700;">${s.activitiesCount}</td>
                <td style="padding:7px; color:#2563eb; font-weight:700;">${s.harvestCount} (${s.harvestTons.toFixed(2)} T)</td>
                <td style="padding:7px;">${s.lastDate || '-'}</td>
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
    let name = prompt("మీ FA పేరు నమోదు చేయండి:", currentFAName || "");
    if (name !== null) {
        currentFAName = name.trim();
        localStorage.setItem("nbl_current_fa_name", currentFAName);
        let span = document.getElementById("supActiveFA");
        if (span) span.innerText = currentFAName || "సెట్ చేయలేదు";
        let input = document.getElementById("faStaffName");
        if (input) input.value = currentFAName;
    }
}

function viewGeneralVisits(fIdx) {
    let farmer = farmers[fIdx];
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
                <input type="text" id="gvOfficer" value="${currentFAName}" placeholder="Officer / Field Staff Name" style="padding:6px; border:1px solid #ccc; border-radius:4px;">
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
    let listDiv = document.getElementById("gvList");
    if (!listDiv) return;
    let visits = farmers[fIdx].generalVisits || [];
    if (visits.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#888; padding:10px;">విజిట్ రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:10px 0 6px 0;">Visit History:</h4>`;
    visits.forEach((v, vIdx) => {
        html += `
            <div style="background:#fff; border:1px solid #e5e7eb; border-left:4px solid #8b5cf6; padding:8px 10px; margin-bottom:6px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>Date:</strong> ${v.date} | <strong>Staff:</strong> ${v.officer || 'N/A'}<br>
                    <span style="color:#4b5563;">Notes: ${v.notes || 'None'}</span>
                </div>
                <button onclick="deleteGV(${fIdx}, ${vIdx})" style="background:#fee2e2; color:#ef4444; border:none; padding:4px 6px; border-radius:4px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveGeneralVisit(fIdx) {
    let date = document.getElementById("gvDate").value;
    let officer = document.getElementById("gvOfficer").value.trim();
    let notes = document.getElementById("gvNotes").value.trim();
    if (!date) {
        alert("తేదీ ఎంచుకోండి!");
        return;
    }
    if (!farmers[fIdx].generalVisits) farmers[fIdx].generalVisits = [];
    farmers[fIdx].generalVisits.unshift({ date, officer, notes });
    saveData();
    renderGVList(fIdx);
    document.getElementById("gvNotes").value = "";
    alert("విజిట్ వివరాలు సేవ్ అయ్యాయి!");
}

function deleteGV(fIdx, vIdx) {
    if (confirm("ఈ విజిట్ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].generalVisits.splice(vIdx, 1);
        saveData();
        renderGVList(fIdx);
    }
}

function closeGVModal() {
    let modal = document.getElementById("generalVisitModal");
    if (modal) modal.style.display = "none";
}

function viewFertilizers(fIdx) {
    let farmer = farmers[fIdx];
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
    let listDiv = document.getElementById("fertList");
    if (!listDiv) return;
    let ferts = farmers[fIdx].fertilizerHistory || [];
    if (ferts.length === 0) {
        listDiv.innerHTML = `<div style="text-align:center; color:#888; padding:10px;">ఎరువుల రికార్డులు లేవు.</div>`;
        return;
    }
    let html = `<h4 style="margin:10px 0 6px 0;">Distribution History:</h4>`;
    ferts.forEach((ft, ftIdx) => {
        html += `
            <div style="background:#fff; border:1px solid #e5e7eb; border-left:4px solid #f59e0b; padding:8px 10px; margin-bottom:6px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>Date:</strong> ${ft.date}<br>
                    <strong>Type:</strong> <span style="color:#d97706; font-weight:bold;">${ft.type}</span> | <strong>Qty:</strong> ${ft.qty} Bags/Kg
                </div>
                <button onclick="deleteFertilizer(${fIdx}, ${ftIdx})" style="background:#fee2e2; color:#ef4444; border:none; padding:4px 6px; border-radius:4px; cursor:pointer;">🗑️</button>
            </div>`;
    });
    listDiv.innerHTML = html;
}

function saveFertilizer(fIdx) {
    let date = document.getElementById("ftDate").value;
    let type = document.getElementById("ftType").value.trim();
    let qty = parseFloat(document.getElementById("ftQty").value) || 0;
    if (!date || !type || qty <= 0) {
        alert("తేదీ, ఎరువు రకం మరియు సరైన పరిమాణం నమోదు చేయండి!");
        return;
    }
    if (!farmers[fIdx].fertilizerHistory) farmers[fIdx].fertilizerHistory = [];
    farmers[fIdx].fertilizerHistory.unshift({ date, type, qty });
    saveData();
    renderFertList(fIdx);
    document.getElementById("ftType").value = "";
    document.getElementById("ftQty").value = "";
    alert("ఎరువుల వివరాలు సేవ్ అయ్యాయి!");
}

function deleteFertilizer(fIdx, ftIdx) {
    if (confirm("ఈ ఎరువు రికార్డును తొలగించాలా?")) {
        farmers[fIdx].fertilizerHistory.splice(ftIdx, 1);
        saveData();
        renderFertList(fIdx);
    }
}

function closeFertModal() {
    let modal = document.getElementById("fertModal");
    if (modal) modal.style.display = "none";
}

function renderHarvestedTable() {
    const popupContent = document.getElementById("harvestPopupContent");
    const badgeCount = document.getElementById("harvestBadgeCount");
    if (!popupContent || !badgeCount) return;

    popupContent.innerHTML = "";
    let harvestItems = [];
    const today = parseLocalDate(getTodayStr());
    today.setHours(0, 0, 0, 0);

    farmers.forEach((farmer, fIdx) => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach((land, lIdx) => {
                if (land.history && land.history.length > 0) {
                    let sortedHistory = [...land.history].sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date));
                    let latestHarvest = sortedHistory[0];
                    if (latestHarvest && latestHarvest.date && !latestHarvest.isHarvestDone) {
                        let harvestDate = parseLocalDate(latestHarvest.date);
                        harvestDate.setHours(0, 0, 0, 0);
                        let diffDays = Math.floor((today - harvestDate) / (1000 * 60 * 60 * 24));
                        if (diffDays >= 10) {
                            let originalHIdx = land.history.indexOf(latestHarvest);
                            harvestItems.push({
                                fIdx, lIdx, hIdx: originalHIdx,
                                farmerName: farmer.name,
                                sapId: farmer.owner || farmer.sap || farmer.supplierId || '-',
                                landId: land.landId,
                                oldLandId: getLandOldId(land) || '-',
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
    harvestItems.forEach((item, index) => {
        let parts = item.date.split('-');
        let displayDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : item.date;
        let div = document.createElement("div");
        div.style.cssText = "padding: 10px 12px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; font-size: 12px;";
        div.innerHTML = `
            <div>
                <strong style="color: #333; font-size:13px;">${index + 1}. ${item.farmerName}</strong><br>
                <span style="color: #555;">Owner/SAP ID: ${item.sapId} | Land ID: <b>${item.landId}</b> | Old: <b>${item.oldLandId}</b></span><br>
                <span style="color: #d32f2f; font-weight:bold;">చివరి హార్వెస్ట్: ${displayDate} (${item.days} రోజులు పూర్తి అయ్యాయి )</span>
            </div>
            <button onclick="markHarvestDone(${item.fIdx}, ${item.lIdx}, ${item.hIdx})" style="background:#28a745; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer; font-size:11px; font-weight:bold;">Done</button>
        `;
        popupContent.appendChild(div);
    });
}

function toggleHarvestPopup() {
    const modal = document.getElementById("harvestPopupModal");
    if (modal) {
        let isVisible = modal.style.display === "block" || modal.style.display === "flex";
        modal.style.display = isVisible ? "none" : "flex";
        if (!isVisible) renderHarvestedTable();
    }
}

function markHarvestDone(fIdx, lIdx, hIdx) {
    if (farmers[fIdx] && farmers[fIdx].lands[lIdx] && farmers[fIdx].lands[lIdx].history[hIdx]) {
        farmers[fIdx].lands[lIdx].history[hIdx].isHarvestDone = true;
        saveData();
        renderHarvestedTable();
    }
}

function toggleTodayHarvestPopup() {
    const modal = document.getElementById("todayHarvestPopupModal");
    if (modal) {
        let isVisible = modal.style.display === "block" || modal.style.display === "flex";
        modal.style.display = isVisible ? "none" : "flex";
        if (!isVisible) renderTodayHarvestTable();
    }
}

function renderTodayHarvestTable() {
    const popupContent = document.getElementById("todayHarvestPopupContent");
    const badgeCount = document.getElementById("todayHarvestBadgeCount");
    if (!popupContent || !badgeCount) return;

    popupContent.innerHTML = "";
    let harvestItems = [];
    const todayStr = getTodayStr();

    farmers.forEach(farmer => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach(land => {
                if (land.history && Array.isArray(land.history)) {
                    land.history.forEach(h => {
                        if (h.date === todayStr) {
                            harvestItems.push({
                                farmerName: farmer.name,
                                sapId: farmer.owner || farmer.sap || farmer.supplierId || '-',
                                landId: land.landId,
                                oldLandId: getLandOldId(land) || '-',
                                date: h.date,
                                tons: h.tons || 0,
                                acres: h.acres || 0,
                                weightBridge: h.weightBridge || '-'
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

    harvestItems.forEach((item, idx) => {
        let div = document.createElement("div");
        div.style.cssText = "padding: 8px 10px; border-bottom: 1px solid #f1f1f1; display: flex; justify-content: space-between; align-items: center; font-size: 12px;";
        div.innerHTML = `
            <div>
                <strong style="color: #333; font-size:13px;">${idx + 1}. ${item.farmerName}</strong><br>
                <span style="color: #666;">Owner ID: ${item.sapId} | Land: ${item.landId} | Old: ${item.oldLandId} | CC: ${item.weightBridge}</span><br>
                <span style="color: #28a745; font-weight:bold;">Acres: ${item.acres} | Tons: ${item.tons} T</span>
            </div>
            <span style="background:#e8f5e9; color:#2e7d32; padding:3px 6px; border-radius:4px; font-size:11px; font-weight:bold;">ఈరోజే</span>
        `;
        popupContent.appendChild(div);
    });
}

function downloadCSVFile(csvContent, fileName) {
    let fullContent = "\uFEFF" + csvContent;
    let base64Data = btoa(unescape(encodeURIComponent(fullContent)));
    let dataUri = 'data:text/csv;charset=utf-8;base64,' + base64Data;
    let link = document.createElement("a");
    link.href = dataUri;
    link.setAttribute("download", fileName);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        if (document.body.contains(link)) document.body.removeChild(link);
    }, 2000);
}

function downloadHarvestCSV() {
    let startDate = document.getElementById("startDate") ? document.getElementById("startDate").value : "";
    let endDate = document.getElementById("endDate") ? document.getElementById("endDate").value : "";
    let headers = ["S.No", "Cluster No.", "Area Manager", "Land ID", "Old Land ID", "Owner Name", "No. of Acres Harvesting", "Estimated Tons", "Supplier ID", "Expected CC"];
    let csvRows = [headers.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")];
    let recordCount = 0, serialNo = 1;

    farmers.forEach(farmer => {
        if (farmer.lands && Array.isArray(farmer.lands)) {
            farmer.lands.forEach(land => {
                if (land.history && Array.isArray(land.history)) {
                    land.history.forEach(h => {
                        let hDate = normalizeDateStr(h.date);
                        let matches = true;
                        if (startDate && hDate < startDate) matches = false;
                        if (endDate && hDate > endDate) matches = false;
                        if (matches) {
                            let row = [
                                serialNo++,
                                farmer.cluster || land.cluster || '',
                                "Dr.V.K. Gogireddy",
                                land.landId || '',
                                getLandOldId(land) || '',
                                farmer.name || '',
                                h.acres || land.area || '',
                                h.tons || '',
                                farmer.supplierId || farmer.sap || farmer.owner || '',
                                h.weightBridge || ''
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

    let fileName = (startDate && endDate)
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

    let exportRows = [];
    farmers.forEach(farmer => {
        let vNotes = (farmer.generalVisits || []).map(v => `[${v.date}] ${v.officer}: ${v.notes}`).join(" | ");
        let fNotes = (farmer.fertilizerHistory || []).map(f => `[${f.date}] ${f.type}: ${f.qty}`).join(" | ");
        let faNotes = (farmer.fieldActivities || []).map(a => {
            let faTag = a.faName ? ` (FA:${a.faName})` : '';
            let oldTag = a.oldLandId ? ` OldLandID:${a.oldLandId}` : '';
            let pStr = (a.purposes && a.purposes.length) ? ` Purpose:${a.purposes.join('/')}` : '';
            let lStr = (a.totalLand || a.proposedLand) ? ` Total:${a.totalLand || 0}Ac Prop:${a.proposedLand || 0}Ac` : '';
            let grStr = (a.activity === "Grounding Followup") ? ` [ID:${a.ownerId || ''} Ext:${a.extentAcres || ''}Ac Sap:${a.saplingsCount || ''} Purp:${a.groundingPurpose || ''}]` : '';
            let ygStr = (a.activity === "Young Gardens Management") ? ` [ID:${a.ownerId || ''} Land:${a.landId || ''}${oldTag} Crop:${a.intercrop || ''} Gap:${a.gapFillings || ''} Irr:${a.irrigation || ''} Fert:${a.fertilizer || ''} Basin:${a.basin || ''} Abl:${a.ablation || ''} Obs:${(a.observations || []).join('/')}]` : '';
            let hvStr = (a.activity === "Harvesting") ? ` [Code:${a.ownerId || ''} Land:${a.landId || ''}${oldTag} Ac:${a.extentAcres || ''} Tons:${a.estTons || ''} Qual:${a.quality || ''} Loose:${a.looseObserved || ''} Coll:${(a.looseTypes || []).join('/')} Next:${a.nextHarvestDate || ''}]` : '';
            let rfStr = (a.activity === "Rejected FFB Feedback") ? ` [SupID:${a.supplierCode || ''} Sup:${a.supplierName || ''} Rej:${a.rejectedCount || ''} Type:${a.discussionType || ''} With:${(a.discussedWith || []).join('/')} Pts:${(a.discussionPoints || []).join('/')} Resp:${a.farmerResponse || ''}]` : '';
            let wbStr = (a.activity === "Weighbrige visit") ? ` [WB:${a.weighBridge || ''} Purp:${(a.wbPurposes || []).join('/')}]` : '';
            let cmStr = (a.activity === "Yielding Gardens Management") ? ` [Code:${a.ownerId || ''} Land:${a.landId || ''}${oldTag} Ac:${a.extentAcres || ''} CropMgmt:${a.cropMgmt || ''} IrrType:${a.irrigationType || ''} IrrStat:${a.irrigationStatus || ''} FertDate:${a.fertAppDate || ''} Nutr:${a.nutrientApplied || ''} DPD:${a.dpdIdentified || ''} Chem:${a.treatmentChemical || ''} Dose:${a.treatmentDosage || ''} Meth:${a.treatmentMethod || ''} MulchDate:${a.mulchingDate || ''} MulchType:${a.mulchingType || ''} MulchTool:${a.mulchingTool || ''} Herb:${a.herbicideName || ''} HerbDose:${a.herbicideDosage || ''}]` : '';
            let gvStr = (a.activity === "Farmer general visit") ? ` [SupCode:${a.supplierCode || ''} OwnCode:${a.ownerId || ''} Purp:${a.visitPurposeText || ''}]` : '';
            let fdStr = (a.activity === "Farmer services (docs)") ? ` [Code:${a.ownerId || ''} Doc:${a.docCollected || ''}]` : '';
            let dwStr = (a.activity === "VHA/HO/Other dept work") ? ` [Purp:${a.deptPurpose || ''}]` : '';
            let suStr = (a.activity === "Saplings Unloading") ? ` [Var:${(a.saplingVarieties || []).join('/')} Place:${a.unloadPlace || ''} Sap:${a.saplingsUnloaded || ''} Farmers:${a.unloadFarmersCount || ''}]` : '';
            let scStr = (a.activity === "Samples Collection") ? ` [Land:${a.landId || ''}${oldTag} Own:${a.ownerId || ''} Sample:${a.sampleType || ''}]` : '';
            let ofStr = (a.activity === "Outgoing FFB Tracking") ? ` [Sup:${a.supplierName || ''} Code:${a.supplierCode || ''} Border:${a.borderCompany || ''} Status:${a.ffbReturnedSupplied || ''}]` : '';
            let svStr = (a.activity === "Garden / Field Survey") ? ` [Survey:${a.surveyType || ''}]` : '';
            let tStr = (a.timeIn || a.timeOut || a.runningKms) ? ` [In:${a.timeIn || ''} Out:${a.timeOut || ''} Kms:${a.runningKms || ''}]` : '';
            return `[${a.date}] ${a.activity}${faTag}${lStr}${pStr}${grStr}${ygStr}${hvStr}${rfStr}${wbStr}${cmStr}${gvStr}${fdStr}${dwStr}${suStr}${scStr}${ofStr}${svStr}${a.notes ? ` Remarks:${a.notes}` : ''}${tStr}`;
        }).join(" | ");

        if (farmer.lands && farmer.lands.length > 0) {
            farmer.lands.forEach(land => {
                let oldLandVal = getLandOldId(land);
                if (land.history && land.history.length > 0) {
                    land.history.forEach(h => {
                        exportRows.push({
                            "Cluster No.": farmer.cluster || '',
                            "FA Name": currentFAName || '',
                            "Owner ID": farmer.owner || '',
                            "Farm Owner Name": farmer.name || '',
                            "Supplier ID": farmer.supplierId || farmer.sap || '',
                            "Supplier Name": farmer.supplier || '',
                            "Phone Number": farmer.phone || '',
                            "Plantation Year": land.plantYear || '',
                            "Land ID": land.landId || '',
                            "Old Land ID": oldLandVal,
                            "Area Proposed": land.area || '',
                            "Harvest Date": h.date || '',
                            "No. of Acres Harvesting": h.acres || '',
                            "Estimated Tons": h.tons || '',
                            "Expected CC": h.weightBridge || '',
                            "Field Activities": faNotes,
                            "General Visits": vNotes,
                            "Fertilizer History": fNotes
                        });
                    });
                } else {
                    exportRows.push({
                        "Cluster No.": farmer.cluster || '',
                        "FA Name": currentFAName || '',
                        "Owner ID": farmer.owner || '',
                        "Farm Owner Name": farmer.name || '',
                        "Supplier ID": farmer.supplierId || farmer.sap || '',
                        "Supplier Name": farmer.supplier || '',
                        "Phone Number": farmer.phone || '',
                        "Plantation Year": land.plantYear || '',
                        "Land ID": land.landId || '',
                        "Old Land ID": oldLandVal,
                        "Area Proposed": land.area || '',
                        "Harvest Date": '',
                        "No. of Acres Harvesting": '',
                        "Estimated Tons": '',
                        "Expected CC": '',
                        "Field Activities": faNotes,
                        "General Visits": vNotes,
                        "Fertilizer History": fNotes
                    });
                }
            });
        } else {
            exportRows.push({
                "Cluster No.": farmer.cluster || '',
                "FA Name": currentFAName || '',
                "Owner ID": farmer.owner || '',
                "Farm Owner Name": farmer.name || '',
                "Supplier ID": farmer.supplierId || farmer.sap || '',
                "Supplier Name": farmer.supplier || '',
                "Phone Number": farmer.phone || '',
                "Plantation Year": '',
                "Land ID": '',
                "Old Land ID": '',
                "Area Proposed": '',
                "Harvest Date": '',
                "No. of Acres Harvesting": '',
                "Estimated Tons": '',
                "Expected CC": '',
                "Field Activities": faNotes,
                "General Visits": vNotes,
                "Fertilizer History": fNotes
            });
        }
    });

    let ws = XLSX.utils.json_to_sheet(exportRows);
    let wb = XLSX.utils.book_new();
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

    if (formType === 'addFarmer') {
        title.innerText = "➕ కొత్త రైతును జోడించండి";
        body.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <input type="text" id="mFarmerName" placeholder="రైతు పేరు" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mOwnerId" placeholder="Owner ID" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSapId" placeholder="SAP / Supplier ID" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mCluster" placeholder="Cluster No." style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mPhone" placeholder="Phone Number" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mPlantYear" placeholder="Plantation Year (e.g. 2020)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mLandId" placeholder="Land ID (Optional)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mOldLandId" placeholder="Old Land ID (Optional)" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="number" id="mLandArea" placeholder="Land Area / Acres (Optional)" step="any" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <button onclick="saveModalFarmer()" style="background:#10b981; color:white; border:none; padding:10px; border-radius:5px; font-weight:bold; cursor:pointer; font-size:14px; margin-top:5px;">Save Farmer</button>
            </div>
        `;
    } else if (formType === 'editFarmer') {
        const farmer = farmers[paramIndex];
        if (!farmer) return;
        title.innerText = "✏️ రైతు వివరాలు మార్చండి";
        body.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <input type="text" id="mFarmerName" value="${farmer.name || ''}" placeholder="రైతు పేరు" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mOwnerId" value="${farmer.owner || ''}" placeholder="Owner ID" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSapId" value="${farmer.supplierId || farmer.sap || ''}" placeholder="Supplier ID / SAP ID" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mSupplierName" value="${farmer.supplier || ''}" placeholder="Supplier Name" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mCluster" value="${farmer.cluster || ''}" placeholder="Cluster No." style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
                <input type="text" id="mPhone" value="${farmer.phone || ''}" placeholder="Phone Number" style="padding:10px; border:1px solid #ccc; border-radius:5px; font-size:14px;">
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
    const sap = document.getElementById("mSapId").value.trim();
    const cluster = document.getElementById("mCluster").value.trim();
    const phone = document.getElementById("mPhone").value.trim();
    const plantYear = document.getElementById("mPlantYear") ? document.getElementById("mPlantYear").value.trim() : "";
    const landId = document.getElementById("mLandId") ? document.getElementById("mLandId").value.trim() : "";
    const oldLandId = document.getElementById("mOldLandId") ? document.getElementById("mOldLandId").value.trim() : "";
    const area = document.getElementById("mLandArea") ? parseFloat(document.getElementById("mLandArea").value) || 0 : 0;

    if (!name && !owner) {
        alert("రైతు పేరు లేదా Owner ID నమోదు చేయండి!");
        return;
    }

    let existingFarmer = farmers.find(f =>
        (owner && String(f.owner).trim() === owner) ||
        (name && String(f.name).trim().toLowerCase() === name.toLowerCase())
    );

    if (!existingFarmer) {
        existingFarmer = {
            name: name || 'Unknown Farmer',
            owner: owner,
            sap: sap,
            supplierId: sap,
            phone: phone,
            cluster: cluster,
            lands: [],
            generalVisits: [],
            fertilizerHistory: [],
            fieldActivities: []
        };
        farmers.push(existingFarmer);
    } else {
        if (phone && !existingFarmer.phone) existingFarmer.phone = phone;
        if (cluster && !existingFarmer.cluster) existingFarmer.cluster = cluster;
        if (sap && !existingFarmer.sap) existingFarmer.sap = sap;
    }

    if (landId) {
        let existingLand = existingFarmer.lands.find(l => String(l.landId || '').trim().toLowerCase() === landId.toLowerCase());
        if (!existingLand) {
            existingFarmer.lands.push({
                landId: landId,
                oldLandId: oldLandId,
                cluster: cluster || existingFarmer.cluster || '',
                area: area,
                plantYear: plantYear || 'N/A',
                history: []
            });
        } else {
            if (oldLandId && !existingLand.oldLandId) existingLand.oldLandId = oldLandId;
            if (area > 0) existingLand.area = area;
            if (plantYear) existingLand.plantYear = plantYear;
        }
    }

    cleanupDuplicates();
    saveData();
    closeFormModal();
    alert("రైతు వివరాలు జోడించబడ్డాయి!");
}

function saveEditedFarmer(fIdx) {
    if (!farmers[fIdx]) return;
    farmers[fIdx].name = document.getElementById("mFarmerName").value.trim() || farmers[fIdx].name;
    farmers[fIdx].owner = document.getElementById("mOwnerId").value.trim();
    farmers[fIdx].sap = document.getElementById("mSapId").value.trim();
    farmers[fIdx].supplierId = farmers[fIdx].sap;
    farmers[fIdx].supplier = document.getElementById("mSupplierName").value.trim();
    farmers[fIdx].cluster = document.getElementById("mCluster").value.trim();
    farmers[fIdx].phone = document.getElementById("mPhone").value.trim();
    cleanupDuplicates();
    saveData();
    closeFormModal();
}

function deleteFarmer(fIdx) {
    if (confirm(`'${farmers[fIdx].name}' రైతు వివరాలను తొలగించాలా?`)) {
        farmers.splice(fIdx, 1);
        saveData();
    }
}

function deleteLand(fIdx, lIdx) {
    if (confirm("ఈ భూమి మరియు దాని హిస్టరీని తొలగించాలా?")) {
        farmers[fIdx].lands.splice(lIdx, 1);
        saveData();
    }
}

function viewFarmerFullHistory(farmerIndex) {
    let farmer = farmers[farmerIndex];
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

    document.getElementById("historyModalTitle").innerText = `${farmer.name} - Harvest History`;
    let bodyDiv = document.getElementById("historyModalBody");
    bodyDiv.innerHTML = "";

    let hasHistory = false;
    if (farmer.lands && farmer.lands.length > 0) {
        let htmlContent = "";
        farmer.lands.forEach((land, lIdx) => {
            if (land.history && land.history.length > 0) {
                hasHistory = true;
                let plantYearTag = land.plantYear ? `🌱 [${land.plantYear}] ` : '';
                let oldLandTag = getLandOldId(land) ? ` | Old Land ID: ${getLandOldId(land)}` : '';
                htmlContent += `
                    <div style="font-weight:bold; color:#007bff; margin-top:10px; background:#eef7ff; padding:4px 8px; border-radius:4px;">${plantYearTag}Land ID: ${land.landId}${oldLandTag} (${land.area} Acres)</div>
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:10px; margin-top:5px;">
                        <thead><tr style="background:#f1f1f1;"><th style="border:1px solid #ddd; padding:4px;">Date</th><th style="border:1px solid #ddd; padding:4px;">Acres</th><th style="border:1px solid #ddd; padding:4px;">Tons</th><th style="border:1px solid #ddd; padding:4px;">CC</th><th style="border:1px solid #ddd; padding:4px;">Actions</th></tr></thead>
                        <tbody>`;
                land.history.forEach((h, hIdx) => {
                    htmlContent += `
                        <tr>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${h.date || '-'}</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${h.acres || '-'}</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center; font-weight:bold; color:#28a745;">${h.tons || '0'} T</td>
                            <td style="border:1px solid #ddd; padding:4px; text-align:center;">${h.weightBridge || '-'}</td>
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
    let record = farmers[fIdx].lands[lIdx].history[hIdx];
    let newTons = prompt("Tons నమోదు చేయండి:", record.tons);
    if (newTons === null) return;
    let newAcres = prompt("Acres నమోదు చేయండి:", record.acres);
    if (newAcres === null) return;
    let newDate = prompt("Date (YYYY-MM-DD):", record.date);
    if (newDate === null) return;

    farmers[fIdx].lands[lIdx].history[hIdx].tons = parseFloat(newTons) || 0;
    farmers[fIdx].lands[lIdx].history[hIdx].acres = parseFloat(newAcres) || 0;
    farmers[fIdx].lands[lIdx].history[hIdx].date = normalizeDateStr(newDate);
    saveData();
    viewFarmerFullHistory(fIdx);
}

function deleteHarvest(fIdx, lIdx, hIdx) {
    if (confirm("ఈ హార్వెస్ట్ రికార్డును తొలగించాలా?")) {
        farmers[fIdx].lands[lIdx].history.splice(hIdx, 1);
        saveData();
        viewFarmerFullHistory(fIdx);
    }
}

function closeHistoryPopup() {
    let modal = document.getElementById("historyPopupModal");
    if (modal) modal.style.display = "none";
}

function selectFarmerForHarvest(fIdx, lIdx) {
    const harvestFarmer = document.getElementById("harvestFarmer");
    if (harvestFarmer) {
        harvestFarmer.value = fIdx;
        harvestFarmer.dispatchEvent(new Event('change'));
        setTimeout(() => {
            const checkbox = document.querySelector(`input[name='landCheckbox'][value='${lIdx}']`);
            if (checkbox) {
                checkbox.checked = true;
                checkbox.dispatchEvent(new Event('change'));
            }
        }, 120);
        harvestFarmer.scrollIntoView({ behavior: 'smooth' });
    }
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
    let reader = new FileReader();
    reader.onload = function(e) {
        try {
            let data = new Uint8Array(e.target.result);
            let workbook = XLSX.read(data, { type: 'array' });
            let worksheet = workbook.Sheets[workbook.SheetNames[0]];
            let jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
            if (jsonData.length === 0) {
                alert("ఫైల్‌లో డేటా లేదు!");
                return;
            }

            let addedFarmers = 0, updatedFarmers = 0, importedHarvests = 0;

            function getFieldValue(rowObj, possibleNames) {
                let keys = Object.keys(rowObj);
                for (let p of possibleNames) {
                    let cleanP = p.toLowerCase().replace(/[^a-z0-9]/g, '');
                    let matchedKey = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanP);
                    if (matchedKey && String(rowObj[matchedKey]).trim() !== '') {
                        return String(rowObj[matchedKey]).trim();
                    }
                }
                return '';
            }

            jsonData.forEach(row => {
                let clusterNo = getFieldValue(row, ['Cluster Name', 'Cluster No.', 'Cluster No', 'Cluster', 'CLUSTER']);
                let rowFaName = getFieldValue(row, ['FA Name', 'Field Assistant', 'FA']);
                if (rowFaName && !currentFAName) {
                    currentFAName = rowFaName;
                    localStorage.setItem("nbl_current_fa_name", currentFAName);
                }
                let fLastName = getFieldValue(row, ['Owner Last Name', 'Surname', 'Last Name']);
                let fFirstName = getFieldValue(row, ['Farm Owner Name', 'First Name', 'Farmer Name', 'Name', 'Owner Name']);
                let farmerName = (fLastName && fFirstName) ? `${fLastName} ${fFirstName}` : (fFirstName || fLastName || '');
                let sLastName = getFieldValue(row, ['Supplier Last Name']);
                let sFirstName = getFieldValue(row, ['Supplier Name']);
                let supplierName = (sLastName && sFirstName) ? `${sLastName} ${sFirstName}` : (sFirstName || sLastName || farmerName);
                let ownerId = getFieldValue(row, ['Farmowner ID', 'Owner ID', 'FarmownerID', 'OwnerID']);
                let sapId = getFieldValue(row, ['SAP ID', 'SAP', 'SAPID']);
                let supplierId = getFieldValue(row, ['Supplier ID', 'SupplierID']) || sapId;
                let landId = getFieldValue(row, ['Farmer/Land ID', 'Land ID', 'LandID', 'Plot ID', 'PlotID']);
                let oldLandId = getFieldValue(row, ['Old Land ID', 'OldLandID', 'Old_Land_ID', 'Old ID']);
                let area = parseFloat(getFieldValue(row, ['Area Proposed', 'Acres', 'Area', 'No. of Acres Harvesting'])) || 0;
                let phoneNum = getFieldValue(row, ['Phone Number', 'Phone', 'Mobile', 'Cell']);
                let plantYear = getFieldValue(row, ['Year of plantation', 'Plantation Year', 'Planting Year', 'Plant Year', 'Year']);
                let rawHDate = getFieldValue(row, ['Harvest Date', 'Date']);
                let hDate = rawHDate ? normalizeDateStr(rawHDate) : '';
                let hTons = parseFloat(getFieldValue(row, ['Estimated Tons', 'Tons'])) || 0;
                let hAcres = parseFloat(getFieldValue(row, ['No. of Acres Harvesting', 'Harvest Acres'])) || area;
                let hWeightBridge = getFieldValue(row, ['Expected CC', 'CC', 'WeightBridge']);

                if (farmerName || ownerId || landId) {
                    let cleanLandId = landId.trim();
                    let cleanOwnerId = ownerId.trim();
                    let cleanFarmerName = farmerName.trim().toLowerCase();
                    let targetFarmer = null;

                    if (cleanLandId) {
                        for (let f of farmers) {
                            if (f.lands && f.lands.some(l => String(l.landId || '').trim().toLowerCase() === cleanLandId.toLowerCase())) {
                                targetFarmer = f;
                                break;
                            }
                        }
                    }
                    if (!targetFarmer && cleanOwnerId) {
                        targetFarmer = farmers.find(f => String(f.owner || '').trim() === cleanOwnerId);
                    }
                    if (!targetFarmer && cleanFarmerName) {
                        targetFarmer = farmers.find(f => String(f.name || '').trim().toLowerCase() === cleanFarmerName);
                    }

                    if (targetFarmer) {
                        if (clusterNo && !targetFarmer.cluster) targetFarmer.cluster = clusterNo;
                        if (phoneNum && !targetFarmer.phone) targetFarmer.phone = phoneNum;
                        if (supplierId && !targetFarmer.supplierId) targetFarmer.supplierId = supplierId;
                        if (supplierName && !targetFarmer.supplier) targetFarmer.supplier = supplierName;
                        if (ownerId && !targetFarmer.owner) targetFarmer.owner = ownerId;
                        updatedFarmers++;
                    } else {
                        targetFarmer = {
                            name: farmerName || 'Unknown Farmer',
                            owner: ownerId,
                            sap: sapId,
                            supplierId: supplierId,
                            supplier: supplierName,
                            phone: phoneNum,
                            cluster: clusterNo,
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
                        let existingLand = targetFarmer.lands.find(l => String(l.landId || '').trim().toLowerCase() === cleanLandId.toLowerCase());
                        if (!existingLand) {
                            existingLand = {
                                landId: landId,
                                oldLandId: oldLandId,
                                cluster: clusterNo,
                                area: area,
                                plantYear: plantYear || 'N/A',
                                history: []
                            };
                            targetFarmer.lands.push(existingLand);
                        } else {
                            if (oldLandId && !existingLand.oldLandId) existingLand.oldLandId = oldLandId;
                            if (area > 0) existingLand.area = area;
                            if (plantYear) existingLand.plantYear = plantYear;
                        }
                        if (hDate || hTons > 0) {
                            if (!existingLand.history) existingLand.history = [];
                            let dateToUse = hDate || getTodayStr();
                            let isDup = existingLand.history.some(h => h.date === dateToUse && parseFloat(h.tons) === hTons);
                            if (!isDup) {
                                existingLand.history.push({
                                    date: dateToUse,
                                    acres: hAcres,
                                    tons: hTons,
                                    weightBridge: hWeightBridge,
                                    isHarvestDone: false
                                });
                                importedHarvests++;
                            }
                        }
                    }
                }
            });

            cleanupDuplicates();
            saveData();
            alert(`డేటా విజయవంతంగా ఇంపోర్ట్ అయ్యింది!\n- కొత్త రైతులు: ${addedFarmers}\n- అప్‌డేట్ అయినవి: ${updatedFarmers}\n- హార్వెస్ట్ రికార్డులు: ${importedHarvests}`);
        } catch (error) {
            console.error(error);
            alert("ఫైల్ ప్రాసెస్ చేయడంలో లోపం వచ్చింది.");
        }
    };
    reader.readAsArrayBuffer(file);
}

function initApp() {
    cleanupDuplicates();
    saveData();

    const importBtn = document.getElementById("importBtn");
    const excelFileInput = document.getElementById("excelFileInput");
    if (importBtn && excelFileInput) {
        importBtn.addEventListener("click", () => {
            if (excelFileInput.files.length > 0) processImportFile(excelFileInput.files[0]);
            else alert("Excel లేదా CSV ఫైల్ ఎంచుకోండి!");
        });
    }

    const downloadActBtn = document.getElementById("downloadActivityCSV");
    if (downloadActBtn) {
        downloadActBtn.addEventListener("click", () => downloadActivityCSV());
    }

    const harvestFarmer = document.getElementById("harvestFarmer");
    if (harvestFarmer) {
        harvestFarmer.addEventListener("change", e => {
            const fIdx = e.target.value;
            const container = document.getElementById("harvestLandContainer");
            if (!container) return;
            container.innerHTML = "";

            if (fIdx !== "" && farmers[fIdx] && farmers[fIdx].lands && farmers[fIdx].lands.length > 0) {
                let selectAllDiv = document.createElement("div");
                selectAllDiv.style.cssText = "padding: 6px 0; border-bottom: 2px solid #007bff; font-weight: bold; font-size: 13px; color: #007bff; margin-bottom: 8px;";
                selectAllDiv.innerHTML = `<label style="cursor:pointer;"><input type="checkbox" id="selectAllLands" style="margin-right: 8px;"> Select All Lands</label>`;
                container.appendChild(selectAllDiv);

                farmers[fIdx].lands.forEach((land, lIdx) => {
                    let div = document.createElement("div");
                    div.style.cssText = "padding: 8px 10px; font-size: 13px; background: #f8f9fa; border: 1px solid #ddd; border-radius: 6px; margin-bottom: 8px;";
                    let plantYearTag = land.plantYear ? `🌱 [${land.plantYear}] ` : '';
                    let oldLandTag = getLandOldId(land) ? ` | Old: <span style="color:#0f766e;">${getLandOldId(land)}</span>` : '';
                    div.innerHTML = `
                        <label style="cursor:pointer; font-weight:bold; display:block; margin-bottom: 4px;">
                            <input type="checkbox" name="landCheckbox" value="${lIdx}" class="land-select-cb" style="margin-right: 8px;">
                            ${plantYearTag}Land ID: <span style="color:#007bff;">${land.landId}</span>${oldLandTag} (${land.area} Acres)
                        </label>
                        <div id="landInputs_${lIdx}" style="display:none; margin-top: 6px; padding-top: 6px; border-top: 1px dashed #ccc;">
                            <div style="display:flex; gap:10px;">
                                <div style="flex:1;">
                                    <label style="font-size:11px; color:#555;">Acres:</label>
                                    <input type="number" id="acres_${lIdx}" value="${land.area || ''}" step="any" style="width:100%; padding:5px; font-size:12px; border:1px solid #ccc; border-radius:4px;">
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
                        let inputDiv = document.getElementById(`landInputs_${this.value}`);
                        if (inputDiv) inputDiv.style.display = this.checked ? "block" : "none";
                    });
                });

                const selectAllCb = document.getElementById("selectAllLands");
                if (selectAllCb) {
                    selectAllCb.addEventListener("change", function() {
                        document.querySelectorAll(".land-select-cb").forEach(cb => {
                            cb.checked = this.checked;
                            let inputDiv = document.getElementById(`landInputs_${cb.value}`);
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
    if (saveHarvestBtn) {
        saveHarvestBtn.addEventListener("click", () => {
            const fIdx = document.getElementById("harvestFarmer") ? document.getElementById("harvestFarmer").value : "";
            let selectedCheckboxes = document.querySelectorAll("input[name='landCheckbox']:checked");
            const harvestDateEl = document.getElementById("harvestDate");
            const hDate = harvestDateEl && harvestDateEl.value ? normalizeDateStr(harvestDateEl.value) : getTodayStr();
            const ccSelect = document.getElementById("harvestCC");
            const weightBridge = ccSelect ? ccSelect.value : "";

            if (fIdx === "" || selectedCheckboxes.length === 0) {
                alert("రైతు మరియు ల్యాండ్ ఎంచుకోండి!");
                return;
            }

            let savedCount = 0;
            selectedCheckboxes.forEach(cb => {
                let lIdx = cb.value;
                let hAcres = document.getElementById(`acres_${lIdx}`) ? document.getElementById(`acres_${lIdx}`).value : "0";
                let hTons = document.getElementById(`tons_${lIdx}`) ? document.getElementById(`tons_${lIdx}`).value : "0";
                if (parseFloat(hTons) > 0) {
                    if (!farmers[fIdx].lands[lIdx].history) farmers[fIdx].lands[lIdx].history = [];
                    farmers[fIdx].lands[lIdx].history.push({
                        date: hDate,
                        acres: parseFloat(hAcres) || farmers[fIdx].lands[lIdx].area || 0,
                        tons: parseFloat(hTons) || 0,
                        weightBridge: weightBridge,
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
                harvestFarmer.dispatchEvent(new Event('change'));
            }
            alert("హార్వెస్ట్ వివరాలు సేవ్ అయ్యాయి!");
        });
    }

    const downloadCSVBtn = document.getElementById("downloadCSV");
    if (downloadCSVBtn) downloadCSVBtn.addEventListener("click", downloadHarvestCSV);

    const searchInput = document.getElementById("search");
    let searchDebounceTimer = null;
    if (searchInput) {
        searchInput.addEventListener("input", e => {
            clearTimeout(searchDebounceTimer);
            let term = e.target.value.toLowerCase().trim();
            searchDebounceTimer = setTimeout(() => {
                if (!term) {
                    renderFarmerCards(farmers);
                    return;
                }
                let filtered = [];
                farmerSearchMap.forEach((searchKey, idx) => {
                    if (searchKey.includes(term)) filtered.push(farmers[idx]);
                });
                renderFarmerCards(filtered);
            }, 120);
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}

function importData(event) {
    let file = event.target.files[0];
    if (file) {
        let fileInput = document.getElementById("excelFileInput");
        if (fileInput) {
            let container = new DataTransfer();
            container.items.add(file);
            fileInput.files = container.files;
        }
        let importBtn = document.getElementById("importBtn");
        if (importBtn) importBtn.click();
    }
}

function toggleAddForm() {
    openFormModal('addFarmer');
}

function saveNewFarmerLand() {
    saveModalFarmer();
}

// =========================================================
// FA APP -> SHARED APP BRIDGE (NO GOOGLE SHEET)
// =========================================================
const SHARED_APP_BRIDGE_KEY = "nbl_shared_fa_to_master_bridge_v1";

function syncToSharedAppBridge() {
  try {
    const bundle = {
      exportedAt: new Date().toISOString(),
      faName: currentFAName || "",
      farmers: farmers || []
    };
    localStorage.setItem(SHARED_APP_BRIDGE_KEY, JSON.stringify(bundle));
  } catch (e) {
    console.error("Bridge sync error:", e);
  }
}

function exportSyncBundleJSON() {
  syncToSharedAppBridge();
  const payload = {
    app: "NBL_FA_APP",
    exportedAt: new Date().toISOString(),
    faName: currentFAName || "",
    farmers: farmers || []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FA_Sync_${(currentFAName || "Cluster").replace(/\s+/g, "_")}_${getTodayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

(function hookBridgeIntoSaveData() {
  if (typeof window.saveData === "function") {
    const origSaveData = window.saveData;
    window.saveData = function() {
      origSaveData();
      syncToSharedAppBridge();
    };
  }
  setTimeout(syncToSharedAppBridge, 500);
})();

// =========================================================
// ALL CLUSTERS FIREBASE UPLOAD + CLUSTER LOGIN + LIVE SYNC
// =========================================================
(function () {
  if (window.__NBL_ALL_CLUSTER_FIREBASE_LOADED__) return;
  window.__NBL_ALL_CLUSTER_FIREBASE_LOADED__ = true;

  const DB_URL = "https://oilpam-tracker-default-rtdb.firebaseio.com";
  const SESSION_KEY = "nbl_active_cluster_session_v1";
  const DEFAULT_PIN = "1234";
  const ADMIN_PIN = "9999"; // మీ Admin PIN ఇక్కడ మార్చుకోవచ్చు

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
      sessionStorage.setItem(SESSION_KEY, str);
      localStorage.setItem(SESSION_KEY, str);
    } catch (_) {}
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function parseExcelRowsToClusterMap(jsonData) {
    function getField(rowObj, names) {
      const keys = Object.keys(rowObj || {});
      for (const p of names) {
        const cleanP = p.toLowerCase().replace(/[^a-z0-9]/g, "");
        const k = keys.find(key => key.toLowerCase().replace(/[^a-z0-9]/g, "") === cleanP);
        if (k && rowObj[k] !== null && rowObj[k] !== undefined && String(rowObj[k]).trim() !== "") {
          return String(rowObj[k]).trim();
        }
      }
      return "";
    }

    const clusterBuckets = new Map();

    (jsonData || []).forEach(row => {
      const rawCluster = getField(row, ["Cluster Name", "Cluster No.", "Cluster No", "Cluster", "CLUSTER"]);
      const cKey = cleanClusterKey(rawCluster);
      if (!cKey) return;

      const clusterDisplay = /^\d+\.0+$/.test(rawCluster) ? String(parseInt(rawCluster, 10)) : rawCluster.trim();

      if (!clusterBuckets.has(cKey)) clusterBuckets.set(cKey, []);
      const list = clusterBuckets.get(cKey);

      const fLast = getField(row, ["Owner Last Name", "Surname", "Last Name"]);
      const fFirst = getField(row, ["Farm Owner Name", "First Name", "Farmer Name", "Name", "Owner Name"]);
      const farmerName = (fLast && fFirst) ? `${fLast} ${fFirst}` : (fFirst || fLast || "");

      const sLast = getField(row, ["Supplier Last Name"]);
      const sFirst = getField(row, ["Supplier Name"]);
      const supplierName = (sLast && sFirst) ? `${sLast} ${sFirst}` : (sFirst || sLast || farmerName);

      const ownerId = getField(row, ["Farmowner ID", "Owner ID", "FarmownerID", "OwnerID"]);
      const sapId = getField(row, ["SAP ID", "SAP", "SAPID"]);
      const supplierId = getField(row, ["Supplier ID", "SupplierID"]) || sapId;
      const landId = getField(row, ["Farmer/Land ID", "Land ID", "LandID", "Plot ID", "PlotID"]);
      const oldLandId = getField(row, ["Old Land ID", "OldLandID", "Old_Land_ID", "Old ID"]);
      const area = parseFloat(getField(row, ["Area Proposed", "Acres", "Area", "No. of Acres Harvesting"])) || 0;
      const phoneNum = getField(row, ["Phone Number", "Phone", "Mobile", "Cell"]);
      const plantYear = getField(row, ["Year of plantation", "Plantation Year", "Planting Year", "Plant Year", "Year"]);
      const rawHDate = getField(row, ["Harvest Date", "Date"]);
      const hDate = rawHDate && typeof normalizeDateStr === "function" ? normalizeDateStr(rawHDate) : rawHDate;
      const hTons = parseFloat(getField(row, ["Estimated Tons", "Tons"])) || 0;
      const hAcres = parseFloat(getField(row, ["No. of Acres Harvesting", "Harvest Acres"])) || area;
      const hWeightBridge = getField(row, ["Expected CC", "CC", "WeightBridge"]);

      if (!farmerName && !ownerId && !landId) return;

      let targetFarmer = null;
      if (landId) {
        targetFarmer = list.find(f =>
          Array.isArray(f.lands) &&
          f.lands.some(l => String(l.landId || "").trim().toLowerCase() === landId.toLowerCase())
        );
      }
      if (!targetFarmer && ownerId) {
        targetFarmer = list.find(f => String(f.owner || "").trim() === ownerId);
      }
      if (!targetFarmer && farmerName) {
        targetFarmer = list.find(f => String(f.name || "").trim().toLowerCase() === farmerName.toLowerCase());
      }

      if (!targetFarmer) {
        targetFarmer = {
          name: farmerName || "Unknown Farmer",
          owner: ownerId,
          sap: sapId,
          supplierId: supplierId,
          supplier: supplierName,
          phone: phoneNum,
          cluster: clusterDisplay,
          lands: [],
          generalVisits: [],
          fertilizerHistory: [],
          fieldActivities: []
        };
        list.push(targetFarmer);
      } else {
        if (phoneNum && !targetFarmer.phone) targetFarmer.phone = phoneNum;
        if (supplierId && !targetFarmer.supplierId) targetFarmer.supplierId = supplierId;
        if (supplierName && !targetFarmer.supplier) targetFarmer.supplier = supplierName;
        if (ownerId && !targetFarmer.owner) targetFarmer.owner = ownerId;
        if (clusterDisplay && !targetFarmer.cluster) targetFarmer.cluster = clusterDisplay;
      }

      if (landId) {
        let existingLand = targetFarmer.lands.find(
          l => String(l.landId || "").trim().toLowerCase() === landId.toLowerCase()
        );
        if (!existingLand) {
          existingLand = {
            landId: landId,
            oldLandId: oldLandId,
            cluster: clusterDisplay,
            area: area,
            plantYear: plantYear || "N/A",
            history: []
          };
          targetFarmer.lands.push(existingLand);
        } else {
          if (oldLandId && !existingLand.oldLandId) existingLand.oldLandId = oldLandId;
          if (area > 0) existingLand.area = area;
          if (plantYear) existingLand.plantYear = plantYear;
        }

        if (hDate || hTons > 0) {
          const dUse = hDate || (typeof getTodayStr === "function" ? getTodayStr() : new Date().toISOString().slice(0, 10));
          const isDup = existingLand.history.some(
            h => h.date === dUse && parseFloat(h.tons) === hTons
          );
          if (!isDup) {
            existingLand.history.push({
              date: dUse,
              acres: hAcres,
              tons: hTons,
              weightBridge: hWeightBridge,
              isHarvestDone: false
            });
          }
        }
      }
    });

    return clusterBuckets;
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
    const batchSize = 6;

    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(batch.map(async ([cKey, cFarmers]) => {
        const authUrl = `${DB_URL}/cluster_auth/${encodeURIComponent(cKey)}.json`;
        const authCheck = await fetch(authUrl);
        const existingAuth = authCheck.ok ? await authCheck.json() : null;
        if (!existingAuth || !existingAuth.pin) {
          await fetch(authUrl, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              clusterKey: cKey,
              clusterLabel: (cFarmers[0] && cFarmers[0].cluster) || cKey,
              pin: pinToSet,
              updatedAt: new Date().toISOString()
            })
          });
        }

        const dataUrl = `${DB_URL}/cluster_data/${encodeURIComponent(cKey)}/farmers.json`;
        const res = await fetch(dataUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cFarmers)
        });
        if (!res.ok) {
          throw new Error(`Cluster ${cKey} upload failed (HTTP ${res.status})`);
        }
        done++;
        if (typeof onProgress === "function") onProgress(done, total, cKey);
      }));
    }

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
    const dataRes = await fetch(dataUrl);
    if (!dataRes.ok) throw new Error(`Cluster ${cKey} డేటా లోడ్ అవ్వలేదు.`);

    const rawFarmers = await dataRes.json();
    const list = Array.isArray(rawFarmers)
      ? rawFarmers
      : rawFarmers && typeof rawFarmers === "object"
        ? Object.values(rawFarmers)
        : [];

    setSession({
      clusterKey: cKey,
      clusterLabel: authObj.clusterLabel || rawClusterInput.trim(),
      loggedInAt: Date.now()
    });

    if (Array.isArray(farmers)) {
      farmers.length = 0;
      list.forEach(item => {
        if (item && typeof item === "object") farmers.push(item);
      });
    } else {
      window.farmers = list;
    }

    if (typeof cleanupDuplicates === "function") cleanupDuplicates();
    if (typeof buildSearchIndex === "function") buildSearchIndex();
    if (typeof updateDashboard === "function") updateDashboard();
    if (typeof populateFarmerDropdowns === "function") populateFarmerDropdowns();
    if (typeof renderHarvestedTable === "function") renderHarvestedTable();
    if (typeof renderTodayHarvestTable === "function") renderTodayHarvestTable();
    if (typeof renderFarmerCards === "function") renderFarmerCards();

    try {
      localStorage.setItem("nbl_farmers_data", JSON.stringify(list));
      localStorage.setItem("farmersData", JSON.stringify(list));
    } catch (_) {}

    return { clusterKey: cKey, count: list.length };
  }

  async function pushCurrentClusterToFirebase() {
    const sess = getSession();
    if (!sess || !sess.clusterKey) return;
    const list = Array.isArray(farmers) ? farmers : (window.farmers || []);
    const url = `${DB_URL}/cluster_data/${encodeURIComponent(sess.clusterKey)}/farmers.json`;
    try {
      await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(list)
      });
    } catch (e) {
      console.warn("Cluster Firebase sync pending (offline/retry):", e);
    }
  }

  function wrapSaveDataForCloud() {
    if (typeof window.saveData === "function" && !window.__NBL_SAVE_WRAPPED_FOR_CLUSTER__) {
      window.__NBL_SAVE_WRAPPED_FOR_CLUSTER__ = true;
      const orig = window.saveData;
      window.saveData = function () {
        orig.apply(this, arguments);
        pushCurrentClusterToFirebase();
      };
    }
  }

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
          <button id="cLoginSubmitBtn" type="button" style="background:#0f766e; color:#fff; border:none; padding:11px; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer;">Login & Load Cluster Data</button>
          <div id="cLoginStatusMsg" style="font-size:12px; color:#dc2626; min-height:18px;"></div>
        </div>

        <div style="margin-top:10px; text-align:right;">
          <button id="cAdminUnlockBtn" type="button" style="background:none; border:none; color:#64748b; font-size:11.5px; text-decoration:underline; cursor:pointer;">🔒 Admin Upload</button>
        </div>

        <div id="cAdminBulkSection" style="display:none; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-top:10px;">
          <div style="font-size:12.5px; font-weight:700; color:#1e293b; margin-bottom:6px;">📤 Admin: All Clusters Bulk Upload (Excel)</div>
          <input id="cBulkExcelInput" type="file" accept=".xlsx,.xls,.csv" style="width:100%; font-size:12px; margin-bottom:8px;">
          <button id="cBulkUploadBtn" type="button" style="width:100%; background:#2563eb; color:#fff; border:none; padding:9px; border-radius:8px; font-size:12.5px; font-weight:700; cursor:pointer;">Upload All Clusters to Firebase</button>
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
      bulkMsg.textContent = "Clusters విభజించి అప్‌లోడ్ చేస్తోంది...";
      try {
        const total = await uploadAllClustersToFirebase(bulkFile.files[0], DEFAULT_PIN, (done, tot, ck) => {
          bulkMsg.textContent = `Uploaded ${done}/${tot} clusters (Last: ${ck})...`;
        });
        bulkMsg.textContent = `పూర్తయింది! మొత్తం ${total} clusters Firebase లో సేవ్ అయ్యాయి (Default PIN: ${DEFAULT_PIN}).`;
      } catch (err) {
        bulkMsg.style.color = "#dc2626";
        bulkMsg.textContent = err.message || "Upload లోపం వచ్చింది.";
      } finally {
        bulkBtn.disabled = false;
        bulkBtn.textContent = "Upload All Clusters to Firebase";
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
      <span>🟢 Active Cluster: <strong>${clusterKey}</strong> (Firebase Sync)</span>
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
    wrapSaveDataForCloud();
    const sess = getSession();
    if (sess && sess.clusterKey) {
      addClusterTopBadge(sess.clusterKey);
      try {
        const res = await fetch(`${DB_URL}/cluster_data/${encodeURIComponent(sess.clusterKey)}/farmers.json`);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data && typeof data === "object" ? Object.values(data) : []);
          if (list.length > 0 && Array.isArray(farmers)) {
            farmers.length = 0;
            list.forEach(x => farmers.push(x));
            if (typeof cleanupDuplicates === "function") cleanupDuplicates();
            if (typeof buildSearchIndex === "function") buildSearchIndex();
            if (typeof updateDashboard === "function") updateDashboard();
            if (typeof populateFarmerDropdowns === "function") populateFarmerDropdowns();
            if (typeof renderHarvestedTable === "function") renderHarvestedTable();
            if (typeof renderTodayHarvestTable === "function") renderTodayHarvestTable();
            if (typeof renderFarmerCards === "function") renderFarmerCards();
          }
        }
      } catch (_) {}
    } else {
      showLoginOverlay();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 300));
  } else {
    setTimeout(boot, 300);
  }
})();

// =========================================================
// TODAY RECEIVED (CLUSTER-BASED FILTER + TODAY-ONLY + SUPPLIER NAME)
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
  let observerStarted = false;
  let lookupCache = {
    byId: new Map(),
    myClusters: new Set(),
    loadedAt: 0
  };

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
    return String(v || "").trim().toLowerCase().replace(/^0+/, "");
  }

  function normText(v) {
    return String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function extractClusterCode(v) {
    const s = String(v || "").trim().toLowerCase();
    const m = s.match(/\b(c?\d{2,5})\b/i);
    if (m) return m[1].replace(/^c/, "");
    return normText(s);
  }

  function addClusterKeys(set, clusterVal) {
    if (!clusterVal) return;
    const full = normText(clusterVal);
    const code = extractClusterCode(clusterVal);
    if (full) set.add(full);
    if (code) set.add(code);
  }

  function pickId(obj) {
    if (!obj || typeof obj !== "object") return "";
    const keys = [
      "supplierId", "suppId", "supplier_id", "sapId", "sap",
      "farmerId", "code", "owner", "ownerId", "harvestingCode", "harvCode"
    ];
    for (const k of keys) {
      const s = String(obj[k] || "").trim();
      if (s) return s;
    }
    return "";
  }

  function pickSupplierName(obj) {
    if (!obj || typeof obj !== "object") return "";
    const keys = [
      "supplierName", "supplier_name", "suppName", "supplier",
      "farmerName", "ownerName", "name"
    ];
    for (const k of keys) {
      const s = String(obj[k] || "").trim();
      if (s) return s;
    }
    return "";
  }

  function fmtDateSafe(d) {
    if (!d) return "";
    if (typeof d === "number") {
      const dt = new Date(d);
      if (!isNaN(dt.getTime())) {
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }
    }
    const s = String(d).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    if (s.includes("T")) return s.split("T")[0];
    const parts = s.split(/[\/\-]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
      }
      const yr = parts[2].length === 2 ? "20" + parts[2] : parts[2];
      return `${yr}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    }
    return s;
  }

  function isoDateOffset(offsetDays) {
    const dt = new Date();
    dt.setDate(dt.getDate() + (offsetDays || 0));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function getFarmersSafe() {
    try {
      if (typeof farmers !== "undefined" && Array.isArray(farmers)) return farmers;
      if (Array.isArray(window.farmers)) return window.farmers;
    } catch (_) {}
    return [];
  }

  async function refreshLookup(force) {
    const now = Date.now();
    if (!force && lookupCache.loadedAt && now - lookupCache.loadedAt < 30000) {
      return lookupCache;
    }

    const byId = new Map();
    const myClusters = new Set();

    try {
      const activeSessRaw = sessionStorage.getItem("nbl_active_cluster_session_v1") || localStorage.getItem("nbl_active_cluster_session_v1");
      if (activeSessRaw) {
        const activeSess = JSON.parse(activeSessRaw);
        if (activeSess && activeSess.clusterKey) addClusterKeys(myClusters, activeSess.clusterKey);
        if (activeSess && activeSess.clusterLabel) addClusterKeys(myClusters, activeSess.clusterLabel);
      }
    } catch (_) {}

    const indexLocalFarmer = (f) => {
      if (!f || typeof f !== "object") return;
      const fCluster = String(f.cluster || f.clusterName || "").trim();
      const supName = pickSupplierName(f);

      addClusterKeys(myClusters, fCluster);
      if (Array.isArray(f.clusters)) {
        f.clusters.forEach(c => addClusterKeys(myClusters, c));
      }
      (Array.isArray(f.lands) ? f.lands : []).forEach(l => {
        const lCluster = (l && (l.cluster || l.clusterName)) || fCluster;
        addClusterKeys(myClusters, lCluster);
      });

      const ids = [
        pickId(f), f.id, f.supplierId, f.suppId, f.sap, f.sapId,
        f.owner, f.ownerId, f.code, f.harvestingCode, f.harvCode
      ];

      ids.forEach(raw => {
        const nid = normId(raw);
        if (!nid) return;
        const prev = byId.get(nid) || {};
        byId.set(nid, {
          cluster: fCluster || prev.cluster || "",
          supplierName: supName || prev.supplierName || "",
          isLocal: true
        });
      });
    };

    getFarmersSafe().forEach(f => indexLocalFarmer(f));

    try {
      const cached = JSON.parse(localStorage.getItem("kata_synced_farmers_v6") || "[]");
      if (Array.isArray(cached)) {
        cached.forEach(f => {
          const supName = pickSupplierName(f);
          const fCluster = String(f.cluster || f.clusterName || "").trim();
          const ids = [
            pickId(f), f.id, f.supplierId, f.suppId, f.sap, f.sapId,
            f.owner, f.ownerId, f.code, f.harvestingCode, f.harvCode
          ];
          ids.forEach(raw => {
            const nid = normId(raw);
            if (!nid) return;
            const prev = byId.get(nid) || {};
            byId.set(nid, {
              cluster: prev.cluster || fCluster || "",
              supplierName: prev.supplierName || supName || "",
              isLocal: Boolean(prev.isLocal)
            });
          });
        });
      }
    } catch (_) {}

    try {
      const [cRes, fRes] = await Promise.all([
        fetch(`${DB_URL}/clusters.json?t=${now}`).catch(() => null),
        fetch(`${DB_URL}/farmers.json?t=${now}`).catch(() => null)
      ]);

      const indexRemoteFarmer = (f, cFallback) => {
        if (!f || typeof f !== "object") return;
        const cluster = String(f.cluster || f.clusterName || cFallback || "").trim();
        const supName = pickSupplierName(f);
        const ids = [
          pickId(f), f.id, f.supplierId, f.suppId, f.sap, f.sapId,
          f.owner, f.ownerId, f.code, f.harvestingCode, f.harvCode
        ];
        ids.forEach(raw => {
          const nid = normId(raw);
          if (!nid) return;
          const prev = byId.get(nid) || {};
          byId.set(nid, {
            cluster: prev.cluster || cluster || "",
            supplierName: prev.supplierName || supName || "",
            isLocal: Boolean(prev.isLocal)
          });
        });
      };

      if (cRes && cRes.ok) {
        const cData = await cRes.json();
        if (cData && typeof cData === "object") {
          Object.entries(cData).forEach(([k, bundle]) => {
            if (!bundle || typeof bundle !== "object") return;
            const cName = String(bundle.cluster || bundle.clusterName || k || "").trim();
            const arr = Array.isArray(bundle.farmers)
              ? bundle.farmers
              : bundle.farmers && typeof bundle.farmers === "object"
                ? Object.values(bundle.farmers)
                : [];
            if (arr.length) arr.forEach(f => indexRemoteFarmer(f, cName));
            else indexRemoteFarmer(bundle, cName);
          });
        }
      }

      if (fRes && fRes.ok) {
        const fData = await fRes.json();
        const arr = Array.isArray(fData)
          ? fData
          : fData && typeof fData === "object"
            ? Object.values(fData)
            : [];
        arr.forEach(f => indexRemoteFarmer(f, ""));
      }
    } catch (_) {}

    lookupCache = { byId, myClusters, loadedAt: now };
    return lookupCache;
  }

  function resolveMeta(entry) {
    const nid = normId(entry.supplierId || entry.harvestingCode);
    const idInfo = nid ? lookupCache.byId.get(nid) : null;

    const clusterRaw = String(entry.cluster || idInfo?.cluster || "").trim();
    const rawSupName = String(entry.supplierName || idInfo?.supplierName || "").trim();
    const cleanSupName = rawSupName.replace(/\s*\([^)]*\)\s*$/, "").trim() || rawSupName;

    return {
      cluster: clusterRaw,
      supplierName: cleanSupName || "Supplier",
      isLocalSupplier: Boolean(idInfo && idInfo.isLocal)
    };
  }

  function belongsToCluster(entry) {
    const meta = resolveMeta(entry);
    const entryFull = normText(meta.cluster);
    const entryCode = extractClusterCode(meta.cluster);

    if (entryFull || entryCode) {
      if (!lookupCache.myClusters || lookupCache.myClusters.size === 0) {
        return false;
      }
      return (
        (entryFull && lookupCache.myClusters.has(entryFull)) ||
        (entryCode && lookupCache.myClusters.has(entryCode))
      );
    }

    return meta.isLocalSupplier;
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
    if (sp) {
      statusMap[sp] = Object.assign({}, stObj, { linked: green });
    }
    try {
      localStorage.setItem(LINKED_IDS_KEY, JSON.stringify(Array.from(linkedIds)));
      localStorage.setItem(LINK_KEY, JSON.stringify(statusMap));
    } catch (_) {}
  }

  function injectStyles() {
    if (!document.head || document.getElementById("nblKataPatchStyles")) return;
    const style = document.createElement("style");
    style.id = "nblKataPatchStyles";
    style.textContent = `
      .harv-rec-toolbar { display:flex !important; justify-content:flex-end !important; margin:6px 0 !important; }
      #todayReceivedActionBtn { background:#d97706 !important; color:#fff !important; border:none !important; border-radius:999px !important; padding:6px 12px !important; font-size:12px !important; font-weight:700 !important; cursor:pointer !important; display:inline-flex !important; align-items:center !important; gap:6px !important; }
      #todayReceivedActionBtn .harv-rec-badge { background:#fff !important; color:#b45309 !important; border-radius:999px !important; padding:1px 6px !important; font-size:11px !important; font-weight:800 !important; }
      #todayReceivedDrawerBox { background:#fffbeb; border:1px solid #f59e0b; border-left:4px solid #b45309; border-radius:10px; padding:10px; margin:6px 0 10px; }
      .today-rec-row { background:#fff; border:1px solid #fde68a; border-radius:8px; padding:8px 10px; margin-top:6px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12.5px; }
      [data-harv-color="green"], .harv-status-green { background-color:#dcfce7 !important; border-color:#16a34a !important; color:#14532d !important; }
      [data-harv-color="yellow"], .harv-status-yellow { background-color:#fef9c3 !important; border-color:#eab308 !important; color:#713f12 !important; }
      [data-harv-color="red"], .harv-status-red { background-color:#fee2e2 !important; border-color:#dc2626 !important; color:#7f1d1d !important; }
      .harv-status-pill { color:#fff; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:999px; margin-left:6px; display:inline-block; }
      .harv-pill-green { background:#15803d; }
      .harv-pill-yellow { background:#ca8a04; }
      .harv-pill-red { background:#dc2626; }
    `;
    document.head.appendChild(style);
  }

  function findExportBtn() {
    const els = Array.from(document.querySelectorAll("button, a, div"));
    return els.find(el => {
      if (
        el.id === "todayReceivedActionBtn" ||
        el.id === "todayReceivedDrawerBox" ||
        el.closest("#todayReceivedDrawerBox") ||
        el.closest(".harv-rec-toolbar")
      ) return false;
      const t = (el.textContent || "").trim();
      return t.includes("బ్యాకప్ డౌన్‌లోడ్") || t.toLowerCase().includes("excel export");
    });
  }

  function mountButton() {
    if (!document.body) return;
    injectStyles();

    let btn = document.getElementById("todayReceivedActionBtn");
    let box = document.getElementById("todayReceivedDrawerBox");
    let bar = document.querySelector(".harv-rec-toolbar");

    if (!btn) {
      btn = document.createElement("button");
      btn.id = "todayReceivedActionBtn";
      btn.type = "button";
      btn.innerHTML = `<span>📥 Today Received</span><span id="todayRecBadgeCount" class="harv-rec-badge">${itemsList.length}</span>`;
      btn.addEventListener("click", () => {
        const b = document.getElementById("todayReceivedDrawerBox");
        if (!b) return;
        const open = b.style.display !== "block";
        b.style.display = open ? "block" : "none";
        if (open) fetchSlips(false);
      });
    }

    if (!box) {
      box = document.createElement("div");
      box.id = "todayReceivedDrawerBox";
      box.style.display = "none";
    }

    if (!bar) {
      bar = document.createElement("div");
      bar.className = "harv-rec-toolbar";
    }

    if (!bar.contains(btn)) bar.appendChild(btn);

    const expBtn = findExportBtn();
    if (expBtn && expBtn.parentNode) {
      if (bar.parentNode !== expBtn.parentNode || bar.nextSibling !== expBtn) {
        expBtn.parentNode.insertBefore(bar, expBtn);
      }
      if (box.parentNode !== expBtn.parentNode || box.previousSibling !== bar) {
        expBtn.parentNode.insertBefore(box, bar.nextSibling);
      }
    } else {
      if (!bar.parentNode) document.body.prepend(bar);
      if (!box.parentNode) bar.insertAdjacentElement("afterend", box);
    }

    const badge = document.getElementById("todayRecBadgeCount");
    if (badge) badge.textContent = String(itemsList.length);
  }

  function evalMorning(targetId) {
    const clean = normId(targetId);
    if (!clean) return { color: "red", label: "NO HARVEST (RED)", reason: "ID ఎంటర్ చేయలేదు" };

    const todayStr = isoDateOffset(0);
    const yestStr = isoDateOffset(-1);
    let anyEntry = false;
    let isToday = false;
    let isYest = false;

    const checkEntry = (obj, fbDate) => {
      if (!obj || typeof obj !== "object") return;
      const d = fmtDateSafe(obj.date || obj.harvestDate || obj.createdDate || fbDate);
      if (!d) return;
      anyEntry = true;
      if (d === todayStr) isToday = true;
      if (d === yestStr) isYest = true;
    };

    getFarmersSafe().forEach(f => {
      const fSup = normId(pickId(f));
      const fCode = normId(f.harvestingCode || f.harvCode || f.code);
      const fMatch = (fSup && fSup === clean) || (fCode && fCode === clean);

      (f.lands || []).forEach(l => {
        const lCode = normId(l.harvestingCode || l.harvCode || l.code);
        const lMatch = fMatch || (lCode && lCode === clean);
        if (lMatch && (l.lastHarvestDate || l.harvestDate || l.date)) {
          checkEntry({ date: l.lastHarvestDate || l.harvestDate || l.date }, "");
        }
        (Array.isArray(l.history) ? l.history : []).forEach(h => {
          const hSup = normId(pickId(h));
          const hCode = normId(h.harvestingCode || h.harvCode || h.code);
          if (lMatch || (hSup && hSup === clean) || (hCode && hCode === clean)) {
            checkEntry(h, l.lastHarvestDate || l.harvestDate || l.date);
          }
        });
        (Array.isArray(l.harvests) ? l.harvests : []).forEach(hv => {
          const hvSup = normId(pickId(hv));
          const hvCode = normId(hv.harvestingCode || hv.harvCode || hv.code);
          if (lMatch || (hvSup && hvSup === clean) || (hvCode && hvCode === clean)) {
            checkEntry(hv, l.lastHarvestDate || l.harvestDate || l.date);
          }
        });
      });

      (Array.isArray(f.harvests) ? f.harvests : []).forEach(hv => {
        const hvCode = normId(hv.harvestingCode || hv.harvCode || hv.code);
        if (fMatch || (hvCode && hvCode === clean)) checkEntry(hv, "");
      });

      (Array.isArray(f.fieldActivities) ? f.fieldActivities : []).forEach(act => {
        if (act && act.activity === "Harvesting") {
          const aSup = normId(act.supplierCode || act.ownerId);
          const aLand = normId(act.landId);
          if (fMatch || (aSup && aSup === clean) || (aLand && aLand === clean)) checkEntry(act, "");
        }
      });
    });

    if (isToday) return { color: "green", label: "MRG HARVEST GREEN", reason: "ఈరోజు ఉదయం Harvest లో ఉంది" };
    if (isYest) return { color: "yellow", label: "YESTERDAY YELLOW", reason: "నిన్న Harvest లో ఉంది" };
    if (!anyEntry) return { color: "red", label: "NO HARVEST RED", reason: "Harvesting ఎంట్రీ లేదు" };
    return { color: "red", label: "NOT IN MRG RED", reason: "ఈరోజు ఉదయం Harvest లో లేదు" };
  }

  window.__nblLinkMorningSap = function (defaultId, entryId, tons, date) {
    const entered = window.prompt("ఉదయం కొట్టిన Harvest ఉన్న Supplier ID (SAP ID) ఎంటర్ చేయండి:", defaultId || "");
    if (entered === null) return;

    const targetId = String(entered || "").trim() || defaultId || "";
    const res = evalMorning(targetId);
    const isGreen = res.color === "green";

    saveLink(entryId, targetId, {
      id: targetId,
      color: res.color,
      label: res.label,
      tons: tons,
      date: date || isoDateOffset(0),
      updatedAt: Date.now()
    });

    if (isGreen) {
      const targetEid = normId(entryId);
      itemsList = itemsList.filter(it => {
        if (targetEid && normId(it.id) === targetEid) return false;
        return !isGreenLinked(it);
      });
    }

    ["renderFarmerCards", "renderFarmers", "updateDashboard", "renderDashboard", "renderTodayHarvestTable", "renderHistory"]
      .forEach(fnName => {
        if (typeof window[fnName] === "function") {
          try { window[fnName](); } catch (_) {}
        }
      });

    mountButton();
    renderList();
    applyColors();

    const icon = res.color === "green" ? "🟢" : res.color === "yellow" ? "🟡" : "🔴";
    alert(`${icon} ${res.label}\nID: ${targetId || "(ఖాళీ)"}\n${res.reason}`);
  };

  function renderList() {
    mountButton();
    const box = document.getElementById("todayReceivedDrawerBox");
    if (!box) return;

    const todayStr = isoDateOffset(0);
    itemsList = itemsList.filter(it => it.date === todayStr && !isGreenLinked(it) && belongsToCluster(it));

    const badge = document.getElementById("todayRecBadgeCount");
    if (badge) badge.textContent = String(itemsList.length);

    const clusterList = Array.from(lookupCache.myClusters || []);
    const cTag = clusterList.length ? ` (Clusters: ${clusterList.slice(0, 4).join(", ")})` : "";

    if (!itemsList.length) {
      box.innerHTML = `<div style="font-size:12.5px; color:#64748b;">ఈరోజు (${todayStr}) పెండింగ్ Kata ఎంట్రీలు ఏమీ లేవు${cTag}.</div>`;
      return;
    }

    box.innerHTML =
      `<div style="font-weight:700; color:#92400e; font-size:13px; margin-bottom:4px;">Today Received (${todayStr})${cTag} — Only GREEN removes</div>` +
      itemsList.map((item, idx) => {
        const supVal = item.supplierId || item.harvestingCode || "";
        const safeSup = String(supVal).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const safeId = String(item.id).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const safeDate = String(item.date).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

        const st = statusMap[normId(item.id)] || statusMap[normId(supVal)];
        const rowStyle = st?.color === "yellow"
          ? "background:#fef9c3; border-color:#eab308;"
          : st?.color === "red"
            ? "background:#fee2e2; border-color:#dc2626;"
            : "";
        const btnBg = st?.color === "yellow"
          ? "#ca8a04"
          : st?.color === "red"
            ? "#dc2626"
            : "#b45309";

        return `
          <div class="today-rec-row" style="${rowStyle}">
            <div>
              <strong>${idx + 1}. Supplier ID: ${supVal || "-"} — ${item.supplierName || "Supplier"}</strong><br>
              <span style="color:#475569; font-size:11.5px;">${item.date} • ${item.cluster ? "Cluster: " + item.cluster + " • " : ""}${item.ccName}${st && st.color !== "green" ? " • " + st.label : ""}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <strong style="color:#0f766e;">${Number(item.tons || 0).toFixed(3)} T</strong>
              <button type="button"
                onclick="window.__nblLinkMorningSap('${safeSup}', '${safeId}', ${Number(item.tons || 0)}, '${safeDate}')"
                style="background:${btnBg}; color:#fff; border:none; border-radius:6px; padding:5px 9px; font-weight:700; cursor:pointer; font-size:12px;">
                ${st && st.color !== "green" ? st.label : "🔗 Link"}
              </button>
            </div>
          </div>
        `;
      }).join("");
  }

  function applyColors() {
    injectStyles();
    const todayStr = isoDateOffset(0);
    const entries = Object.values(statusMap).filter(
      v => v && typeof v === "object" && v.color && (!v.date || fmtDateSafe(v.date) === todayStr)
    );
    if (!entries.length) return;

    document.querySelectorAll("tr, .card, .farmer-card, .land-card, .history-item, .entry-row, li").forEach(el => {
      if (el.id === "todayReceivedDrawerBox" || el.closest("#todayReceivedDrawerBox")) return;
      const txt = (el.textContent || "").toLowerCase();
      const hit = entries.find(e => e.id && txt.includes(String(e.id).toLowerCase()));
      if (!hit) return;

      el.setAttribute("data-harv-color", hit.color);
      el.classList.remove("harv-status-green", "harv-status-yellow", "harv-status-red");
      el.classList.add(`harv-status-${hit.color}`);

      let pill = el.querySelector(".harv-status-pill");
      if (!pill) {
        pill = document.createElement("span");
        pill.className = "harv-status-pill";
        el.appendChild(pill);
      }
      pill.className = `harv-status-pill harv-pill-${hit.color}`;
      pill.textContent = hit.label || hit.color.toUpperCase();
    });
  }

  async function fetchSlips(showAlert) {
    mountButton();
    await refreshLookup(false);

    try {
      const [r1, r2] = await Promise.all([
        fetch(`${DB_URL}/kata_slips_v2.json?t=${Date.now()}`).catch(() => null),
        fetch(`${DB_URL}/kata_slips.json?t=${Date.now()}`).catch(() => null)
      ]);

      const map = new Map();
      const ingest = async res => {
        if (!res || !res.ok) return;
        const data = await res.json();
        if (!data || typeof data !== "object") return;
        Object.entries(data).forEach(([fbKey, s]) => {
          if (!s || typeof s !== "object") return;
          const supId = pickId(s);
          const tons =
            parseFloat(s.tons) ||
            (parseFloat(s.netKg) ? parseFloat(s.netKg) / 1000 : 0) ||
            (parseFloat(s.weight) ? parseFloat(s.weight) : 0);

          const entryDate = fmtDateSafe(s.date || s.entryDate || s.createdAt || s.timestamp);
          const key = String(s.id || fbKey || `${entryDate}_${supId}_${s.slipNo || ""}_${tons}`);
          const entry = {
            id: key,
            date: entryDate,
            supplierId: supId,
            harvestingCode: String(s.harvestingCode || s.harvCode || "").trim(),
            supplierName: pickSupplierName(s),
            cluster: String(s.cluster || s.clusterName || s.village || "").trim(),
            tons: tons,
            ccName: String(s.ccName || s.weighBridge || "Kata").trim()
          };

          const meta = resolveMeta(entry);
          entry.supplierName = meta.supplierName;
          entry.cluster = meta.cluster;

          if (!map.has(key)) map.set(key, entry);
        });
      };

      await Promise.all([ingest(r1), ingest(r2)]);

      const today = isoDateOffset(0);
      itemsList = Array.from(map.values())
        .filter(x => x.tons > 0)
        .filter(x => x.date === today)
        .filter(x => !isGreenLinked(x))
        .filter(x => belongsToCluster(x))
        .reverse();

      mountButton();
      renderList();
      applyColors();

      if (showAlert) alert(`Today Received (${today}) లో ${itemsList.length} ఎంట్రీలు ఉన్నాయి.`);
    } catch (err) {
      console.error("Kata fetch error:", err);
    }
  }

  function startWatcher() {
    mountButton();
    if (!observerStarted && document.body && typeof MutationObserver !== "undefined") {
      observerStarted = true;
      new MutationObserver(() => {
        if (!document.getElementById("todayReceivedActionBtn")) {
          mountButton();
          renderList();
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
    fetchSlips(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(startWatcher, 400));
  } else {
    setTimeout(startWatcher, 400);
  }

  window.addEventListener("load", () => {
    setTimeout(startWatcher, 1000);
    setInterval(() => {
      mountButton();
      fetchSlips(false);
    }, 15000);
  });
})();
