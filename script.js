"use strict";

const GLULAM_GRADES = {
  GL24c: { name: "GL24c", display: "GL24c (EU)", type: "Combined", fb: 24.0, fv: 3.5, E: 11000 },
  GL24h: { name: "GL24h", display: "GL24h (EU)", type: "Homogeneous", fb: 24.0, fv: 3.5, E: 11500 },
  GL28c: { name: "GL28c", display: "GL28c (EU)", type: "Combined", fb: 28.0, fv: 3.5, E: 12500 },
  GL28h: { name: "GL28h", display: "GL28h (EU)", type: "Homogeneous", fb: 28.0, fv: 3.5, E: 12600 },
  GL30c: { name: "GL30c", display: "GL30c (EU)", type: "Combined", fb: 30.0, fv: 3.5, E: 13000 },
  GL30h: { name: "GL30h", display: "GL30h (EU)", type: "Homogeneous", fb: 30.0, fv: 3.5, E: 13600 },
  GL32c: { name: "GL32c", display: "GL32c (EU)", type: "Combined", fb: 32.0, fv: 3.5, E: 13500 },
  GL32h: { name: "GL32h", display: "GL32h (EU)", type: "Homogeneous", fb: 32.0, fv: 3.5, E: 14200 }
};

const DESIGN_FACTORS = {
  gammaM: 1.25,
  ksys: 1.0,
  kh: 1.04,
  kv: 1.0,
  kcr: 0.67,
  kmod: 0.60
};

const form = document.getElementById("beamForm");
const errorBox = document.getElementById("errorBox");

const gradeSelect = document.getElementById("grade");
const supplierSelect = document.getElementById("supplier");

const widthInput = document.getElementById("width");
const depthInput = document.getElementById("depth");
const spanInput = document.getElementById("span");
const loadInput = document.getElementById("load");
const deflectionLimitInput = document.getElementById("deflectionLimit");

const tabButtons = Array.from(document.querySelectorAll(".tab-button"));
const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));

const summaryEls = {
  bendingIcon: document.getElementById("summaryBendingIcon"),
  bendingStatus: document.getElementById("summaryBendingStatus"),
  bendingRatio: document.getElementById("summaryBendingRatio"),
  shearIcon: document.getElementById("summaryShearIcon"),
  shearStatus: document.getElementById("summaryShearStatus"),
  shearRatio: document.getElementById("summaryShearRatio"),
  deflectionIcon: document.getElementById("summaryDeflectionIcon"),
  deflectionStatus: document.getElementById("summaryDeflectionStatus"),
  deflectionRatio: document.getElementById("summaryDeflectionRatio"),
  overallBanner: document.getElementById("overallSummaryBanner")
};

const propertyEls = {
  grade: document.getElementById("propGrade"),
  width: document.getElementById("propWidth"),
  depth: document.getElementById("propDepth"),
  area: document.getElementById("propArea"),
  z: document.getElementById("propZ"),
  i: document.getElementById("propI"),
  fb: document.getElementById("propFb"),
  fv: document.getElementById("propFv"),
  E: document.getElementById("propE")
};

const analysisEls = {
  span: document.getElementById("analysisSpan"),
  load: document.getElementById("analysisLoad"),
  shear: document.getElementById("analysisShear"),
  moment: document.getElementById("analysisMoment"),
  bendingStress: document.getElementById("analysisBendingStress"),
  shearStress: document.getElementById("analysisShearStress")
};

const deflectionEls = {
  limit: document.getElementById("deflectionLimitResult"),
  value: document.getElementById("deflectionResult"),
  allowable: document.getElementById("allowableDeflectionResult"),
  utilization: document.getElementById("deflectionUtilization")
};

const bendingDesignEls = {
  ksys: document.getElementById("bendKsys"),
  gammaM: document.getElementById("bendGammaM"),
  kh: document.getElementById("bendKh"),
  W: document.getElementById("bendW"),
  fmk: document.getElementById("bendFmk"),
  kmod: document.getElementById("bendKmod"),
  fmd: document.getElementById("bendFmd"),
  Mpos: document.getElementById("bendMpos"),
  sigmaPos: document.getElementById("bendSigmaPos"),
  utilPos: document.getElementById("bendUtilPos"),
  Mneg: document.getElementById("bendMneg"),
  sigmaNeg: document.getElementById("bendSigmaNeg"),
  utilNeg: document.getElementById("bendUtilNeg")
};

const shearDesignEls = {
  ksys: document.getElementById("shearKsys"),
  kcr: document.getElementById("shearKcr"),
  gammaM: document.getElementById("shearGammaM"),
  fvk: document.getElementById("shearFvk"),
  kmod: document.getElementById("shearKmod"),
  fvd: document.getElementById("shearFvd"),
  Vpos: document.getElementById("shearVpos"),
  tauPos: document.getElementById("shearTauPos"),
  utilPos: document.getElementById("shearUtilPos"),
  Vneg: document.getElementById("shearVneg"),
  tauNeg: document.getElementById("shearTauNeg"),
  utilNeg: document.getElementById("shearUtilNeg")
};

const beamCanvas = document.getElementById("beamCanvas");
const beamCtx = beamCanvas.getContext("2d");

const shearDiagramCanvas = document.getElementById("shearDiagramCanvas");
const shearDiagramCtx = shearDiagramCanvas.getContext("2d");

const momentDiagramCanvas = document.getElementById("momentDiagramCanvas");
const momentDiagramCtx = momentDiagramCanvas.getContext("2d");

const defaultValues = {
  supplier: "manual",
  grade: "GL24c",
  span: 4.0,
  load: 20.0,
  width: 200,
  depth: 400,
  deflectionLimit: 300
};

function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function setText(element, text) {
  element.textContent = text;
}

function getNumericValue(id) {
  return parseFloat(document.getElementById(id).value);
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function validateInputs(inputs) {
  for (const [key, value] of Object.entries(inputs)) {
    if (!Number.isFinite(value)) {
      return `Invalid input detected for "${key}".`;
    }
    if (value <= 0) {
      return `"${key}" must be greater than zero.`;
    }
  }
  return null;
}

function getSelectedGradeData() {
  return GLULAM_GRADES[gradeSelect.value];
}

function setSummaryCardState(iconEl, statusEl, ratioEl, passed, utilizationPercent) {
  iconEl.classList.remove("fail");
  statusEl.classList.remove("fail");

  if (passed) {
    iconEl.textContent = "✓";
    statusEl.textContent = "OK";
    ratioEl.textContent = `${formatNumber(utilizationPercent, 2)}%`;
  } else {
    iconEl.textContent = "!";
    iconEl.classList.add("fail");
    statusEl.textContent = "FAIL";
    statusEl.classList.add("fail");
    ratioEl.textContent = `${formatNumber(utilizationPercent, 2)}%`;
  }
}

function updatePropertyTab() {
  const width = getNumericValue("width");
  const depth = getNumericValue("depth");
  const grade = getSelectedGradeData();

  if (!grade || !Number.isFinite(width) || !Number.isFinite(depth) || width <= 0 || depth <= 0) {
    setText(propertyEls.grade, "-");
    setText(propertyEls.width, "-");
    setText(propertyEls.depth, "-");
    setText(propertyEls.area, "-");
    setText(propertyEls.z, "-");
    setText(propertyEls.i, "-");
    setText(propertyEls.fb, "-");
    setText(propertyEls.fv, "-");
    setText(propertyEls.E, "-");
    return;
  }

  const area = width * depth;
  const Z = (width * depth * depth) / 6;
  const I = (width * Math.pow(depth, 3)) / 12;

  setText(propertyEls.grade, grade.display);
  setText(propertyEls.width, `${formatNumber(width, 0)} mm`);
  setText(propertyEls.depth, `${formatNumber(depth, 0)} mm`);
  setText(propertyEls.area, `${formatNumber(area, 0)} mm²`);
  setText(propertyEls.z, `${formatNumber(Z, 0)} mm³`);
  setText(propertyEls.i, `${formatNumber(I, 0)} mm⁴`);
  setText(propertyEls.fb, `${formatNumber(grade.fb, 2)} MPa`);
  setText(propertyEls.fv, `${formatNumber(grade.fv, 2)} MPa`);
  setText(propertyEls.E, `${formatNumber(grade.E, 0)} MPa`);
}

function activateTab(tabName) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tab === tabName;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
}

function clearCanvas(ctx, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function fitCanvasToDisplay(canvas, ctx, baseWidth, baseHeight) {
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = canvas.clientWidth || baseWidth;
  const displayHeight = canvas.clientHeight || baseHeight;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return { width: displayWidth, height: displayHeight };
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function drawArrow(context, x1, y1, x2, y2, color = "#111827", lineWidth = 2, headSize = 8) {
  const angle = Math.atan2(y2 - y1, x2 - x1);

  context.save();
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = lineWidth;

  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();

  context.beginPath();
  context.moveTo(x2, y2);
  context.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  context.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  context.closePath();
  context.fill();
  context.restore();
}

function drawDimensionLineHorizontal(context, x1, x2, y, label) {
  context.save();
  context.strokeStyle = "#2f2f2f";
  context.fillStyle = "#2f2f2f";
  context.lineWidth = 1.4;
  context.font = "700 12px Arial";
  context.textAlign = "center";
  context.textBaseline = "bottom";

  context.beginPath();
  context.moveTo(x1, y - 5);
  context.lineTo(x1, y + 5);
  context.moveTo(x2, y - 5);
  context.lineTo(x2, y + 5);
  context.stroke();

  drawArrow(context, x1, y, x2, y, "#2f2f2f", 1.4, 6);
  drawArrow(context, x2, y, x1, y, "#2f2f2f", 1.4, 6);

  context.fillText(label, (x1 + x2) / 2, y - 7);
  context.restore();
}

function drawDimensionLineVertical(context, x, y1, y2, label) {
  context.save();
  context.strokeStyle = "#2f2f2f";
  context.fillStyle = "#2f2f2f";
  context.lineWidth = 1.4;
  context.font = "700 12px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";

  context.beginPath();
  context.moveTo(x - 5, y1);
  context.lineTo(x + 5, y1);
  context.moveTo(x - 5, y2);
  context.lineTo(x + 5, y2);
  context.stroke();

  drawArrow(context, x, y1, x, y2, "#2f2f2f", 1.4, 6);
  drawArrow(context, x, y2, x, y1, "#2f2f2f", 1.4, 6);

  context.translate(x - 14, (y1 + y2) / 2);
  context.rotate(-Math.PI / 2);
  context.fillText(label, 0, 0);
  context.restore();
}

function drawAxes(context, originX, originY) {
  const axisLength = 36;

  drawArrow(context, originX, originY, originX + axisLength, originY, "#3164ea", 2, 6);
  drawArrow(context, originX, originY, originX, originY - axisLength, "#14853f", 2, 6);

  context.save();
  context.font = "700 13px Arial";
  context.fillStyle = "#3164ea";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("x", originX + axisLength + 4, originY);

  context.fillStyle = "#14853f";
  context.textAlign = "center";
  context.fillText("y", originX, originY - axisLength - 8);
  context.restore();
}

function drawLabelTag(context, x, y, text) {
  context.save();
  context.font = "700 14px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";

  const paddingX = 16;
  const textWidth = context.measureText(text).width;
  const tagWidth = textWidth + paddingX * 2;
  const tagHeight = 34;
  const radius = 8;

  context.fillStyle = "#ffffff";
  context.strokeStyle = "#cfd6dd";
  context.lineWidth = 1.5;

  drawRoundedRect(context, x - tagWidth / 2, y - tagHeight / 2, tagWidth, tagHeight, radius);
  context.fill();
  context.stroke();

  context.fillStyle = "#1f2937";
  context.fillText(text, x, y + 1);
  context.restore();

  return {
    left: x - tagWidth / 2,
    right: x + tagWidth / 2,
    top: y - tagHeight / 2,
    bottom: y + tagHeight / 2,
    midY: y
  };
}

function drawGradeCallout(context, anchorX, anchorY, tagX, tagY, label) {
  const tag = drawLabelTag(context, tagX, tagY, label);

  const lineEndX = tag.left;
  const lineEndY = tag.midY;

  context.save();
  context.strokeStyle = "#2b2f38";
  context.fillStyle = "#2b2f38";
  context.lineWidth = 1.6;

  context.beginPath();
  context.moveTo(anchorX, anchorY);
  context.lineTo(anchorX + 10, anchorY - 54);
  context.lineTo(lineEndX, lineEndY);
  context.stroke();

  context.beginPath();
  context.arc(anchorX, anchorY, 3, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawTimberPattern(context, x, y, width, height) {
  context.save();
  context.strokeStyle = "rgba(139, 102, 59, 0.16)";
  context.lineWidth = Math.max(3, Math.min(width, height) * 0.03);

  const spacing = Math.max(20, Math.min(width, height) * 0.15);

  for (let offset = -height; offset < width + height; offset += spacing) {
    context.beginPath();
    context.moveTo(x + offset, y + height);
    context.lineTo(x + offset + height * 1.08, y);
    context.stroke();
  }

  context.restore();
}

function drawBeamSection() {
  const dims = fitCanvasToDisplay(beamCanvas, beamCtx, 980, 300);
  clearCanvas(beamCtx, beamCanvas);

  const widthMm = getNumericValue("width");
  const depthMm = getNumericValue("depth");
  const grade = getSelectedGradeData();
  const displayWidth = dims.width;
  const displayHeight = dims.height;

  beamCtx.fillStyle = "#f7f8fa";
  beamCtx.fillRect(0, 0, displayWidth, displayHeight);

  if (!Number.isFinite(widthMm) || !Number.isFinite(depthMm) || widthMm <= 0 || depthMm <= 0) {
    beamCtx.save();
    beamCtx.fillStyle = "#6b7280";
    beamCtx.font = "600 15px Arial";
    beamCtx.textAlign = "center";
    beamCtx.textBaseline = "middle";
    beamCtx.fillText("Enter valid beam dimensions to draw the section.", displayWidth / 2, displayHeight / 2);
    beamCtx.restore();
    return;
  }

  const padding = {
    top: 18,
    right: 210,
    bottom: 68,
    left: 78
  };

  const availableWidth = displayWidth - padding.left - padding.right;
  const availableHeight = displayHeight - padding.top - padding.bottom;
  const scale = Math.min(availableWidth / widthMm, availableHeight / depthMm);

  const rectWidth = widthMm * scale;
  const rectHeight = depthMm * scale;
  const rectX = padding.left + (availableWidth - rectWidth) / 2;
  const rectY = padding.top + (availableHeight - rectHeight) / 2 - 10;

  drawRoundedRect(beamCtx, rectX, rectY, rectWidth, rectHeight, 1);
  beamCtx.save();
  beamCtx.fillStyle = "#e1c98f";
  beamCtx.fill();
  beamCtx.restore();

  beamCtx.save();
  beamCtx.beginPath();
  drawRoundedRect(beamCtx, rectX, rectY, rectWidth, rectHeight, 1);
  beamCtx.clip();
  drawTimberPattern(beamCtx, rectX, rectY, rectWidth, rectHeight);
  beamCtx.restore();

  beamCtx.save();
  beamCtx.strokeStyle = "#c3945f";
  beamCtx.lineWidth = 2.2;
  drawRoundedRect(beamCtx, rectX, rectY, rectWidth, rectHeight, 1);
  beamCtx.stroke();
  beamCtx.restore();

  drawDimensionLineVertical(
    beamCtx,
    rectX - 18,
    rectY,
    rectY + rectHeight,
    `${formatNumber(depthMm, 0)} mm`
  );

  drawDimensionLineHorizontal(
    beamCtx,
    rectX,
    rectX + rectWidth,
    rectY + rectHeight + 30,
    `${formatNumber(widthMm, 0)} mm`
  );

  const axisOriginX = rectX + rectWidth * 0.5;
  const axisOriginY = rectY + rectHeight * 0.54;
  drawAxes(beamCtx, axisOriginX, axisOriginY);

  const gradeAnchorX = rectX + rectWidth * 0.56;
  const gradeAnchorY = rectY + rectHeight * 0.22;

  const gradeTagX = rectX + rectWidth + 80;
  const gradeTagY = rectY + 28;

  drawGradeCallout(
    beamCtx,
    gradeAnchorX,
    gradeAnchorY,
    gradeTagX,
    gradeTagY,
    grade ? grade.display : gradeSelect.value
  );
}

function drawAxesForDiagram(context, width, height, xAxisY, leftPad, rightPad, topPad, bottomPad) {
  context.save();
  context.strokeStyle = "#9ca3af";
  context.lineWidth = 1;

  context.beginPath();
  context.moveTo(leftPad, xAxisY);
  context.lineTo(width - rightPad, xAxisY);
  context.stroke();

  context.beginPath();
  context.moveTo(leftPad, topPad);
  context.lineTo(leftPad, height - bottomPad);
  context.stroke();
  context.restore();
}

function drawDiagramLabel(context, x, y, text, align = "left") {
  context.save();
  context.fillStyle = "#374151";
  context.font = "700 11px Arial";
  context.textAlign = align;
  context.textBaseline = "middle";
  context.fillText(text, x, y);
  context.restore();
}

function drawShearDiagram(Vmax) {
  const dims = fitCanvasToDisplay(shearDiagramCanvas, shearDiagramCtx, 760, 210);
  clearCanvas(shearDiagramCtx, shearDiagramCanvas);

  const width = dims.width;
  const height = dims.height;
  const leftPad = 48;
  const rightPad = 18;
  const topPad = 18;
  const bottomPad = 22;
  const xAxisY = height / 2;
  const usableWidth = width - leftPad - rightPad;
  const amplitude = Math.max(24, (height - topPad - bottomPad) * 0.32);

  shearDiagramCtx.fillStyle = "#fcfcfc";
  shearDiagramCtx.fillRect(0, 0, width, height);

  drawAxesForDiagram(shearDiagramCtx, width, height, xAxisY, leftPad, rightPad, topPad, bottomPad);

  const x0 = leftPad;
  const x1 = leftPad + usableWidth;
  const yTop = xAxisY - amplitude;
  const yBottom = xAxisY + amplitude;

  shearDiagramCtx.save();
  shearDiagramCtx.fillStyle = "rgba(47, 182, 115, 0.18)";
  shearDiagramCtx.strokeStyle = "#2fb673";
  shearDiagramCtx.lineWidth = 2;

  shearDiagramCtx.beginPath();
  shearDiagramCtx.moveTo(x0, xAxisY);
  shearDiagramCtx.lineTo(x0, yTop);
  shearDiagramCtx.lineTo(x1, yBottom);
  shearDiagramCtx.lineTo(x1, xAxisY);
  shearDiagramCtx.closePath();
  shearDiagramCtx.fill();
  shearDiagramCtx.stroke();
  shearDiagramCtx.restore();

  drawDiagramLabel(shearDiagramCtx, x0, yTop - 10, `+${formatNumber(Vmax, 2)} kN`, "left");
  drawDiagramLabel(shearDiagramCtx, x1, yBottom + 10, `-${formatNumber(Vmax, 2)} kN`, "right");
  drawDiagramLabel(shearDiagramCtx, leftPad - 10, xAxisY, "0", "right");
  drawDiagramLabel(shearDiagramCtx, x0, height - 8, "0", "center");
  drawDiagramLabel(shearDiagramCtx, x1, height - 8, "L", "center");
}

function drawMomentDiagram(Mmax) {
  const dims = fitCanvasToDisplay(momentDiagramCanvas, momentDiagramCtx, 760, 210);
  clearCanvas(momentDiagramCtx, momentDiagramCanvas);

  const width = dims.width;
  const height = dims.height;
  const leftPad = 48;
  const rightPad = 18;
  const topPad = 18;
  const bottomPad = 22;
  const xAxisY = height - bottomPad - 8;
  const usableWidth = width - leftPad - rightPad;
  const peakHeight = Math.max(34, (height - topPad - bottomPad) * 0.52);

  momentDiagramCtx.fillStyle = "#fcfcfc";
  momentDiagramCtx.fillRect(0, 0, width, height);

  drawAxesForDiagram(momentDiagramCtx, width, height, xAxisY, leftPad, rightPad, topPad, bottomPad);

  const x0 = leftPad;
  const x1 = leftPad + usableWidth;
  const xc = (x0 + x1) / 2;
  const yPeak = xAxisY - peakHeight;

  momentDiagramCtx.save();
  momentDiagramCtx.strokeStyle = "#2fb673";
  momentDiagramCtx.fillStyle = "rgba(47, 182, 115, 0.18)";
  momentDiagramCtx.lineWidth = 2;

  momentDiagramCtx.beginPath();
  momentDiagramCtx.moveTo(x0, xAxisY);

  for (let i = 0; i <= 100; i += 1) {
    const t = i / 100;
    const x = x0 + t * (x1 - x0);
    const shape = 4 * t * (1 - t);
    const y = xAxisY - shape * peakHeight;
    momentDiagramCtx.lineTo(x, y);
  }

  momentDiagramCtx.lineTo(x1, xAxisY);
  momentDiagramCtx.closePath();
  momentDiagramCtx.fill();
  momentDiagramCtx.stroke();
  momentDiagramCtx.restore();

  drawDiagramLabel(momentDiagramCtx, xc, yPeak - 10, `${formatNumber(Mmax, 2)} kN·m`, "center");
  drawDiagramLabel(momentDiagramCtx, leftPad - 10, xAxisY, "0", "right");
  drawDiagramLabel(momentDiagramCtx, x0, height - 8, "0", "center");
  drawDiagramLabel(momentDiagramCtx, x1, height - 8, "L", "center");
}

function populateDesignTables(results) {
  const {
    Z,
    grade,
    momentKNm,
    shearKN,
    bendingStress,
    shearStress,
    bendingUtilization,
    shearUtilization,
    fmd,
    fvd
  } = results;

  setText(bendingDesignEls.ksys, formatNumber(DESIGN_FACTORS.ksys, 2));
  setText(bendingDesignEls.gammaM, formatNumber(DESIGN_FACTORS.gammaM, 2));
  setText(bendingDesignEls.kh, formatNumber(DESIGN_FACTORS.kh, 2));
  setText(bendingDesignEls.W, formatNumber(Z, 2));
  setText(bendingDesignEls.fmk, formatNumber(grade.fb, 2));
  setText(bendingDesignEls.kmod, formatNumber(DESIGN_FACTORS.kmod, 2));
  setText(bendingDesignEls.fmd, formatNumber(fmd, 2));
  setText(bendingDesignEls.Mpos, formatNumber(momentKNm, 2));
  setText(bendingDesignEls.sigmaPos, formatNumber(bendingStress, 2));
  setText(bendingDesignEls.utilPos, `${formatNumber(bendingUtilization, 2)}%`);
  setText(bendingDesignEls.Mneg, formatNumber(-momentKNm, 2));
  setText(bendingDesignEls.sigmaNeg, formatNumber(bendingStress, 2));
  setText(bendingDesignEls.utilNeg, `${formatNumber(bendingUtilization, 2)}%`);

  setText(shearDesignEls.ksys, formatNumber(DESIGN_FACTORS.ksys, 2));
  setText(shearDesignEls.kcr, formatNumber(DESIGN_FACTORS.kcr, 2));
  setText(shearDesignEls.gammaM, formatNumber(DESIGN_FACTORS.gammaM, 2));
  setText(shearDesignEls.fvk, formatNumber(grade.fv, 2));
  setText(shearDesignEls.kmod, formatNumber(DESIGN_FACTORS.kmod, 2));
  setText(shearDesignEls.fvd, formatNumber(fvd, 2));
  setText(shearDesignEls.Vpos, formatNumber(shearKN, 2));
  setText(shearDesignEls.tauPos, formatNumber(shearStress, 2));
  setText(shearDesignEls.utilPos, `${formatNumber(shearUtilization, 2)}%`);
  setText(shearDesignEls.Vneg, formatNumber(-shearKN, 2));
  setText(shearDesignEls.tauNeg, formatNumber(shearStress, 2));
  setText(shearDesignEls.utilNeg, `${formatNumber(shearUtilization, 2)}%`);
}

function calculateBeam() {
  hideError();

  const grade = getSelectedGradeData();
  const spanM = getNumericValue("span");
  const loadKNm = getNumericValue("load");
  const widthMm = getNumericValue("width");
  const depthMm = getNumericValue("depth");
  const deflectionRatio = getNumericValue("deflectionLimit");

  const validationError = validateInputs({
    span: spanM,
    load: loadKNm,
    width: widthMm,
    depth: depthMm,
    deflectionLimit: deflectionRatio
  });

  if (validationError || !grade) {
    showError(validationError || "Invalid grade selection.");
    return;
  }

  const spanMm = spanM * 1000;
  const loadNmm = loadKNm;

  const momentKNm = (loadKNm * spanM * spanM) / 8;
  const shearKN = (loadKNm * spanM) / 2;

  const momentNmm = momentKNm * 1_000_000;
  const shearN = shearKN * 1000;

  const Z = (widthMm * depthMm * depthMm) / 6;
  const I = (widthMm * Math.pow(depthMm, 3)) / 12;

  const fmd =
    DESIGN_FACTORS.kmod *
    DESIGN_FACTORS.ksys *
    DESIGN_FACTORS.kh *
    (grade.fb / DESIGN_FACTORS.gammaM);

  const fvd =
    DESIGN_FACTORS.kmod *
    DESIGN_FACTORS.ksys *
    DESIGN_FACTORS.kv *
    (grade.fv / DESIGN_FACTORS.gammaM);

  const bendingStress = momentNmm / Z;
  const shearStress = (1.5 * shearN) / (DESIGN_FACTORS.kcr * widthMm * depthMm);

  const deflectionMm = (5 * loadNmm * Math.pow(spanMm, 4)) / (384 * grade.E * I);
  const allowableDeflectionMm = spanMm / deflectionRatio;

  const bendingUtilization = (bendingStress / fmd) * 100;
  const shearUtilization = (shearStress / fvd) * 100;
  const deflectionUtilization = (deflectionMm / allowableDeflectionMm) * 100;

  const bendingPass = bendingStress <= fmd;
  const shearPass = shearStress <= fvd;
  const deflectionPass = deflectionMm <= allowableDeflectionMm;
  const overallPass = bendingPass && shearPass && deflectionPass;

  updatePropertyTab();

  setText(analysisEls.span, `${formatNumber(spanM, 2)} m`);
  setText(analysisEls.load, `${formatNumber(loadKNm, 2)} kN/m`);
  setText(analysisEls.shear, `${formatNumber(shearKN, 2)} kN`);
  setText(analysisEls.moment, `${formatNumber(momentKNm, 2)} kN·m`);
  setText(analysisEls.bendingStress, `${formatNumber(bendingStress, 2)} MPa`);
  setText(analysisEls.shearStress, `${formatNumber(shearStress, 2)} MPa`);

  setText(deflectionEls.limit, `L/${formatNumber(deflectionRatio, 0)}`);
  setText(deflectionEls.value, `${formatNumber(deflectionMm, 2)} mm`);
  setText(deflectionEls.allowable, `${formatNumber(allowableDeflectionMm, 2)} mm`);
  setText(deflectionEls.utilization, `${formatNumber(deflectionUtilization, 2)} %`);

  setSummaryCardState(
    summaryEls.bendingIcon,
    summaryEls.bendingStatus,
    summaryEls.bendingRatio,
    bendingPass,
    bendingUtilization
  );

  setSummaryCardState(
    summaryEls.shearIcon,
    summaryEls.shearStatus,
    summaryEls.shearRatio,
    shearPass,
    shearUtilization
  );

  setSummaryCardState(
    summaryEls.deflectionIcon,
    summaryEls.deflectionStatus,
    summaryEls.deflectionRatio,
    deflectionPass,
    deflectionUtilization
  );

  summaryEls.overallBanner.classList.remove("pass", "fail", "neutral");
  if (overallPass) {
    summaryEls.overallBanner.classList.add("pass");
    summaryEls.overallBanner.textContent = "Overall result: Section Passes";
  } else {
    summaryEls.overallBanner.classList.add("fail");
    summaryEls.overallBanner.textContent = "Overall result: Section Fails";
  }

  populateDesignTables({
    Z,
    grade,
    momentKNm,
    shearKN,
    bendingStress,
    shearStress,
    bendingUtilization,
    shearUtilization,
    fmd,
    fvd
  });

  drawBeamSection();
  drawShearDiagram(shearKN);
  drawMomentDiagram(momentKNm);
}

function resetForm() {
  supplierSelect.value = defaultValues.supplier;
  gradeSelect.value = defaultValues.grade;
  spanInput.value = defaultValues.span;
  loadInput.value = defaultValues.load;
  widthInput.value = defaultValues.width;
  depthInput.value = defaultValues.depth;
  deflectionLimitInput.value = defaultValues.deflectionLimit;

  hideError();
  updatePropertyTab();
  calculateBeam();
}

function triggerRecalculation() {
  hideError();
  updatePropertyTab();
  calculateBeam();
}

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activateTab(button.dataset.tab);
  });
});

gradeSelect.addEventListener("change", triggerRecalculation);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculateBeam();
});

[
  spanInput,
  loadInput,
  widthInput,
  depthInput,
  deflectionLimitInput
].forEach((input) => {
  input.addEventListener("input", triggerRecalculation);
  input.addEventListener("change", triggerRecalculation);
});

window.addEventListener("resize", () => {
  calculateBeam();
});

resetForm();