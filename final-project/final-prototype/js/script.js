/**
 * Final Project: The Dinner Party
 * Fridrikka Wright
 * 
 * The Dinner Party: You, the user, comes to in a strange environment. There are 5 guests who inform you that you are at their dinner party. 
 * You don't want to be there. You will be presented with a feast of 5 random objects that you will have to serve to the guests before
 * you can access the exit in the upper right corner, the pinnacle of the worm-hole. However, each guest has certain dietary preferences that 
 * you must figure out through trial and error, by associating the riddles they give you with what object they desire. Get it wrong too many times,
 * the worm-hole exit closes and you fail the simulation. Get it right and serve all 5 guests the proper object, you will be rewarded with the key
 * to the exit and complete the simulation. Good luck!
 */

"use strict";

let guests = [];

let introPhase = "blinking"; // "blinking" -> "awake"
let introStartTime = 0;
let facesVisible = false;

let smileAndPlatesVisible = false;
let awakeStartTime = 0;
const SMILE_PLATES_DELAY_MS = 2000; // 2 seconds after waking up
let smilePlatesStartTime = 0;
const WELCOME_TO_QUESTION_DELAY_MS = 2000; // 2 seconds after smiles & plates appear

let objectsOnTableVisible = false;
const QUESTION_TO_OBJECTS_DELAY_MS = 2200; // Time after "what are we having?" before the 5 objects appear

const BLINK_CYCLE_MS = 1100; // How long one full open/close blink takes
const NUM_BLINKS = 2;
const INTRO_DURATION_MS = BLINK_CYCLE_MS * NUM_BLINKS + 350;

let gameCompleted = false;
let exitGreenProgress = 0; // Smoothly ramps 0 -> 1 once gameCompleted is true

/**
- DESCRIBE SETUP
 */
function setup() {
    createCanvas(700, 800);
    initGuests();
    introStartTime = millis();
}

/**
- Initialize the 5 figures around the table (2 left, 2 right, 1 far end)
 */
function initGuests() {
    let backY = 260;
    let frontY = 660;
    let backHalfW = 75;
    let frontHalfW = 280;

    guests = [];

    // 1. Far-end figure (centered at back edge)
    let farScale = 0.72;
    let farW = 86 * farScale;
    let farH = 235 * farScale;
    guests.push({
        name: "Guest 5",
        x: width / 2,
        y: backY - farH * 0.44,
        w: farW,
        h: farH,
        expression: "neutral"
    });

    // 2. Two figures on each side
    let sidePositions = [0.35, 0.72];
    for (let i = 0; i < sidePositions.length; i++) {
        let t = sidePositions[i];
        let y = lerp(backY, frontY, t);
        let halfW = lerp(backHalfW, frontHalfW, t);
        let figScale = lerp(0.8, 1.18, t);
        let figW = 88 * figScale;
        let figH = 250 * figScale;

        // Left side figure
        guests.push({
            name: "Guest " + (i * 2 + 1),
            x: width / 2 - halfW - figW * 0.35,
            y: y - figH * 0.28,
            w: figW,
            h: figH,
            expression: "neutral"
        });

        // Right side figure
        guests.push({
            name: "Guest " + (i * 2 + 2),
            x: width / 2 + halfW + figW * 0.35,
            y: y - figH * 0.28,
            w: figW,
            h: figH,
            expression: "neutral"
        });
    }
}

/**
 * DRAWS PULSING CONCENTRIC CIRCLES
 * from the upper-right corner, darker on outer rings and lighter toward the center.
 */
function drawPulsingBackground() {
    push();
    noStroke();
    ellipseMode(CENTER);

    let originX = width - 25;
    let originY = 25;
    let ringCount = 14;
    let maxRadius = dist(originX, originY, 0, height) * 1.15;
    let ringSpacing = maxRadius / ringCount;

    // Subtle pulse wave expanding outward over time
    let pulseSpeed = 0.001;
    let pulsePhase = (millis() * pulseSpeed) % 1;

    let outerColor = color("black"); // Darker outer ring
    let innerColor = color("white"); // Lighter center ring

    // Draw from outermost (largest) to innermost (smallest)
    for (let i = ringCount; i >= 1; i--) {
        let animatedIndex = i + pulsePhase;
        let radius = animatedIndex * ringSpacing;

        // Normalize 0 (innermost) -> 1 (outermost)
        let t = constrain(animatedIndex / ringCount, 0, 1);
        let ringColor = lerpColor(innerColor, outerColor, t);

        fill(ringColor);
        ellipse(originX, originY, radius * 2, radius * 2);
    }

    pop();
}

/**
 * Draws the EXIT sign in the upper-right inner ring.
 * Starts red and becomes green once gameCompleted is true.
 */
function drawExitSign() {
    push();

    // Transition from red (0) to green (1) when completed
    let target = gameCompleted ? 1 : 0;
    exitGreenProgress = lerp(exitGreenProgress, target, 0.08);

    let signX = width - 54;
    let signY = 42;
    let signW = 64;
    let signH = 28;

    let redFill = color("#FF2E2E");
    let greenFill = color("#38E06B");
    let exitText = color("white");

    let bgCol = lerpColor(redFill, greenFill, exitGreenProgress);
    let txtCol = exitText;

    rectMode(CENTER);
    stroke(txtCol);
    strokeWeight(1.5);
    fill(bgCol);
    rect(signX, signY, signW, signH, 3);

    noStroke();
    fill(txtCol);
    textAlign(CENTER, CENTER);
    textFont("sans-serif");
    textSize(14);
    textStyle(BOLD);
    text("EXIT", signX, signY + 0.5);

    pop();
}

/**
- DESCRIBE DRAW
 */
function draw() {
    drawPulsingBackground();
    drawExitSign();

    // Draw figures
    drawGuests();
    // Draw table call function
    drawTable();

    // Handle the opening blink sequence
    if (introPhase === "blinking") {
        let elapsed = millis() - introStartTime;

        if (elapsed >= INTRO_DURATION_MS) {
            // Blinking finished -> reveal all neutral faces
            introPhase = "awake";
            facesVisible = true;
            awakeStartTime = millis();
        } else {
            drawBlinkEyelids(elapsed);
            drawIntroText(elapsed);
        }
    } else if (introPhase === "awake" && !smileAndPlatesVisible) {
        if (millis() - awakeStartTime >= SMILE_PLATES_DELAY_MS) {
            smileAndPlatesVisible = true;
            smilePlatesStartTime = millis();
        }
    }

    if (smileAndPlatesVisible) {
        let sinceSmilePlates = millis() - smilePlatesStartTime;

        if (!objectsOnTableVisible && sinceSmilePlates >= WELCOME_TO_QUESTION_DELAY_MS + QUESTION_TO_OBJECTS_DELAY_MS) {
            objectsOnTableVisible = true;
        }

        if (!objectsOnTableVisible) {
            drawPostSmileText(sinceSmilePlates);
        }
    }
}

/**
- DRAW GUESTS
 */
function drawGuests() {
    for (let i = 0; i < guests.length; i++) {
        drawSingleFigure(guests[i]);
    }
}

/**
- DRAW SINGLE FIGURE
 */
function drawSingleFigure(guest) {
    push();
    let cx = guest.x;
    let topY = guest.y - guest.h / 2;
    let botY = height;
    let bodyW = guest.w * 0.8;
    let halfW = bodyW / 2;

    // Where the straight body column ends and the smooth curve to the peak begins
    let curveStartY = topY + guest.h * 0.28;
    let peakY = topY;

    noStroke();
    rectMode(CORNER);

    // 1. Smooth gradient body column: solid black at top -> transparent at bottom
    if (botY > curveStartY) {
        let grad = drawingContext.createLinearGradient(cx, curveStartY, cx, botY);
        grad.addColorStop(0, "rgba(0, 0, 0, 1)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        drawingContext.fillStyle = grad;
        rect(cx - halfW, curveStartY, bodyW, botY - curveStartY, 0, 0, 4, 4);
    }

    // 2. Smoothly curved peak rising directly from the column edges
    fill(0);
    let steps = 16;
    beginShape();
    // Bottom-left anchored on the column edge
    vertex(cx - halfW, curveStartY + 1);
    for (let i = 1; i < steps; i++) {
        let t = i / steps; // 0 at base of curve -> 1 at peak
        let xOffset = halfW * Math.pow(1 - t, 1.45);
        let y = lerp(curveStartY, peakY, t);
        vertex(cx - xOffset, y);
    }
    // Top point
    vertex(cx, peakY);
    // Right side curving symmetrically back down to the right column edge
    for (let i = steps - 1; i > 0; i--) {
        let t = i / steps;
        let xOffset = halfW * Math.pow(1 - t, 1.45);
        let y = lerp(curveStartY, peakY, t);
        vertex(cx + xOffset, y);
    }
    vertex(cx + halfW, curveStartY + 1);
    endShape(CLOSE);

    // 3. White facial features
    if (facesVisible) {
        let faceY = topY + guest.h * 0.34;
        let eyeOffsetX = halfW * 0.44;
        let eyeW = halfW * 0.36;
        let eyeH = guest.h * 0.055;

        stroke(255);
        strokeWeight(max(1.5, guest.w * 0.025));
        fill(255);

        // Two white eyes
        ellipse(cx - eyeOffsetX, faceY, eyeW, eyeH);
        ellipse(cx + eyeOffsetX, faceY, eyeW, eyeH);

        // Mouth: flat bar first, wide grin with plates, then back to neutral when dinner objects appear
        if (smileAndPlatesVisible && !objectsOnTableVisible) {
            let mouthY = faceY + guest.h * 0.062;
            let mouthHalfW = halfW * 0.56;
            let mouthH = guest.h * 0.06;

            push();
            stroke(255);
            strokeWeight(max(1.5, guest.w * 0.022));
            noFill();

            beginShape();
            let arcSteps = 12;
            for (let i = 0; i <= arcSteps; i++) {
                let angle = map(i, 0, arcSteps, 0, PI);
                let mx = cx + Math.cos(angle) * mouthHalfW;
                let my = mouthY + Math.sin(angle) * mouthH;
                vertex(mx, my);
            }
            endShape();
            pop();
        } else {
            push();
            noFill();
            rectMode(CENTER);
            rect(cx, faceY + guest.h * 0.075, halfW * 0.68, guest.h * 0.018, 1);
            pop();
        }
    }

    pop();
}

/**
- DRAW DINNER TABLE
 */
function drawTable() {
    push();
    rectMode(CORNER);

    let backY = 260;      // Far end of the table
    let frontY = 660;     // Near edge of the table
    let backHalfW = 75;   // Half-width at the far end
    let frontHalfW = 280; // Half-width at the front edge

    // 1. Table legs & shadow
    noStroke();
    fill(0, 0, 0, 25);
    quad(
        width / 2 - frontHalfW + 30, frontY + 25,
        width / 2 + frontHalfW - 30, frontY + 25,
        width / 2 + frontHalfW - 10, height,
        width / 2 - frontHalfW + 10, height
    );

    // Front left and right legs
    fill('#4D3825');
    rect(width / 2 - frontHalfW + 45, frontY + 25, 36, height - frontY);
    rect(width / 2 + frontHalfW - 81, frontY + 25, 36, height - frontY);

    // 2. Tabletop surface (from user's perspective)
    fill('#4D3825');
    stroke('#241D17');
    strokeWeight(2);
    quad(
        width / 2 - backHalfW, backY,
        width / 2 + backHalfW, backY,
        width / 2 + frontHalfW, frontY,
        width / 2 - frontHalfW, frontY
    );

    // 3. Wood planks definition (tabletop)
    /// Reference for lerp() from https://p5js.org/reference/p5/lerp/
    stroke('#241D17');
    strokeWeight(2);
    let planks = 8;
    for (let i = 1; i < planks; i++) {
        let topX = lerp(width / 2 - backHalfW, width / 2 + backHalfW, i / planks);
        let botX = lerp(width / 2 - frontHalfW, width / 2 + frontHalfW, i / planks);
        line(topX, backY, botX, frontY);
    }

    // Draw dinner plates
    if (smileAndPlatesVisible) {
        drawDinnerPlates(backY, frontY, backHalfW, frontHalfW);
    }
    // Draw the 5 dinner objects once they appear
    if (objectsOnTableVisible) {
        drawTableObjects(backY, frontY, backHalfW, frontHalfW);
    }

    // 4. Front table lip & apron (closest to viewer)
    noStroke();
    fill('#382A1E');
    rect(width / 2 - frontHalfW, frontY, frontHalfW * 2, 16, 3);

    fill('#241D17');
    rect(width / 2 - frontHalfW + 25, frontY + 16, (frontHalfW - 25) * 2, 18);

    pop();
}

/**
- Draws empty circular dinner plates for guests + viewer
 */
function drawDinnerPlates(backY, frontY, backHalfW, frontHalfW) {
    push();
    ellipseMode(CENTER);
    stroke('#241D17');
    strokeWeight(1.5);
    fill('#EDE6D6'); // Off-white

    // Helper for perspective width & foreshortened height at depth t (0 = back, 1 = front)
    function drawPlateAt(t, xOffsetFactor) {
        let y = lerp(backY + 20, frontY - 38, t);
        let halfW = lerp(backHalfW, frontHalfW, t);
        let x = width / 2 + halfW * xOffsetFactor;
        let plateW = lerp(36, 124, t);
        let plateH = plateW * 0.42; // Foreshortened for table perspective
        ellipse(x, y, plateW, plateH);
    }

    // Far-end guest plate (Guest 5)
    drawPlateAt(0.08, 0);

    // Side guests' plates (matching sidePositions [0.35, 0.72])
    let sideT = [0.35, 0.72];
    for (let i = 0; i < sideT.length; i++) {
        drawPlateAt(sideT[i], -0.68); // Left guest plate
        drawPlateAt(sideT[i], 0.68);  // Right guest plate
    }

    // Viewer's plate near the front of the table
    drawPlateAt(0.95, 0);

    pop();
}

/**
 * Draws the 5 objects on the table w/ perspective scaling
 */
function drawTableObjects(backY, frontY, backHalfW, frontHalfW) {
    push();
    rectMode(CENTER);
    ellipseMode(CENTER);

    // 5 positions arranged down/across the center of the table (t = depth 0 back -> 1 front, xOff = -1 left -> 1 right)
    let slots = [
        { t: 0.22, xOff: 0.0 },   // Object 1: Apple (far center)
        { t: 0.40, xOff: -0.26 }, // Object 2: Fish  (mid-left)
        { t: 0.40, xOff: 0.26 },  // Object 3 (mid-right)
        { t: 0.62, xOff: -0.22 }, // Object 4 (front-left)
        { t: 0.62, xOff: 0.22 }   // Object 5 (front-right)
    ];

    for (let i = 0; i < slots.length; i++) {
        let s = slots[i];
        let y = lerp(backY + 24, frontY - 48, s.t);
        let halfW = lerp(backHalfW, frontHalfW, s.t);
        let x = width / 2 + halfW * s.xOff;
        let objScale = lerp(0.55, 1.15, s.t);

        if (i === 0) {
            // Object 1: Apple
            let appleSize = 28 * objScale;
            let appleColor = color(210, 50, 45);
            drawApple(x, y, appleSize, appleColor);
        } else if (i === 1) {
            // Object 2: Fish
            let fishSize = 40 * objScale;
            let fishBodyColor = color("#7FB3D5");
            let fishAccentColor = color("#2E5A78");
            drawFish(x, y, fishSize, fishBodyColor, fishAccentColor);
        } else if (i === 2) {
            // Object 3: Diamond
            drawDiamond(x, y, 30 * objScale, color("#7CE8FF"));
        } else if (i === 3) {
            // Object 4: Old boot
            drawBoot(x, y, 34 * objScale, color("#2B2118"), color("#6E4B32"));
        } else {
            // Object 5: CD
            drawCD(x, y, 34 * objScale, color("#DCE6F2"), color("#95E1D3"));
        }
    }
    pop();
}

/**
 * OBJECT 1: Draws an apple
 * // Apple drawing reference taken from my Prototyping - Arrays prototype (Apples)
 */
function drawApple(x, y, size, col) {
    push();
    translate(x, y);

    // Stem
    stroke(80, 55, 35);
    strokeWeight(max(1.5, size * 0.075));
    line(0, -size / 2, 2, -size / 2 - size * 0.22);

    // Leaf
    noStroke();
    fill(85, 140, 60);
    ellipse(size * 0.15, -size / 2 - size * 0.15, size * 0.23, size * 0.11);

    // Apple body
    fill(col);
    noStroke();
    ellipse(-size * 0.2, 0, size * 0.8, size);
    ellipse(size * 0.2, 0, size * 0.8, size);

    pop();
}

/**
 * OBJECT 2: Draws a fish
 * // Fish drawing reference taken from my Prototyping - Functions project (Aquarium)
 */
function drawFish(x, y, sz, bodyCol, accentCol) {
    push();
    translate(x, y);
    noStroke();

    // 1. Tail Fin (Accent Color)
    fill(accentCol);
    triangle(-sz * 0.35, 0, -sz * 0.8, -sz * 0.4, -sz * 0.65, 0);
    triangle(-sz * 0.35, 0, -sz * 0.65, 0, -sz * 0.8, sz * 0.4);

    // 2. Main Body (Primary Color)
    fill(bodyCol);
    ellipse(0, 0, sz, sz * 0.85);

    // 3. Face Accent
    fill(accentCol);
    arc(sz * 0.18, 0, sz * 0.48, sz * 0.65, -HALF_PI, HALF_PI);

    // 4. Eye
    fill(255);
    ellipse(sz * 0.24, -sz * 0.08, sz * 0.16, sz * 0.16);
    fill(20);
    ellipse(sz * 0.26, -sz * 0.08, sz * 0.07, sz * 0.07);

    pop();
}

/**
 * OBJECT 3: Diamond gem
 */
function drawDiamond(x, y, sz, fillCol) {
    push();
    translate(x, y);
    stroke("#241D17");
    strokeWeight(1.5);
    fill(fillCol);

    quad(
        0, -sz * 0.5,      // Top point
        sz * 0.4, 0,        // Right point
        0, sz * 0.5,        // Bottom point
        -sz * 0.4, 0        // Left point
    );

    pop();
}

/**
 * OBJECT 4: Draws an old boot
 */
function drawBoot(x, y, sz, soleCol, leatherCol) {
    push();
    translate(x, y);
    stroke("#241D17");
    strokeWeight(1.5);

    // Boot upper (shaft + extended toe)
    fill(leatherCol);
    beginShape();
    vertex(-sz * 0.34, -sz * 0.45); // Top-left of shaft
    vertex(sz * 0.06, -sz * 0.45);  // Top-right of shaft
    vertex(sz * 0.06, sz * 0.05);   // Ankle bend
    vertex(sz * 0.48, sz * 0.14);   // Toe tip
    vertex(sz * 0.48, sz * 0.32);   // Bottom-front above sole
    vertex(-sz * 0.34, sz * 0.32);  // Bottom-back above sole
    endShape(CLOSE);

    // Sole along the bottom
    fill(soleCol);
    rectMode(CORNER);
    rect(-sz * 0.36, sz * 0.32, sz * 0.86, sz * 0.12, 2);

    pop();
}

/**
 * OBJECT 5: Draws a CD
 */
function drawCD(x, y, sz, discCol, ringCol) {
    push();
    translate(x, y);
    ellipseMode(CENTER);

    let w = sz * 1.15;
    let h = sz * 0.52; // Match table perspective

    // Outer CD disc
    stroke("#241D17");
    strokeWeight(1.5);
    fill(discCol);
    ellipse(0, 0, w, h);

    // Inner ring
    noFill();
    stroke(ringCol);
    strokeWeight(max(1.2, sz * 0.06));
    ellipse(0, 0, w * 0.62, h * 0.62);

    // Center hole
    fill("#4D3825");
    stroke("#241D17");
    strokeWeight(1.2);
    ellipse(0, 0, w * 0.16, h * 0.16);

    pop();
}

/**
- Draws top and bottom eyelids closing and opening over NUM_BLINKS cycles
 */
function drawBlinkEyelids(elapsed) {
    let totalBlinkTime = BLINK_CYCLE_MS * NUM_BLINKS;
    if (elapsed > totalBlinkTime) return;

    // 0 -> 1 progress through the current blink cycle
    let cycleProgress = (elapsed % BLINK_CYCLE_MS) / BLINK_CYCLE_MS;
    // Smooth 0 (open) -> 1 (closed) -> 0 (open) wave
    let lidAmount = Math.sin(Math.PI * cycleProgress);

    push();
    noStroke();
    fill(0);
    rectMode(CORNER);

    let lidHeight = (height * 0.52) * lidAmount;
    rect(0, 0, width, lidHeight);               // Top eyelid
    rect(0, height - lidHeight, width, lidHeight); // Bottom eyelid
    pop();
}

/**
- Text "where am i...?" onto the center of the screen during the intro
 */
function drawIntroText(elapsed) {
    // Pop-in animation over the first 220ms
    let popT = constrain(elapsed / 220, 0, 1);
    let easeOut = 1 - Math.pow(1 - popT, 3);

    push();
    textFont("Courier New");
    textAlign(CENTER, CENTER);
    textSize(lerp(15, 22, easeOut));

    // Subtle dark backdrop box so text pops cleanly against beige & black
    noStroke();
    fill(20, 15, 10, 170 * easeOut);
    rectMode(CENTER);
    rect(width / 2, height * 0.44, 240, 50);

    fill(255, 250, 240, 255 * easeOut);
    text("where am i...?", width / 2, height * 0.44);
    pop();
}

/**
 * Shows "welcome to the dinner party", then "what are we having?"
 */
function drawPostSmileText(sinceSmilePlates) {
    let showSecondLine = sinceSmilePlates >= WELCOME_TO_QUESTION_DELAY_MS;
    let lineElapsed = showSecondLine
        ? sinceSmilePlates - WELCOME_TO_QUESTION_DELAY_MS
        : sinceSmilePlates;
    let message = showSecondLine
        ? "what are we having?"
        : "welcome to the dinner party";

    let popT = constrain(lineElapsed / 260, 0, 1);
    let easeOut = 1 - Math.pow(1 - popT, 3);
    let boxW = showSecondLine ? 310 : 390;

    push();
    textFont("Courier New");
    stroke('red');
    textAlign(CENTER, CENTER);
    textSize(lerp(15, 22, easeOut));

    noStroke();
    fill(20, 15, 10, 175 * easeOut);
    rectMode(CENTER);
    rect(width / 2, height * 0.14, boxW, 48);

    fill(255, 250, 240, 255 * easeOut);
    text(message, width / 2, height * 0.14);
    pop();
}